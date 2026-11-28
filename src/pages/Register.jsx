
import { useState } from "react";
import { Link } from "react-router-dom";
import { registerUser } from "../services/authService";

export default function Register() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
  });

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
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
    setMessageType("");
    setLoading(true);

    try {
      const response = await registerUser(formData);

      setMessage(response.message);
      setMessageType("success");

      setFormData({
        name: "",
        email: "",
        password: "",
        role: "user",
      });
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Registration failed. Please try again."
      );
      setMessageType("danger");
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
          style={{ maxWidth: "500px" }}
        >
          <div className="card-body p-4 p-md-5">
            <div className="text-center mb-4">
              <i
                className="bi bi-recycle fs-1"
                style={{ color: "#737942" }}
              ></i>

              <h2 className="fw-bold mt-2">Join ReViveX</h2>

              <p className="text-secondary">
                Start giving electronics a second life.
              </p>
            </div>

            {message && (
              <div
                className={`alert alert-${messageType}`}
                role="alert"
              >
                {message}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label htmlFor="name" className="form-label fw-semibold">
                  Full name
                </label>

                <input
                  id="name"
                  name="name"
                  type="text"
                  className="form-control rounded-3"
                  placeholder="Enter your name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label
                  htmlFor="registerEmail"
                  className="form-label fw-semibold"
                >
                  Email address
                </label>

                <input
                  id="registerEmail"
                  name="email"
                  type="email"
                  className="form-control rounded-3"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label
                  htmlFor="registerPassword"
                  className="form-label fw-semibold"
                >
                  Password
                </label>

                <input
                  id="registerPassword"
                  name="password"
                  type="password"
                  className="form-control rounded-3"
                  placeholder="Create a password"
                  minLength={8}
                  value={formData.password}
                  onChange={handleChange}
                  required
                />

                <div className="form-text">
                  Use at least 8 characters.
                </div>
              </div>

              <div className="mb-4">
                <label htmlFor="role" className="form-label fw-semibold">
                  I want to join as
                </label>

                <select
                  id="role"
                  name="role"
                  className="form-select rounded-3"
                  value={formData.role}
                  onChange={handleChange}
                >
                  <option value="user">Device owner / User</option>
                  <option value="repairer">
                    Repairer / Refurbisher
                  </option>
                  <option value="facility">E-waste facility</option>
                </select>
              </div>

              <button
                type="submit"
                className="btn btn-lg w-100 rounded-pill text-white"
                style={{ backgroundColor: "#737942" }}
                disabled={loading}
              >
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>

            <p className="text-center mt-4 mb-0">
              Already registered?{" "}
              <Link to="/login" style={{ color: "#702D3B" }}>
                Log in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
