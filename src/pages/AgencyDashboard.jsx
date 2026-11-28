
import { useEffect, useState } from "react";
import axios from "axios";
import { useLocation } from "react-router-dom";

const API =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const C = {
  olive: "#737942",
  cream: "#F6F0E3",
  burgundy: "#702D3B",
  dark: "#343525",
  white: "#FFFDF8",
};

const money = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const dateText = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Not scheduled";

export default function AgencyDashboard() {
  const location = useLocation();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [inspectionReport, setInspectionReport] = useState("");
  const [inspectionCondition, setInspectionCondition] = useState("");
  const [inspectionWorkingStatus, setInspectionWorkingStatus] = useState("Unknown");
  const [inspectionFaults, setInspectionFaults] = useState("");
  const [reusableComponents, setReusableComponents] = useState("");
  const [damagedComponents, setDamagedComponents] = useState("");
  const [resaleComponents, setResaleComponents] = useState("");
  const [estimatedReusableValue, setEstimatedReusableValue] = useState("");
  const [finalOfferAmount, setFinalOfferAmount] = useState("");
  const [wholeAmount, setWholeAmount] = useState("");
  const [components, setComponents] = useState([
    {
      componentName: "",
      condition: "",
      functionality: "",
      offeredAmount: "",
    },
  ]);
  const [offerNotes, setOfferNotes] = useState("");
  const [collectionDate, setCollectionDate] = useState("");
  const [collectionNotes, setCollectionNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);
  const [returnDate, setReturnDate] = useState("");
  const [returnNotes, setReturnNotes] = useState("");

  const token = sessionStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API}/api/resale-requests/agency`,
        { headers }
      );

      const list = response.data.data || [];
      setRequests(list);

      if (selected) {
        const updated = list.find((item) => item._id === selected._id);
        setSelected(updated || null);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load agency requests."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  useEffect(() => {
    if (location.hash !== "#resale-requests") return;

    window.setTimeout(() => {
      document
        .getElementById("resale-requests")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 350);

    const params = new URLSearchParams(location.search);
    const requestNumber = params.get("request");

    if (requestNumber) {
      const matched = requests.find(
        (request) => request.requestNumber === requestNumber
      );
      if (matched) openRequest(matched);
    }
  }, [location.hash, location.search, requests]);

  const getImageUrl = (image) => {
    if (!image) return "";
    return image.startsWith("http")
      ? image
      : `${API}${image.startsWith("/") ? "" : "/"}${image}`;
  };

  const statusColor = (status) => {
    if (["Payment Completed", "Collected", "Collection Scheduled", "Offer Accepted"].includes(status)) {
      return "#15803D";
    }
    if (["Offer Rejected", "Cancelled"].includes(status)) return C.burgundy;
    if (["Offer Submitted", "Awaiting Customer"].includes(status)) return "#7C3AED";
    if (status === "Inspection In Progress") return "#D97706";
    return "#2563EB";
  };

  const openRequest = (request) => {
    setSelected(request);
    setMessage("");
    setInspectionReport(request.inspection?.report || "");
    setInspectionCondition(request.inspection?.condition || "");
    setInspectionWorkingStatus(request.inspection?.workingStatus || "Unknown");
    setInspectionFaults(request.inspection?.faults || "");
    setReusableComponents((request.inspection?.reusableComponents || []).join(", "));
    setDamagedComponents((request.inspection?.damagedComponents || []).join(", "));
    setResaleComponents((request.inspection?.resaleComponents || []).join(", "));
    setEstimatedReusableValue(request.inspection?.estimatedReusableValue || "");
    setFinalOfferAmount(request.inspection?.finalOfferAmount || "");
    setWholeAmount(request.offer?.wholeDeviceAmount || "");
    setOfferNotes(request.offer?.notes || "");
    setComponents(
      request.offer?.components?.length
        ? request.offer.components.map((item) => ({
            componentName: item.componentName,
            condition: item.condition || "",
            functionality: item.functionality || "",
            offeredAmount: item.offeredAmount,
          }))
        : [{
            componentName: "",
            condition: "",
            functionality: "",
            offeredAmount: "",
          }]
    );
    setCollectionDate(
      request.collection?.scheduledDate
        ? new Date(request.collection.scheduledDate).toISOString().slice(0, 16)
        : ""
    );
    setCollectionNotes(request.collection?.notes || "");
    setPaymentMethod(request.payment?.method || "Bank Transfer");
    setPaymentReference(request.payment?.reference || "");
    setPaymentScreenshot(null);
    setReturnDate(
      request.returnHandover?.scheduledDate
        ? new Date(request.returnHandover.scheduledDate).toISOString().slice(0, 16)
        : ""
    );
    setReturnNotes(request.returnHandover?.notes || "");
  };

  const refreshSelected = async () => {
    await fetchRequests();
  };

  const runAction = async (url, body, successMessage) => {
    try {
      setBusy(true);
      setMessage("");

      await axios.put(`${API}/api/resale-requests/${selected._id}/${url}`, body, {
        headers,
      });

      setMessage(successMessage);
      await refreshSelected();
    } catch (err) {
      setMessage(
        err.response?.data?.message || "Unable to complete this action."
      );
    } finally {
      setBusy(false);
    }
  };

  const saveInspection = () => {
    runAction(
      "inspection",
      {
        condition: inspectionCondition,
        workingStatus: inspectionWorkingStatus,
        faults: inspectionFaults,
        report: inspectionReport,
        reusableComponents,
        damagedComponents,
        resaleComponents,
        estimatedReusableValue,
        finalOfferAmount,
        estimatedAmount: finalOfferAmount,
      },
      "Physical inspection saved successfully."
    );
  };

  const saveOffer = () => {
    const body =
      selected.requestType === "whole-device-resale"
        ? { wholeDeviceAmount: wholeAmount, notes: offerNotes }
        : { components, notes: offerNotes };

    runAction("offer", body, "Offer submitted successfully.");
  };

  const updateComponent = (index, field, value) => {
    setComponents((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const addComponent = () => {
    setComponents((current) => [
      ...current,
      {
        componentName: "",
        condition: "",
        functionality: "",
        offeredAmount: "",
      },
    ]);
  };

  const removeComponent = (index) => {
    setComponents((current) =>
      current.filter((_, i) => i !== index)
    );
  };

  const scheduleCollection = () => {
    runAction(
      "collection",
      {
        action: "schedule",
        scheduledDate: collectionDate,
        notes: collectionNotes,
      },
      "Collection scheduled successfully."
    );
  };

  const confirmCollected = () => {
    if (!window.confirm("Confirm that the device has been handed over to your agency?")) {
      return;
    }

    runAction(
      "collection",
      {
        action: "collected",
        notes: collectionNotes,
      },
      "Device handover confirmed."
    );
  };

  const recordPayment = () => {
    if (!paymentReference.trim()) {
      setMessage("Enter the payment transaction reference ID.");
      return;
    }

    if (!paymentScreenshot) {
      setMessage("Upload a payment screenshot.");
      return;
    }

    if (!window.confirm("Submit this manual payout proof to the customer?")) {
      return;
    }

    const formData = new FormData();
    formData.append("method", paymentMethod);
    formData.append("reference", paymentReference);
    formData.append("paymentScreenshot", paymentScreenshot);

    (async () => {
      try {
        setBusy(true);
        setMessage("");

        const response = await axios.put(
          `${API}/api/resale-requests/${selected._id}/payment`,
          formData,
          {
            headers: {
              ...headers,
              "Content-Type": "multipart/form-data",
            },
          }
        );

        setMessage(
          response.data.message ||
            "Payment proof submitted. Waiting for customer confirmation."
        );
        await refreshSelected();
      } catch (err) {
        setMessage(
          err.response?.data?.message ||
            "Unable to submit payment proof."
        );
      } finally {
        setBusy(false);
      }
    })();
  };

  const scheduleReturn = () => {
    runAction(
      "return",
      {
        action: "schedule",
        scheduledDate: returnDate,
        notes: returnNotes,
      },
      "Device return scheduled successfully."
    );
  };

  const confirmReturn = () => {
    if (!window.confirm("Confirm that the device was handed back to the customer?")) {
      return;
    }

    runAction(
      "return",
      {
        action: "returned",
        notes: returnNotes,
      },
      "Device return handover confirmed."
    );
  };


  const total = requests.length;
  const resaleCount = requests.filter(
    (r) => r.requestType === "whole-device-resale"
  ).length;
  const partsCount = requests.filter(
    (r) => r.requestType === "parts-recovery"
  ).length;
  const pendingCount = requests.filter(
    (r) => ["Submitted", "Inspection In Progress"].includes(r.status)
  ).length;
  const completedCount = requests.filter(
    (r) => r.status === "Payment Completed"
  ).length;

  return (
    <main className="py-5 min-vh-100" style={{ background: C.cream }}>
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h2 className="fw-bold mb-1" style={{ color: C.dark }}>
              Agency Workspace
            </h2>
            <p className="text-secondary mb-0">
              Inspect devices, make offers and manage customer transactions.
            </p>
          </div>

          <button
            className="btn text-white"
            style={{ background: C.olive }}
            onClick={fetchRequests}
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-2" />
            Refresh requests
          </button>
        </div>

        <div className="row g-3 mb-4">
          {[
            ["Total requests", total, C.dark, "bi-inbox"],
            ["Whole-device resale", resaleCount, C.olive, "bi-laptop"],
            ["Parts recovery", partsCount, C.burgundy, "bi-cpu"],
            ["Awaiting inspection", pendingCount, "#D97706", "bi-clipboard-check"],
            ["Completed transactions", completedCount, "#15803D", "bi-check-circle"],
          ].map(([label, value, color, icon]) => (
            <div className="col-6 col-lg" key={label}>
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <i className={`bi ${icon} fs-4`} style={{ color }} />
                  <div className="small text-secondary mt-2">{label}</div>
                  <h3 className="fw-bold mb-0" style={{ color }}>{value}</h3>
                </div>
              </div>
            </div>
          ))}
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div id="resale-requests" className="card border-0 shadow-sm">
          <div className="card-body p-3 p-md-4">
            <h5 className="fw-bold mb-3" style={{ color: C.dark }}>
              Incoming customer requests
            </h5>

            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border" style={{ color: C.olive }} />
                <p className="text-secondary mt-2">Loading requests...</p>
              </div>
            ) : requests.length === 0 ? (
              <div className="text-center py-5">
                <i className="bi bi-inbox fs-1" style={{ color: C.olive }} />
                <h5 className="mt-3">No requests yet</h5>
                <p className="text-secondary">
                  New customer requests will appear here.
                </p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead>
                    <tr>
                      <th>Device</th>
                      <th>Request type</th>
                      <th>Customer</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((request) => (
                      <tr
                        key={request._id}
                        id={`resale-request-row-${request.requestNumber}`}
                      >
                        <td>
                          <div className="fw-semibold">{request.deviceName}</div>
                          <small className="text-secondary">
                            {request.requestNumber}
                          </small>
                        </td>
                        <td>
                          {request.requestType === "parts-recovery"
                            ? "Parts recovery"
                            : "Whole-device resale"}
                        </td>
                        <td>
                          {request.customerId?.name ||
                            request.customerId?.username ||
                            request.customerId?.email ||
                            "Customer"}
                        </td>
                        <td>{dateText(request.createdAt)}</td>
                        <td>
                          <span
                            className="badge"
                            style={{
                              color: statusColor(request.status),
                              background: `${statusColor(request.status)}18`,
                            }}
                          >
                            {request.status}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-sm text-white"
                            style={{ background: C.dark }}
                            onClick={() => openRequest(request)}
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {selected && (
          <div
            className="modal d-block"
            style={{ background: "rgba(0,0,0,.6)" }}
            onClick={() => setSelected(null)}
          >
            <div
              className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="modal-content border-0">
                <div className="modal-header" style={{ background: C.cream }}>
                  <div>
                    <h5 className="fw-bold mb-1">{selected.deviceName}</h5>
                    <small className="text-secondary">
                      {selected.requestNumber}
                    </small>
                  </div>
                  <button
                    className="btn-close"
                    onClick={() => setSelected(null)}
                  />
                </div>

                <div className="modal-body p-3 p-md-4">
                  {message && (
                    <div className="alert alert-info">{message}</div>
                  )}

                  <div className="row g-4">
                    <div className="col-lg-5">
                      {selected.image && (
                        <img
                          src={getImageUrl(selected.image)}
                          alt={selected.deviceName}
                          className="img-fluid rounded-3 w-100 mb-3"
                          style={{
                            maxHeight: 260,
                            objectFit: "contain",
                            background: C.cream,
                          }}
                        />
                      )}

                      <h6 className="fw-bold">Customer and device details</h6>
                      <div className="small mb-2">
                        <strong>Customer:</strong>{" "}
                        {selected.customerId?.name ||
                          selected.customerId?.username ||
                          "Not available"}
                      </div>
                      <div className="small mb-2">
                        <strong>Email:</strong>{" "}
                        {selected.customerId?.email || "Not available"}
                      </div>
                      <div className="small mb-2">
                        <strong>Category:</strong> {selected.category}
                      </div>
                      <div className="small mb-2">
                        <strong>Working status:</strong> {selected.workingStatus}
                      </div>
                      <div className="small mb-2">
                        <strong>Condition:</strong> {selected.condition}
                      </div>
                      <div className="small mb-2">
                        <strong>Description:</strong>{" "}
                        {selected.description || "Not provided"}
                      </div>
                      <div className="small mb-2">
                        <strong>Collection address:</strong> {selected.address}
                      </div>
                      {(selected.latitude !== null && selected.latitude !== undefined &&
                        selected.longitude !== null && selected.longitude !== undefined) && (
                        <a
                          className="btn btn-sm btn-outline-secondary"
                          href={`https://www.google.com/maps?q=${selected.latitude},${selected.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <i className="bi bi-geo-alt me-1" />
                          View customer location
                        </a>
                      )}
                    </div>

                    <div className="col-lg-7">
                      <section className="border rounded-3 p-3 mb-3">
                        <h6 className="fw-bold">1. Collection and handover</h6>

                        <div className="small mb-2">
                          <strong>Collection status:</strong>{" "}
                          {selected.collection?.status || "Not Scheduled"}
                        </div>

                        {selected.collection?.status !== "Collected" && (
                          <>
                            <label className="form-label small">
                              Collection date and time
                            </label>
                            <input
                              type="datetime-local"
                              className="form-control mb-2"
                              value={collectionDate}
                              onChange={(e) => setCollectionDate(e.target.value)}
                            />

                            <textarea
                              className="form-control mb-2"
                              rows="2"
                              placeholder="Collection instructions"
                              value={collectionNotes}
                              onChange={(e) => setCollectionNotes(e.target.value)}
                            />

                            <div className="d-flex flex-wrap gap-2">
                              <button
                                className="btn btn-sm text-white"
                                style={{ background: C.olive }}
                                disabled={busy || !collectionDate}
                                onClick={scheduleCollection}
                              >
                                Schedule collection
                              </button>

                              {selected.collection?.status === "Scheduled" && (
                                <button
                                  className="btn btn-sm btn-outline-success"
                                  disabled={busy}
                                  onClick={confirmCollected}
                                >
                                  Confirm handover
                                </button>
                              )}
                            </div>
                          </>
                        )}

                        {selected.collection?.status === "Collected" && (
                          <p className="small text-success mb-0">
                            Collected on {dateText(selected.collection.collectedAt)}
                          </p>
                        )}
                      </section>

                      <section className="border rounded-3 p-3 mb-3">
                        <h6 className="fw-bold">
                          2. Physical inspection
                        </h6>
                        <p className="small text-secondary">
                          Record your actual inspection findings. Do not rely
                          only on the uploaded photograph.
                        </p>

                        {selected.collection?.status !== "Collected" && (
                          <div className="alert alert-warning small">
                            Confirm device collection before saving the inspection.
                          </div>
                        )}

                        <div className="row g-2 mb-2">
                          <div className="col-md-6">
                            <input
                              className="form-control"
                              placeholder="Actual condition"
                              value={inspectionCondition}
                              onChange={(e) => setInspectionCondition(e.target.value)}
                            />
                          </div>
                          <div className="col-md-6">
                            <select
                              className="form-select"
                              value={inspectionWorkingStatus}
                              onChange={(e) => setInspectionWorkingStatus(e.target.value)}
                            >
                              <option>Unknown</option>
                              <option>Fully working</option>
                              <option>Partially working</option>
                              <option>Not working</option>
                            </select>
                          </div>
                          <div className="col-12">
                            <input
                              className="form-control"
                              placeholder="Faults and damages"
                              value={inspectionFaults}
                              onChange={(e) => setInspectionFaults(e.target.value)}
                            />
                          </div>
                          <div className="col-md-6">
                            <input
                              className="form-control"
                              placeholder="Reusable components (comma separated)"
                              value={reusableComponents}
                              onChange={(e) => setReusableComponents(e.target.value)}
                            />
                          </div>
                          <div className="col-md-6">
                            <input
                              className="form-control"
                              placeholder="Damaged components (comma separated)"
                              value={damagedComponents}
                              onChange={(e) => setDamagedComponents(e.target.value)}
                            />
                          </div>
                          <div className="col-md-6">
                            <input
                              className="form-control"
                              placeholder="Components suitable for resale"
                              value={resaleComponents}
                              onChange={(e) => setResaleComponents(e.target.value)}
                            />
                          </div>
                          <div className="col-md-6">
                            <input
                              type="number"
                              min="0"
                              className="form-control"
                              placeholder="Estimated reusable value (₹)"
                              value={estimatedReusableValue}
                              onChange={(e) => setEstimatedReusableValue(e.target.value)}
                            />
                          </div>
                          <div className="col-12">
                            <input
                              type="number"
                              min="0"
                              className="form-control"
                              placeholder="Final offer amount (₹)"
                              value={finalOfferAmount}
                              onChange={(e) => setFinalOfferAmount(e.target.value)}
                            />
                          </div>
                        </div>

                        <textarea
                          className="form-control mb-2"
                          rows="4"
                          placeholder="Describe physical condition, tested functions, damaged parts and recoverable components..."
                          value={inspectionReport}
                          onChange={(e) => setInspectionReport(e.target.value)}
                        />

                        <button
                          className="btn btn-sm text-white"
                          style={{ background: C.olive }}
                          disabled={
                            busy ||
                            selected.collection?.status !== "Collected" ||
                            !inspectionReport.trim()
                          }
                          onClick={saveInspection}
                        >
                          Save inspection
                        </button>

                        {selected.inspection?.inspected && (
                          <p className="small text-success mt-2 mb-0">
                            <i className="bi bi-check-circle me-1" />
                            Inspection saved on {dateText(selected.inspection.inspectedAt)}
                          </p>
                        )}
                      </section>

                      <section className="border rounded-3 p-3 mb-3">
                        <h6 className="fw-bold">
                          3. Submit customer offer
                        </h6>

                        {!selected.inspection?.inspected ? (
                          <div className="alert alert-warning small mb-0">
                            Save the physical inspection before submitting an offer.
                          </div>
                        ) : (
                          <>
                            {selected.requestType === "whole-device-resale" ? (
                              <div className="mb-3">
                                <label className="form-label small fw-semibold">
                                  Whole-device offer (₹)
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  className="form-control"
                                  value={wholeAmount}
                                  onChange={(e) => setWholeAmount(e.target.value)}
                                  placeholder="Enter offer amount"
                                />
                              </div>
                            ) : (
                              <>
                                {components.map((component, index) => (
                                  <div
                                    className="rounded-3 p-3 mb-2"
                                    style={{ background: C.cream }}
                                    key={index}
                                  >
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                      <strong className="small">
                                        Component {index + 1}
                                      </strong>
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-outline-danger"
                                        onClick={() => removeComponent(index)}
                                        disabled={components.length === 1}
                                      >
                                        Remove
                                      </button>
                                    </div>

                                    <input
                                      className="form-control form-control-sm mb-2"
                                      placeholder="Component name (e.g. RAM)"
                                      value={component.componentName}
                                      onChange={(e) =>
                                        updateComponent(index, "componentName", e.target.value)
                                      }
                                    />
                                    <div className="row g-2">
                                      <div className="col-md-6">
                                        <input
                                          className="form-control form-control-sm"
                                          placeholder="Condition"
                                          value={component.condition}
                                          onChange={(e) =>
                                            updateComponent(index, "condition", e.target.value)
                                          }
                                        />
                                      </div>
                                      <div className="col-md-6">
                                        <input
                                          className="form-control form-control-sm"
                                          placeholder="Functionality"
                                          value={component.functionality}
                                          onChange={(e) =>
                                            updateComponent(index, "functionality", e.target.value)
                                          }
                                        />
                                      </div>
                                      <div className="col-12">
                                        <input
                                          type="number"
                                          min="1"
                                          className="form-control form-control-sm"
                                          placeholder="Offer amount (₹)"
                                          value={component.offeredAmount}
                                          onChange={(e) =>
                                            updateComponent(index, "offeredAmount", e.target.value)
                                          }
                                        />
                                      </div>
                                    </div>
                                  </div>
                                ))}

                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-secondary mb-3"
                                  onClick={addComponent}
                                >
                                  <i className="bi bi-plus-circle me-1" />
                                  Add component
                                </button>
                              </>
                            )}

                            <label className="form-label small fw-semibold">
                              Offer notes
                            </label>
                            <textarea
                              className="form-control mb-3"
                              rows="2"
                              value={offerNotes}
                              onChange={(e) => setOfferNotes(e.target.value)}
                              placeholder="Additional terms or comments..."
                            />

                            <button
                              className="btn text-white"
                              style={{ background: C.burgundy }}
                              disabled={busy}
                              onClick={saveOffer}
                            >
                              Submit offer to customer
                            </button>
                          </>
                        )}
                      </section>

                      {selected.offerStatus === "Accepted" && (
                        <section className="border rounded-3 p-3 mb-3">
                          <h6 className="fw-bold">4. Customer payout</h6>

                          {selected.collection?.status !== "Collected" ? (
                            <p className="small text-secondary mb-0">
                              Payout can be initiated after device handover.
                            </p>
                          ) : selected.payment?.status === "Paid" ? (
                            <div className="alert alert-success mb-0">
                              Payout confirmed: {money(selected.payment.amount)}
                              <div className="small">Method: {selected.payment.method}</div>
                              <div className="small">
                                Reference: {selected.payment.reference || "Not provided"}
                              </div>
                              {selected.payment.screenshot && (
                                <a
                                  className="btn btn-sm btn-outline-success mt-2"
                                  href={getImageUrl(selected.payment.screenshot)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  View payment screenshot
                                </a>
                              )}
                            </div>
                          ) : selected.payment?.status === "Processing" ? (
                            <div className="alert alert-warning mb-0">
                              <div>Payout proof submitted.</div>
                              {selected.payment.reference && (
                                <div className="small mt-1">
                                  Reference: {selected.payment.reference}
                                </div>
                              )}
                              {selected.payment.screenshot && (
                                <a
                                  className="btn btn-sm btn-outline-secondary mt-2"
                                  href={getImageUrl(selected.payment.screenshot)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  View payment screenshot
                                </a>
                              )}
                              <div className="small mt-2">
                                Waiting for the customer to confirm receipt.
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="mb-2">
                                <strong>Agreed amount: </strong>
                                {money(selected.payment?.amount)}
                              </p>

                              <label className="form-label small">Payout method</label>
                              <select
                                className="form-select mb-2"
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                              >
                                <option>Bank Transfer</option>
                                <option>UPI</option>
                                <option>Cash</option>
                                <option>Other</option>
                              </select>

                              <label className="form-label small">
                                Transaction or payout reference *
                              </label>
                              <input
                                className="form-control mb-2"
                                value={paymentReference}
                                onChange={(e) => setPaymentReference(e.target.value)}
                                placeholder="Enter transaction ID or reference"
                              />

                              <label className="form-label small">
                                Payment screenshot *
                              </label>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="form-control mb-3"
                                onChange={(e) =>
                                  setPaymentScreenshot(e.target.files?.[0] || null)
                                }
                              />

                              <button
                                className="btn btn-success"
                                disabled={busy}
                                onClick={recordPayment}
                              >
                                Submit payment proof
                              </button>
                            </>
                          )}
                        </section>
                      )}

                      {selected.offerStatus === "Rejected" && (
                        <section className="border rounded-3 p-3 mb-3">
                          <h6 className="fw-bold">4. Return to customer</h6>
                          <p className="small mb-2">
                            <strong>Return status:</strong>{" "}
                            {selected.returnHandover?.status || "Not Scheduled"}
                          </p>

                          {selected.returnHandover?.status === "Returned" ? (
                            <div className="alert alert-success mb-0">
                              Device returned on {dateText(selected.returnHandover.confirmedAt)}
                            </div>
                          ) : (
                            <>
                              <label className="form-label small">Return date and time</label>
                              <input
                                type="datetime-local"
                                className="form-control mb-2"
                                value={returnDate}
                                onChange={(e) => setReturnDate(e.target.value)}
                              />
                              <textarea
                                className="form-control mb-2"
                                rows="2"
                                placeholder="Return instructions"
                                value={returnNotes}
                                onChange={(e) => setReturnNotes(e.target.value)}
                              />
                              <div className="d-flex flex-wrap gap-2">
                                <button
                                  className="btn btn-sm text-white"
                                  style={{ background: C.olive }}
                                  disabled={busy || !returnDate}
                                  onClick={scheduleReturn}
                                >
                                  Schedule return
                                </button>
                                {selected.returnHandover?.status === "Scheduled" && (
                                  <button
                                    className="btn btn-sm btn-outline-success"
                                    disabled={busy}
                                    onClick={confirmReturn}
                                  >
                                    Confirm returned
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </section>
                      )}

                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    className="btn btn-outline-secondary"
                    onClick={() => setSelected(null)}
                  >
                    Close
                  </button>
                  <button
                    className="btn text-white"
                    style={{ background: C.olive }}
                    onClick={refreshSelected}
                    disabled={busy}
                  >
                    Refresh details
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
