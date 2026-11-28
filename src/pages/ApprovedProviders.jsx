
import { useEffect, useState } from "react";
import axios from "axios";

const SERVICE_LABELS = {
    repair: "Repair",
    refurbishment: "Refurbishment",
    "whole-device-resale": "Whole Device Resale",
    "parts-recovery": "Parts Recovery",
    "responsible-recycling": "Responsible Recycling",
};

export default function ApprovedProviders() {
    const [providers, setProviders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [city, setCity] = useState("");
    const [service, setService] = useState("");

    // Get only the services currently offered by a provider.
    const getAvailableServices = (provider) => {
        if (provider.providerType === "repairer") {
            // Use individual workshop availability settings.
            return Array.isArray(provider.services)
                ? provider.services.filter((item) => item.enabled)
                : [];
        }

        // Agencies use their registered service capabilities.
        return (provider.serviceCapabilities || []).map((item) => ({
            name: SERVICE_LABELS[item] || item.replaceAll("-", " "),
            enabled: true,
            capability: item,
        }));
    };

    const filteredProviders = providers.filter((provider) => {
        const matchesCity = (provider.city || "")
            .toLowerCase()
            .includes(city.toLowerCase());

        const availableServices = getAvailableServices(provider);

        const matchesService =
            service === "" ||
            (
                (provider.serviceCapabilities || []).includes(service) &&
                availableServices.length > 0
            );

        return (
            matchesCity &&
            matchesService &&
            availableServices.length > 0
        );
    });

    useEffect(() => {
        const fetchProviders = async () => {
            try {
                const API_URL =
                    import.meta.env.VITE_API_URL || "http://localhost:5000";

                const response = await axios.get(
                    `${API_URL}/api/providers/approved`
                );

                setProviders(response.data.data || []);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load approved providers."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchProviders();
    }, []);

    return (
        <div
            className="container py-5"
            style={{
                backgroundColor: "#F6F0E3",
                minHeight: "80vh",
            }}
        >
            <h2 className="fw-bold" style={{ color: "#343525" }}>
                Approved Service Providers
            </h2>

            <p className="text-secondary">
                Find trusted repairers and agencies for your electronic devices.
            </p>

            {/* Search filters */}
            <div className="row g-3 my-3">
                <div className="col-md-6">
                    <input
                        type="text"
                        className="form-control rounded-3"
                        placeholder="Search by city..."
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                    />
                </div>

                <div className="col-md-6">
                    <select
                        className="form-select rounded-3"
                        value={service}
                        onChange={(e) => setService(e.target.value)}
                    >
                        <option value="">All Services</option>
                        <option value="repair">Repair</option>
                        <option value="refurbishment">Refurbishment</option>
                        <option value="whole-device-resale">
                            Whole Device Resale
                        </option>
                        <option value="parts-recovery">
                            Parts Recovery
                        </option>
                        <option value="responsible-recycling">
                            Responsible Recycling
                        </option>
                    </select>
                </div>
            </div>

            {/* Loading */}
            {loading && (
                <div className="text-center py-5">
                    <div
                        className="spinner-border"
                        style={{ color: "#737942" }}
                    />
                    <p className="mt-3 text-secondary">
                        Loading providers...
                    </p>
                </div>
            )}

            {/* Error */}
            {error && (
                <p className="text-danger text-center py-3">
                    {error}
                </p>
            )}

            {/* No providers */}
            {!loading && !error && providers.length === 0 && (
                <p className="text-center text-secondary py-4">
                    No approved providers available yet.
                </p>
            )}

            {/* No filter results */}
            {!loading &&
                !error &&
                providers.length > 0 &&
                filteredProviders.length === 0 && (
                    <p className="text-secondary text-center py-4">
                        No providers match your selected filters.
                    </p>
                )}

            {/* Provider cards */}
            {!loading && !error && (
                <div className="row g-4">
                    {filteredProviders.map((provider) => {
                        const availableServices =
                            getAvailableServices(provider);

                        return (
                            <div
                                className="col-md-6 col-lg-4"
                                key={provider._id}
                            >
                                <div
                                    className="card border-0 shadow-sm rounded-4 h-100 p-3"
                                    style={{
                                        backgroundColor: "#FFFDF8",
                                    }}
                                >
                                    <div className="d-flex justify-content-between align-items-start">
                                        <h5
                                            className="fw-bold"
                                            style={{ color: "#343525" }}
                                        >
                                            {provider.businessName}
                                        </h5>

                                        <span
                                            className="badge rounded-pill"
                                            style={{
                                                backgroundColor: "#E8EBD9",
                                                color: "#737942",
                                            }}
                                        >
                                            Verified
                                        </span>
                                    </div>

                                    <p
                                        className="small mb-3"
                                        style={{ color: "#737942" }}
                                    >
                                        {provider.providerType === "repairer"
                                            ? "Repair Provider"
                                            : "Agency"}
                                    </p>

                                    <p className="mb-2">
                                        <i className="bi bi-geo-alt me-2" />
                                        {provider.businessAddress},{" "}
                                        {provider.city}
                                    </p>

                                    <p className="mb-3">
                                        <i className="bi bi-telephone me-2" />
                                        {provider.phone}
                                    </p>

                                    <p className="small fw-semibold mb-2">
                                        Currently Available Services
                                    </p>

                                    <div className="d-flex flex-wrap gap-2">
                                        {availableServices.map(
                                            (item, index) => (
                                                <span
                                                    key={`${item.name}-${index}`}
                                                    className="badge rounded-pill"
                                                    style={{
                                                        backgroundColor: "#F6F0E3",
                                                        color: "#737942",
                                                        padding: "8px 12px",
                                                    }}
                                                >
                                                    {item.name}
                                                </span>
                                            )
                                        )}
                                    </div>

                                    <div className="mt-auto pt-3">
                                        <small
                                            className="text-secondary"
                                        >
                                            <i className="bi bi-shield-check me-1" />
                                            Admin-approved provider
                                        </small>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
