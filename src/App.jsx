
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Services from "./pages/Services";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";

import IdentifyDevice from "./pages/IdentifyDevice";
import AdminDashboard from "./pages/AdminDashboard";
import RepairerDashboard from "./pages/RepairerDashboard";
import AgencyDashboard from "./pages/AgencyDashboard";

import MyResaleRequests from "./pages/MyResaleRequests";
import MyRepairRequests from "./pages/MyRepairRequests";
import MyComplaints from "./pages/MyComplaints";

import ProviderRegister from "./pages/ProviderRegister";
import ApprovedProviders from "./pages/ApprovedProviders";

import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <div className="d-flex flex-column min-vh-100">
        <Navbar />

        <div className="flex-grow-1">
          <Routes>
            {/* PUBLIC ROUTES */}
            <Route path="/" element={<Home />} />
            <Route path="/services" element={<Services />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/identify" element={<IdentifyDevice />} />

            <Route
              path="/approved-providers"
              element={<ApprovedProviders />}
            />

            {/* ADMIN ROUTES */}
            <Route
              element={<ProtectedRoute allowedRoles={["admin"]} />}
            >
              <Route
                path="/admin"
                element={<AdminDashboard />}
              />
            </Route>

            {/* REPAIRER ROUTES */}
            <Route
              element={<ProtectedRoute allowedRoles={["repairer"]} />}
            >
              <Route
                path="/repairer"
                element={<RepairerDashboard />}
              />
            </Route>

            {/* FACILITY / AGENCY ROUTES */}
            <Route
              element={<ProtectedRoute allowedRoles={["facility"]} />}
            >
              <Route
                path="/agency"
                element={<AgencyDashboard />}
              />
            </Route>

            {/* PROVIDER REGISTRATION */}
            <Route
              element={
                <ProtectedRoute
                  allowedRoles={["repairer", "facility"]}
                />
              }
            >
              <Route
                path="/provider-register"
                element={<ProviderRegister />}
              />
            </Route>

            {/* USER ROUTES */}
            <Route
              element={<ProtectedRoute allowedRoles={["user"]} />}
            >
              <Route
                path="/my-resale-requests"
                element={<MyResaleRequests />}
              />

              <Route
                path="/my-repair-requests"
                element={<MyRepairRequests />}
              />

              <Route
                path="/my-complaints"
                element={<MyComplaints />}
              />
            </Route>

            {/* FALLBACK */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
