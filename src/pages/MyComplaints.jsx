import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useLocation } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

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

const initialForm = {
  category: "Service Issue",
  relatedType: "General",
  relatedRequestNumber: "",
  subject: "",
  description: "",
};

function StatusBadge({ status }) {
  const styles = {
    Open: { background: "#FCE8E6", color: "#A33A32" },
    "In Progress": { background: "#FFF1D6", color: "#8A5A00" },
    Resolved: { background: "#E3F1E4", color: "#276738" },
    Rejected: { background: "#F1E3E5", color: C.burgundy },
  };

  return (
    <span
      className="badge rounded-pill px-3 py-2"
      style={styles[status] || { background: C.sage, color: C.dark }}
    >
      {status}
    </span>
  );
}

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MyComplaints() {
  const location = useLocation();
  const [form, setForm] = useState(initialForm);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = sessionStorage.getItem("token");

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true);

      const response = await axios.get(
        `${API_URL}/api/complaints/my`,
        {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem("token")}`,
          },
        }
      );

      setComplaints(response.data.complaints || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your complaints."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  useEffect(() => {
    if (location.hash !== "#complaint-history") return;

    window.setTimeout(() => {
      document
        .getElementById("complaint-history")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 350);
  }, [location.hash]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "relatedType" && value === "General"
        ? { relatedRequestNumber: "" }
        : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.subject.trim() || !form.description.trim()) {
      setError("Please enter a subject and describe your issue.");
      return;
    }

    if (
      form.relatedType !== "General" &&
      !form.relatedRequestNumber.trim()
    ) {
      setError("Please enter your related request number.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await axios.post(
        `${API_URL}/api/complaints`,
        {
          ...form,
          subject: form.subject.trim(),
          description: form.description.trim(),
          relatedRequestNumber: form.relatedRequestNumber.trim(),
        },
        authConfig
      );

      setSuccess(
        `${response.data.message} Complaint number: ${response.data.complaint.complaintNumber}`
      );

      setForm(initialForm);
      await fetchComplaints();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to submit your complaint."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "80vh",
        background: C.cream,
        padding: "45px 0 65px",
      }}
    >
      <div className="container">
        <div className="mb-4">
          <p
            className="text-uppercase fw-semibold small mb-2"
            style={{ color: C.olive, letterSpacing: "2px" }}
          >
            ReViveX Support
          </p>

          <h2 className="fw-bold mb-2" style={{ color: C.dark }}>
            Complaints & Support
          </h2>

          <p style={{ color: C.muted }}>
            Report an issue and track the progress of your complaints.
          </p>
        </div>

        <div className="row g-4">
          {/* SUBMISSION FORM */}
          <div className="col-lg-5">
            <div
              className="card border-0 rounded-4 shadow-sm"
              style={{ background: C.white }}
            >
              <div className="card-body p-4 p-md-4">
                <h5 className="fw-bold mb-1" style={{ color: C.dark }}>
                  Submit a Complaint
                </h5>

                <p className="small mb-4" style={{ color: C.muted }}>
                  Provide the details so our admin team can review your issue.
                </p>

                {error && (
                  <div className="alert alert-danger small">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="alert alert-success small">
                    {success}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold small">
                      Complaint Category
                    </label>

                    <select
                      className="form-select"
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                    >
                      <option>Service Issue</option>
                      <option>Payment Issue</option>
                      <option>Provider Behaviour</option>
                      <option>Platform Issue</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold small">
                      Related To
                    </label>

                    <select
                      className="form-select"
                      name="relatedType"
                      value={form.relatedType}
                      onChange={handleChange}
                    >
                      <option value="General">General Complaint</option>
                      <option value="Repair">Repair Request</option>
                      <option value="Resale">Resale Request</option>
                    </select>
                  </div>

                  {form.relatedType !== "General" && (
                    <div className="mb-3">
                      <label className="form-label fw-semibold small">
                        {form.relatedType} Request Number
                      </label>

                      <input
                        type="text"
                        className="form-control"
                        name="relatedRequestNumber"
                        value={form.relatedRequestNumber}
                        onChange={handleChange}
                        placeholder="Enter your request number"
                        required
                      />

                      <small style={{ color: C.muted }}>
                        Enter the request number shown in your request history.
                      </small>
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label fw-semibold small">
                      Subject
                    </label>

                    <input
                      type="text"
                      className="form-control"
                      name="subject"
                      value={form.subject}
                      onChange={handleChange}
                      placeholder="Briefly describe the issue"
                      maxLength={120}
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-semibold small">
                      Description
                    </label>

                    <textarea
                      className="form-control"
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      rows="5"
                      maxLength={2000}
                      placeholder="Explain your issue in detail..."
                      required
                    />

                    <div className="text-end small mt-1" style={{ color: C.muted }}>
                      {form.description.length}/2000
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn w-100 rounded-pill py-2 text-white fw-semibold"
                    style={{ background: C.olive }}
                  >
                    {submitting ? "Submitting..." : "Submit Complaint"}
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* COMPLAINT HISTORY */}
          <div id="complaint-history" className="col-lg-7">
            <div
              className="card border-0 rounded-4 shadow-sm"
              style={{ background: C.white }}
            >
              <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
                  <div>
                    <h5 className="fw-bold mb-1" style={{ color: C.dark }}>
                      My Complaints
                    </h5>
                    <p className="small mb-0" style={{ color: C.muted }}>
                      View complaint status and admin responses.
                    </p>
                  </div>

                  <span
                    className="rounded-pill px-3 py-2 small fw-semibold"
                    style={{ background: C.sage, color: C.dark }}
                  >
                    {complaints.length} Total
                  </span>
                </div>

                {loading ? (
                  <div className="text-center py-5">
                    <div
                      className="spinner-border"
                      style={{ color: C.olive }}
                    />
                    <p className="small mt-3" style={{ color: C.muted }}>
                      Loading complaints...
                    </p>
                  </div>
                ) : complaints.length === 0 ? (
                  <div className="text-center py-5">
                    <i
                      className="bi bi-chat-square-text"
                      style={{ fontSize: "2.5rem", color: C.olive }}
                    />

                    <h6 className="fw-bold mt-3" style={{ color: C.dark }}>
                      No complaints yet
                    </h6>

                    <p className="small" style={{ color: C.muted }}>
                      Your submitted complaints will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {complaints.map((complaint) => (
                      <div
                        key={complaint._id}
                        className="rounded-3 p-3"
                        style={{
                          border: `1px solid ${C.border}`,
                          background: C.white,
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                          <div>
                            <h6
                              className="fw-bold mb-1"
                              style={{ color: C.dark }}
                            >
                              {complaint.subject}
                            </h6>

                            <small style={{ color: C.muted }}>
                              {complaint.complaintNumber}
                            </small>
                          </div>

                          <StatusBadge status={complaint.status} />
                        </div>

                        <div className="small mb-2" style={{ color: C.muted }}>
                          {complaint.category} · {formatDate(complaint.createdAt)}
                        </div>

                        <p
                          className="small mb-2"
                          style={{ color: C.dark, whiteSpace: "pre-wrap" }}
                        >
                          {complaint.description}
                        </p>

                        {complaint.relatedType !== "General" && (
                          <p className="small mb-2" style={{ color: C.muted }}>
                            Related {complaint.relatedType} request:{" "}
                            <strong>{complaint.relatedRequestNumber}</strong>
                          </p>
                        )}

                        {complaint.adminResponse && (
                          <div
                            className="rounded-3 p-3 mt-3"
                            style={{ background: C.sage }}
                          >
                            <div
                              className="small fw-bold mb-1"
                              style={{ color: C.olive }}
                            >
                              <i className="bi bi-reply-fill me-1" />
                              Admin Response
                            </div>

                            <p
                              className="small mb-0"
                              style={{ color: C.dark, whiteSpace: "pre-wrap" }}
                            >
                              {complaint.adminResponse}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}