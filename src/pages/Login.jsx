
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../services/authService";

export default function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      const response = await loginUser(formData);

      if (!response?.token || !response?.user) {
        throw new Error("Invalid login response from server.");
      }

      const user = {
        ...response.user,
        role: String(response.user.role || "").toLowerCase().trim(),
      };

      // Store authentication details
      sessionStorage.setItem("token", response.token);
      sessionStorage.setItem("user", JSON.stringify(user));

      // Redirect according to account role
      switch (user.role) {
        case "admin":
          navigate("/admin", { replace: true });
          break;

        case "repairer":
          navigate("/repairer", { replace: true });
          break;

        case "facility":
          navigate("/agency", { replace: true });
          break;

        case "user":
          navigate("/", { replace: true });
          break;

        default:
          sessionStorage.removeItem("token");
          sessionStorage.removeItem("user");
          setMessage("Your account has an unrecognized role. Please contact the administrator.");
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Login failed. Please check your details."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="container-fluid py-5"
      style={{ backgroundColor: "#F6F0E3", minHeight: "70vh" }}
    >
      <div className="container">
        <div
          className="card border-0 shadow-sm rounded-4 mx-auto"
          style={{ maxWidth: "460px" }}
        >
          <div className="card-body p-4 p-md-5">
            <div className="text-center mb-4">
              <i
                className="bi bi-recycle fs-1"
                style={{ color: "#737942" }}
              ></i>

              <h2 className="fw-bold mt-2">Welcome back</h2>

              <p className="text-secondary">
                Log in to your ReViveX account.
              </p>
            </div>

            {message && (
              <div className="alert alert-danger" role="alert">
                {message}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label htmlFor="email" className="form-label fw-semibold">
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  className="form-control form-control-lg rounded-3"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-4">
                <label
                  htmlFor="password"
                  className="form-label fw-semibold"
                >
                  Password
                </label>

                <input
                  id="password"
                  name="password"
                  type="password"
                  className="form-control form-control-lg rounded-3"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-lg w-100 rounded-pill text-white"
                style={{ backgroundColor: "#737942" }}
                disabled={loading}
              >
                {loading ? "Logging in..." : "Log in"}
              </button>
            </form>

            <p className="text-center mt-4 mb-0">
              Don't have an account?{" "}
              <Link to="/register" style={{ color: "#702D3B" }}>
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
