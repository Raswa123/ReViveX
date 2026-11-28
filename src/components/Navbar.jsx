
import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  useNavigate,
  useLocation,
} from "react-router-dom";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();

  const C = {
    olive: "#737942",
    cream: "#F6F0E3",
    burgundy: "#702D3B",
    dark: "#343525",
    white: "#FFFDF8",
  };

  const closeMenu = () => {
    setMenuOpen(false);
    setActiveDropdown("");
  };

  const toggleDropdown = (name) => {
    setActiveDropdown((current) =>
      current === name ? "" : name
    );
  };

  const updateAuthStatus = () => {
    const token = sessionStorage.getItem("token");

    try {
      const user = JSON.parse(
        sessionStorage.getItem("user") || "null"
      );

      setIsLoggedIn(!!token && !!user);
      setUserRole(
        String(user?.role || "").toLowerCase().trim()
      );
    } catch {
      setIsLoggedIn(false);
      setUserRole("");
    }
  };

  useEffect(() => {
    updateAuthStatus();
    closeMenu();
  }, [location.pathname]);

  useEffect(() => {
    const checkAuth = () => updateAuthStatus();

    window.addEventListener("storage", checkAuth);

    return () => {
      window.removeEventListener("storage", checkAuth);
    };
  }, []);

  const loadNotifications = async () => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      const apiUrl =
        import.meta.env.VITE_API_URL || "http://localhost:5000";
      const response = await fetch(`${apiUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) return;

      const payload = await response.json();
      setNotifications(payload.data || []);
      setUnreadCount(payload.unreadCount || 0);
    } catch {
      // Notification loading is non-blocking.
    }
  };

  useEffect(() => {
    if (!isLoggedIn) return undefined;

    loadNotifications();
    const interval = window.setInterval(loadNotifications, 30000);

    return () => window.clearInterval(interval);
  }, [isLoggedIn, userRole]);

  const markNotificationRead = async (notification) => {
    const token = sessionStorage.getItem("token");
    if (!token) return;

    try {
      const apiUrl =
        import.meta.env.VITE_API_URL || "http://localhost:5000";
      await fetch(
        `${apiUrl}/api/notifications/${notification._id}/read`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setNotifications((current) =>
        current.map((item) =>
          item._id === notification._id
            ? { ...item, isRead: true }
            : item
        )
      );
      setUnreadCount((count) => Math.max(0, count - (notification.isRead ? 0 : 1)));

      if (notification.link) {
        navigate(notification.link);

        window.setTimeout(() => {
          const hash = notification.link.includes("#")
            ? notification.link.split("#")[1]
            : "";

          if (hash) {
            document
              .getElementById(hash)
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 350);
      }
    } finally {
      closeMenu();
      setActiveDropdown("");
    }
  };

  const markAllRead = async () => {
    const token = sessionStorage.getItem("token");
    if (!token) return;

    try {
      const apiUrl =
        import.meta.env.VITE_API_URL || "http://localhost:5000";
      await fetch(`${apiUrl}/api/notifications/read-all`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
    } catch {
      // Notification actions are non-blocking.
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    setIsLoggedIn(false);
    setUserRole("");

    closeMenu();
    navigate("/", { replace: true });
  };

  const dashboardRoutes = {
    admin: "/admin",
    repairer: "/repairer",
    facility: "/agency",
  };

  const dashboardLabels = {
    admin: "Admin Dashboard",
    repairer: "Repairer Dashboard",
    facility: "Facility Dashboard",
  };

  const dashboardPath = dashboardRoutes[userRole];

  const navLinkClass = ({ isActive }) =>
    `revive-nav-link ${isActive ? "active" : ""}`;

  const Dropdown = ({ name, label, children, account = false }) => (
    <div className={`revive-dropdown ${account ? "revive-account-dropdown" : ""}`}>
      <button
        type="button"
        className={`revive-nav-link revive-dropdown-toggle ${
          activeDropdown === name ? "active" : ""
        }`}
        onClick={() => toggleDropdown(name)}
        aria-expanded={activeDropdown === name}
      >
        {label}
        <i
          className={`bi ${
            activeDropdown === name
              ? "bi-chevron-up"
              : "bi-chevron-down"
          }`}
        />
      </button>

      {activeDropdown === name && (
        <div className="revive-dropdown-menu">
          {children}
        </div>
      )}
    </div>
  );

  const DropdownLink = ({ to, children }) => (
    <NavLink
      to={to}
      onClick={closeMenu}
      className={({ isActive }) =>
        `revive-dropdown-item ${isActive ? "active" : ""}`
      }
    >
      {children}
    </NavLink>
  );

  const SectionLink = ({ to, children }) => (
    <button
      type="button"
      className="revive-nav-link"
      onClick={() => {
        closeMenu();

        const [path, hash] = to.split("#");
        const targetPath = path || "/";

        if (location.pathname !== targetPath) {
          navigate(targetPath);
        }

        window.setTimeout(() => {
          if (hash) {
            document
              .getElementById(hash)
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }, location.pathname !== targetPath ? 150 : 0);
      }}
    >
      {children}
    </button>
  );

  return (
    <>
      <style>{`
        .revive-navbar {
          background: ${C.cream};
          position: relative;
          z-index: 1050;
          border-bottom: 1px solid rgba(115, 121, 66, 0.15);
          box-shadow: 0 3px 15px rgba(52, 53, 37, 0.04);
        }

        .revive-navbar .container {
          min-height: 76px;
        }

        .revive-brand {
          color: ${C.olive} !important;
          font-size: 1.75rem;
          font-weight: 800;
          text-decoration: none;
          white-space: nowrap;
          letter-spacing: -0.7px;
        }

        .revive-brand i {
          font-size: 1.8rem;
        }

        .revive-nav-content {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-left: 30px;
          min-width: 0;
        }

        .revive-nav-links {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          flex-wrap: wrap;
        }

        .revive-nav-link {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          border: none;
          background: transparent;
          color: ${C.dark};
          text-decoration: none;
          font-size: 0.9rem;
          font-weight: 500;
          padding: 10px 11px;
          border-radius: 9px;
          white-space: nowrap;
          transition: all 0.2s ease;
          cursor: pointer;
        }

        .revive-nav-link:hover,
        .revive-nav-link.active {
          color: ${C.olive};
          background: rgba(115, 121, 66, 0.10);
        }

        .revive-nav-link.active {
          font-weight: 700;
        }

        .revive-dropdown {
          position: relative;
        }

        .revive-dropdown-menu {
          position: absolute;
          top: calc(100% + 8px);
          left: 0;
          min-width: 220px;
          padding: 8px;
          background: ${C.white};
          border: 1px solid rgba(115, 121, 66, 0.15);
          border-radius: 13px;
          box-shadow: 0 12px 30px rgba(52, 53, 37, 0.13);
          z-index: 1100;
        }

        .revive-dropdown-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px 12px;
          border-radius: 8px;
          text-decoration: none;
          color: ${C.dark};
          font-size: 0.88rem;
          transition: all 0.2s ease;
        }

        .revive-dropdown-item:hover,
        .revive-dropdown-item.active {
          background: ${C.cream};
          color: ${C.olive};
        }

        /* RIGHT SIDE ACTIONS */
        .revive-nav-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 9px;
          margin-left: auto;
          flex-shrink: 0;
        }

        .revive-account-dropdown {
          margin-left: 4px;
        }

        .revive-account-dropdown .revive-dropdown-menu {
          left: auto;
          right: 0;
        }

        .revive-notification-badge {
          position: absolute;
          top: -6px;
          right: -7px;
          min-width: 18px;
          height: 18px;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 4px;
          background: ${C.burgundy};
          color: ${C.white};
          font-size: 10px;
          font-weight: 800;
          line-height: 1;
        }

        .revive-account-dropdown .revive-notification-badge {
          right: -5px;
        }

        .revive-notification-header {
          min-width: 320px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 8px 10px 10px;
          border-bottom: 1px solid rgba(52, 53, 37, 0.08);
          color: ${C.dark};
        }

        .revive-notification-header button {
          border: 0;
          background: transparent;
          color: ${C.olive};
          font-size: 12px;
          font-weight: 700;
        }

        .revive-notification-empty {
          min-width: 320px;
          padding: 24px 12px;
          text-align: center;
          color: ${C.muted || "#77766A"};
          font-size: 13px;
        }

        .revive-notification-item {
          min-width: 320px;
          width: 100%;
          display: grid;
          grid-template-columns: 8px 1fr;
          gap: 10px;
          border: 0;
          background: transparent;
          text-align: left;
          padding: 10px;
          border-radius: 8px;
          color: ${C.dark};
        }

        .revive-notification-item:hover,
        .revive-notification-item.unread {
          background: rgba(115, 121, 66, 0.08);
        }

        .revive-notification-item strong,
        .revive-notification-item small {
          display: block;
        }

        .revive-notification-item strong {
          font-size: 13px;
          margin-bottom: 3px;
        }

        .revive-notification-item small {
          color: #77766A;
          line-height: 1.35;
        }

        .revive-notification-dot {
          width: 8px;
          height: 8px;
          margin-top: 5px;
          border-radius: 50%;
          background: ${C.olive};
        }

        .revive-notification-dot.success { background: #287A45; }
        .revive-notification-dot.warning { background: #A16A18; }
        .revive-notification-dot.error { background: ${C.burgundy}; }

        .revive-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 9px 17px;
          border-radius: 30px;
          font-size: 0.85rem;
          font-weight: 600;
          text-decoration: none;
          white-space: nowrap;
          transition: all 0.2s ease;
          cursor: pointer;
        }

        .revive-btn-primary {
          background: ${C.olive};
          color: white;
          border: 1px solid ${C.olive};
        }

        .revive-btn-primary:hover {
          background: ${C.dark};
          border-color: ${C.dark};
          color: white;
        }

        .revive-btn-outline {
          background: transparent;
          color: ${C.burgundy};
          border: 1px solid ${C.burgundy};
        }

        .revive-btn-outline:hover {
          background: ${C.burgundy};
          color: white;
        }

        .revive-mobile-toggle {
          display: none;
          width: 42px;
          height: 42px;
          align-items: center;
          justify-content: center;
          border: 1px solid ${C.olive};
          border-radius: 10px;
          background: transparent;
          color: ${C.olive};
          font-size: 1.4rem;
        }

        .revive-mobile-actions {
          display: none;
        }

        @media (max-width: 1199px) and (min-width: 992px) {
          .revive-nav-content {
            margin-left: 12px;
          }

          .revive-nav-link {
            padding: 9px 7px;
            font-size: 0.82rem;
          }

          .revive-btn {
            padding: 8px 11px;
            font-size: 0.8rem;
          }

          .revive-nav-links {
            gap: 2px;
          }
        }

        @media (max-width: 991px) {
          .revive-navbar .container {
            min-height: 70px;
          }

          .revive-mobile-toggle {
            display: inline-flex;
          }

          .revive-nav-content {
            display: none;
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            margin: 0;
            padding: 15px 20px 20px;
            background: ${C.cream};
            border-top: 1px solid rgba(115, 121, 66, 0.15);
            box-shadow: 0 12px 20px rgba(52, 53, 37, 0.10);
            max-height: calc(100vh - 75px);
            overflow-y: auto;
          }

          .revive-nav-content.open {
            display: flex;
            flex-direction: column;
            align-items: stretch;
          }

          .revive-nav-links {
            display: flex;
            flex-direction: column;
            align-items: stretch;
            gap: 3px;
          }

          .revive-nav-link {
            width: 100%;
            justify-content: space-between;
            padding: 12px 13px;
            font-size: 0.95rem;
          }

          .revive-dropdown {
            width: 100%;
          }

          .revive-dropdown-menu {
            position: static;
            width: 100%;
            margin: 4px 0 8px;
            box-shadow: none;
            background: rgba(255, 253, 248, 0.8);
          }

          .revive-nav-actions {
            display: none;
          }

          .revive-mobile-actions {
            display: flex;
            flex-direction: column;
            gap: 9px;
            margin-top: 15px;
            padding-top: 15px;
            border-top: 1px solid rgba(115, 121, 66, 0.2);
          }

          .revive-mobile-actions .revive-btn {
            width: 100%;
            padding: 11px;
          }
        }
      `}</style>

      <nav className="revive-navbar">
        <div className="container d-flex align-items-center justify-content-between">

          {/* BRAND */}
          <Link
            to="/"
            className="revive-brand d-flex align-items-center gap-2"
            onClick={closeMenu}
          >
            <i className="bi bi-recycle" />
            ReViveX
          </Link>

          {/* MOBILE MENU BUTTON */}
          <button
            type="button"
            className="revive-mobile-toggle"
            onClick={() => {
              setMenuOpen((open) => !open);
              setActiveDropdown("");
            }}
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
          >
            <i
              className={`bi ${
                menuOpen ? "bi-x-lg" : "bi-list"
              }`}
            />
          </button>

          {/* NAVIGATION CONTENT */}
          <div
            className={`revive-nav-content ${
              menuOpen ? "open" : ""
            }`}
          >
            <div className="revive-nav-links">

              {/* HOME */}
              <NavLink
                to="/"
                end
                onClick={closeMenu}
                className={navLinkClass}
              >
                Home
              </NavLink>

              {/* GUEST LINKS */}
              {!isLoggedIn && (
                <>
                  <SectionLink to="/#how-it-works">
                    How It Works
                  </SectionLink>

                  <NavLink
                    to="/services"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Services
                  </NavLink>

                  <NavLink
                    to="/approved-providers"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Find Providers
                  </NavLink>

                  {/* <SectionLink to="/#about">
                    About
                  </SectionLink> */}
                </>
              )}

              {/* REGULAR USER */}
              {isLoggedIn && userRole === "user" && (
                <>
                  <SectionLink to="/#how-it-works">
                    How It Works
                  </SectionLink>

                  <NavLink
                    to="/services"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Services
                  </NavLink>

                  <NavLink
                    to="/identify"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Identify Device
                  </NavLink>

                  <NavLink
                    to="/approved-providers"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Find Providers
                  </NavLink>

                  <Dropdown
                    name="activity"
                    label={
                      <>
                        <i className="bi bi-grid" />
                        My Activity
                      </>
                    }
                  >
                    <DropdownLink to="/my-repair-requests">
                      <i className="bi bi-tools" />
                      Repair Requests
                    </DropdownLink>

                    <DropdownLink to="/my-resale-requests">
                      <i className="bi bi-recycle" />
                      Resale Requests
                    </DropdownLink>

                    <DropdownLink to="/my-complaints">
                      <i className="bi bi-chat-square-text" />
                      My Complaints
                    </DropdownLink>
                  </Dropdown>
                </>
              )}

              {/* ADMIN */}
              {isLoggedIn && userRole === "admin" && (
                <NavLink
                  to="/admin"
                  onClick={closeMenu}
                  className={navLinkClass}
                >
                  Dashboard
                </NavLink>
              )}

              {/* REPAIRER */}
              {isLoggedIn && userRole === "repairer" && (
                <>
                  <NavLink
                    to="/repairer"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Dashboard
                  </NavLink>

                  <NavLink
                    to="/provider-register"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Verification
                  </NavLink>

                  <NavLink
                    to="/approved-providers"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Service Providers
                  </NavLink>
                </>
              )}

              {/* FACILITY */}
              {isLoggedIn && userRole === "facility" && (
                <>
                  <NavLink
                    to="/agency"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Dashboard
                  </NavLink>

                  <NavLink
                    to="/provider-register"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Verification
                  </NavLink>

                  <NavLink
                    to="/approved-providers"
                    onClick={closeMenu}
                    className={navLinkClass}
                  >
                    Service Providers
                  </NavLink>
                </>
              )}
            </div>

            {/* DESKTOP RIGHT SIDE ACTIONS */}
            <div className="revive-nav-actions">
              {isLoggedIn ? (
                <>
                        <Dropdown
                          name="notifications"
                          account
                          label={
                            <>
                              <i className="bi bi-bell" />
                              <span className="visually-hidden">Notifications</span>
                              {unreadCount > 0 && (
                                <span className="revive-notification-badge">
                                  {unreadCount > 99 ? "99+" : unreadCount}
                                </span>
                              )}
                            </>
                          }
                        >
                          <div className="revive-notification-header">
                            <strong>Notifications</strong>
                            {unreadCount > 0 && (
                              <button type="button" onClick={markAllRead}>
                                Mark all read
                              </button>
                            )}
                          </div>

                          {notifications.length === 0 ? (
                            <div className="revive-notification-empty">
                              No notifications yet
                            </div>
                          ) : (
                            notifications.slice(0, 12).map((notification) => (
                              <button
                                type="button"
                                key={notification._id}
                                className={`revive-notification-item ${
                                  notification.isRead ? "" : "unread"
                                }`}
                                onClick={() => markNotificationRead(notification)}
                              >
                                <span className={`revive-notification-dot ${notification.type}`} />
                                <span>
                                  <strong>{notification.title}</strong>
                                  <small>{notification.message}</small>
                                </span>
                              </button>
                            ))
                          )}
                        </Dropdown>

                  {dashboardPath && (
                    <Link
                      to={dashboardPath}
                      onClick={closeMenu}
                      className="revive-btn revive-btn-primary"
                    >
                      <i className="bi bi-speedometer2" />
                      {dashboardLabels[userRole]}
                    </Link>
                  )}

                  <Dropdown
                    name="account"
                    account
                    label={
                      <>
                        <i className="bi bi-person-circle" />
                        Account
                      </>
                    }
                  >
                    <button
                      type="button"
                      className="revive-dropdown-item w-100 border-0 bg-transparent text-start"
                      onClick={handleLogout}
                    >
                      <i className="bi bi-box-arrow-right" />
                      Log out
                    </button>
                  </Dropdown>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className="revive-btn revive-btn-outline"
                  >
                    Log in
                  </Link>

                  <Link
                    to="/register"
                    onClick={closeMenu}
                    className="revive-btn revive-btn-primary"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>

            {/* MOBILE ACTIONS */}
            <div className="revive-mobile-actions">
              {isLoggedIn ? (
                <>
                  {dashboardPath && (
                    <Link
                      to={dashboardPath}
                      onClick={closeMenu}
                      className="revive-btn revive-btn-primary"
                    >
                      <i className="bi bi-speedometer2" />
                      {dashboardLabels[userRole]}
                    </Link>
                  )}

                  <button
                    type="button"
                    className="revive-btn revive-btn-outline"
                    onClick={() => setActiveDropdown((current) =>
                      current === "notifications" ? "" : "notifications"
                    )}
                  >
                    <i className="bi bi-bell" />
                    Notifications
                    {unreadCount > 0 && ` (${unreadCount})`}
                  </button>

                  {activeDropdown === "notifications" && (
                    <div className="w-100 p-2 rounded-3" style={{ background: C.white }}>
                      <div className="d-flex justify-content-between align-items-center px-2 py-1">
                        <strong>Notifications</strong>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            className="btn btn-sm text-success"
                            onClick={markAllRead}
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      {notifications.length === 0 ? (
                        <p className="small text-secondary text-center py-3 mb-0">
                          No notifications yet
                        </p>
                      ) : (
                        notifications.slice(0, 12).map((notification) => (
                          <button
                            type="button"
                            key={notification._id}
                            className="w-100 border-0 bg-transparent text-start px-2 py-2"
                            onClick={() => markNotificationRead(notification)}
                          >
                            <strong className="d-block small">
                              {notification.title}
                            </strong>
                            <small className="text-secondary">
                              {notification.message}
                            </small>
                          </button>
                        ))
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="revive-btn revive-btn-outline"
                  >
                    <i className="bi bi-box-arrow-right" />
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className="revive-btn revive-btn-outline"
                  >
                    Log in
                  </Link>

                  <Link
                    to="/register"
                    onClick={closeMenu}
                    className="revive-btn revive-btn-primary"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}
