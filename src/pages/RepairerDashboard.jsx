
import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { getRepairRequests } from "../services/repairService";
import RepairRequestWorkflow from "../components/RepairRequestWorkflow";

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

const navItems = [
  { label: "Overview", icon: "bi-grid-1x2" },
  { label: "Repair Requests", icon: "bi-tools" },
  { label: "My Services", icon: "bi-wrench-adjustable" },
  { label: "Earnings", icon: "bi-wallet2" },
  { label: "Workshop Profile", icon: "bi-shop" },
  { label: "Submit for Verification", icon: "bi-shield-check" },
];

const capabilityOptions = [
  {
    value: "repair",
    label: "Repair services",
    description: "Diagnosing and repairing electronic devices",
  },
  {
    value: "refurbishment",
    label: "Refurbishment",
    description: "Restoring and improving used electronic devices",
  },
];

function Badge({ status }) {
  const colors = {
    New: ["#F5E8C9", "#805D18"],
    "Collection Scheduled": ["#E4E5F1", "#555783"],
    Collected: ["#E0E8DF", "#42664B"],
    "Inspection Completed": ["#E4E5F1", "#555783"],
    Quoted: ["#E4E5F1", "#555783"],
    "Offer Accepted": ["#E1E9D9", "#49643E"],
    "Offer Rejected": ["#F0DCDD", C.burgundy],
    "Return Scheduled": ["#F0DCDD", C.burgundy],
    "In Progress": ["#E0E8DF", "#42664B"],
    "Delivery Scheduled": ["#E4E5F1", "#555783"],
    Delivered: ["#E1E9D9", "#49643E"],
    "Awaiting Payment": ["#F5E8C9", "#805D18"],
    Paid: ["#E1E9D9", "#49643E"],
    Completed: ["#E1E9D9", "#49643E"],
    Returned: ["#F0DCDD", C.burgundy],
    Rejected: ["#F0DCDD", C.burgundy],
  };

  const [background, color] = colors[status] || [C.sage, C.dark];

  return (
    <span
      className="badge rounded-pill px-3 py-2 fw-medium"
      style={{ backgroundColor: background, color, whiteSpace: "nowrap" }}
    >
      {status}
    </span>
  );
}

function mapApiRequest(item) {
  return {
    id: item.requestNumber || item._id,
    mongoId: item._id,
    device: item.deviceName || "Unknown device",
    issue: item.issue || "No issue description",
    customer: item.customerName || "Customer",
    address: item.address || "Address not provided",
    phone: item.customerPhone || item.phone || "",
    image:
      item.imageUrl ||
      item.image ||
      item.deviceImage ||
      item.photo ||
      item.uploadedImage ||
      "",
    distance:
      typeof item.distance === "number" && item.distance > 0
        ? `${item.distance} km`
        : item.address || "—",
    date: item.createdAt
      ? new Date(item.createdAt).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "—",
    price: item.quote?.amount ?? "",
    quoteNote: item.quote?.notes || "",
    status:
      item.payment?.status === "Paid"
        ? "Paid"
        : item.status === "Declined"
          ? "Rejected"
          : item.status || "New",
    raw: item,
  };
}

export default function RepairerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [page, setPage] = useState("Overview");

  // Repair requests
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  // Dashboard UI
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [available, setAvailable] = useState(true);

  // Request workflow modal
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Workshop services
  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [servicesSaving, setServicesSaving] = useState(false);

  // MongoDB workshop profile
  const [profile, setProfile] = useState({
    name: "",
    owner: "",
    address: "",
    city: "",
    phone: "",
    description: "",
    experience: 0,
    serviceCapabilities: [],
  });

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);

  function showNotice(message, type = "success") {
    setNotice(message);
    setNoticeType(type);
  }

  // --------------------------------------------------
  // LOAD REPAIR REQUESTS
  // --------------------------------------------------

  async function loadRequests() {
    try {
      setLoading(true);

      const data = await getRepairRequests();
      setRequests(data.map(mapApiRequest));

      return true;
    } catch (error) {
      console.error("Failed to load repair requests:", error);

      showNotice(
        error.response?.data?.message ||
          "Could not load repair requests. Check whether the backend is running.",
        "error"
      );

      return false;
    } finally {
      setLoading(false);
    }
  }

  async function refreshSelectedRequest() {
    const data = await getRepairRequests();
    const mapped = data.map(mapApiRequest);

    setRequests(mapped);

    setSelectedRequest((current) => {
      if (!current) return null;

      return (
        mapped.find((item) => item.mongoId === current.mongoId) || null
      );
    });
  }

  // --------------------------------------------------
  // LOAD WORKSHOP PROFILE
  // --------------------------------------------------

  async function loadProviderProfile() {
    try {
      setProfileLoading(true);

      const token = sessionStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/api/providers/my-profile`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to load workshop profile."
        );
      }

      const provider = result.data;

      setProfile({
        name: provider.businessName || "",
        owner: provider.userId?.name || "",
        address: provider.businessAddress || "",
        city: provider.city || "",
        phone: provider.phone || "",
        description: provider.description || "",
        experience: provider.experience ?? 0,
        serviceCapabilities: provider.serviceCapabilities || [],
      });
    } catch (error) {
      console.error("Profile loading error:", error);

      showNotice(
        error.message || "Unable to load workshop profile.",
        "error"
      );
    } finally {
      setProfileLoading(false);
    }
  }

  // --------------------------------------------------
  // LOAD WORKSHOP SERVICES
  // --------------------------------------------------

  async function loadWorkshopServices() {
    try {
      setServicesLoading(true);

      const token = sessionStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/api/providers/my-profile`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to load workshop services."
        );
      }

      setServices(
        result.data.services?.length
          ? result.data.services
          : [
              { name: "Laptop & Computer Repair", enabled: true },
              { name: "Mobile Screen Repair", enabled: true },
              { name: "Battery Replacement", enabled: true },
              { name: "Audio Device Repair", enabled: false },
            ]
      );
    } catch (error) {
      console.error("Services loading error:", error);
      showNotice(error.message, "error");
    } finally {
      setServicesLoading(false);
    }
  }

  // --------------------------------------------------
  // SAVE WORKSHOP SERVICES
  // --------------------------------------------------

  async function saveWorkshopServices(updatedServices) {
    try {
      setServicesSaving(true);

      const token = sessionStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/api/providers/my-services`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            services: updatedServices,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to save workshop services."
        );
      }

      setServices(result.data);
      showNotice("Workshop services updated successfully!");
    } catch (error) {
      console.error("Services saving error:", error);
      showNotice(error.message, "error");
    } finally {
      setServicesSaving(false);
    }
  }

  // --------------------------------------------------
  // SAVE WORKSHOP PROFILE
  // --------------------------------------------------

  async function saveProviderProfile(event) {
    event.preventDefault();

    if (profile.serviceCapabilities.length === 0) {
      showNotice("Select at least one workshop service.", "error");
      return;
    }

    try {
      setProfileSaving(true);

      const token = sessionStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/api/providers/my-profile`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            businessName: profile.name,
            description: profile.description,
            phone: profile.phone,
            businessAddress: profile.address,
            city: profile.city,
            experience: Number(profile.experience),
            serviceCapabilities: profile.serviceCapabilities,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to update workshop profile."
        );
      }

      await loadProviderProfile();
      showNotice("Workshop profile updated successfully!");
    } catch (error) {
      console.error("Profile update error:", error);

      showNotice(
        error.message || "Unable to save workshop profile.",
        "error"
      );
    } finally {
      setProfileSaving(false);
    }
  }

  // --------------------------------------------------
  // INITIAL DATA LOADING
  // --------------------------------------------------

  useEffect(() => {
    loadRequests();
    loadProviderProfile();
    loadWorkshopServices();
  }, []);

  useEffect(() => {
    if (location.hash === "#repair-requests") {
      setPage("Repair Requests");
      setFilter("All");

      window.setTimeout(() => {
        document
          .getElementById("repair-requests")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });

        const requestNumber = new URLSearchParams(location.search).get("request");
        if (requestNumber) {
          document
            .getElementById(`repair-request-row-${requestNumber}`)
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 350);
    }
  }, [location.hash, location.search]);

  // --------------------------------------------------
  // DASHBOARD COUNTS
  // --------------------------------------------------

  const counts = {
    New: requests.filter((r) => r.status === "New").length,
    Quoted: requests.filter((r) => r.status === "Quoted").length,
    "In Progress": requests.filter((r) => r.status === "In Progress").length,
    Completed: requests.filter((r) => r.status === "Completed").length,
  };

  // --------------------------------------------------
  // SEARCH AND FILTER
  // --------------------------------------------------

  const filtered = requests.filter((request) => {
    const matchSearch = [
      request.id,
      request.device,
      request.issue,
      request.customer,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchSearch && (filter === "All" || request.status === filter);
  });

  // --------------------------------------------------
  // PAGE NAVIGATION
  // --------------------------------------------------

  function selectPage(nextPage) {
    if (nextPage === "Submit for Verification") {
      setMobileMenu(false);
      setNotice("");
      navigate("/provider-register");
      return;
    }

    setPage(nextPage);
    setSearch("");
    setFilter("All");
    setMobileMenu(false);
    setNotice("");
  }

  // --------------------------------------------------
  // PROFILE FIELD HANDLER
  // --------------------------------------------------

  function updateProfile(field, value) {
    setProfile((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function toggleCapability(value) {
    setProfile((current) => {
      const exists = current.serviceCapabilities.includes(value);

      return {
        ...current,
        serviceCapabilities: exists
          ? current.serviceCapabilities.filter((item) => item !== value)
          : [...current.serviceCapabilities, value],
      };
    });
  }

  // --------------------------------------------------
  // IMAGE URL HELPER
  // --------------------------------------------------

  function getRequestImage(imagePath) {
    if (!imagePath) return "";

    if (
      imagePath.startsWith("http://") ||
      imagePath.startsWith("https://")
    ) {
      return imagePath;
    }

    return `${API_BASE_URL}/${imagePath.replace(/^\/+/, "")}`;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: C.cream,
        color: C.dark,
      }}
    >
      <style>{`
        @media (min-width: 992px) {
          .repairer-main {
            margin-left: 260px !important;
          }
        }

        .repairer-panel {
          background: ${C.white};
          border: 1px solid ${C.border};
          border-radius: 22px;
        }

        .repairer-table {
          min-width: 760px;
        }

        .repairer-table th {
          background: #F8F6EE;
          color: ${C.muted};
          text-transform: uppercase;
          font-size: .73rem;
          letter-spacing: .7px;
          white-space: nowrap;
          padding: 15px;
        }

        .repairer-table td {
          padding: 16px 15px;
          vertical-align: middle;
          border-color: ${C.border};
        }

        .repairer-table-wrap {
          overflow-x: auto;
        }

        .repairer-nav:hover {
          background: #FFFFFF20 !important;
        }

        .repairer-field {
          border: 1px solid #DCDACD;
          border-radius: 12px;
          padding: 11px 13px;
        }

        .repairer-field:focus {
          border-color: ${C.olive};
          box-shadow: 0 0 0 3px #73794220;
        }

        .repairer-modal-image {
          width: 100%;
          max-height: 280px;
          object-fit: contain;
          background: #F8F6EE;
          border-radius: 16px;
        }
      `}</style>

      {/* MOBILE OVERLAY */}

      {mobileMenu && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMobileMenu(false)}
          className="d-lg-none position-fixed top-0 start-0 w-100 h-100 border-0"
          style={{
            background: "#00000055",
            zIndex: 1030,
          }}
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`${mobileMenu ? "d-flex" : "d-none"} d-lg-flex flex-column`}
        style={{
          width: 260,
          position: "fixed",
          inset: "0 auto 0 0",
          zIndex: 1040,
          overflowY: "auto",
          padding: 20,
          backgroundColor: C.olive,
          color: C.white,
        }}
      >
        <Link
          to="/"
          className="d-flex align-items-center gap-3 text-decoration-none mb-5 px-2 mt-2"
          style={{ color: C.white }}
        >
          <span
            className="d-flex align-items-center justify-content-center rounded-4"
            style={{
              width: 46,
              height: 46,
              background: C.cream,
              color: C.olive,
              fontSize: 24,
            }}
          >
            <i className="bi bi-flower1" />
          </span>

          <span>
            <span className="d-block fs-4 fw-bold">ReViveX</span>
            <small style={{ color: "#E5E7D4" }}>
              Repairer workspace
            </small>
          </span>
        </Link>

        <p
          className="small fw-bold text-uppercase px-3 mb-3"
          style={{
            color: "#E5E7D4",
            letterSpacing: 1.5,
          }}
        >
          Workshop
        </p>

        <nav className="d-flex flex-column gap-2">
          {navItems.map((item) => (
            <button
              type="button"
              key={item.label}
              onClick={() => selectPage(item.label)}
              className="repairer-nav btn text-start d-flex align-items-center gap-3 rounded-4 px-3 py-3"
              style={{
                background:
                  page === item.label ? C.cream : "transparent",
                color: page === item.label ? C.olive : C.white,
                border: "none",
                fontWeight: page === item.label ? 700 : 500,
              }}
            >
              <i className={`bi ${item.icon} fs-5`} />

              <span className="flex-grow-1">{item.label}</span>

              {item.label === "Repair Requests" && counts.New > 0 && (
                <span
                  className="badge rounded-pill"
                  style={{
                    background:
                      page === item.label ? C.olive : C.cream,
                    color: page === item.label ? C.white : C.olive,
                  }}
                >
                  {counts.New}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-4">
          <div
            className="p-3 mb-3"
            style={{
              borderRadius: "22px 22px 22px 6px",
              background: "#FFFFFF18",
            }}
          >
            <i className="bi bi-leaf fs-3" />

            <p className="fw-semibold mt-3 mb-1">
              Repair more. Waste less.
            </p>

            <p
              className="small mb-0"
              style={{
                color: "#E5E7D4",
                lineHeight: 1.7,
              }}
            >
              Every successful repair gives technology another chance.
            </p>
          </div>

          <Link
            to="/"
            className="text-white text-decoration-none px-3 py-2 d-flex gap-2 align-items-center"
          >
            <i className="bi bi-arrow-left" />
            Back to website
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <div className="repairer-main" style={{ minHeight: "100vh" }}>
        {/* HEADER */}

        <header
          className="d-flex align-items-center justify-content-between gap-3 px-3 px-md-4 py-3"
          style={{
            background: C.white,
            borderBottom: `1px solid ${C.border}`,
            position: "sticky",
            top: 0,
            zIndex: 1020,
          }}
        >
          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              className="btn d-lg-none"
              onClick={() => setMobileMenu(true)}
              aria-label="Open menu"
            >
              <i className="bi bi-list fs-3" />
            </button>

            <div>
              <p className="small mb-1" style={{ color: C.muted }}>
                Workshop / {page}
              </p>

              <h5 className="fw-bold mb-0">{page}</h5>
            </div>
          </div>

          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              className="btn rounded-circle"
              aria-label="Notifications"
              style={{
                background: C.sage,
                color: C.olive,
                width: 42,
                height: 42,
              }}
              onClick={() => {
                selectPage("Repair Requests");
                showNotice(
                  `${counts.New} new repair request(s) need attention.`
                );
              }}
            >
              <i className="bi bi-bell" />
            </button>

            <div
              className="d-flex align-items-center justify-content-center rounded-circle fw-bold"
              style={{
                width: 42,
                height: 42,
                background: C.sage,
                color: C.olive,
              }}
            >
              {profile.owner
                ? profile.owner.charAt(0).toUpperCase()
                : "R"}
            </div>
          </div>
        </header>

        <main className="p-3 p-md-4 p-xl-5">
          {/* NOTIFICATION */}

          {notice && (
            <div
              className={`alert d-flex justify-content-between align-items-center gap-3 ${
                noticeType === "error" ? "alert-danger" : "alert-success"
              }`}
              role="status"
              style={{ borderRadius: 14 }}
            >
              <span>
                <i
                  className={`bi ${
                    noticeType === "error"
                      ? "bi-exclamation-circle"
                      : "bi-check-circle"
                  } me-2`}
                />
                {notice}
              </span>

              <button
                type="button"
                className="btn-close"
                aria-label="Dismiss"
                onClick={() => setNotice("")}
              />
            </div>
          )}

          {/* ====================================== */}
          {/* OVERVIEW */}
          {/* ====================================== */}

          {page === "Overview" && (
            <>
              <section
                className="p-4 p-lg-5 mb-4"
                style={{
                  background: "#E7E9D8",
                  borderRadius: "30px 30px 30px 6px",
                }}
              >
                <div className="row align-items-center g-4">
                  <div className="col-lg-8">
                    <p
                      className="text-uppercase fw-bold small mb-2"
                      style={{
                        color: C.olive,
                        letterSpacing: 1.5,
                      }}
                    >
                      Your workshop, your impact
                    </p>

                    <h2
                      className="fw-semibold mb-3"
                      style={{
                        fontSize: "clamp(1.8rem, 4vw, 2.7rem)",
                      }}
                    >
                      Good to see you, {profile.owner || "Repair Partner"}.
                    </h2>

                    <p
                      className="mb-0"
                      style={{
                        color: C.muted,
                        lineHeight: 1.8,
                      }}
                    >
                      Manage incoming requests, keep customers updated
                      and help electronics live longer.
                    </p>
                  </div>

                  <div className="col-lg-4 text-lg-end">
                    <button
                      type="button"
                      className="btn rounded-pill px-4 py-3 text-white fw-semibold"
                      style={{ background: C.olive }}
                      onClick={() => selectPage("Repair Requests")}
                    >
                      View repair requests
                      <i className="bi bi-arrow-up-right ms-2" />
                    </button>
                  </div>
                </div>
              </section>

              {/* PROVIDER VERIFICATION CTA */}

              <section
                className="repairer-panel p-3 p-md-4 mb-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3"
                style={{ borderLeft: `5px solid ${C.burgundy}` }}
              >
                <div>
                  <h5 className="fw-bold mb-2">
                    <i
                      className="bi bi-shield-check me-2"
                      style={{ color: C.burgundy }}
                    />
                    Complete your workshop verification
                  </h5>

                  <p className="mb-0" style={{ color: C.muted }}>
                    Submit your workshop details and verification documents
                    so the ReViveX admin can review your application.
                  </p>
                </div>

                <button
                  type="button"
                  className="btn rounded-pill px-4 py-3 fw-semibold text-white flex-shrink-0"
                  style={{ background: C.burgundy }}
                  onClick={() => navigate("/provider-register")}
                >
                  Submit Verification Documents
                  <i className="bi bi-arrow-right ms-2" />
                </button>
              </section>

              {/* COUNTERS */}

              <div className="row g-3 mb-4">
                {[
                  ["New Requests", counts.New, "bi-inbox", C.olive, C.sage],
                  ["Quotes Sent", counts.Quoted, "bi-receipt", C.burgundy, "#F0DCDD"],
                  ["In Progress", counts["In Progress"], "bi-tools", "#49643E", "#E0E8DF"],
                  ["Completed", counts.Completed, "bi-check2-circle", C.olive, C.sage],
                ].map(([title, value, icon, color, tint]) => (
                  <div className="col-6 col-xl-3" key={title}>
                    <div className="repairer-panel h-100 p-3 p-md-4">
                      <div
                        className="d-flex align-items-center justify-content-center rounded-4 mb-4"
                        style={{
                          width: 46,
                          height: 46,
                          background: tint,
                          color,
                          fontSize: 21,
                        }}
                      >
                        <i className={`bi ${icon}`} />
                      </div>

                      <p className="small mb-2" style={{ color: C.muted }}>
                        {title}
                      </p>

                      <h3 className="fw-bold mb-0">{value}</h3>
                    </div>
                  </div>
                ))}
              </div>

              {/* LATEST REQUESTS */}

              <div className="row g-4">
                <div className="col-xl-8">
                  <div className="repairer-panel p-3 p-md-4 h-100">
                    <div className="d-flex justify-content-between align-items-center mb-3 gap-2">
                      <div>
                        <h5 className="fw-bold mb-1">
                          Latest repair requests
                        </h5>

                        <p className="small mb-0" style={{ color: C.muted }}>
                          Review jobs that need your attention
                        </p>
                      </div>

                      <button
                        type="button"
                        className="btn btn-sm rounded-pill"
                        style={{
                          color: C.olive,
                          border: `1px solid ${C.olive}`,
                        }}
                        onClick={() => selectPage("Repair Requests")}
                      >
                        View all
                      </button>
                    </div>

                    {loading ? (
                      <p className="text-center py-4 mb-0" style={{ color: C.muted }}>
                        Loading repair requests...
                      </p>
                    ) : requests.length === 0 ? (
                      <p className="text-center py-4 mb-0" style={{ color: C.muted }}>
                        No repair requests found yet.
                      </p>
                    ) : (
                      requests.slice(0, 4).map((request) => (
                        <button
                          type="button"
                          key={request.id}
                          onClick={() => setSelectedRequest(request)}
                          className="w-100 text-start border-0 bg-transparent d-flex align-items-center gap-3 py-3"
                          style={{ borderBottom: `1px solid ${C.border}` }}
                        >
                          <div
                            className="d-flex align-items-center justify-content-center rounded-4 flex-shrink-0"
                            style={{
                              width: 45,
                              height: 45,
                              background: C.sage,
                              color: C.olive,
                            }}
                          >
                            <i className="bi bi-tools fs-5" />
                          </div>

                          <div className="flex-grow-1" style={{ minWidth: 0 }}>
                            <p className="fw-semibold mb-1">{request.device}</p>

                            <p className="small mb-0" style={{ color: C.muted }}>
                              {request.issue} · {request.distance}
                            </p>
                          </div>

                          <Badge status={request.status} />
                        </button>
                      ))
                    )}
                  </div>
                </div>

                {/* AVAILABILITY */}

                <div className="col-xl-4">
                  <div
                    className="p-4 h-100"
                    style={{
                      background: C.burgundy,
                      color: C.white,
                      borderRadius: "24px 24px 24px 6px",
                    }}
                  >
                    <i className="bi bi-heart fs-2" />

                    <h5 className="fw-bold mt-4 mb-2">
                      Your repair impact
                    </h5>

                    <p style={{ color: "#F0DFE0", lineHeight: 1.8 }}>
                      Every device you restore is an opportunity to reduce
                      unnecessary electronic waste.
                    </p>

                    <hr style={{ borderColor: "#FFFFFF55" }} />

                    <p className="small mb-2">Availability</p>

                    <div className="d-flex align-items-center justify-content-between gap-2">
                      <span className="fw-semibold">
                        {available ? "Accepting requests" : "Not accepting requests"}
                      </span>

                      <button
                        type="button"
                        className="btn btn-sm rounded-pill px-3"
                        style={{
                          background: C.cream,
                          color: C.burgundy,
                        }}
                        onClick={() => {
                          setAvailable((current) => !current);

                          showNotice(
                            `Workshop availability set to ${
                              available ? "unavailable" : "available"
                            }.`
                          );
                        }}
                      >
                        {available ? "Go offline" : "Go online"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ====================================== */}
          {/* REPAIR REQUESTS */}
          {/* ====================================== */}

          {page === "Repair Requests" && (
            <>
              <div id="repair-requests" className="mb-4">
                <p
                  className="small fw-bold text-uppercase mb-2"
                  style={{ color: C.olive, letterSpacing: 1.5 }}
                >
                  Workshop queue
                </p>

                <h2 className="fw-semibold mb-2">
                  Manage repair requests
                </h2>

                <p style={{ color: C.muted }}>
                  Manage device collection, physical inspection, quotations, repair progress
                  and customer handover.
                </p>
              </div>

              {/* SEARCH AND FILTER */}

              <div className="repairer-panel p-3 mb-4">
                <div className="row g-3">
                  <div className="col-lg-7">
                    <div className="input-group">
                      <span className="input-group-text bg-white">
                        <i className="bi bi-search" />
                      </span>

                      <input
                        className="form-control"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search device, customer or request ID..."
                      />
                    </div>
                  </div>

                  <div className="col-lg-5">
                    <select
                      className="form-select"
                      value={filter}
                      onChange={(event) => setFilter(event.target.value)}
                    >
                      {[
                        "All",
                        "New",
                        "Collection Scheduled",
                        "Collected",
                        "Inspection Completed",
                        "Quoted",
                        "Offer Accepted",
                        "Offer Rejected",
                        "Return Scheduled",
                        "In Progress",
                        "Delivery Scheduled",
                        "Delivered",
                        "Awaiting Payment",
                        "Completed",
                        "Returned",
                        "Rejected",
                      ].map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* REQUEST TABLE */}

              <div className="repairer-panel repairer-table-wrap">
                <table className="table repairer-table mb-0">
                  <thead>
                    <tr>
                      <th>Device / Issue</th>
                      <th>Customer</th>
                      <th>Location</th>
                      <th>Quote</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan="6" className="text-center py-5">
                          Loading repair requests...
                        </td>
                      </tr>
                    ) : (
                      filtered.map((request) => (
                        <tr
                          key={request.id}
                          id={`repair-request-row-${request.id}`}
                        >
                          <td>
                            <div className="fw-semibold">{request.device}</div>

                            <small style={{ color: C.muted }}>
                              {request.issue}
                            </small>

                            <div>
                              <small style={{ color: C.muted }}>
                                {request.id}
                              </small>
                            </div>

                            <button
                              type="button"
                              className="btn btn-link btn-sm p-0 mt-1"
                              style={{ color: C.olive }}
                              onClick={() => setSelectedRequest(request)}
                            >
                              View details
                            </button>
                          </td>

                          <td>{request.customer}</td>
                          <td>{request.distance}</td>
                          <td>{request.price ? `₹${request.price}` : "—"}</td>
                          <td><Badge status={request.status} /></td>

                          <td>
                            <button
                              type="button"
                              className="btn btn-sm rounded-pill px-3 text-white"
                              style={{ background: C.olive }}
                              onClick={() => setSelectedRequest(request)}
                            >
                              <i className="bi bi-clipboard-check me-1" />
                              Manage workflow
                            </button>
                          </td>
                        </tr>
                      ))
                    )}

                    {!loading && filtered.length === 0 && (
                      <tr>
                        <td colSpan="6" className="text-center py-5">
                          No matching requests.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ====================================== */}
          {/* MY SERVICES */}
          {/* ====================================== */}

          {page === "My Services" && (
            <>
              <h2 className="fw-semibold mb-2">My repair services</h2>

              <p className="mb-4" style={{ color: C.muted }}>
                Manage the services available at your workshop. Your changes
                will be saved to your ReViveX account.
              </p>

              <div className="repairer-panel p-3 p-md-4">
                {servicesLoading ? (
                  <div className="text-center py-5">
                    <div className="spinner-border" style={{ color: C.olive }} />
                    <p className="mt-3 mb-0">
                      Loading workshop services...
                    </p>
                  </div>
                ) : (
                  <>
                    {services.map((service, index) => (
                      <div
                        key={`${service.name}-${index}`}
                        className="d-flex justify-content-between align-items-center gap-3 py-3"
                        style={{
                          borderBottom:
                            index < services.length - 1
                              ? `1px solid ${C.border}`
                              : "none",
                        }}
                      >
                        <div className="d-flex align-items-center gap-3">
                          <div
                            className="rounded-4 d-flex align-items-center justify-content-center"
                            style={{
                              width: 45,
                              height: 45,
                              background: C.sage,
                              color: C.olive,
                            }}
                          >
                            <i className="bi bi-wrench-adjustable fs-5" />
                          </div>

                          <div>
                            <p className="fw-semibold mb-1">{service.name}</p>

                            <small style={{ color: C.muted }}>
                              {service.enabled
                                ? "Available to customers"
                                : "Hidden from customers"}
                            </small>
                          </div>
                        </div>

                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            checked={service.enabled}
                            disabled={servicesSaving}
                            onChange={() => {
                              const updatedServices = services.map(
                                (item, i) =>
                                  i === index
                                    ? { ...item, enabled: !item.enabled }
                                    : item
                              );

                              saveWorkshopServices(updatedServices);
                            }}
                            aria-label={`Toggle ${service.name}`}
                          />
                        </div>
                      </div>
                    ))}

                    {services.length === 0 && (
                      <p className="text-center py-4 mb-0">
                        No workshop services added yet.
                      </p>
                    )}

                    {servicesSaving && (
                      <p
                        className="small mt-3 mb-0"
                        style={{ color: C.olive }}
                      >
                        <span className="spinner-border spinner-border-sm me-2" />
                        Saving changes...
                      </p>
                    )}
                  </>
                )}
              </div>
            </>
          )}

          {/* ====================================== */}
          {/* EARNINGS */}
          {/* ====================================== */}

          {page === "Earnings" && (
            <>
              <h2 className="fw-semibold mb-2">Earnings overview</h2>

              <p className="mb-4" style={{ color: C.muted }}>
                Track completed repair work and quotations.
              </p>

              <div className="row g-3">
                {[
                  ["Completed repairs", counts.Completed, "bi-check-circle"],
                  ["Quotes awaiting response", counts.Quoted, "bi-receipt"],
                  ["Repairs in progress", counts["In Progress"], "bi-tools"],
                ].map(([title, value, icon]) => (
                  <div className="col-md-4" key={title}>
                    <div className="repairer-panel p-4 h-100">
                      <i
                        className={`bi ${icon} fs-3`}
                        style={{ color: C.olive }}
                      />

                      <p className="mt-4 mb-2" style={{ color: C.muted }}>
                        {title}
                      </p>

                      <h3 className="fw-bold">{value}</h3>
                    </div>
                  </div>
                ))}
              </div>

              <div className="repairer-panel p-4 mt-4">
                <h5 className="fw-bold">Quotation summary</h5>

                <p style={{ color: C.muted, lineHeight: 1.8 }}>
                  Quoted amounts are shown in Repair Requests. Actual earnings,
                  payment history, commissions and payouts will need to come
                  from your backend and payment records.
                </p>

                <button
                  type="button"
                  className="btn rounded-pill px-4"
                  style={{ background: C.olive, color: C.white }}
                  onClick={() => selectPage("Repair Requests")}
                >
                  View quotations
                </button>
              </div>
            </>
          )}

          {/* ====================================== */}
          {/* WORKSHOP PROFILE */}
          {/* ====================================== */}

          {page === "Workshop Profile" && (
            <>
              <h2 className="fw-semibold mb-2">Workshop profile</h2>

              <p className="mb-4" style={{ color: C.muted }}>
                Manage your workshop information. These details are saved to
                your ReViveX account.
              </p>

              {profileLoading ? (
                <div className="repairer-panel p-5 text-center">
                  <div
                    className="spinner-border"
                    style={{ color: C.olive }}
                    role="status"
                  />

                  <p className="mt-3 mb-0">
                    Loading workshop profile...
                  </p>
                </div>
              ) : (
                <form
                  className="repairer-panel p-3 p-md-4"
                  onSubmit={saveProviderProfile}
                >
                  <div className="row g-4">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Workshop name
                      </label>

                      <input
                        type="text"
                        className="form-control repairer-field"
                        value={profile.name}
                        onChange={(event) =>
                          updateProfile("name", event.target.value)
                        }
                        placeholder="Enter workshop name"
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Owner / account name
                      </label>

                      <input
                        type="text"
                        className="form-control repairer-field"
                        value={profile.owner}
                        readOnly
                        disabled
                      />

                      <small style={{ color: C.muted }}>
                        This is linked to your registered account.
                      </small>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Business address
                      </label>

                      <input
                        type="text"
                        className="form-control repairer-field"
                        value={profile.address}
                        onChange={(event) =>
                          updateProfile("address", event.target.value)
                        }
                        placeholder="Enter complete workshop address"
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">City</label>

                      <input
                        type="text"
                        className="form-control repairer-field"
                        value={profile.city}
                        onChange={(event) =>
                          updateProfile("city", event.target.value)
                        }
                        placeholder="Enter city"
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Business contact number
                      </label>

                      <input
                        type="tel"
                        className="form-control repairer-field"
                        value={profile.phone}
                        onChange={(event) =>
                          updateProfile("phone", event.target.value)
                        }
                        placeholder="Enter business phone"
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Experience (years)
                      </label>

                      <input
                        type="number"
                        min="0"
                        className="form-control repairer-field"
                        value={profile.experience}
                        onChange={(event) =>
                          updateProfile("experience", event.target.value)
                        }
                        required
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label fw-semibold">
                        About your workshop
                      </label>

                      <textarea
                        className="form-control repairer-field"
                        rows="4"
                        value={profile.description}
                        onChange={(event) =>
                          updateProfile("description", event.target.value)
                        }
                        placeholder="Describe your workshop and the services you provide..."
                      />
                    </div>

                    <div className="col-12">
                      <div className="mb-3">
                        <h5 className="fw-bold mb-1">
                          Workshop service capabilities
                        </h5>

                        <p className="small mb-0" style={{ color: C.muted }}>
                          Select the services your workshop can provide to
                          ReViveX customers.
                        </p>
                      </div>

                      <div className="row g-3">
                        {capabilityOptions.map((option) => {
                          const checked =
                            profile.serviceCapabilities.includes(option.value);

                          return (
                            <div className="col-md-6" key={option.value}>
                              <label
                                className="d-flex align-items-start gap-3 p-3 rounded-4 h-100"
                                style={{
                                  cursor: "pointer",
                                  border: `1px solid ${
                                    checked ? C.olive : C.border
                                  }`,
                                  background: checked ? "#E7E9D8" : C.white,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  className="form-check-input mt-1"
                                  checked={checked}
                                  onChange={() =>
                                    toggleCapability(option.value)
                                  }
                                />

                                <span>
                                  <span className="d-block fw-semibold">
                                    {option.label}
                                  </span>

                                  <small style={{ color: C.muted }}>
                                    {option.description}
                                  </small>
                                </span>
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="col-12">
                      <div
                        className="d-flex flex-wrap align-items-center gap-3 pt-3"
                        style={{ borderTop: `1px solid ${C.border}` }}
                      >
                        <button
                          type="submit"
                          className="btn rounded-pill px-4 py-3 text-white fw-semibold"
                          style={{ background: C.olive }}
                          disabled={profileSaving}
                        >
                          {profileSaving ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" />
                              Saving profile...
                            </>
                          ) : (
                            <>
                              <i className="bi bi-check2 me-2" />
                              Save profile
                            </>
                          )}
                        </button>

                        <small style={{ color: C.muted }}>
                          Your changes will be saved to the database.
                        </small>
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </>
          )}

          {/* FOOTER */}

          <footer className="text-center small py-5" style={{ color: C.muted }}>
            <i className="bi bi-flower1 me-2" />
            ReViveX Workshop · Give Technology a Second Life.
          </footer>
        </main>
      </div>

      {/* ====================================== */}
      {/* REPAIR WORKFLOW MODAL */}
      {/* ====================================== */}

      {selectedRequest && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{
            background: "#00000070",
            zIndex: 2000,
            overflowY: "auto",
          }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRequest(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Repair request workflow"
            className="p-3 p-md-4 my-auto"
            style={{
              background: C.cream,
              width: "100%",
              maxWidth: 850,
              maxHeight: "94vh",
              overflowY: "auto",
              borderRadius: "26px 26px 26px 6px",
            }}
          >
            <RepairRequestWorkflow
              request={selectedRequest}
              onClose={() => setSelectedRequest(null)}
              onUpdated={refreshSelectedRequest}
            />
          </div>
        </div>
      )}
    </div>
  );
}
