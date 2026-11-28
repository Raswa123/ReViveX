
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function ProviderRegister() {
  const navigate = useNavigate();

  const token = sessionStorage.getItem("token");
  const user = JSON.parse(sessionStorage.getItem("user") || "null");

  const [formData, setFormData] = useState({
    businessName: "",
    description: "",
    phone: "",
    businessAddress: "",
    city: "",
    serviceCapabilities: [],
    experience: 0,
  });

  const [businessCertificate, setBusinessCertificate] = useState(null);
  const [identityProof, setIdentityProof] = useState(null);
  const [workshopImages, setWorkshopImages] = useState([]);
  const [loading, setLoading] = useState(false);

  if (
    !token ||
    !user ||
    !["repairer", "facility"].includes(user.role)
  ) {
    return (
      <div className="container py-5 text-center">
        <div
          className="card border-0 shadow-sm rounded-4 p-4 mx-auto"
          style={{ maxWidth: "500px" }}
        >
          <h4 className="fw-bold">Access Restricted</h4>
          <p className="text-secondary">
            Please log in with a repairer or agency account
            to register your business.
          </p>
          <button
            className="btn text-white"
            style={{ backgroundColor: "#737942" }}
            onClick={() => navigate("/login")}
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000";

  const services =
    user.role === "repairer"
      ? [
          { value: "repair", label: "Repair Services" },
          { value: "refurbishment", label: "Refurbishment" },
        ]
      : [
          {
            value: "whole-device-resale",
            label: "Whole Device Resale",
          },
          { value: "parts-recovery", label: "Parts Recovery" },
          {
            value: "responsible-recycling",
            label: "Responsible Recycling",
          },
        ];

  const updateField = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const toggleService = (service, checked) => {
    setFormData((previous) => ({
      ...previous,
      serviceCapabilities: checked
        ? [...previous.serviceCapabilities, service]
        : previous.serviceCapabilities.filter(
            (item) => item !== service
          ),
    }));
  };

  const handleWorkshopImages = (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    if (selectedFiles.length > 5) {
      alert("You can upload a maximum of 5 workshop photos.");
      event.target.value = "";
      return;
    }

    const validFiles = selectedFiles.every(
      (file) =>
        ["image/jpeg", "image/png", "image/webp"].includes(
          file.type
        ) && file.size <= 5 * 1024 * 1024
    );

    if (!validFiles) {
      alert("Select JPG, PNG or WEBP photos under 5 MB each.");
      event.target.value = "";
      return;
    }

    setWorkshopImages(selectedFiles);
  };

  const validateDocument = (file) => {
    if (!file) return true;

    const validType = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ].includes(file.type);

    if (!validType || file.size > 5 * 1024 * 1024) {
      alert("Documents must be PDF or image files under 5 MB.");
      return false;
    }

    return true;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (formData.serviceCapabilities.length === 0) {
      alert("Please select at least one service.");
      return;
    }

    if (workshopImages.length === 0) {
      alert("Please upload at least one workshop/facility photo.");
      return;
    }

    if (
      !validateDocument(businessCertificate) ||
      !validateDocument(identityProof)
    ) {
      return;
    }

    const data = new FormData();

    Object.entries(formData).forEach(([key, value]) => {
      data.append(
        key,
        Array.isArray(value) ? JSON.stringify(value) : value
      );
    });

    if (businessCertificate) {
      data.append("businessCertificate", businessCertificate);
    }

    if (identityProof) {
      data.append("identityProof", identityProof);
    }

    workshopImages.forEach((image) => {
      data.append("workshopImages", image);
    });

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_URL}/api/providers/register`,
        data,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(response.data.message || "Provider application submitted.");
      navigate("/");
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Provider registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="container py-5"
      style={{ backgroundColor: "#F6F0E3" }}
    >
      <h2 className="fw-bold" style={{ color: "#343525" }}>
        Provider Registration
      </h2>

      <p className="text-secondary">
        Complete your business profile and upload verification
        documents to join ReViveX.
      </p>

      <div
        className="alert mt-3"
        style={{
          backgroundColor: "#F6F0E3",
          border: "1px solid #737942",
        }}
      >
        <strong>Account Type: </strong>
        {user.role === "repairer"
          ? "Repair Service Provider"
          : "Agency"}
        <br />
        <small className="text-secondary">
          Registered email: {user.email}
        </small>
      </div>

      <div className="card shadow-sm border-0 rounded-4 p-4 mt-4">
        <form onSubmit={handleSubmit}>
          <h5 className="fw-bold mb-3">Business Information</h5>

          <div className="mb-3">
            <label className="form-label">Business Name</label>
            <input
              type="text"
              className="form-control"
              value={formData.businessName}
              onChange={(e) =>
                updateField("businessName", e.target.value)
              }
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Business Description</label>
            <textarea
              className="form-control"
              rows="3"
              value={formData.description}
              onChange={(e) =>
                updateField("description", e.target.value)
              }
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Phone Number</label>
            <input
              type="tel"
              className="form-control"
              value={formData.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Business Address</label>
            <textarea
              className="form-control"
              rows="2"
              value={formData.businessAddress}
              onChange={(e) =>
                updateField("businessAddress", e.target.value)
              }
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">City</label>
            <input
              type="text"
              className="form-control"
              value={formData.city}
              onChange={(e) => updateField("city", e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Years of Experience</label>
            <input
              type="number"
              min="0"
              className="form-control"
              value={formData.experience}
              onChange={(e) =>
                updateField("experience", Number(e.target.value))
              }
            />
          </div>

          <div className="mb-4">
            <label className="form-label fw-semibold">
              Services Offered
            </label>

            {services.map((service) => (
              <div
                className="form-check mb-2"
                key={service.value}
              >
                <input
                  className="form-check-input"
                  type="checkbox"
                  id={service.value}
                  checked={formData.serviceCapabilities.includes(
                    service.value
                  )}
                  onChange={(e) =>
                    toggleService(service.value, e.target.checked)
                  }
                />
                <label
                  className="form-check-label"
                  htmlFor={service.value}
                >
                  {service.label}
                </label>
              </div>
            ))}
          </div>

          <hr />

          <h5 className="fw-bold mb-2">
            Verification Documents
          </h5>
          <p className="text-secondary small">
            Upload genuine documents for admin verification.
            All files must be under 5 MB.
          </p>

          <div className="mb-3">
            <label className="form-label fw-semibold">
              Business Registration Certificate{" "}
              <span className="text-secondary">(Optional)</span>
            </label>
            <input
              type="file"
              className="form-control"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) =>
                setBusinessCertificate(e.target.files?.[0] || null)
              }
            />
            {businessCertificate && (
              <small className="text-success">
                Selected: {businessCertificate.name}
              </small>
            )}
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold">
              Identity Proof{" "}
              <span className="text-secondary">(Optional)</span>
            </label>
            <input
              type="file"
              className="form-control"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) =>
                setIdentityProof(e.target.files?.[0] || null)
              }
            />
            {identityProof && (
              <small className="text-success">
                Selected: {identityProof.name}
              </small>
            )}
          </div>

          <div className="mb-4">
            <label className="form-label fw-semibold">
              Workshop / Facility Photos{" "}
              <span className="text-danger">* Required</span>
            </label>
            <input
              type="file"
              className="form-control"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleWorkshopImages}
              required
            />
            <small className="text-secondary">
              Upload 1–5 JPG, PNG or WEBP photos. Maximum 5 MB each.
            </small>

            {workshopImages.length > 0 && (
              <div className="mt-2">
                {workshopImages.map((file, index) => (
                  <div className="small text-success" key={`${file.name}-${index}`}>
                    <i className="bi bi-check-circle me-1" />
                    {file.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="d-grid mt-4">
            <button
              type="submit"
              className="btn btn-lg text-white"
              style={{ backgroundColor: "#737942" }}
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit Business Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
