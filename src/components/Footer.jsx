
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer
      className="py-4 mt-5"
      style={{ backgroundColor: "#343525", color: "#F6F0E3" }}
    >
      <div className="container">
        <div className="row gy-3 align-items-center">
          <div className="col-md-6">
            <h4 className="fw-bold mb-2">
              <i className="bi bi-recycle me-2"></i>
              ReViveX
            </h4>
            <p className="mb-0 small">
              Give Technology a Second Life.
            </p>
          </div>

          {/* <div className="col-md-6 text-md-end">
            <Link to="/" className="text-decoration-none me-3" style={{ color: "#F6F0E3" }}>
              Home
            </Link>
            <Link to="/login" className="text-decoration-none me-3" style={{ color: "#F6F0E3" }}>
              Login
            </Link>
            <Link to="/register" className="text-decoration-none" style={{ color: "#F6F0E3" }}>
              Register
            </Link>
          </div> */}
        </div>

        <hr style={{ borderColor: "#737942" }} />

        <p className="small text-center mb-0">
          © {new Date().getFullYear()} ReViveX. Built for a more sustainable future.
        </p>
      </div>
    </footer>
  );
}
