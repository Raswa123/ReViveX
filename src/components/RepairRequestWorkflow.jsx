
import { useState } from "react";
import {
  updateRepairCollection,
  submitRepairInspection,
  submitQuote,
  updateRepairStatus,
  updateRepairReturn,
  updateRepairDelivery,
} from "../services/repairService";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const C = {
  olive: "#737942",
  cream: "#F6F0E3",
  burgundy: "#702D3B",
  dark: "#343525",
  white: "#FFFDF8",
  sage: "#E7E9D8",
  muted: "#77766A",
  border: "#E8E5D9",
};

function getImageUrl(path) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;
}

function Section({ title, children }) {
  return (
    <section className="p-3 p-md-4 mb-3" style={{
      background: C.white,
      border: `1px solid ${C.border}`,
      borderRadius: 18,
    }}>
      <h6 className="fw-bold mb-3">{title}</h6>
      {children}
    </section>
  );
}

function Status({ value }) {
  return (
    <span className="badge rounded-pill px-3 py-2" style={{
      background: C.sage,
      color: C.olive,
    }}>
      {value || "New"}
    </span>
  );
}

export default function RepairRequestWorkflow({
  request,
  onClose,
  onUpdated,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const raw = request?.raw || request || {};
  const id = raw._id || request?.mongoId;

  const [collectionDate, setCollectionDate] = useState(
    raw.collection?.scheduledDate
      ? new Date(raw.collection.scheduledDate).toISOString().slice(0, 16)
      : ""
  );
  const [collectionNotes, setCollectionNotes] = useState(
    raw.collection?.notes || ""
  );

  const [condition, setCondition] = useState(
    raw.inspection?.condition || ""
  );
  const [faults, setFaults] = useState(
    Array.isArray(raw.inspection?.faults)
      ? raw.inspection.faults.join(", ")
      : raw.inspection?.faults || ""
  );
  const [report, setReport] = useState(raw.inspection?.report || "");
  const [estimatedAmount, setEstimatedAmount] = useState(
    raw.inspection?.estimatedAmount ?? ""
  );
  const [photos, setPhotos] = useState([]);

  const [quoteAmount, setQuoteAmount] = useState(
    raw.quote?.amount ?? ""
  );
  const [quoteNotes, setQuoteNotes] = useState(
    raw.quote?.notes || ""
  );

  const [progressMessage, setProgressMessage] = useState("");

  const [returnDate, setReturnDate] = useState("");
  const [returnNotes, setReturnNotes] = useState("");

  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");

  const currentStatus = raw.status || "New";
  const collectionStatus = raw.collection?.status || "Not Scheduled";
  const inspectionDone = Boolean(raw.inspection?.inspected);
  const quoteDecision = (() => {
    const status = raw.status;

    // The customer has accepted the quotation
    if (
      [
        "Offer Accepted",
        "In Progress",
        "Delivery Scheduled",
        "Delivered",
        "Awaiting Payment",
        "Completed",
      ].includes(status)
    ) {
      return "Accepted";
    }

    // The customer has rejected the quotation
    if (
      ["Offer Rejected", "Return Scheduled", "Returned"].includes(status)
    ) {
      return "Rejected";
    }

    return (
      raw.quoteDecision?.status ||
      raw.quoteDecision?.decision ||
      "Pending"
    );
  })();
  const deliveryStatus = raw.delivery?.status || "Not Scheduled";
  const returnStatus = raw.returnHandover?.status || "Not Scheduled";
  const payment = raw.payment || {};
  const paymentStatus = payment.status || "Pending";
  const formatWorkflowDate = (date) =>
    date
      ? new Date(date).toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

  const customer = raw.customerId || {};
  const customerName =
    raw.customerName || customer.name || request?.customer || "Customer";
  const customerEmail = customer.email || raw.customerEmail || "";
  const customerPhone =
    raw.customerPhone || customer.phone || customer.mobile || request?.phone || "";

  const address = raw.address || request?.address || "Address not provided";
  const latitude = raw.latitude;
  const longitude = raw.longitude;
  const hasCoordinates =
      latitude !== null &&
      latitude !== undefined &&
      longitude !== null &&
      longitude !== undefined &&
      latitude !== "" &&
      longitude !== "" &&
      Number.isFinite(Number(latitude)) &&
      Number.isFinite(Number(longitude));

  const mapsUrl = hasCoordinates
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  const image = raw.imageUrl || raw.image || request?.image || "";

  async function runAction(action, successMessage) {
    try {
      setBusy(true);
      setError("");
      setSuccess("");

      await action();

      setSuccess(successMessage);
      await onUpdated?.();

      return true;
    } catch (err) {
      console.error("Repair workflow error:", err);
      setError(
        err.response?.data?.message ||
        err.message ||
        "The action could not be completed."
      );

      return false;
    } finally {
      setBusy(false);
    }
  }

  function scheduleCollection(event) {
    event.preventDefault();

    if (!collectionDate) {
      setError("Select a collection date and time.");
      return;
    }

    runAction(
      () => updateRepairCollection(id, {
        action: "schedule",
        scheduledDate: collectionDate,
        notes: collectionNotes,
      }),
      "Collection visit scheduled."
    );
  }

  function confirmCollection() {
    runAction(
      () => updateRepairCollection(id, {
        action: "collected",
        notes: collectionNotes,
      }),
      "Device collection confirmed. You can now inspect the device."
    );
  }

  function saveInspection(event) {
    event.preventDefault();

    if (!condition.trim() || !report.trim()) {
      setError("Enter the device condition and inspection report.");
      return;
    }

    runAction(
      () => submitRepairInspection(id, {
        condition,
        faults,
        report,
        estimatedAmount: Number(estimatedAmount || 0),
        photos,
      }),
      "Physical inspection report saved."
    );
  }

  function sendQuotation(event) {
    event.preventDefault();

    if (!quoteAmount || Number(quoteAmount) <= 0) {
      setError("Enter a valid repair quotation amount.");
      return;
    }

    runAction(
      () => submitQuote(id, {
        amount: Number(quoteAmount),
        notes: quoteNotes,
      }),
      "Quotation sent to the customer."
    );
  }

  async function updateProgress(event) {
    event.preventDefault();

    const message = progressMessage.trim();

    if (!message) {
      setError("Enter a repair progress update.");
      return;
    }

    const saved = await runAction(
      () => updateRepairStatus(id, "In Progress", message),
      "Repair progress update saved successfully."
    );

    if (saved) {
      setProgressMessage("");
    }

    setProgressMessage("");
  }

  function scheduleReturn(event) {
    event.preventDefault();

    if (!returnDate) {
      setError("Select a return date and time.");
      return;
    }

    runAction(
      () => updateRepairReturn(id, {
        action: "schedule",
        scheduledDate: returnDate,
        notes: returnNotes,
      }),
      "Device return scheduled."
    );
  }

  function confirmReturn() {
    runAction(
      () => updateRepairReturn(id, {
        action: "returned",
        notes: returnNotes,
      }),
      "Device handover to the customer confirmed."
    );
  }

  function scheduleDelivery(event) {
    event.preventDefault();

    if (!deliveryDate) {
      setError("Select a delivery date and time.");
      return;
    }

    runAction(
      () => updateRepairDelivery(id, {
        action: "schedule",
        scheduledDate: deliveryDate,
        notes: deliveryNotes,
      }),
      "Repair delivery scheduled."
    );
  }

  function confirmDelivery() {
    runAction(
      () => updateRepairDelivery(id, {
        action: "delivered",
        notes: deliveryNotes,
      }),
      "Delivery confirmed. The customer can now complete payment."
    );
  }

  return (
    <div>
      <style>{`
        .rw-field {
          border: 1px solid #DCDACD;
          border-radius: 11px;
          padding: 11px 13px;
        }
        .rw-field:focus {
          border-color: ${C.olive};
          box-shadow: 0 0 0 3px #73794220;
        }
        .rw-action {
          border: 0;
          border-radius: 999px;
          padding: 10px 18px;
          background: ${C.olive};
          color: white;
          font-weight: 600;
        }
        .rw-action:disabled {
          opacity: .6;
          cursor: not-allowed;
        }
        .rw-secondary {
          border: 1px solid ${C.border};
          border-radius: 999px;
          padding: 10px 18px;
          background: white;
          color: ${C.dark};
        }
      `}</style>

      <div className="d-flex justify-content-between align-items-start gap-3 mb-4">
        <div>
          <p className="small text-uppercase fw-bold mb-2"
            style={{ color: C.olive, letterSpacing: 1 }}>
            Repair workflow
          </p>
          <h4 className="fw-bold mb-1">
            {raw.deviceName || request?.device || "Repair request"}
          </h4>
          <p className="small mb-2" style={{ color: C.muted }}>
            Request: {raw.requestNumber || request?.id || id}
          </p>
          <Status value={currentStatus} />
        </div>

        <button
          type="button"
          className="btn-close"
          aria-label="Close workflow"
          onClick={onClose}
        />
      </div>

      {error && (
        <div className="alert alert-danger py-2">{error}</div>
      )}
      {success && (
        <div className="alert alert-success py-2">{success}</div>
      )}

      <Section title="Device details">
        {image ? (
          <img
            src={getImageUrl(image)}
            alt="Customer device"
            style={{
              width: "100%",
              maxHeight: 220,
              objectFit: "contain",
              background: "#F8F6EE",
              borderRadius: 12,
              marginBottom: 16,
            }}
          />
        ) : null}

        <p className="mb-2"><strong>Device:</strong> {raw.deviceName || request?.device || "—"}</p>
        <p className="mb-2"><strong>Reported issue:</strong></p>
        <p className="mb-0" style={{ whiteSpace: "pre-wrap", color: C.muted }}>
          {raw.issue || request?.issue || "No issue description"}
        </p>
      </Section>

      <Section title="Customer and pickup location">
        <p className="mb-2"><i className="bi bi-person me-2" style={{ color: C.olive }} />{customerName}</p>
        {customerPhone && (
          <p className="mb-2">
            <i className="bi bi-telephone me-2" style={{ color: C.olive }} />
            <a href={`tel:${customerPhone}`}>{customerPhone}</a>
          </p>
        )}
        {customerEmail && (
          <p className="mb-2">
            <i className="bi bi-envelope me-2" style={{ color: C.olive }} />
            <a href={`mailto:${customerEmail}`}>{customerEmail}</a>
          </p>
        )}
        <p className="mb-3">
          <i className="bi bi-geo-alt me-2" style={{ color: C.olive }} />
          {address}
        </p>

        {hasCoordinates ? (
          <iframe
            title="Customer pickup location"
            src={`https://www.google.com/maps?q=${latitude},${longitude}&output=embed`}
            width="100%"
            height="220"
            style={{ border: 0, borderRadius: 12 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <p className="small" style={{ color: C.muted }}>
            Exact map coordinates were not saved for this request. You can search the address in Maps.
          </p>
        )}

        <a
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="btn btn-sm rounded-pill mt-3"
          style={{ color: C.olive, border: `1px solid ${C.olive}` }}
        >
          <i className="bi bi-map me-2" />
          Open location in Google Maps
        </a>
      </Section>

      <Section title="1. Device collection">
        <p className="small" style={{ color: C.muted }}>
          Contact the customer and arrange a visit to collect the device before inspection.
        </p>

        <p className="mb-2">
          <strong>Collection status:</strong> {collectionStatus}
        </p>

        {raw.collection?.scheduledDate && (
          <p className="small" style={{ color: C.muted }}>
            Scheduled: {new Date(raw.collection.scheduledDate).toLocaleString("en-IN")}
          </p>
        )}

        {collectionStatus !== "Collected" && (
          <>
            <form onSubmit={scheduleCollection}>
              <label className="form-label fw-semibold">Collection date and time</label>
              <input
                type="datetime-local"
                className="form-control rw-field mb-3"
                value={collectionDate}
                onChange={(e) => setCollectionDate(e.target.value)}
              />
              <label className="form-label fw-semibold">Collection notes</label>
              <textarea
                className="form-control rw-field mb-3"
                rows="2"
                value={collectionNotes}
                onChange={(e) => setCollectionNotes(e.target.value)}
                placeholder="Visit details or notes for the customer"
              />
              <button className="rw-action" disabled={busy}>
                Schedule collection
              </button>
            </form>

            {collectionStatus === "Scheduled" && (
              <button
                type="button"
                className="rw-action mt-3"
                disabled={busy}
                onClick={confirmCollection}
              >
                Confirm device collected
              </button>
            )}
          </>
        )}

        {collectionStatus === "Collected" && (
          <p className="mb-0 fw-semibold" style={{ color: C.olive }}>
            <i className="bi bi-check-circle me-2" />
            Device collection confirmed
          </p>
        )}
      </Section>

      {collectionStatus === "Collected" && (
        <>
          <Section title="2. Physical inspection">
            {inspectionDone ? (
              <>
                <p className="fw-semibold" style={{ color: C.olive }}>
                  <i className="bi bi-check-circle me-2" />
                  Inspection completed
                </p>
                <p><strong>Condition:</strong> {raw.inspection?.condition || "—"}</p>
                <p><strong>Faults / damaged components:</strong> {raw.inspection?.faults || "—"}</p>
                <p><strong>Report:</strong></p>
                <p style={{ whiteSpace: "pre-wrap", color: C.muted }}>
                  {raw.inspection?.report || "—"}
                </p>
                <p className="mb-0">
                  <strong>Estimated amount:</strong> ₹{raw.inspection?.estimatedAmount ?? 0}
                </p>
                {raw.inspection?.photos?.length > 0 && (
                  <div className="d-flex flex-wrap gap-2 mt-3">
                    {raw.inspection.photos.map((photo, index) => (
                      <img
                        key={index}
                        src={getImageUrl(photo)}
                        alt={`Inspection ${index + 1}`}
                        style={{ width: 90, height: 90, objectFit: "cover", borderRadius: 10 }}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <form onSubmit={saveInspection}>
                <p className="small" style={{ color: C.muted }}>
                  Examine the collected device and document its actual condition before preparing the quotation.
                </p>

                <label className="form-label fw-semibold">Physical condition</label>
                <select
                  className="form-select rw-field mb-3"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  required
                >
                  <option value="">Select condition</option>
                  <option value="Excellent">Excellent</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                  <option value="Poor">Poor</option>
                  <option value="Severely damaged">Severely damaged</option>
                </select>

                <label className="form-label fw-semibold">Faults / damaged components</label>
                <textarea
                  className="form-control rw-field mb-3"
                  rows="2"
                  value={faults}
                  onChange={(e) => setFaults(e.target.value)}
                  placeholder="List the faults and damaged components"
                />

                <label className="form-label fw-semibold">Inspection report</label>
                <textarea
                  className="form-control rw-field mb-3"
                  rows="4"
                  value={report}
                  onChange={(e) => setReport(e.target.value)}
                  placeholder="Describe the inspection findings"
                  required
                />

                <label className="form-label fw-semibold">Estimated repair amount (₹)</label>
                <input
                  type="number"
                  min="0"
                  className="form-control rw-field mb-3"
                  value={estimatedAmount}
                  onChange={(e) => setEstimatedAmount(e.target.value)}
                  placeholder="Estimated cost"
                />

                <label className="form-label fw-semibold">Inspection photos</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="form-control rw-field mb-3"
                  onChange={(e) => setPhotos(Array.from(e.target.files || []).slice(0, 5))}
                />
                <small className="d-block mb-3" style={{ color: C.muted }}>
                  You can upload up to 5 photos.
                </small>

                <button className="rw-action" disabled={busy}>
                  Save inspection report
                </button>
              </form>
            )}
          </Section>

          {inspectionDone && (
            <Section title="3. Repair quotation">
              {quoteDecision === "Pending" && raw.quote?.amount != null ? (
                <>
                  <p className="fw-semibold mb-2">Quotation submitted</p>
                  <h4 style={{ color: C.olive }}>₹{raw.quote.amount}</h4>
                  <p className="mb-0" style={{ color: C.muted }}>
                    {raw.quote.notes || "No additional notes"}
                  </p>
                  <p>
                    {quoteDecision === "Accepted"
                      ? "Customer accepted the quotation. You can proceed with the repair."
                      : quoteDecision === "Rejected"
                        ? "Customer rejected the quotation. Please arrange the return of the device."
                        : "Waiting for the customer to accept or reject the quotation."}
                  </p>
                </>
              ) : quoteDecision === "Accepted" ? (
                <p className="fw-semibold mb-0" style={{ color: C.olive }}>
                  <i className="bi bi-check-circle me-2" />
                  Customer accepted the quotation.
                </p>
              ) : quoteDecision === "Rejected" ? (
                <p className="fw-semibold mb-0" style={{ color: C.burgundy }}>
                  Customer rejected the quotation. Arrange return of the device.
                </p>
              ) : (
                <form onSubmit={sendQuotation}>
                  <p className="small" style={{ color: C.muted }}>
                    Submit the final repair quotation based on your physical inspection.
                  </p>
                  <label className="form-label fw-semibold">Repair quotation (₹)</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control rw-field mb-3"
                    value={quoteAmount}
                    onChange={(e) => setQuoteAmount(e.target.value)}
                    required
                  />
                  <label className="form-label fw-semibold">Quotation notes</label>
                  <textarea
                    className="form-control rw-field mb-3"
                    rows="3"
                    value={quoteNotes}
                    onChange={(e) => setQuoteNotes(e.target.value)}
                    placeholder="Parts, labour, estimated repair time..."
                  />
                  <button className="rw-action" disabled={busy}>
                    Send quotation to customer
                  </button>
                </form>
              )}
            </Section>
          )}
        </>
      )}

      {quoteDecision === "Accepted" && (
        <>
          <Section title="4. Repair progress">
            <p className="mb-2">
              <strong>Current status:</strong> {currentStatus}
            </p>
            {currentStatus !== "In Progress" &&
              currentStatus !== "Delivered" &&
              currentStatus !== "Awaiting Payment" &&
              currentStatus !== "Completed" && (
                <button
                  type="button"
                  className="rw-action mb-3"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => updateRepairStatus(id, "In Progress", "Repair work started."),
                      "Repair work started."
                    )
                  }
                >
                  Start repair
                </button>
              )}

            <form onSubmit={updateProgress}>
              <label className="form-label fw-semibold">Progress update</label>
              <textarea
                className="form-control rw-field mb-3"
                rows="2"
                value={progressMessage}
                onChange={(e) => setProgressMessage(e.target.value)}
                placeholder="E.g. Screen replacement completed..."
              />
              <button
                type="submit"
                className="rw-secondary"
                disabled={busy || currentStatus !== "In Progress"}
              >
                Add progress update
              </button>
            </form>

            {raw.progressUpdates?.length > 0 && (
              <div className="mt-3">
                <strong className="d-block mb-2">Previous updates</strong>
                {[...raw.progressUpdates].reverse().map((item, index) => (
                  <p key={index} className="small mb-2" style={{ color: C.muted }}>
                    {item.message} · {item.createdAt ? new Date(item.createdAt).toLocaleString("en-IN") : ""}
                  </p>
                ))}
              </div>
            )}
          </Section>

          <Section title="5. Delivery to customer">
            <p className="mb-2"><strong>Delivery status:</strong> {deliveryStatus}</p>

            {deliveryStatus === "Delivered" ? (
              <p className="fw-semibold mb-0" style={{ color: C.olive }}>
                <i className="bi bi-check-circle me-2" />
                Device delivered. Customer payment is now due.
              </p>
            ) : (
              <>
                <form onSubmit={scheduleDelivery}>
                  <label className="form-label fw-semibold">Delivery date and time</label>
                  <input
                    type="datetime-local"
                    className="form-control rw-field mb-3"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                  />
                  <label className="form-label fw-semibold">Delivery notes</label>
                  <textarea
                    className="form-control rw-field mb-3"
                    rows="2"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="Delivery arrangements"
                  />
                  <button
                    type="submit"
                    className="rw-action"
                    disabled={busy || currentStatus !== "In Progress"}
                  >
                    Schedule delivery
                  </button>
                </form>

                {deliveryStatus === "Scheduled" && (
                  <button
                    type="button"
                    className="rw-action mt-3"
                    disabled={busy}
                    onClick={confirmDelivery}
                  >
                    Confirm device delivered
                  </button>
                )}
              </>
            )}
          </Section>
        </>
      )}

      {quoteDecision === "Rejected" && (
        <Section title="4. Return device to customer">
          <p className="small" style={{ color: C.muted }}>
            Since the customer rejected the repair quotation, arrange a return handover at the customer's location.
          </p>
          <p><strong>Return status:</strong> {returnStatus}</p>

          {returnStatus === "Returned" ? (
            <p className="fw-semibold mb-0" style={{ color: C.olive }}>
              <i className="bi bi-check-circle me-2" />
              Device return confirmed.
            </p>
          ) : (
            <>
              <form onSubmit={scheduleReturn}>
                <label className="form-label fw-semibold">Return date and time</label>
                <input
                  type="datetime-local"
                  className="form-control rw-field mb-3"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                />
                <label className="form-label fw-semibold">Return notes</label>
                <textarea
                  className="form-control rw-field mb-3"
                  rows="2"
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="Return arrangements"
                />
                <button className="rw-action" disabled={busy}>
                  Schedule device return
                </button>
              </form>

              {returnStatus === "Scheduled" && (
                <button
                  type="button"
                  className="rw-action mt-3"
                  disabled={busy}
                  onClick={confirmReturn}
                >
                  Confirm device returned
                </button>
              )}
            </>
          )}
        </Section>
      )}

      <Section title="Payment details">
        <p className="mb-2">
          <strong>Payment status:</strong>{" "}
          {paymentStatus === "Paid"
            ? "Paid"
            : paymentStatus === "Failed"
              ? "Failed"
              : "Pending"}
        </p>

        {paymentStatus === "Paid" ? (
          <>
            <p className="mb-1">
              <strong>Amount:</strong>{" "}
              ₹{Number(payment.amount || raw.quote?.amount || 0).toLocaleString("en-IN")}
            </p>
            {payment.paidAt && (
              <p className="small mb-0" style={{ color: C.muted }}>
                Paid on {formatWorkflowDate(payment.paidAt)}
              </p>
            )}
          </>
        ) : (
          <p className="small mb-0" style={{ color: C.muted }}>
            Waiting for the customer to complete payment.
          </p>
        )}
      </Section>

      <div className="d-flex justify-content-end gap-2 mt-4">
        {busy && (
          <span className="small align-self-center" style={{ color: C.muted }}>
            Saving changes...
          </span>
        )}
        <button type="button" className="rw-secondary" onClick={onClose}>
          Close workflow
        </button>
      </div>
    </div>
  );
}
