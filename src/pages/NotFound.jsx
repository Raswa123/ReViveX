
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main
      className="container text-center py-5"
      style={{ backgroundColor: "#F6F0E3", minHeight: "60vh" }}
    >
      <i className="bi bi-compass fs-1" style={{ color: "#737942" }}></i>
      <h1 className="display-4 fw-bold mt-3">404</h1>
      <h2 className="fw-semibold">Page not found</h2>
      <p className="text-secondary">Sorry, we couldn't find that page.</p>
      <Link to="/" className="btn rounded-pill px-4 text-white" style={{ backgroundColor: "#737942" }}>
        Back to home
      </Link>
    </main>
  );
}
