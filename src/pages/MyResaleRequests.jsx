
import { useEffect, useState } from "react";
import axios from "axios";
import { useSearchParams } from "react-router-dom";

const API =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const C = {
  olive: "#737942",
  cream: "#F6F0E3",
  burgundy: "#702D3B",
  dark: "#343525",
};

const money = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const dateText = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Not available";

export default function MyResaleRequests() {
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [selectedIds, setSelectedIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const token = sessionStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API}/api/resale-requests/my-requests`,
        { headers }
      );

      setRequests(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your resale requests."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  useEffect(() => {
    const requestNumber = searchParams.get("request");
    if (!requestNumber) return;

    window.setTimeout(() => {
      document
        .getElementById(`resale-request-${requestNumber}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 450);
  }, [searchParams, requests]);

  const respondToOffer = async (request, decision) => {
    let componentIds = [];
    let rejectionReason = "";

    if (
      decision === "accept" &&
      request.requestType === "parts-recovery"
    ) {
      componentIds = selectedIds[request._id] || [];

      if (componentIds.length === 0) {
        setMessage("Please select at least one component to accept.");
        return;
      }
    }

    if (
      !window.confirm(
        decision === "accept"
          ? "Are you sure you want to accept this offer?"
          : "Are you sure you want to reject this offer?"
      )
    ) {
      return;
    }

    if (decision === "reject") {
      const reason = window.prompt("Why are you rejecting this offer?");
      if (reason === null) return;
      rejectionReason = reason.trim();
    }

    try {
      setBusyId(request._id);
      setMessage("");

      const response = await axios.put(
        `${API}/api/resale-requests/${request._id}/decision`,
        { decision, componentIds, rejectionReason },
        { headers }
      );

      setMessage(response.data.message || "Your decision was saved.");
      await fetchRequests();
    } catch (err) {
      setMessage(
        err.response?.data?.message ||
          "Unable to submit your decision."
      );
    } finally {
      setBusyId("");
    }
  };

  const confirmPaymentReceived = async (request) => {
    if (!window.confirm("Confirm that you received this payment?")) return;

    try {
      setBusyId(request._id);
      setMessage("");

      const response = await axios.put(
        `${API}/api/resale-requests/${request._id}/payment/confirm`,
        {},
        { headers }
      );

      setMessage(
        response.data.message ||
          "Payment receipt confirmed successfully."
      );
      await fetchRequests();
    } catch (err) {
      setMessage(
        err.response?.data?.message ||
          "Unable to confirm payment receipt."
      );
    } finally {
      setBusyId("");
    }
  };

  const toggleComponent = (requestId, componentId) => {
    setSelectedIds((current) => {
      const existing = current[requestId] || [];

      return {
        ...current,
        [requestId]: existing.includes(componentId)
          ? existing.filter((id) => id !== componentId)
          : [...existing, componentId],
      };
    });
  };

  const getStatusColor = (status) => {
    if (
      ["Payment Completed", "Collected", "Collection Scheduled", "Offer Accepted"].includes(status)
    ) {
      return "#15803D";
    }

    if (["Offer Rejected", "Cancelled"].includes(status)) {
      return C.burgundy;
    }

    if (["Offer Submitted", "Awaiting Customer"].includes(status)) {
      return "#7C3AED";
    }

    if (status === "Inspection In Progress") {
      return "#D97706";
    }

    return C.olive;
  };

  const calculateSelectedTotal = (request) => {
    const ids = selectedIds[request._id] || [];

    return (request.offer?.components || [])
      .filter((component) => ids.includes(component._id))
      .reduce(
        (total, component) =>
          total + Number(component.offeredAmount || 0),
        0
      );
  };

  return (
    <main className="min-vh-100 py-5" style={{ background: C.cream }}>
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h2 className="fw-bold" style={{ color: C.dark }}>
              My Resale Requests
            </h2>
            <p className="text-secondary mb-0">
              Track your device inspections, offers, collections and payments.
            </p>
          </div>

          <button
            className="btn text-white"
            style={{ background: C.olive }}
            onClick={fetchRequests}
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-2" />
            Refresh
          </button>
        </div>

        {message && (
          <div className="alert alert-info alert-dismissible">
            {message}
            <button
              className="btn-close"
              onClick={() => setMessage("")}
            />
          </div>
        )}

        {error && <div className="alert alert-danger">{error}</div>}

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border" style={{ color: C.olive }} />
            <p className="text-secondary mt-3">Loading your requests...</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="card border-0 shadow-sm text-center p-5">
            <i
              className="bi bi-recycle fs-1"
              style={{ color: C.olive }}
            />
            <h5 className="fw-bold mt-3">No resale requests yet</h5>
            <p className="text-secondary mb-0">
              Your submitted resale and parts recovery requests will appear here.
            </p>
          </div>
        ) : (
          <div className="row g-4">
            {requests.map((request) => {
              const isParts = request.requestType === "parts-recovery";
              const hasPendingOffer = request.offerStatus === "Pending";

              return (
                <div
                  className="col-12"
                  key={request._id}
                  id={`resale-request-${request.requestNumber}`}
                >
                  <div className="card border-0 shadow-sm overflow-hidden">
                    <div className="card-body p-3 p-md-4">
                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                        <div>
                          <span
                            className="badge mb-2"
                            style={{
                              background: isParts ? C.burgundy : C.olive,
                            }}
                          >
                            {isParts ? "Parts Recovery" : "Whole-device Resale"}
                          </span>

                          <h5 className="fw-bold mb-1">
                            {request.deviceName}
                          </h5>

                          <div className="small text-secondary">
                            Request number: {request.requestNumber}
                          </div>

                          <div className="small text-secondary mt-1">
                            Submitted to: {request.providerId?.businessName || "Approved agency"}
                            {request.providerId?.city
                              ? ` · ${request.providerId.city}`
                              : ""}
                          </div>
                        </div>

                        <div className="text-start text-md-end">
                          <span
                            className="badge"
                            style={{
                              color: getStatusColor(request.status),
                              background: `${getStatusColor(request.status)}18`,
                            }}
                          >
                            {request.status}
                          </span>
                          <div className="small text-secondary mt-2">
                            Submitted: {dateText(request.createdAt)}
                          </div>
                        </div>
                      </div>

                      <hr />

                      <div className="row g-3">
                        <div className="col-md-6">
                          <h6 className="fw-bold">Inspection report</h6>

                          {request.inspection?.inspected ? (
                            <>
                              <p className="small mb-1">
                                {request.inspection.report}
                              </p>
                              <small className="text-secondary">
                                Inspected: {dateText(request.inspection.inspectedAt)}
                              </small>
                            </>
                          ) : (
                            <p className="small text-secondary mb-0">
                              The agency has not completed the physical inspection yet.
                            </p>
                          )}
                        </div>

                        <div className="col-md-6">
                          <h6 className="fw-bold">Collection and payment</h6>
                          <p className="small mb-1">
                            <strong>Collection:</strong>{" "}
                            {request.collection?.status || "Not Scheduled"}
                          </p>
                          {request.collection?.scheduledDate && (
                            <p className="small mb-1">
                              <strong>Scheduled:</strong>{" "}
                              {dateText(request.collection.scheduledDate)}
                            </p>
                          )}
                          <p className="small mb-1">
                            <strong>Payment:</strong>{" "}
                            {request.payment?.status || "Pending"}
                          </p>
                          {request.payment?.status === "Paid" && (
                            <>
                              <p className="small mb-1">
                                <strong>Amount:</strong>{" "}
                                {money(request.payment.amount)}
                              </p>
                              <p className="small mb-0">
                                <strong>Method:</strong> {request.payment.method}
                              </p>
                              {request.payment.reference && (
                                <p className="small mb-0">
                                  <strong>Reference:</strong>{" "}
                                  {request.payment.reference}
                                </p>
                              )}
                              <small className="text-secondary">
                                Paid: {dateText(request.payment.paidAt)}
                              </small>
                              {request.payment.screenshot && (
                                <div className="mt-2">
                                  <img
                                    src={
                                      request.payment.screenshot.startsWith("http")
                                        ? request.payment.screenshot
                                        : `${API}${request.payment.screenshot.startsWith("/") ? "" : "/"}${request.payment.screenshot}`
                                    }
                                    alt="Payment screenshot"
                                    className="img-fluid rounded-3 border"
                                    style={{ maxHeight: 220, objectFit: "contain" }}
                                  />
                                </div>
                              )}
                            </>
                          )}

                          {request.payment?.status === "Processing" &&
                            request.payment.screenshot && (
                              <>
                                <hr className="my-2" />
                                <p className="small mb-2">
                                  <strong>Manual payment proof</strong>
                                </p>
                                <img
                                  src={
                                    request.payment.screenshot.startsWith("http")
                                      ? request.payment.screenshot
                                      : `${API}${request.payment.screenshot.startsWith("/") ? "" : "/"}${request.payment.screenshot}`
                                  }
                                  alt="Payment screenshot"
                                  className="img-fluid rounded-3 border mb-2"
                                  style={{ maxHeight: 220, objectFit: "contain" }}
                                />
                                {request.payment.reference && (
                                  <p className="small mb-2">
                                    <strong>Reference ID:</strong>{" "}
                                    {request.payment.reference}
                                  </p>
                                )}
                                <button
                                  className="btn btn-sm text-white"
                                  style={{ background: C.olive }}
                                  disabled={busyId === request._id}
                                  onClick={() => confirmPaymentReceived(request)}
                                >
                                  {busyId === request._id
                                    ? "Confirming..."
                                    : "Confirm payment received"}
                                </button>
                              </>
                            )}

                          {request.returnHandover?.status &&
                            request.returnHandover.status !== "Not Scheduled" && (
                              <hr className="my-2" />
                            )}
                          {request.returnHandover?.status === "Scheduled" && (
                            <p className="small mb-1">
                              <strong>Return scheduled:</strong>{" "}
                              {dateText(request.returnHandover.scheduledDate)}
                            </p>
                          )}
                          {request.returnHandover?.status === "Returned" && (
                            <p className="small mb-1 text-success">
                              <strong>Returned:</strong>{" "}
                              {dateText(request.returnHandover.confirmedAt)}
                            </p>
                          )}

                          {request.processing?.category && (
                            <>
                              <hr className="my-2" />
                              <p className="small mb-1">
                                <strong>Processing:</strong>{" "}
                                {request.processing.category}
                              </p>
                              {request.processing.notes && (
                                <p className="small mb-0">
                                  {request.processing.notes}
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {request.offerStatus !== "Not Offered" && (
                        <>
                          <hr />
                          <h6 className="fw-bold mb-3">Agency offer</h6>

                          {isParts ? (
                            <div>
                              <p className="small text-secondary">
                                Select the components you want to sell. You can
                                accept only the components offered by the agency.
                              </p>

                              {(request.offer?.components || []).map((component) => {
                                const checked = (
                                  selectedIds[request._id] || []
                                ).includes(component._id);

                                return (
                                  <label
                                    key={component._id}
                                    className="d-flex flex-wrap justify-content-between align-items-center gap-2 border rounded-3 p-3 mb-2"
                                    style={{
                                      cursor: hasPendingOffer ? "pointer" : "default",
                                      background: checked ? "rgba(115,121,66,.10)" : "#fff",
                                      borderColor: checked ? C.olive : "#ddd",
                                    }}
                                  >
                                    <div className="d-flex align-items-start gap-2">
                                      <input
                                        type="checkbox"
                                        className="form-check-input mt-1"
                                        checked={checked}
                                        disabled={!hasPendingOffer}
                                        onChange={() =>
                                          toggleComponent(request._id, component._id)
                                        }
                                      />
                                      <div>
                                        <strong>{component.componentName}</strong>
                                        <div className="small text-secondary">
                                          {component.condition || "Condition not specified"}
                                          {" · "}
                                          {component.functionality || "Functionality not specified"}
                                        </div>
                                      </div>
                                    </div>

                                    <strong style={{ color: C.olive }}>
                                      {money(component.offeredAmount)}
                                    </strong>
                                  </label>
                                );
                              })}

                              {hasPendingOffer && (
                                <div className="text-end fw-bold mt-3">
                                  Selected offer:{" "}
                                  {money(calculateSelectedTotal(request))}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div
                              className="rounded-3 p-3"
                              style={{ background: C.cream }}
                            >
                              <span className="small text-secondary">
                                Agency's whole-device offer
                              </span>
                              <h3 className="fw-bold mb-0" style={{ color: C.olive }}>
                                {money(request.offer?.wholeDeviceAmount)}
                              </h3>
                            </div>
                          )}

                          {request.offer?.notes && (
                            <p className="small text-secondary mt-3 mb-0">
                              <strong>Agency notes:</strong> {request.offer.notes}
                            </p>
                          )}

                          {hasPendingOffer && (
                            <div className="d-flex flex-wrap gap-2 mt-3">
                              <button
                                className="btn text-white"
                                style={{ background: C.olive }}
                                disabled={busyId === request._id}
                                onClick={() => respondToOffer(request, "accept")}
                              >
                                {busyId === request._id
                                  ? "Please wait..."
                                  : "Accept offer"}
                              </button>

                              <button
                                className="btn btn-outline-danger"
                                disabled={busyId === request._id}
                                onClick={() => respondToOffer(request, "reject")}
                              >
                                Reject offer
                              </button>
                            </div>
                          )}

                          {request.offerStatus === "Accepted" && (
                            <div className="alert alert-success mt-3 mb-0">
                              <i className="bi bi-check-circle-fill me-2" />
                              You accepted this offer.
                              {request.payment?.amount > 0 && (
                                <strong>
                                  {" "}Agreed amount: {money(request.payment.amount)}
                                </strong>
                              )}
                              {isParts && (
                                <div className="small mt-2">
                                  Accepted components:{" "}
                                  {(request.offer?.components || [])
                                    .filter((component) =>
                                      (request.acceptedComponents || []).some(
                                        (id) => String(id) === String(component._id)
                                      )
                                    )
                                    .map((component) => component.componentName)
                                    .join(", ")}
                                </div>
                              )}
                            </div>
                          )}

                          {request.offerStatus === "Rejected" && (
                            <div className="alert alert-warning mt-3 mb-0">
                              You rejected this offer.
                            </div>
                          )}
                        </>
                      )}

                      {request.status === "Payment Completed" && (
                        <div className="alert alert-success mt-3 mb-0">
                          <i className="bi bi-check-circle-fill me-2" />
                          Transaction completed. Thank you for choosing ReViveX!
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
