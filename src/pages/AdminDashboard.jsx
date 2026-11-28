
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link, useLocation } from "react-router-dom";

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

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const navItems = [
  { label: "Overview", icon: "bi-grid-1x2" },
  { label: "Users", icon: "bi-people" },
  { label: "Provider Verification", icon: "bi-patch-check" },
  { label: "Device Requests", icon: "bi-phone" },
  { label: "Complaints", icon: "bi-chat-square-text" },
];

function formatDate(date) {
  if (!date) return "—";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString("en-IN");
}

function formatDateTime(date) {
  if (!date) return "—";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleString("en-IN");
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

function StatusBadge({ status }) {
  const normalized = String(status || "Unknown").toLowerCase();

  let style = { bg: C.sage, color: C.dark };

  if (
    [
      "pending",
      "new",
      "quoted",
      "inspection in progress",
      "offer submitted",
      "awaiting customer",
      "open",
    ].includes(normalized)
  ) {
    style = { bg: "#F5E8C9", color: "#805D18" };
  } else if (
    [
      "approved",
      "verified",
      "paid",
      "completed",
      "collected",
      "payment completed",
      "resolved",
      "active",
      "offer accepted",
    ].includes(normalized)
  ) {
    style = { bg: "#E1E9D9", color: "#49643E" };
  } else if (
    [
      "rejected",
      "failed",
      "declined",
      "cancelled",
      "suspended",
      "offer rejected",
    ].includes(normalized)
  ) {
    style = { bg: "#F0DCDD", color: C.burgundy };
  } else if (normalized === "in progress") {
    style = { bg: "#E5E8F5", color: "#48568A" };
  }

  return (
    <span
      className="badge rounded-pill px-3 py-2 fw-medium"
      style={{
        backgroundColor: style.bg,
        color: style.color,
        whiteSpace: "nowrap",
      }}
    >
      {status || "Unknown"}
    </span>
  );
}

function SectionTitle({ eyebrow, title, description, children }) {
  return (
    <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
      <div>
        <p
          className="small text-uppercase fw-bold mb-2"
          style={{ color: C.olive, letterSpacing: "1.7px" }}
        >
          {eyebrow}
        </p>

        <h2 className="fw-semibold mb-2" style={{ color: C.dark }}>
          {title}
        </h2>

        <p className="mb-0" style={{ color: C.muted }}>
          {description}
        </p>
      </div>

      {children}
    </div>
  );
}

function FileButton({ label, onClick, disabled }) {
  return (
    <button
      type="button"
      className="btn btn-sm rounded-pill"
      disabled={disabled}
      onClick={onClick}
      style={{
        border: `1px solid ${C.olive}`,
        color: C.olive,
        backgroundColor: C.white,
      }}
    >
      <i className="bi bi-eye me-1" />
      {label}
    </button>
  );
}

function EmptyState({ message }) {
  return (
    <div className="text-center py-5" style={{ color: C.muted }}>
      <i className="bi bi-inbox fs-1 d-block mb-2" />
      {message}
    </div>
  );
}

export default function AdminDashboard() {
  const location = useLocation();
  const [activePage, setActivePage] = useState("Overview");

  // Dashboard API data
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [devices, setDevices] = useState([]);
  const [activity, setActivity] = useState([]);

  // Provider verification data
  const [providers, setProviders] = useState([]);

  // Complaint management data
  const [complaints, setComplaints] = useState([]);
  const [complaintsLoading, setComplaintsLoading] = useState(false);
  const [complaintFilter, setComplaintFilter] = useState("All");
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [adminResponse, setAdminResponse] = useState("");
  const [complaintStatus, setComplaintStatus] = useState("In Progress");
  const [complaintActionLoading, setComplaintActionLoading] = useState(false);
  const [complaintMessage, setComplaintMessage] = useState("");

  // Loading and error states
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [providerLoading, setProviderLoading] = useState(true);
  const [providerError, setProviderError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("All");
  const [userRoleFilter, setUserRoleFilter] = useState("All");

  // UI states
  const [notice, setNotice] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  // Provider modal and document preview
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const getAuthConfig = useCallback(() => {
    const currentToken = sessionStorage.getItem("token");

    return {
      headers: {
        Authorization: `Bearer ${currentToken}`,
      },
    };
  }, []);

  // --------------------------------------------------
  // LOAD ADMIN OVERVIEW, USERS, DEVICES AND ACTIVITY
  // --------------------------------------------------

  const fetchDashboardData = useCallback(async () => {
    try {
      setDashboardLoading(true);
      setDashboardError("");

      if (!sessionStorage.getItem("token")) {
        throw new Error("Please log in as an administrator.");
      }

      const config = getAuthConfig();

      const [overviewRes, usersRes, devicesRes, activityRes] =
        await Promise.all([
          axios.get(`${API_URL}/api/admin/overview`, config),
          axios.get(`${API_URL}/api/admin/users`, config),
          axios.get(`${API_URL}/api/admin/devices`, config),
          axios.get(`${API_URL}/api/admin/activity`, config),
        ]);

      setOverview(overviewRes.data.data || {});

      setUsers(
        Array.isArray(usersRes.data.data)
          ? usersRes.data.data
          : []
      );

      setDevices(
        Array.isArray(devicesRes.data.data)
          ? devicesRes.data.data
          : []
      );

      setActivity(
        Array.isArray(activityRes.data.data)
          ? activityRes.data.data
          : []
      );
    } catch (error) {
      console.error("Admin dashboard loading failed:", error);

      setDashboardError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load admin dashboard data."
      );
    } finally {
      setDashboardLoading(false);
    }
  }, [getAuthConfig]);

  // --------------------------------------------------
  // LOAD PROVIDER APPLICATIONS
  // --------------------------------------------------

  const fetchProviders = useCallback(async () => {
    try {
      setProviderLoading(true);
      setProviderError("");

      if (!sessionStorage.getItem("token")) {
        throw new Error("Please log in as an administrator.");
      }

      const response = await axios.get(
        `${API_URL}/api/providers/admin/all`,
        getAuthConfig()
      );

      const actualProviders = (response.data.data || []).map(
        (provider) => {
          const owner =
            provider.userId && typeof provider.userId === "object"
              ? provider.userId
              : {};

          const approvalStatus = owner.approvalStatus || "pending";

          return {
            id: provider._id,
            name: provider.businessName || "Unnamed business",
            type:
              provider.providerType === "repairer"
                ? "Repair Provider"
                : "Recycling Facility",
            location: [
              provider.businessAddress,
              provider.city,
            ]
              .filter(Boolean)
              .join(", ") || "—",
            date: formatDate(provider.createdAt),
            status:
              approvalStatus === "approved"
                ? "Verified"
                : approvalStatus === "rejected"
                  ? "Rejected"
                  : "Pending",
            owner: owner.name || "Unknown",
            email: owner.email || "",
            phone: provider.phone || "",
            services:
              provider.serviceCapabilities ||
              provider.services ||
              [],
            experience: provider.experience || 0,
            description: provider.description || "",
            businessCertificate: provider.businessCertificate || "",
            identityProof: provider.identityProof || "",
            workshopImages: provider.workshopImages || [],
          };
        }
      );

      setProviders(actualProviders);
    } catch (error) {
      console.error("Provider fetching failed:", error);

      setProviderError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load provider applications."
      );
    } finally {
      setProviderLoading(false);
    }
  }, [getAuthConfig]);

  // --------------------------------------------------
  // LOAD COMPLAINTS
  // --------------------------------------------------

  const fetchComplaints = useCallback(async () => {
    try {
      setComplaintsLoading(true);
      setComplaintMessage("");

      const response = await axios.get(
        `${API_URL}/api/complaints/admin`,
        getAuthConfig()
      );

      setComplaints(
        Array.isArray(response.data.complaints)
          ? response.data.complaints
          : []
      );
    } catch (error) {
      console.error("Complaint fetching failed:", error);

      setComplaintMessage(
        error.response?.data?.message ||
          "Unable to load complaints. Please try again."
      );
    } finally {
      setComplaintsLoading(false);
    }
  }, [getAuthConfig]);

  // --------------------------------------------------
  // INITIAL DATA LOADING
  // --------------------------------------------------

  useEffect(() => {
    fetchDashboardData();
    fetchProviders();
    fetchComplaints();
  }, [fetchDashboardData, fetchProviders, fetchComplaints]);

  useEffect(() => {
    if (location.hash === "#provider-verification") {
      setActivePage("Provider Verification");
      window.setTimeout(() => {
        document
          .getElementById("provider-verification")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 350);
    } else if (location.hash === "#complaints") {
      setActivePage("Complaints");
      window.setTimeout(() => {
        document
          .getElementById("complaints")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 350);
    }
  }, [location.hash]);

  // --------------------------------------------------
  // FILTERED DATA
  // --------------------------------------------------

  const filteredProviders = useMemo(() => {
    const searchText = search.toLowerCase();

    return providers.filter((provider) => {
      const matchesSearch = [
        provider.name,
        provider.location,
        provider.type,
        provider.owner,
        provider.email,
      ]
        .join(" ")
        .toLowerCase()
        .includes(searchText);

      const matchesFilter =
        providerFilter === "All" ||
        provider.status === providerFilter;

      return matchesSearch && matchesFilter;
    });
  }, [providers, search, providerFilter]);

  const filteredUsers = useMemo(() => {
    const searchText = search.toLowerCase();

    return users.filter((user) => {
      const matchesSearch = [
        user.name,
        user.email,
        user.role,
        user.approvalStatus,
      ]
        .join(" ")
        .toLowerCase()
        .includes(searchText);

      const matchesRole =
        userRoleFilter === "All" ||
        user.role === userRoleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, userRoleFilter]);

  const filteredDevices = useMemo(() => {
    const searchText = search.toLowerCase();

    return devices.filter((device) =>
      [
        device.requestNumber,
        device.deviceName,
        device.category,
        device.condition,
        device.status,
        device.customer,
        device.type,
      ]
        .join(" ")
        .toLowerCase()
        .includes(searchText)
    );
  }, [devices, search]);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((complaint) => {
      const matchesStatus =
        complaintFilter === "All" ||
        complaint.status === complaintFilter;

      const searchText = search.toLowerCase();

      const matchesSearch = [
        complaint.complaintNumber,
        complaint.subject,
        complaint.category,
        complaint.description,
        complaint.userId?.name,
        complaint.userId?.email,
      ]
        .join(" ")
        .toLowerCase()
        .includes(searchText);

      return matchesStatus && matchesSearch;
    });
  }, [complaints, complaintFilter, search]);

  const pendingProviders = Number(
    overview?.pendingProviders ??
      providers.filter((p) => p.status === "Pending").length
  );

  const totalDeviceRequests =
    Number(overview?.totalRepairRequests || 0) +
    Number(overview?.totalResaleRequests || 0);

  const totalPaidRequests =
    Number(overview?.paidRepairRequests || 0) +
    Number(overview?.paidResaleRequests || 0);

  const openComplaints = complaints.filter(
    (complaint) => complaint.status === "Open"
  ).length;

  // --------------------------------------------------
  // PROVIDER APPROVAL
  // --------------------------------------------------

  async function updateProvider(id, status) {
    try {
      setActionLoading(true);

      const approvalStatus =
        status === "Verified" ? "approved" : "rejected";

      const response = await axios.put(
        `${API_URL}/api/providers/admin/${id}/status`,
        { approvalStatus },
        getAuthConfig()
      );

      setProviders((current) =>
        current.map((provider) =>
          provider.id === id
            ? { ...provider, status }
            : provider
        )
      );

      setSelectedProvider((current) =>
        current?.id === id
          ? { ...current, status }
          : current
      );

      setNotice(
        response.data.message ||
          `Provider ${status.toLowerCase()}.`
      );

      fetchDashboardData();
    } catch (error) {
      console.error("Provider status update failed:", error);

      setNotice(
        error.response?.data?.message ||
          "Unable to update provider status."
      );
    } finally {
      setActionLoading(false);
    }
  }

  // --------------------------------------------------
  // PRIVATE PROVIDER DOCUMENT PREVIEW
  // --------------------------------------------------

  async function openProviderFile(provider, fileType, index = 0) {
    try {
      setPreviewLoading(true);
      setPreviewError("");

      if (previewFile?.url) {
        URL.revokeObjectURL(previewFile.url);
      }

      setPreviewFile(null);

      const response = await axios.get(
        `${API_URL}/api/providers/admin/${provider.id}/files/${fileType}/${index}`,
        {
          ...getAuthConfig(),
          responseType: "blob",
        }
      );

      const blob = new Blob([response.data], {
        type:
          response.headers["content-type"] ||
          "application/octet-stream",
      });

      const url = URL.createObjectURL(blob);

      setPreviewFile({
        url,
        type: blob.type,
        name: fileType,
      });
    } catch (error) {
      console.error("Document preview failed:", error);

      setPreviewError(
        "Unable to open this file. Check that the backend private document route is configured."
      );
    } finally {
      setPreviewLoading(false);
    }
  }

  function closePreview() {
    if (previewFile?.url) {
      URL.revokeObjectURL(previewFile.url);
    }

    setPreviewFile(null);
    setPreviewError("");
  }

  function closeProviderModal() {
    closePreview();
    setSelectedProvider(null);
  }

  // --------------------------------------------------
  // COMPLAINT REVIEW AND UPDATE
  // --------------------------------------------------

  function openComplaint(complaint) {
    setSelectedComplaint(complaint);
    setAdminResponse(complaint.adminResponse || "");
    setComplaintStatus(complaint.status || "Open");
    setComplaintMessage("");
  }

  function closeComplaintModal() {
    if (complaintActionLoading) return;

    setSelectedComplaint(null);
    setAdminResponse("");
    setComplaintStatus("In Progress");
  }

  async function handleComplaintUpdate() {
    if (!selectedComplaint) return;

    try {
      setComplaintActionLoading(true);
      setComplaintMessage("");

      const response = await axios.patch(
        `${API_URL}/api/complaints/admin/${selectedComplaint._id}`,
        {
          status: complaintStatus,
          adminResponse,
        },
        getAuthConfig()
      );

      const updatedComplaint = response.data.complaint;

      setComplaints((previous) =>
        previous.map((item) =>
          item._id === updatedComplaint._id
            ? updatedComplaint
            : item
        )
      );

      setSelectedComplaint(updatedComplaint);
      setAdminResponse(updatedComplaint.adminResponse || "");
      setComplaintStatus(updatedComplaint.status);

      setComplaintMessage(
        response.data.message || "Complaint updated successfully."
      );
    } catch (error) {
      console.error("Complaint update failed:", error);

      setComplaintMessage(
        error.response?.data?.message ||
          "Unable to update complaint. Please try again."
      );
    } finally {
      setComplaintActionLoading(false);
    }
  }

  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  function selectPage(page) {
    setActivePage(page);
    setSearch("");
    setMobileMenu(false);
    setNotice("");
    setComplaintMessage("");
  }

  // --------------------------------------------------
  // DYNAMIC OVERVIEW STATISTICS
  // --------------------------------------------------

  const stats = [
    {
      title: "Registered Users",
      value: overview?.totalUsers ?? 0,
      subtitle: "User accounts in database",
      icon: "bi-people",
      tint: "#E7E9D8",
      iconColor: C.olive,
    },
    {
      title: "Pending Reviews",
      value: pendingProviders,
      subtitle: "Provider applications",
      icon: "bi-patch-check",
      tint: "#F0DCDD",
      iconColor: C.burgundy,
    },
    {
      title: "Device Requests",
      value: totalDeviceRequests,
      subtitle: "Repair and resale requests",
      icon: "bi-phone",
      tint: "#E5E8D5",
      iconColor: C.olive,
    },
    {
      title: "Payment Revenue",
      value: formatMoney(overview?.totalRevenue || 0),
      subtitle: `${totalPaidRequests} paid requests`,
      icon: "bi-wallet2",
      tint: "#F5E8C9",
      iconColor: "#805D18",
    },
  ];

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div
      className="d-flex"
      style={{
        minHeight: "100vh",
        backgroundColor: C.cream,
        color: C.dark,
      }}
    >
      <style>{`
        @media (min-width: 992px) {
          .revivex-admin-main { margin-left: 265px !important; }
        }
        .admin-panel {
          background: ${C.white};
          border: 1px solid ${C.border};
          border-radius: 22px;
        }
        .admin-table th {
          background: #F8F6EE;
          color: ${C.muted};
          font-size: .75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .7px;
          white-space: nowrap;
          padding: 15px 16px;
        }
        .admin-table td {
          padding: 16px;
          vertical-align: middle;
          border-color: ${C.border};
        }
        .admin-table { min-width: 690px; }
        .admin-table-wrap { overflow-x: auto; }
        .admin-nav-button { border: 1px solid ${C.border}; }
        .document-preview {
          width: 100%;
          min-height: 420px;
          border: 1px solid ${C.border};
          border-radius: 12px;
          background: white;
        }
        .complaint-filter {
          border: 1px solid ${C.border};
          background: ${C.white};
          color: ${C.dark};
          transition: all .2s ease;
        }
        .complaint-filter.active {
          background: ${C.olive};
          color: white;
          border-color: ${C.olive};
        }
      `}</style>

      {/* Mobile overlay */}
      {mobileMenu && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileMenu(false)}
          className="d-lg-none position-fixed top-0 start-0 w-100 h-100 border-0"
          style={{
            backgroundColor: "#00000055",
            zIndex: 1030,
          }}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`d-flex flex-column flex-shrink-0 ${
          mobileMenu ? "d-flex" : "d-none"
        } d-lg-flex`}
        style={{
          width: 265,
          backgroundColor: C.olive,
          color: C.white,
          position: "fixed",
          top: 0,
          bottom: 0,
          left: 0,
          zIndex: 1040,
          overflowY: "auto",
          padding: "28px 18px",
        }}
      >
        <Link
          to="/"
          className="d-flex align-items-center gap-3 text-decoration-none mb-5 px-2"
          style={{ color: C.white }}
        >
          <span
            className="d-flex align-items-center justify-content-center rounded-4"
            style={{
              backgroundColor: C.cream,
              color: C.olive,
              width: 47,
              height: 47,
              fontSize: 25,
            }}
          >
            <i className="bi bi-flower1" />
          </span>

          <span>
            <span className="d-block fs-4 fw-bold">ReViveX</span>
            <span className="small" style={{ color: "#E5E7D4" }}>
              Admin workspace
            </span>
          </span>
        </Link>

        <p
          className="small text-uppercase fw-semibold px-3 mb-3"
          style={{ color: "#E0E3CD", letterSpacing: "1.5px" }}
        >
          Workspace
        </p>

        <nav className="d-flex flex-column gap-2">
          {navItems.map((item) => {
            const active = activePage === item.label;

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => selectPage(item.label)}
                className="btn text-start d-flex align-items-center gap-3 rounded-4 px-3 py-3"
                style={{
                  backgroundColor: active ? C.cream : "transparent",
                  color: active ? C.olive : C.white,
                  border: "none",
                  fontWeight: active ? 700 : 500,
                }}
              >
                <i className={`bi ${item.icon} fs-5`} />

                <span className="flex-grow-1">{item.label}</span>

                {item.label === "Provider Verification" &&
                  pendingProviders > 0 && (
                    <span
                      className="badge rounded-pill"
                      style={{
                        backgroundColor: active ? C.olive : C.cream,
                        color: active ? C.white : C.olive,
                      }}
                    >
                      {pendingProviders}
                    </span>
                  )}

                {item.label === "Complaints" && openComplaints > 0 && (
                  <span
                    className="badge rounded-pill"
                    style={{
                      backgroundColor: active ? C.olive : C.cream,
                      color: active ? C.white : C.olive,
                    }}
                  >
                    {openComplaints}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto pt-4">
          <div
            className="p-3 mb-3"
            style={{
              backgroundColor: "#FFFFFF16",
              borderRadius: "24px 24px 24px 6px",
            }}
          >
            <i className="bi bi-leaf fs-3" />
            <p className="fw-semibold mt-3 mb-1">
              Keep things circular.
            </p>
            <p
              className="small mb-0"
              style={{ color: "#E5E7D4", lineHeight: 1.7 }}
            >
              Every responsible decision helps reduce electronic waste.
            </p>
          </div>

          <Link
            to="/"
            className="d-flex align-items-center gap-2 text-decoration-none px-3 py-2"
            style={{ color: C.white }}
          >
            <i className="bi bi-arrow-left" />
            Back to website
          </Link>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex-grow-1" style={{ minWidth: 0 }}>
        <div
          className="revivex-admin-main"
          style={{ minHeight: "100vh" }}
        >
          {/* Top bar */}
          <header
            className="d-flex align-items-center justify-content-between gap-3 px-3 px-md-4 px-xl-5 py-3"
            style={{
              backgroundColor: C.white,
              borderBottom: `1px solid ${C.border}`,
              position: "sticky",
              top: 0,
              zIndex: 1020,
            }}
          >
            <div className="d-flex align-items-center gap-3">
              <button
                type="button"
                className="btn d-lg-none admin-nav-button"
                aria-label="Open navigation"
                onClick={() => setMobileMenu(true)}
              >
                <i className="bi bi-list fs-4" />
              </button>

              <div>
                <p className="small mb-1" style={{ color: C.muted }}>
                  ReViveX / {activePage}
                </p>
                <h5 className="fw-bold mb-0">{activePage}</h5>
              </div>
            </div>

            <div className="d-flex align-items-center gap-2 gap-md-3">
              <span className="d-none d-md-block small" style={{ color: C.muted }}>
                Admin workspace
              </span>

              <div
                className="d-flex align-items-center justify-content-center rounded-circle fw-bold"
                style={{
                  width: 42,
                  height: 42,
                  backgroundColor: C.sage,
                  color: C.olive,
                }}
              >
                A
              </div>
            </div>
          </header>

          <main className="p-3 p-md-4 p-xl-5">
            {/* Welcome */}
            <div
              className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 p-4 p-lg-5 mb-4"
              style={{
                backgroundColor: "#E7E9D8",
                borderRadius: "30px 30px 30px 6px",
              }}
            >
              <div>
                <p
                  className="small text-uppercase fw-bold mb-2"
                  style={{ color: C.olive, letterSpacing: "1.6px" }}
                >
                  Growing a greener tomorrow
                </p>

                <h2
                  className="fw-semibold mb-2"
                  style={{
                    fontSize: "clamp(1.6rem, 3vw, 2.4rem)",
                  }}
                >
                  Welcome to your workspace
                </h2>

                <p className="mb-0" style={{ color: C.muted }}>
                  Review activity and help keep the ReViveX community trusted.
                </p>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    fetchDashboardData();
                    fetchProviders();
                    fetchComplaints();
                  }}
                  className="btn rounded-pill px-4 py-3 fw-semibold"
                  style={{
                    border: `1px solid ${C.olive}`,
                    color: C.olive,
                    backgroundColor: C.white,
                  }}
                  disabled={dashboardLoading}
                >
                  <i className="bi bi-arrow-clockwise me-2" />
                  Refresh
                </button>

                <button
                  type="button"
                  onClick={() => selectPage("Provider Verification")}
                  className="btn rounded-pill px-4 py-3 text-white fw-semibold"
                  style={{ backgroundColor: C.olive }}
                >
                  Review applications
                  <i className="bi bi-arrow-up-right ms-2" />
                </button>
              </div>
            </div>

            {/* Notification */}
            {notice && (
              <div
                className="alert d-flex align-items-center justify-content-between gap-3"
                role="status"
                style={{
                  backgroundColor: "#E1E9D9",
                  color: "#49643E",
                  border: "1px solid #C9D8BD",
                  borderRadius: 16,
                }}
              >
                <span>
                  <i className="bi bi-info-circle me-2" />
                  {notice}
                </span>

                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setNotice("")}
                  aria-label="Dismiss"
                />
              </div>
            )}

            {dashboardError && (
              <div className="alert alert-danger d-flex justify-content-between align-items-center gap-3">
                <span>{dashboardError}</span>

                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={fetchDashboardData}
                >
                  Retry
                </button>
              </div>
            )}

            {/* OVERVIEW */}
            {activePage === "Overview" && (
              <>
                <SectionTitle
                  eyebrow="At a glance"
                  title="Your impact dashboard"
                  description="Live information retrieved from your ReViveX database."
                />

                {dashboardLoading && (
                  <div className="text-center py-3">
                    <div className="spinner-border" style={{ color: C.olive }} />
                    <p className="small mt-2" style={{ color: C.muted }}>
                      Loading dashboard data...
                    </p>
                  </div>
                )}

                <div className="row g-3 g-xl-4 mb-4">
                  {stats.map((stat) => (
                    <div className="col-6 col-xl-3" key={stat.title}>
                      <div
                        className="admin-panel h-100 p-3 p-md-4"
                        style={{ borderRadius: "22px 22px 22px 6px" }}
                      >
                        <div className="d-flex justify-content-between mb-4">
                          <span
                            className="d-flex align-items-center justify-content-center rounded-4"
                            style={{
                              width: 46,
                              height: 46,
                              backgroundColor: stat.tint,
                              color: stat.iconColor,
                              fontSize: 21,
                            }}
                          >
                            <i className={`bi ${stat.icon}`} />
                          </span>

                          <i className="bi bi-arrow-up-right" />
                        </div>

                        <p className="small mb-2" style={{ color: C.muted }}>
                          {stat.title}
                        </p>

                        <h3
                          className="fw-bold mb-2"
                          style={{ fontSize: "clamp(1.1rem, 2vw, 1.8rem)" }}
                        >
                          {stat.value}
                        </h3>

                        <p className="small mb-0" style={{ color: C.muted }}>
                          {stat.subtitle}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="row g-4">
                  <div className="col-xl-7">
                    <div className="admin-panel p-3 p-md-4 h-100">
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <div>
                          <h5 className="fw-bold mb-1">
                            Provider applications
                          </h5>
                          <p className="small mb-0" style={{ color: C.muted }}>
                            Providers waiting for verification
                          </p>
                        </div>

                        <button
                          type="button"
                          className="btn btn-sm rounded-pill"
                          style={{
                            color: C.olive,
                            border: `1px solid ${C.olive}`,
                          }}
                          onClick={() => selectPage("Provider Verification")}
                        >
                          View all
                        </button>
                      </div>

                      {providers
                        .filter((p) => p.status === "Pending")
                        .slice(0, 4)
                        .map((provider) => (
                          <div
                            key={provider.id}
                            className="d-flex align-items-center gap-3 py-3"
                            style={{ borderBottom: `1px solid ${C.border}` }}
                          >
                            <div
                              className="d-flex align-items-center justify-content-center rounded-4"
                              style={{
                                width: 44,
                                height: 44,
                                backgroundColor: C.sage,
                                color: C.olive,
                              }}
                            >
                              <i className="bi bi-building fs-5" />
                            </div>

                            <div className="flex-grow-1">
                              <p className="fw-semibold mb-1">
                                {provider.name}
                              </p>
                              <p className="small mb-0" style={{ color: C.muted }}>
                                {provider.type}
                              </p>
                            </div>

                            <StatusBadge status={provider.status} />
                          </div>
                        ))}

                      {providerLoading && (
                        <p className="py-4 mb-0">Loading applications...</p>
                      )}

                      {!providerLoading && pendingProviders === 0 && (
                        <EmptyState message="All provider applications have been reviewed." />
                      )}

                      {providerError && (
                        <p className="py-4 mb-0 text-danger">
                          {providerError}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="col-xl-5">
                    <div
                      className="p-4 h-100"
                      style={{
                        backgroundColor: C.burgundy,
                        color: C.white,
                        borderRadius: "24px 24px 24px 6px",
                      }}
                    >
                      <i className="bi bi-recycle fs-2" />

                      <h5 className="fw-bold mt-4 mb-2">
                        Circular exchange activity
                      </h5>

                      <p style={{ color: "#F0DFE0", lineHeight: 1.8 }}>
                        Monitor repair and resale requests submitted by
                        members of the ReViveX community.
                      </p>

                      <div className="d-flex align-items-end justify-content-between mt-4">
                        <div>
                          <h2 className="fw-bold mb-1">
                            {totalDeviceRequests}
                          </h2>
                          <p className="small mb-0">Total requests</p>
                        </div>

                        <button
                          type="button"
                          className="btn rounded-pill"
                          style={{
                            backgroundColor: C.cream,
                            color: C.burgundy,
                          }}
                          onClick={() => selectPage("Device Requests")}
                        >
                          View requests
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent activity */}
                <div className="admin-panel p-3 p-md-4 mt-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <div>
                      <h5 className="fw-bold mb-1">Recent activity</h5>
                      <p className="small mb-0" style={{ color: C.muted }}>
                        Latest repair and resale requests
                      </p>
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm rounded-pill"
                      style={{
                        color: C.olive,
                        border: `1px solid ${C.olive}`,
                      }}
                      onClick={() => selectPage("Device Requests")}
                    >
                      View all
                    </button>
                  </div>

                  {activity.length > 0 ? (
                    <div className="admin-table-wrap">
                      <table className="table admin-table mb-0">
                        <thead>
                          <tr>
                            <th>Request</th>
                            <th>Device</th>
                            <th>Customer</th>
                            <th>Type</th>
                            <th>Status</th>
                            <th>Date</th>
                          </tr>
                        </thead>

                        <tbody>
                          {activity.slice(0, 6).map((item, index) => (
                            <tr key={item.requestNumber || index}>
                              <td className="fw-semibold">
                                {item.requestNumber || "—"}
                              </td>
                              <td>{item.deviceName || "—"}</td>
                              <td>{item.customer || "—"}</td>
                              <td>{item.type || "—"}</td>
                              <td>
                                <StatusBadge status={item.status} />
                              </td>
                              <td>{formatDate(item.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <EmptyState message="No recent activity is available yet." />
                  )}
                </div>
              </>
            )}

            {/* USERS */}
            {activePage === "Users" && (
              <>
                <SectionTitle
                  eyebrow="Community"
                  title="User management"
                  description="View registered accounts and their account roles."
                />

                <div className="row g-3 mb-4">
                  <div className="col-6 col-lg-3">
                    <div className="admin-panel p-3">
                      <p className="small mb-1" style={{ color: C.muted }}>
                        Registered users
                      </p>
                      <h3 className="fw-bold mb-0">
                        {overview?.totalUsers ?? users.length}
                      </h3>
                    </div>
                  </div>

                  <div className="col-6 col-lg-3">
                    <div className="admin-panel p-3">
                      <p className="small mb-1" style={{ color: C.muted }}>
                        Repair providers
                      </p>
                      <h3 className="fw-bold mb-0">
                        {overview?.totalRepairers ?? 0}
                      </h3>
                    </div>
                  </div>

                  <div className="col-6 col-lg-3">
                    <div className="admin-panel p-3">
                      <p className="small mb-1" style={{ color: C.muted }}>
                        Recycling facilities
                      </p>
                      <h3 className="fw-bold mb-0">
                        {overview?.totalFacilities ?? 0}
                      </h3>
                    </div>
                  </div>

                  <div className="col-6 col-lg-3">
                    <div className="admin-panel p-3">
                      <p className="small mb-1" style={{ color: C.muted }}>
                        Total providers
                      </p>
                      <h3 className="fw-bold mb-0">
                        {overview?.totalProviders ?? 0}
                      </h3>
                    </div>
                  </div>
                </div>

                <div id="provider-verification" className="admin-panel p-3 p-md-4 mb-4">
                  <div className="row g-3">
                    <div className="col-lg-7">
                      <input
                        className="form-control"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by name, email or role..."
                      />
                    </div>

                    <div className="col-lg-5">
                      <select
                        className="form-select"
                        value={userRoleFilter}
                        onChange={(e) => setUserRoleFilter(e.target.value)}
                      >
                        <option value="All">All roles</option>
                        <option value="user">Users</option>
                        <option value="repairer">Repair providers</option>
                        <option value="facility">Facilities</option>
                        <option value="admin">Administrators</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="admin-panel admin-table-wrap">
                  <table className="table admin-table mb-0">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Approval status</th>
                        <th>Joined</th>
                      </tr>
                    </thead>

                    <tbody>
                      {dashboardLoading && (
                        <tr>
                          <td colSpan="5" className="text-center py-5">
                            Loading users...
                          </td>
                        </tr>
                      )}

                      {!dashboardLoading &&
                        filteredUsers.map((user) => (
                          <tr key={user._id}>
                            <td className="fw-semibold">
                              {user.name || "—"}
                            </td>
                            <td>{user.email || "—"}</td>
                            <td className="text-capitalize">
                              {user.role || "—"}
                            </td>
                            <td>
                              <StatusBadge
                                status={
                                  user.approvalStatus === "approved"
                                    ? "Verified"
                                    : user.approvalStatus === "rejected"
                                      ? "Rejected"
                                      : user.approvalStatus === "pending"
                                        ? "Pending"
                                        : "Active"
                                }
                              />
                            </td>
                            <td>{formatDate(user.createdAt)}</td>
                          </tr>
                        ))}

                      {!dashboardLoading && filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan="5">
                            <EmptyState message="No matching user accounts found." />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="small mt-3" style={{ color: C.muted }}>
                  Account suspension and role editing are not enabled in the
                  current backend.
                </p>
              </>
            )}

            {/* PROVIDER VERIFICATION */}
            {activePage === "Provider Verification" && (
              <>
                <SectionTitle
                  eyebrow="Trust & safety"
                  title="Provider verification"
                  description="Review provider details and verification documents before approval."
                />

                <div className="admin-panel p-3 p-md-4 mb-4">
                  <div className="row g-3">
                    <div className="col-lg-7">
                      <input
                        className="form-control"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search providers, owners or locations..."
                      />
                    </div>

                    <div className="col-lg-5">
                      <select
                        className="form-select"
                        value={providerFilter}
                        onChange={(e) => setProviderFilter(e.target.value)}
                      >
                        <option>All</option>
                        <option>Pending</option>
                        <option>Verified</option>
                        <option>Rejected</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="admin-panel admin-table-wrap">
                  <table className="table admin-table mb-0">
                    <thead>
                      <tr>
                        <th>Provider</th>
                        <th>Type</th>
                        <th>Location</th>
                        <th>Applied</th>
                        <th>Status</th>
                        <th>Review</th>
                      </tr>
                    </thead>

                    <tbody>
                      {providerLoading && (
                        <tr>
                          <td colSpan="6" className="text-center py-5">
                            <div
                              className="spinner-border"
                              style={{ color: C.olive }}
                            />
                            <p className="mt-2 mb-0">Loading providers...</p>
                          </td>
                        </tr>
                      )}

                      {providerError && (
                        <tr>
                          <td colSpan="6" className="text-center py-5 text-danger">
                            {providerError}
                          </td>
                        </tr>
                      )}

                      {!providerLoading &&
                        !providerError &&
                        filteredProviders.map((provider) => (
                          <tr key={provider.id}>
                            <td>
                              <div className="fw-semibold">
                                {provider.name}
                              </div>
                              <small
                                className="d-block"
                                style={{ color: C.muted }}
                              >
                                {provider.owner}
                              </small>
                              <small
                                className="d-block"
                                style={{ color: C.muted }}
                              >
                                {provider.email}
                              </small>
                            </td>
                            <td>{provider.type}</td>
                            <td>{provider.location}</td>
                            <td>{provider.date}</td>
                            <td>
                              <StatusBadge status={provider.status} />
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-sm rounded-pill px-3"
                                style={{
                                  backgroundColor: C.olive,
                                  color: C.white,
                                }}
                                onClick={() => setSelectedProvider(provider)}
                              >
                                <i className="bi bi-folder2-open me-1" />
                                Review
                              </button>
                            </td>
                          </tr>
                        ))}

                      {!providerLoading &&
                        !providerError &&
                        filteredProviders.length === 0 && (
                          <tr>
                            <td colSpan="6" className="text-center py-5">
                              No matching providers found.
                            </td>
                          </tr>
                        )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* DEVICE REQUESTS */}
            {activePage === "Device Requests" && (
              <>
                <SectionTitle
                  eyebrow="Circular exchange"
                  title="Repair & resale requests"
                  description="View real device requests submitted by ReViveX users."
                />

                <div className="row g-3 mb-4">
                  <div className="col-6 col-lg-3">
                    <div className="admin-panel p-3">
                      <p className="small mb-1" style={{ color: C.muted }}>
                        Total requests
                      </p>
                      <h3 className="fw-bold mb-0">
                        {totalDeviceRequests}
                      </h3>
                    </div>
                  </div>

                  <div className="col-6 col-lg-3">
                    <div className="admin-panel p-3">
                      <p className="small mb-1" style={{ color: C.muted }}>
                        Repair requests
                      </p>
                      <h3 className="fw-bold mb-0">
                        {overview?.totalRepairRequests ?? 0}
                      </h3>
                    </div>
                  </div>

                  <div className="col-6 col-lg-3">
                    <div className="admin-panel p-3">
                      <p className="small mb-1" style={{ color: C.muted }}>
                        Resale requests
                      </p>
                      <h3 className="fw-bold mb-0">
                        {overview?.totalResaleRequests ?? 0}
                      </h3>
                    </div>
                  </div>

                  <div className="col-6 col-lg-3">
                    <div className="admin-panel p-3">
                      <p className="small mb-1" style={{ color: C.muted }}>
                        Paid requests
                      </p>
                      <h3 className="fw-bold mb-0">{totalPaidRequests}</h3>
                    </div>
                  </div>
                </div>

                <div className="admin-panel p-3 p-md-4 mb-4">
                  <input
                    className="form-control"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search request number, device, customer or status..."
                  />
                </div>

                <div className="admin-panel admin-table-wrap">
                  <table className="table admin-table mb-0">
                    <thead>
                      <tr>
                        <th>Request</th>
                        <th>Device</th>
                        <th>Customer</th>
                        <th>Request type</th>
                        <th>Condition</th>
                        <th>Status</th>
                        <th>Payment</th>
                        <th>Date</th>
                      </tr>
                    </thead>

                    <tbody>
                      {dashboardLoading && (
                        <tr>
                          <td colSpan="8" className="text-center py-5">
                            Loading device requests...
                          </td>
                        </tr>
                      )}

                      {!dashboardLoading &&
                        filteredDevices.map((device, index) => (
                          <tr key={device.id || device.requestNumber || index}>
                            <td className="fw-semibold">
                              {device.requestNumber || "—"}
                            </td>
                            <td>
                              <div className="fw-semibold">
                                {device.deviceName || "—"}
                              </div>
                              <small style={{ color: C.muted }}>
                                {device.category || ""}
                              </small>
                            </td>
                            <td>{device.customer || "—"}</td>
                            <td>{device.type || "—"}</td>
                            <td>{device.condition || "—"}</td>
                            <td>
                              <StatusBadge status={device.status} />
                            </td>
                            <td>
                              <StatusBadge
                                status={device.paymentStatus || "Pending"}
                              />
                            </td>
                            <td>{formatDate(device.createdAt)}</td>
                          </tr>
                        ))}

                      {!dashboardLoading && filteredDevices.length === 0 && (
                        <tr>
                          <td colSpan="8">
                            <EmptyState message="No matching repair or resale requests found." />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* COMPLAINT MANAGEMENT */}
            {activePage === "Complaints" && (
              <>
                <SectionTitle
                  eyebrow="Community support"
                  title="Complaints & reports"
                  description="Review user complaints, respond to issues and manage complaint resolution."
                >
                  <button
                    type="button"
                    className="btn rounded-pill px-4 text-white"
                    style={{ backgroundColor: C.olive }}
                    onClick={fetchComplaints}
                    disabled={complaintsLoading}
                  >
                    <i className="bi bi-arrow-clockwise me-2" />
                    Refresh
                  </button>
                </SectionTitle>

                {/* Complaint summary cards */}
                <div id="complaints" className="row g-3 mb-4">
                  {[
                    {
                      label: "Total Complaints",
                      value: complaints.length,
                      icon: "bi-chat-square-text",
                      color: C.olive,
                      bg: C.sage,
                    },
                    {
                      label: "Open",
                      value: complaints.filter((c) => c.status === "Open").length,
                      icon: "bi-exclamation-circle",
                      color: "#805D18",
                      bg: "#F5E8C9",
                    },
                    {
                      label: "In Progress",
                      value: complaints.filter((c) => c.status === "In Progress").length,
                      icon: "bi-hourglass-split",
                      color: "#48568A",
                      bg: "#E5E8F5",
                    },
                    {
                      label: "Resolved",
                      value: complaints.filter((c) => c.status === "Resolved").length,
                      icon: "bi-check-circle",
                      color: "#49643E",
                      bg: "#E1E9D9",
                    },
                  ].map((item) => (
                    <div className="col-6 col-xl-3" key={item.label}>
                      <div className="admin-panel p-3 p-md-4 h-100">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                          <span className="small" style={{ color: C.muted }}>
                            {item.label}
                          </span>
                          <span
                            className="d-flex align-items-center justify-content-center rounded-3"
                            style={{
                              width: 38,
                              height: 38,
                              backgroundColor: item.bg,
                              color: item.color,
                            }}
                          >
                            <i className={`bi ${item.icon} fs-5`} />
                          </span>
                        </div>
                        <h3 className="fw-bold mb-0">{item.value}</h3>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Search and filters */}
                <div className="admin-panel p-3 p-md-4 mb-4">
                  <div className="row g-3 align-items-center">
                    <div className="col-lg-5">
                      <input
                        className="form-control"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search complaint number, user or subject..."
                      />
                    </div>

                    <div className="col-lg-7">
                      <div className="d-flex flex-wrap gap-2 justify-content-lg-end">
                        {[
                          "All",
                          "Open",
                          "In Progress",
                          "Resolved",
                          "Rejected",
                        ].map((status) => {
                          const count =
                            status === "All"
                              ? complaints.length
                              : complaints.filter(
                                  (c) => c.status === status
                                ).length;

                          return (
                            <button
                              key={status}
                              type="button"
                              onClick={() => setComplaintFilter(status)}
                              className={`btn btn-sm rounded-pill px-3 complaint-filter ${
                                complaintFilter === status ? "active" : ""
                              }`}
                            >
                              {status} ({count})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Complaint error */}
                {complaintMessage && !selectedComplaint && (
                  <div className="alert alert-warning d-flex justify-content-between align-items-center gap-3">
                    <span>{complaintMessage}</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-dark"
                      onClick={fetchComplaints}
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* Complaint table */}
                <div className="admin-panel admin-table-wrap">
                  <table className="table admin-table mb-0">
                    <thead>
                      <tr>
                        <th>Complaint</th>
                        <th>User</th>
                        <th>Category</th>
                        <th>Related Request</th>
                        <th>Submitted</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {complaintsLoading && (
                        <tr>
                          <td colSpan="7" className="text-center py-5">
                            <div
                              className="spinner-border"
                              style={{ color: C.olive }}
                            />
                            <p className="small mt-2 mb-0">
                              Loading complaints...
                            </p>
                          </td>
                        </tr>
                      )}

                      {!complaintsLoading &&
                        filteredComplaints.map((complaint) => (
                          <tr key={complaint._id}>
                            <td>
                              <div className="fw-semibold">
                                {complaint.subject}
                              </div>
                              <small style={{ color: C.muted }}>
                                {complaint.complaintNumber}
                              </small>
                            </td>

                            <td>
                              <div className="fw-semibold">
                                {complaint.userId?.name || "Unknown User"}
                              </div>
                              <small style={{ color: C.muted }}>
                                {complaint.userId?.email || "—"}
                              </small>
                            </td>

                            <td>{complaint.category}</td>

                            <td>
                              {complaint.relatedType === "General"
                                ? "General"
                                : `${complaint.relatedType}: ${
                                    complaint.relatedRequestNumber || "—"
                                  }`}
                            </td>

                            <td>{formatDate(complaint.createdAt)}</td>

                            <td>
                              <StatusBadge status={complaint.status} />
                            </td>

                            <td>
                              <button
                                type="button"
                                className="btn btn-sm rounded-pill px-3"
                                style={{
                                  backgroundColor: C.olive,
                                  color: C.white,
                                }}
                                onClick={() => openComplaint(complaint)}
                              >
                                <i className="bi bi-eye me-1" />
                                Review
                              </button>
                            </td>
                          </tr>
                        ))}

                      {!complaintsLoading &&
                        filteredComplaints.length === 0 && (
                          <tr>
                            <td colSpan="7">
                              <EmptyState
                                message={
                                  complaints.length === 0
                                    ? "No complaints have been submitted yet."
                                    : "No complaints match your search or selected filter."
                                }
                              />
                            </td>
                          </tr>
                        )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <footer
              className="text-center small pt-5 pb-3"
              style={{ color: C.muted }}
            >
              <i className="bi bi-flower1 me-2" />
              ReViveX Admin · Give Technology a Second Life.
            </footer>
          </main>
        </div>
      </div>

      {/* PROVIDER REVIEW MODAL */}
      {selectedProvider && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-2 p-md-4"
          style={{
            backgroundColor: "#00000088",
            zIndex: 2000,
            overflowY: "auto",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeProviderModal();
          }}
        >
          <div
            className="bg-white rounded-4 shadow-lg w-100"
            style={{
              maxWidth: 850,
              maxHeight: "92vh",
              overflowY: "auto",
            }}
          >
            <div
              className="d-flex justify-content-between align-items-center p-3 p-md-4 sticky-top bg-white"
              style={{ borderBottom: `1px solid ${C.border}` }}
            >
              <div>
                <h5 className="fw-bold mb-1">
                  Provider application review
                </h5>
                <small style={{ color: C.muted }}>
                  Verify business details and submitted documents
                </small>
              </div>

              <button
                type="button"
                className="btn-close"
                onClick={closeProviderModal}
                aria-label="Close"
              />
            </div>

            <div className="p-3 p-md-4">
              <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-4">
                <div>
                  <h4 className="fw-bold mb-1">
                    {selectedProvider.name}
                  </h4>
                  <p className="mb-1" style={{ color: C.muted }}>
                    {selectedProvider.type}
                  </p>
                  <StatusBadge status={selectedProvider.status} />
                </div>

                <div className="text-md-end">
                  <small className="d-block" style={{ color: C.muted }}>
                    Application date
                  </small>
                  <strong>{selectedProvider.date}</strong>
                </div>
              </div>

              <div className="row g-3 mb-4">
                {[
                  ["Owner", selectedProvider.owner],
                  ["Email", selectedProvider.email],
                  ["Phone", selectedProvider.phone],
                  ["Location", selectedProvider.location],
                  ["Experience", `${selectedProvider.experience} years`],
                  [
                    "Services",
                    Array.isArray(selectedProvider.services)
                      ? selectedProvider.services.join(", ") || "—"
                      : selectedProvider.services || "—",
                  ],
                ].map(([label, value]) => (
                  <div className="col-md-6" key={label}>
                    <div
                      className="p-3 rounded-3 h-100"
                      style={{ backgroundColor: "#F8F6EE" }}
                    >
                      <small
                        className="d-block mb-1"
                        style={{ color: C.muted }}
                      >
                        {label}
                      </small>
                      <strong className="text-break">{value}</strong>
                    </div>
                  </div>
                ))}
              </div>

              {selectedProvider.description && (
                <div className="mb-4">
                  <h6 className="fw-bold">Business description</h6>
                  <p style={{ color: C.muted }}>
                    {selectedProvider.description}
                  </p>
                </div>
              )}

              <hr />

              <h6 className="fw-bold mb-3">
                <i className="bi bi-file-earmark-check me-2" />
                Verification documents
              </h6>

              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <div className="admin-panel p-3 h-100">
                    <p className="fw-semibold mb-2">
                      Business registration certificate
                    </p>

                    {selectedProvider.businessCertificate ? (
                      <FileButton
                        label="View certificate"
                        onClick={() =>
                          openProviderFile(
                            selectedProvider,
                            "businessCertificate"
                          )
                        }
                        disabled={previewLoading}
                      />
                    ) : (
                      <span className="small text-secondary">
                        Not provided (optional)
                      </span>
                    )}
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="admin-panel p-3 h-100">
                    <p className="fw-semibold mb-2">Identity proof</p>

                    {selectedProvider.identityProof ? (
                      <FileButton
                        label="View identity proof"
                        onClick={() =>
                          openProviderFile(
                            selectedProvider,
                            "identityProof"
                          )
                        }
                        disabled={previewLoading}
                      />
                    ) : (
                      <span className="small text-secondary">
                        Not provided (optional)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <h6 className="fw-bold mb-3">
                <i className="bi bi-images me-2" />
                Workshop / facility photos
              </h6>

              {selectedProvider.workshopImages.length > 0 ? (
                <div className="row g-3 mb-4">
                  {selectedProvider.workshopImages.map((_, index) => (
                    <div className="col-6 col-md-4" key={index}>
                      <div className="admin-panel p-2">
                        <div
                          className="d-flex align-items-center justify-content-center rounded-3 mb-2"
                          style={{
                            height: 105,
                            backgroundColor: C.sage,
                            color: C.olive,
                          }}
                        >
                          <i className="bi bi-image fs-1" />
                        </div>

                        <p className="small mb-2">
                          Workshop photo {index + 1}
                        </p>

                        <FileButton
                          label="View photo"
                          onClick={() =>
                            openProviderFile(
                              selectedProvider,
                              "workshopImages",
                              index
                            )
                          }
                          disabled={previewLoading}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-danger">
                  No workshop photos found. This application needs attention.
                </p>
              )}

              {previewLoading && (
                <div className="text-center py-4">
                  <div
                    className="spinner-border"
                    style={{ color: C.olive }}
                  />
                  <p className="small mt-2">Loading document...</p>
                </div>
              )}

              {previewError && (
                <div className="alert alert-danger">{previewError}</div>
              )}

              {previewFile && (
                <div className="admin-panel p-3 mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <strong>Document preview</strong>

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={closePreview}
                    >
                      Close preview
                    </button>
                  </div>

                  {previewFile.type.startsWith("image/") ? (
                    <img
                      src={previewFile.url}
                      alt="Provider verification document"
                      className="w-100 rounded-3"
                      style={{
                        maxHeight: 500,
                        objectFit: "contain",
                        backgroundColor: "#F8F6EE",
                      }}
                    />
                  ) : previewFile.type === "application/pdf" ? (
                    <iframe
                      title="Provider document PDF"
                      src={previewFile.url}
                      className="document-preview"
                    />
                  ) : (
                    <p>
                      This file type cannot be previewed in the browser.
                      You can download it below.
                    </p>
                  )}

                  <a
                    href={previewFile.url}
                    download={`${selectedProvider.name}-${previewFile.name}`}
                    className="btn btn-sm mt-3 text-white"
                    style={{ backgroundColor: C.olive }}
                  >
                    <i className="bi bi-download me-2" />
                    Download file
                  </a>
                </div>
              )}

              <hr />

              <div className="d-flex flex-wrap justify-content-end gap-2">
                <button
                  type="button"
                  className="btn rounded-pill px-4"
                  style={{
                    backgroundColor: "#F0DCDD",
                    color: C.burgundy,
                  }}
                  disabled={
                    actionLoading ||
                    selectedProvider.status === "Rejected"
                  }
                  onClick={() =>
                    updateProvider(selectedProvider.id, "Rejected")
                  }
                >
                  {actionLoading ? "Please wait..." : "Reject application"}
                </button>

                <button
                  type="button"
                  className="btn rounded-pill px-4 text-white"
                  style={{ backgroundColor: C.olive }}
                  disabled={
                    actionLoading ||
                    selectedProvider.status === "Verified"
                  }
                  onClick={() =>
                    updateProvider(selectedProvider.id, "Verified")
                  }
                >
                  {actionLoading ? "Please wait..." : "Approve provider"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMPLAINT REVIEW MODAL */}
      {selectedComplaint && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-2 p-md-4"
          style={{
            backgroundColor: "#00000088",
            zIndex: 2100,
            overflowY: "auto",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeComplaintModal();
            }
          }}
        >
          <div
            className="bg-white rounded-4 shadow-lg w-100"
            style={{
              maxWidth: 720,
              maxHeight: "92vh",
              overflowY: "auto",
            }}
          >
            {/* Modal header */}
            <div
              className="d-flex justify-content-between align-items-center p-3 p-md-4 sticky-top bg-white"
              style={{
                borderBottom: `1px solid ${C.border}`,
                zIndex: 1,
              }}
            >
              <div>
                <p
                  className="small text-uppercase fw-bold mb-1"
                  style={{ color: C.olive, letterSpacing: "1px" }}
                >
                  Community support
                </p>

                <h5 className="fw-bold mb-1">
                  Review Complaint
                </h5>

                <small style={{ color: C.muted }}>
                  {selectedComplaint.complaintNumber}
                </small>
              </div>

              <button
                type="button"
                className="btn-close"
                onClick={closeComplaintModal}
                disabled={complaintActionLoading}
                aria-label="Close"
              />
            </div>

            <div className="p-3 p-md-4">
              {/* User information */}
              <div
                className="rounded-4 p-3 mb-4"
                style={{ backgroundColor: C.cream }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="rounded-circle d-flex align-items-center justify-content-center"
                    style={{
                      width: 48,
                      height: 48,
                      backgroundColor: C.sage,
                      color: C.olive,
                      fontSize: 20,
                    }}
                  >
                    <i className="bi bi-person" />
                  </div>

                  <div className="flex-grow-1">
                    <p className="fw-bold mb-1">
                      {selectedComplaint.userId?.name || "Unknown User"}
                    </p>

                    <p
                      className="small mb-0"
                      style={{ color: C.muted }}
                    >
                      {selectedComplaint.userId?.email || "Email unavailable"}
                    </p>
                  </div>

                  <StatusBadge status={selectedComplaint.status} />
                </div>
              </div>

              {/* Complaint details */}
              <div className="row g-3 mb-4">
                <div className="col-sm-6">
                  <div className="p-3 rounded-3 h-100" style={{ background: "#F8F6EE" }}>
                    <small className="d-block mb-1" style={{ color: C.muted }}>
                      Category
                    </small>
                    <strong>{selectedComplaint.category}</strong>
                  </div>
                </div>

                <div className="col-sm-6">
                  <div className="p-3 rounded-3 h-100" style={{ background: "#F8F6EE" }}>
                    <small className="d-block mb-1" style={{ color: C.muted }}>
                      Submitted date
                    </small>
                    <strong>
                      {formatDateTime(selectedComplaint.createdAt)}
                    </strong>
                  </div>
                </div>

                <div className="col-sm-6">
                  <div className="p-3 rounded-3 h-100" style={{ background: "#F8F6EE" }}>
                    <small className="d-block mb-1" style={{ color: C.muted }}>
                      Related type
                    </small>
                    <strong>{selectedComplaint.relatedType || "General"}</strong>
                  </div>
                </div>

                <div className="col-sm-6">
                  <div className="p-3 rounded-3 h-100" style={{ background: "#F8F6EE" }}>
                    <small className="d-block mb-1" style={{ color: C.muted }}>
                      Request number
                    </small>
                    <strong>
                      {selectedComplaint.relatedRequestNumber || "—"}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <label className="small fw-semibold mb-2">
                  Complaint subject
                </label>

                <div
                  className="p-3 rounded-3 fw-semibold"
                  style={{
                    backgroundColor: C.cream,
                    color: C.dark,
                  }}
                >
                  {selectedComplaint.subject}
                </div>
              </div>

              <div className="mb-4">
                <label className="small fw-semibold mb-2">
                  Complaint description
                </label>

                <div
                  className="p-3 rounded-3"
                  style={{
                    backgroundColor: C.cream,
                    color: C.dark,
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.8,
                  }}
                >
                  {selectedComplaint.description}
                </div>
              </div>

              <hr />

              {/* Admin response and status */}
              <h6 className="fw-bold mb-3">
                <i className="bi bi-reply-all me-2" />
                Admin Action
              </h6>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Complaint Status
                </label>

                <select
                  className="form-select"
                  value={complaintStatus}
                  onChange={(e) => setComplaintStatus(e.target.value)}
                  disabled={complaintActionLoading}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold">
                  Response to User
                </label>

                <textarea
                  className="form-control"
                  rows="5"
                  maxLength={2000}
                  value={adminResponse}
                  onChange={(e) => setAdminResponse(e.target.value)}
                  placeholder="Write a response explaining the action taken or requesting more information..."
                  disabled={complaintActionLoading}
                />

                <div
                  className="text-end small mt-1"
                  style={{ color: C.muted }}
                >
                  {adminResponse.length}/2000
                </div>
              </div>

              {complaintMessage && (
                <div
                  className={`alert ${
                    complaintMessage.toLowerCase().includes("success")
                      ? "alert-success"
                      : "alert-danger"
                  } small`}
                >
                  {complaintMessage}
                </div>
              )}

              <div className="d-flex flex-wrap justify-content-end gap-2">
                <button
                  type="button"
                  className="btn rounded-pill px-4"
                  style={{
                    border: `1px solid ${C.border}`,
                    color: C.dark,
                  }}
                  onClick={closeComplaintModal}
                  disabled={complaintActionLoading}
                >
                  Close
                </button>

                <button
                  type="button"
                  className="btn rounded-pill px-4 text-white"
                  style={{ backgroundColor: C.olive }}
                  onClick={handleComplaintUpdate}
                  disabled={complaintActionLoading}
                >
                  {complaintActionLoading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check2-circle me-2" />
                      Save Update
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
