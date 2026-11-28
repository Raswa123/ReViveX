
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { createRepairRequest } from "../services/repairService";
import MapPicker from "../components/MapPicker";

export default function IdentifyDevice() {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [deviceName, setDeviceName] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("");
  const [working, setWorking] = useState("");
  const [description, setDescription] = useState("");
  const [recommendation, setRecommendation] = useState(null);

  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [requestLoading, setRequestLoading] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [requestNumber, setRequestNumber] = useState("");

  const [approvedRepairers, setApprovedRepairers] = useState([]);
  const [approvedAgencies, setApprovedAgencies] = useState([]);

  const [providersLoading, setProvidersLoading] = useState(false);
  const [providersError, setProvidersError] = useState("");

  const [selectedRepairerId, setSelectedRepairerId] = useState("");

  // Resale and parts recovery states
  const [resaleRequestType, setResaleRequestType] = useState("");
  const [selectedAgencyId, setSelectedAgencyId] = useState("");
  const [collectionAddress, setCollectionAddress] = useState("");
  const [repairLocation, setRepairLocation] = useState({
    address: "",
    latitude: "",
    longitude: "",
  });
  const [collectionLocation, setCollectionLocation] = useState({
    address: "",
    latitude: "",
    longitude: "",
  });
  const [resaleLoading, setResaleLoading] = useState(false);
  const [resaleMessage, setResaleMessage] = useState("");
  const [resaleRequestNumber, setResaleRequestNumber] = useState("");

  const [verified, setVerified] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState("");
  const [verificationResult, setVerificationResult] = useState(null);

  // Track whether the first two fields were suggested by AI.
  const [aiSuggested, setAiSuggested] = useState(false);

  const API_BASE_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000";

  const colors = {
    olive: "#737942",
    cream: "#F6F0E3",
    burgundy: "#702D3B",
    dark: "#343525",
    white: "#FFFDF8",
  };

  function getAvailableServices(provider) {
    const savedServices = provider.services || [];

    if (savedServices.length > 0) {
      return savedServices.filter((item) => item.enabled === true);
    }

    const capabilities = provider.serviceCapabilities || [];
    const fallbackServices = [];

    if (capabilities.includes("repair")) {
      fallbackServices.push({
        name: "General Repair",
        enabled: true,
      });
    }

    if (capabilities.includes("refurbishment")) {
      fallbackServices.push({
        name: "Refurbishment",
        enabled: true,
      });
    }

    return fallbackServices;
  }

  function resetRequestSelections() {
    setSelectedRepairerId("");
    setSelectedAgencyId("");
    setResaleRequestType("");
    setCollectionAddress("");
    setRepairLocation({
      address: "",
      latitude: "",
      longitude: "",
    });
    setCollectionLocation({
      address: "",
      latitude: "",
      longitude: "",
    });
    setRequestMessage("");
    setRequestNumber("");
    setResaleMessage("");
    setResaleRequestNumber("");
  }

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  useEffect(() => {
    async function fetchApprovedProviders() {
      try {
        setProvidersLoading(true);
        setProvidersError("");

        const response = await axios.get(
          `${API_BASE_URL}/api/providers/approved`
        );

        const providers = response.data.data || [];

        const repairers = providers.filter((provider) => {
          const capabilities = provider.serviceCapabilities || [];

          const hasRepairCapability = capabilities.some((service) =>
            ["repair", "refurbishment"].includes(service)
          );

          return (
            provider.providerType === "repairer" &&
            hasRepairCapability &&
            getAvailableServices(provider).length > 0
          );
        });

        const agencies = providers.filter((provider) => {
          const capabilities = provider.serviceCapabilities || [];

          return (
            provider.providerType === "agency" &&
            (
              capabilities.includes("whole-device-resale") ||
              capabilities.includes("parts-recovery")
            )
          );
        });

        setApprovedRepairers(repairers);
        setApprovedAgencies(agencies);
      } catch (error) {
        console.error("Unable to load approved providers:", error);

        setProvidersError(
          error.response?.data?.message ||
            "Unable to load approved providers. Please try again."
        );
      } finally {
        setProvidersLoading(false);
      }
    }

    fetchApprovedProviders();
  }, []);

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert("Please select a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Please choose an image smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setImage(file);
    setPreview(URL.createObjectURL(file));

    // Clear the previous device identification.
    setDeviceName("");
    setCategory("");
    setAiSuggested(false);

    setVerified(false);
    setVerifyMessage("");
    setVerificationResult(null);
    setRecommendation(null);

    resetRequestSelections();
  }

  async function handleVerifyImage() {
    if (!image) {
      setVerifyMessage("Please select an image first.");
      return;
    }

    const token = sessionStorage.getItem("token");
    const user = JSON.parse(
      sessionStorage.getItem("user") || "null"
    );

    if (!token || !user) {
      navigate("/login");
      return;
    }

    if (user.role !== "user") {
      setVerifyMessage(
        "Only customer accounts can verify device images."
      );
      return;
    }

    setVerifyLoading(true);
    setVerified(false);
    setVerifyMessage("");
    setVerificationResult(null);
    setRecommendation(null);

    // Clear previous AI suggestions before verification.
    setDeviceName("");
    setCategory("");
    setAiSuggested(false);

    try {
      const formData = new FormData();
      formData.append("image", image);

      const response = await axios.post(
        `${API_BASE_URL}/api/repair-requests/verify-image`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = response.data.data;

      setVerificationResult(result);

      if (result.isElectronicDevice === true) {
        const suggestedName =
          result.deviceName &&
          result.deviceName !== "Unknown"
            ? result.deviceName
            : result.deviceType &&
              result.deviceType !== "Unknown"
              ? result.deviceType
              : "";

        const validCategories = [
          "mobile",
          "computer",
          "accessories",
          "appliances",
          "television",
          "other",
        ];

        const suggestedCategory = validCategories.includes(
          result.category
        )
          ? result.category
          : "other";

        setDeviceName(suggestedName);
        setCategory(suggestedCategory);
        setAiSuggested(true);

        setVerified(true);

        setVerifyMessage(
          `Electronic device detected: ${result.deviceType || suggestedName || "Electronic device"}. Device details have been suggested automatically.`
        );
      } else {
        setVerified(false);

        setDeviceName("");
        setCategory("");
        setAiSuggested(false);

        setVerifyMessage(
          "No electronic device detected. Please upload a clear device image."
        );
      }
    } catch (error) {
      setVerified(false);

      setVerifyMessage(
        error.response?.data?.message ||
          "Unable to verify image. Please try again."
      );
    } finally {
      setVerifyLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!verified) {
      alert("Please verify your electronic device image first.");
      return;
    }

    if (
      !image ||
      !deviceName.trim() ||
      !category ||
      !condition ||
      !working
    ) {
      alert("Please complete all required fields and upload a photo.");
      return;
    }

    let result;

    if (working === "yes" && condition === "excellent") {
      result = {
        title: "Reuse or Exchange",
        icon: "bi-arrow-left-right",
        color: colors.olive,
        description:
          "Your device may be suitable for continued use, resale, or exchange. You can also choose to sell it through an approved agency.",
      };
    } else if (working === "yes") {
      result = {
        title: "Reuse or Refurbish",
        icon: "bi-tools",
        color: colors.olive,
        description:
          "Your device is working, but may benefit from maintenance or refurbishment. You can also choose whole-device resale.",
      };
    } else if (working === "partially" || condition === "damaged") {
      result = {
        title: "Repair Assessment",
        icon: "bi-wrench-adjustable",
        color: colors.burgundy,
        description:
          "Consider getting the device assessed by a repair professional. You can also sell the entire device or request an inspection for usable parts.",
      };
    } else {
      result = {
        title: "Responsible Recycling",
        icon: "bi-recycle",
        color: colors.burgundy,
        description:
          "Your device may need responsible recycling. You can also ask an approved agency to inspect it for recoverable parts.",
      };
    }

    setSelectedRepairerId("");
    setSelectedAgencyId("");
    setResaleRequestType("");
    setRequestMessage("");
    setRequestNumber("");
    setResaleMessage("");
    setResaleRequestNumber("");

    setRecommendation(result);
  }

  async function handleRepairRequest() {
    if (!verified || !image) {
      setRequestMessage(
        "Please upload and verify an electronic device image first."
      );
      return;
    }

    const token = sessionStorage.getItem("token");
    const user = JSON.parse(
      sessionStorage.getItem("user") || "null"
    );

    if (!token || !user) {
      navigate("/login");
      return;
    }

    if (user.role !== "user") {
      setRequestMessage(
        "Only customer accounts can submit repair requests."
      );
      return;
    }

    if (!selectedRepairerId) {
      setRequestMessage("Please choose an approved repair provider.");
      return;
    }

    if (
      !repairLocation.address ||
      repairLocation.latitude === "" ||
      repairLocation.longitude === ""
    ) {
      setRequestMessage("Please select your repair pickup location on the map.");
      return;
    }

    setRequestLoading(true);
    setRequestMessage("");

    try {
      const issue = [
        `Category: ${category}`,
        `Condition: ${condition}`,
        `Working status: ${working}`,
        `Additional details: ${description || "Not provided"}`,
      ].join("\n");

      const formData = new FormData();

      formData.append("deviceName", deviceName);
      formData.append("issue", issue);
      formData.append("image", image);
      formData.append("repairerId", selectedRepairerId);
      formData.append("address", repairLocation.address);
      formData.append("latitude", repairLocation.latitude);
      formData.append("longitude", repairLocation.longitude);

      const response = await createRepairRequest(formData);

      setRequestNumber(response.data.requestNumber);
      setRequestMessage(response.message);
    } catch (error) {
      setRequestMessage(
        error.response?.data?.message ||
          "Unable to submit your repair request. Please try again."
      );
    } finally {
      setRequestLoading(false);
    }
  }

  async function handleResaleRequest() {
    if (!verified || !image) {
      setResaleMessage(
        "Please upload and verify an electronic device image first."
      );
      return;
    }

    const token = sessionStorage.getItem("token");
    const user = JSON.parse(
      sessionStorage.getItem("user") || "null"
    );

    if (!token || !user) {
      navigate("/login");
      return;
    }

    if (user.role !== "user") {
      setResaleMessage(
        "Only customer accounts can submit resale requests."
      );
      return;
    }

    if (!resaleRequestType) {
      setResaleMessage("Please select a resale option.");
      return;
    }

    if (!selectedAgencyId) {
      setResaleMessage("Please choose an approved agency.");
      return;
    }

    if (
      !collectionLocation.address ||
      collectionLocation.latitude === "" ||
      collectionLocation.longitude === ""
    ) {
      setResaleMessage("Please select your collection location on the map.");
      return;
    }

    setResaleLoading(true);
    setResaleMessage("");

    try {
      const workingStatusMap = {
        yes: "Fully working",
        partially: "Partially working",
        no: "Not working",
      };

      const formData = new FormData();

      formData.append("providerId", selectedAgencyId);
      formData.append("requestType", resaleRequestType);
      formData.append("deviceName", deviceName);
      formData.append("category", category);
      formData.append(
        "workingStatus",
        workingStatusMap[working]
      );
      formData.append("condition", condition);
      formData.append("description", description);
      formData.append("address", collectionAddress);
      formData.append("latitude", collectionLocation.latitude);
      formData.append("longitude", collectionLocation.longitude);
      formData.append("image", image);

      const response = await axios.post(
        `${API_BASE_URL}/api/resale-requests`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const createdRequest = response.data.data;

      setResaleRequestNumber(
        createdRequest.requestNumber || ""
      );

      setResaleMessage(
        response.data.message ||
          "Your resale request has been submitted successfully."
      );
    } catch (error) {
      console.error("Resale request submission error:", error);

      setResaleMessage(
        error.response?.data?.message ||
          "Unable to submit your resale request. Please try again."
      );
    } finally {
      setResaleLoading(false);
    }
  }

  function resetForm() {
    setImage(null);
    setPreview("");
    setDeviceName("");
    setCategory("");
    setCondition("");
    setWorking("");
    setDescription("");
    setRecommendation(null);

    setRequestLoading(false);
    setRequestMessage("");
    setRequestNumber("");

    setSelectedRepairerId("");
    setSelectedAgencyId("");
    setResaleRequestType("");
    setCollectionAddress("");
    setRepairLocation({
      address: "",
      latitude: "",
      longitude: "",
    });
    setCollectionLocation({
      address: "",
      latitude: "",
      longitude: "",
    });
    setResaleLoading(false);
    setResaleMessage("");
    setResaleRequestNumber("");

    setVerified(false);
    setVerifyLoading(false);
    setVerifyMessage("");
    setVerificationResult(null);
    setAiSuggested(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  const filteredAgencies = approvedAgencies.filter((agency) =>
    (agency.serviceCapabilities || []).includes(resaleRequestType)
  );

  const workingStatusLabel = {
    yes: "Fully working",
    partially: "Partially working",
    no: "Not working",
  };

  const categoryLabel = {
    mobile: "Mobile phones",
    computer: "Laptops & computers",
    accessories: "Chargers & accessories",
    appliances: "Electronic appliances",
    television: "TVs & monitors",
    other: "Other electronics",
  };

  return (
    <main
      className="py-5"
      style={{
        backgroundColor: colors.cream,
        color: colors.dark,
        minHeight: "75vh",
      }}
    >
      <div className="container">
        <div
          className="text-center mb-5 mx-auto"
          style={{ maxWidth: "700px" }}
        >
          <span
            className="badge rounded-pill px-3 py-2 mb-3"
            style={{
              backgroundColor: "rgba(115, 121, 66, 0.13)",
              color: colors.olive,
              letterSpacing: "1px",
            }}
          >
            <i className="bi bi-cpu me-2"></i>
            SMART DEVICE ASSESSMENT
          </span>

          <h1
            className="fw-bold mb-3"
            style={{ fontSize: "clamp(2rem, 5vw, 3.3rem)" }}
          >
            Give your device a{" "}
            <span style={{ color: colors.olive }}>second chance.</span>
          </h1>

          <p className="text-secondary mb-0" style={{ lineHeight: 1.8 }}>
            Upload a photo and tell us about your electronic item to explore
            possible reuse, repair, resale, parts recovery, and recycling
            options.
          </p>
        </div>

        <div className="row justify-content-center">
          <div className="col-lg-10 col-xl-9">
            <div
              className="card border-0 rounded-4 overflow-hidden"
              style={{
                backgroundColor: colors.white,
                boxShadow: "0 12px 40px rgba(52, 53, 37, 0.08)",
              }}
            >
              <div className="row g-0">
                <div
                  className="col-lg-5 p-4 p-md-5"
                  style={{
                    backgroundColor: "rgba(115, 121, 66, 0.08)",
                  }}
                >
                  <h2 className="h4 fw-bold mb-2">01. Add a photo</h2>

                  <p className="small text-secondary mb-4">
                    A clear photo helps identify your electronic item.
                  </p>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-100 rounded-4 d-flex flex-column align-items-center justify-content-center p-3"
                    style={{
                      minHeight: "280px",
                      border: `2px dashed ${colors.olive}`,
                      backgroundColor: colors.white,
                      color: colors.dark,
                      cursor: "pointer",
                    }}
                  >
                    {preview ? (
                      <img
                        src={preview}
                        alt="Selected electronic device"
                        className="w-100 rounded-3"
                        style={{
                          height: "240px",
                          objectFit: "contain",
                        }}
                      />
                    ) : (
                      <>
                        <i
                          className="bi bi-cloud-arrow-up mb-3"
                          style={{
                            fontSize: "3rem",
                            color: colors.olive,
                          }}
                        ></i>

                        <span className="fw-semibold">
                          Click to upload a photo
                        </span>

                        <span className="small text-secondary mt-2">
                          JPG, PNG, or WebP · Max 5 MB
                        </span>
                      </>
                    )}
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    onChange={handleImageChange}
                    className="d-none"
                  />

                  {image && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={handleVerifyImage}
                        disabled={verifyLoading || verified}
                        className="btn w-100 rounded-pill py-2 fw-semibold text-white"
                        style={{
                          backgroundColor: verified
                            ? colors.olive
                            : colors.burgundy,
                        }}
                      >
                        {verifyLoading ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            Checking image...
                          </>
                        ) : verified ? (
                          <>
                            <i className="bi bi-check-circle me-2"></i>
                            Image Verified
                          </>
                        ) : (
                          <>
                            <i className="bi bi-stars me-2"></i>
                            Verify Image with AI
                          </>
                        )}
                      </button>

                      {verifyMessage && (
                        <div
                          className={`alert mt-3 ${
                            verified ? "alert-success" : "alert-warning"
                          }`}
                          role="alert"
                        >
                          <strong>
                            {verified
                              ? "Verification successful"
                              : "Verification result"}
                          </strong>

                          <div className="small mt-1">
                            {verifyMessage}
                          </div>

                          {verificationResult?.reason && (
                            <div className="small mt-2">
                              {verificationResult.reason}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {preview && (
                    <button
                      type="button"
                      onClick={() => {
                        setImage(null);
                        setPreview("");
                        setDeviceName("");
                        setCategory("");
                        setAiSuggested(false);
                        setVerified(false);
                        setVerifyMessage("");
                        setVerificationResult(null);
                        setRecommendation(null);
                        resetRequestSelections();

                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      className="btn btn-sm mt-3"
                      style={{ color: colors.burgundy }}
                    >
                      <i className="bi bi-trash me-2"></i>
                      Remove photo
                    </button>
                  )}

                  <div className="rounded-3 p-3 mt-4 bg-white">
                    <div className="d-flex gap-2 align-items-start">
                      <i
                        className="bi bi-info-circle mt-1"
                        style={{ color: colors.olive }}
                      ></i>

                      <p className="small text-secondary mb-0">
                        ReViveX uses AI to verify that your uploaded image
                        contains an electronic device before you continue.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="col-lg-7 p-4 p-md-5">
                  <h2 className="h4 fw-bold mb-2">02. Device details</h2>

                  <p className="small text-secondary mb-4">
                    Tell us a little about your electronic item.
                  </p>

                  {verified && aiSuggested && (
                    <div
                      className="alert d-flex align-items-center gap-2 py-2 small"
                      style={{
                        backgroundColor: "rgba(115, 121, 66, 0.1)",
                        borderColor: "rgba(115, 121, 66, 0.25)",
                        color: colors.olive,
                      }}
                    >
                      <i className="bi bi-stars fs-5"></i>
                      <span>
                        Gemini AI has suggested the device name and category.
                        You can edit either field if needed.
                      </span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <label className="form-label fw-semibold mb-0">
                          Device name <span className="text-danger">*</span>
                        </label>

                        {aiSuggested && (
                          <span
                            className="badge rounded-pill"
                            style={{
                              backgroundColor: "rgba(115, 121, 66, 0.12)",
                              color: colors.olive,
                            }}
                          >
                            <i className="bi bi-stars me-1"></i>
                            AI suggested · Editable
                          </span>
                        )}
                      </div>

                      <input
                        type="text"
                        className="form-control rounded-3 py-3"
                        placeholder="e.g. Samsung Galaxy phone"
                        value={deviceName}
                        onChange={(event) => {
                          setDeviceName(event.target.value);
                          setRecommendation(null);
                        }}
                        required
                      />
                    </div>

                    <div className="mb-4">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <label className="form-label fw-semibold mb-0">
                          Device category <span className="text-danger">*</span>
                        </label>

                        {aiSuggested && (
                          <span
                            className="badge rounded-pill"
                            style={{
                              backgroundColor: "rgba(115, 121, 66, 0.12)",
                              color: colors.olive,
                            }}
                          >
                            <i className="bi bi-stars me-1"></i>
                            AI suggested · Editable
                          </span>
                        )}
                      </div>

                      <select
                        className="form-select rounded-3 py-3"
                        value={category}
                        onChange={(event) => {
                          setCategory(event.target.value);
                          setRecommendation(null);
                        }}
                        required
                      >
                        <option value="">Choose a category</option>
                        <option value="mobile">Mobile phones</option>
                        <option value="computer">Laptops & computers</option>
                        <option value="accessories">Chargers & accessories</option>
                        <option value="appliances">Electronic appliances</option>
                        <option value="television">TVs & monitors</option>
                        <option value="other">Other electronics</option>
                      </select>
                    </div>

                    <div className="mb-4">
                      <label className="form-label fw-semibold">
                        Overall condition{" "}
                        <span className="text-danger">*</span>
                      </label>

                      <div className="row g-2">
                        {[
                          {
                            value: "excellent",
                            label: "Excellent",
                            icon: "bi-stars",
                          },
                          {
                            value: "good",
                            label: "Good",
                            icon: "bi-check-circle",
                          },
                          {
                            value: "damaged",
                            label: "Damaged",
                            icon: "bi-tools",
                          },
                        ].map((item) => (
                          <div className="col-4" key={item.value}>
                            <button
                              type="button"
                              onClick={() => {
                                setCondition(item.value);
                                setRecommendation(null);
                              }}
                              className="w-100 rounded-3 p-2 h-100"
                              style={{
                                border: `1px solid ${
                                  condition === item.value
                                    ? colors.olive
                                    : "#deded1"
                                }`,
                                backgroundColor:
                                  condition === item.value
                                    ? "rgba(115, 121, 66, 0.12)"
                                    : colors.white,
                                color: colors.dark,
                              }}
                            >
                              <i
                                className={`bi ${item.icon} d-block fs-5 mb-2`}
                              ></i>

                              <span className="small fw-semibold">
                                {item.label}
                              </span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="form-label fw-semibold">
                        Does the device work?{" "}
                        <span className="text-danger">*</span>
                      </label>

                      <div className="d-flex flex-wrap gap-3">
                        {[
                          { value: "yes", label: "Yes, it works" },
                          { value: "partially", label: "Partially" },
                          { value: "no", label: "No, it doesn't" },
                        ].map((item) => (
                          <label
                            key={item.value}
                            className="d-flex align-items-center gap-2"
                            style={{ cursor: "pointer" }}
                          >
                            <input
                              className="form-check-input mt-0"
                              type="radio"
                              name="working"
                              value={item.value}
                              checked={working === item.value}
                              onChange={(event) => {
                                setWorking(event.target.value);
                                setRecommendation(null);
                              }}
                              required
                            />

                            <span className="small">{item.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="form-label fw-semibold">
                        Additional details{" "}
                        <span className="text-secondary fw-normal">
                          (Optional)
                        </span>
                      </label>

                      <textarea
                        className="form-control rounded-3"
                        rows="3"
                        placeholder="Mention faults, age, or missing parts..."
                        value={description}
                        onChange={(event) => {
                          setDescription(event.target.value);
                          setRecommendation(null);
                        }}
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      disabled={!verified || verifyLoading}
                      className="btn w-100 rounded-pill py-3 fw-semibold text-white"
                      style={{
                        backgroundColor: verified ? colors.olive : "#999999",
                        cursor: verified ? "pointer" : "not-allowed",
                      }}
                    >
                      <i className="bi bi-lightbulb me-2"></i>
                      Find My Options
                    </button>

                    <p className="text-center small text-secondary mt-3 mb-0">
                      <i className="bi bi-shield-check me-1"></i>
                      Your image is checked by AI. The temporary verification
                      upload is deleted after processing. The image is stored
                      when you submit a request.
                    </p>
                  </form>
                </div>
              </div>
            </div>

            {recommendation && (
              <div
                className="card border-0 rounded-4 mt-4 p-4 p-md-5"
                style={{
                  backgroundColor: colors.white,
                  boxShadow: "0 12px 35px rgba(52, 53, 37, 0.08)",
                }}
              >
                <div className="d-flex flex-column flex-sm-row gap-3 align-items-sm-start">
                  <div
                    className="rounded-4 d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{
                      width: "60px",
                      height: "60px",
                      backgroundColor: "rgba(115, 121, 66, 0.12)",
                      color: recommendation.color,
                    }}
                  >
                    <i className={`bi ${recommendation.icon} fs-2`}></i>
                  </div>

                  <div className="flex-grow-1">
                    <span
                      className="small fw-bold text-uppercase"
                      style={{
                        color: colors.olive,
                        letterSpacing: "1px",
                      }}
                    >
                      SUGGESTED NEXT STEP
                    </span>

                    <h2 className="h3 fw-bold mt-2 mb-3">
                      {recommendation.title}
                    </h2>

                    <p style={{ color: "#777766", lineHeight: 1.8 }}>
                      {recommendation.description}
                    </p>

                    <div
                      className="rounded-3 p-3 mb-4"
                      style={{ backgroundColor: colors.cream }}
                    >
                      <p className="small mb-1">
                        <strong>Device:</strong> {deviceName}
                      </p>

                      <p className="small mb-1">
                        <strong>Category:</strong>{" "}
                        {categoryLabel[category] || category}
                      </p>

                      <p className="small mb-0">
                        <strong>Working status:</strong>{" "}
                        {workingStatusLabel[working]}
                      </p>
                    </div>

                    <p className="small text-secondary">
                      This is a preliminary rule-based suggestion, not a
                      confirmed assessment of the device. You can choose any
                      available ReViveX service regardless of this suggestion.
                    </p>

                    {recommendation.title === "Repair Assessment" && (
                      <div
                        className="rounded-4 p-3 p-md-4 mb-4"
                        style={{ backgroundColor: colors.cream }}
                      >
                        <h3 className="h5 fw-bold mb-2">
                          Repair & Refurbish
                        </h3>

                        <p className="small text-secondary mb-3">
                          Select an admin-approved repairer who currently
                          offers repair services.
                        </p>

                        {providersLoading && (
                          <div className="text-secondary small">
                            <span className="spinner-border spinner-border-sm me-2" />
                            Loading approved repairers and agencies...
                          </div>
                        )}

                        {!providersLoading &&
                          approvedRepairers.length === 0 && (
                            <div className="alert alert-info small">
                              No approved repairers with available services
                              are currently listed.
                            </div>
                          )}

                        {providersError && (
                          <div className="alert alert-warning small">
                            {providersError}
                          </div>
                        )}

                        <div className="row g-3">
                          {approvedRepairers.map((provider) => {
                            const availableServices =
                              getAvailableServices(provider);

                            return (
                              <div className="col-md-6" key={provider._id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedRepairerId(provider._id)
                                  }
                                  className="card w-100 h-100 text-start p-3"
                                  style={{
                                    border:
                                      selectedRepairerId === provider._id
                                        ? `2px solid ${colors.olive}`
                                        : "1px solid #deded1",
                                    backgroundColor:
                                      selectedRepairerId === provider._id
                                        ? "rgba(115, 121, 66, 0.08)"
                                        : colors.white,
                                    borderRadius: "14px",
                                  }}
                                >
                                  <div className="d-flex justify-content-between align-items-start gap-2">
                                    <strong>{provider.businessName}</strong>

                                    {selectedRepairerId === provider._id && (
                                      <i
                                        className="bi bi-check-circle-fill"
                                        style={{ color: colors.olive }}
                                      />
                                    )}
                                  </div>

                                  <span className="small text-secondary mt-2">
                                    <i className="bi bi-geo-alt me-1" />
                                    {provider.businessAddress},{" "}
                                    {provider.city}
                                  </span>

                                  <span className="small text-secondary mt-1">
                                    <i className="bi bi-telephone me-1" />
                                    {provider.phone}
                                  </span>

                                  <div className="mt-3">
                                    <span className="small fw-semibold">
                                      Available services:
                                    </span>

                                    <div className="d-flex flex-wrap gap-1 mt-2">
                                      {availableServices.map(
                                        (item, index) => (
                                          <span
                                            key={`${item.name}-${index}`}
                                            className="badge rounded-pill"
                                            style={{
                                              backgroundColor: colors.cream,
                                              color: colors.olive,
                                              border: `1px solid ${colors.olive}`,
                                            }}
                                          >
                                            {item.name}
                                          </span>
                                        )
                                      )}
                                    </div>
                                  </div>

                                  <span className="small text-secondary mt-2">
                                    {provider.experience || 0} years experience
                                  </span>
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        {selectedRepairerId && (
                          <div className="mt-4">
                            <MapPicker
                              title="Pickup Location"
                              value={repairLocation}
                              onChange={(location) => setRepairLocation(location)}
                            />
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={handleRepairRequest}
                          disabled={
                            requestLoading ||
                            !!requestNumber ||
                            !selectedRepairerId ||
                            !repairLocation.address ||
                            repairLocation.latitude === "" ||
                            repairLocation.longitude === ""
                          }
                          className="btn rounded-pill px-4 py-2 mt-3 text-white"
                          style={{ backgroundColor: colors.olive }}
                        >
                          {requestLoading
                            ? "Submitting..."
                            : requestNumber
                              ? "Request Submitted"
                              : !selectedRepairerId
                                ? "Choose a Repairer First"
                                : !repairLocation.address ||
                                    repairLocation.latitude === "" ||
                                    repairLocation.longitude === ""
                                  ? "Select Pickup Location"
                                : "Submit Repair Request"}
                        </button>

                        {requestMessage && (
                          <div className="alert alert-info mt-3 mb-0">
                            {requestMessage}

                            {requestNumber && (
                              <div className="fw-bold mt-2">
                                Request Number: {requestNumber}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div
                      className="rounded-4 p-3 p-md-4 mb-4"
                      style={{
                        backgroundColor: colors.cream,
                        border: "1px solid rgba(115, 121, 66, 0.2)",
                      }}
                    >
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <i
                          className="bi bi-arrow-left-right fs-4"
                          style={{ color: colors.olive }}
                        ></i>

                        <h3 className="h5 fw-bold mb-0">
                          Resale & Parts Recovery
                        </h3>
                      </div>

                      <p className="small text-secondary mb-3">
                        Want to sell your device instead of repairing or
                        recycling it? Choose how you would like to sell it.
                        Approved agencies will inspect the device and make
                        an offer.
                      </p>

                      <div className="row g-3 mb-4">
                        <div className="col-md-6">
                          <button
                            type="button"
                            onClick={() => {
                              setResaleRequestType("whole-device-resale");
                              setSelectedAgencyId("");
                              setResaleMessage("");
                              setResaleRequestNumber("");
                            }}
                            className="w-100 h-100 text-start rounded-4 p-3"
                            style={{
                              border:
                                resaleRequestType === "whole-device-resale"
                                  ? `2px solid ${colors.olive}`
                                  : "1px solid #d7d4c7",
                              backgroundColor:
                                resaleRequestType === "whole-device-resale"
                                  ? "rgba(115, 121, 66, 0.1)"
                                  : colors.white,
                              color: colors.dark,
                            }}
                          >
                            <i
                              className="bi bi-phone fs-3 mb-2 d-block"
                              style={{ color: colors.olive }}
                            ></i>

                            <strong>Sell Whole Device</strong>

                            <p className="small text-secondary mb-0 mt-2">
                              Sell your complete device, whether it is fully
                              working, partially working, or damaged.
                            </p>
                          </button>
                        </div>

                        <div className="col-md-6">
                          <button
                            type="button"
                            onClick={() => {
                              setResaleRequestType("parts-recovery");
                              setSelectedAgencyId("");
                              setResaleMessage("");
                              setResaleRequestNumber("");
                            }}
                            className="w-100 h-100 text-start rounded-4 p-3"
                            style={{
                              border:
                                resaleRequestType === "parts-recovery"
                                  ? `2px solid ${colors.olive}`
                                  : "1px solid #d7d4c7",
                              backgroundColor:
                                resaleRequestType === "parts-recovery"
                                  ? "rgba(115, 121, 66, 0.1)"
                                  : colors.white,
                              color: colors.dark,
                            }}
                          >
                            <i
                              className="bi bi-cpu fs-3 mb-2 d-block"
                              style={{ color: colors.burgundy }}
                            ></i>

                            <strong>Sell Usable Parts</strong>

                            <p className="small text-secondary mb-0 mt-2">
                              Let an agency inspect your device and make
                              separate offers for recoverable components.
                            </p>
                          </button>
                        </div>
                      </div>

                      {resaleRequestType && (
                        <>
                          <h4 className="h6 fw-bold mb-3">
                            Choose an approved agency
                          </h4>

                          {providersLoading && (
                            <div className="small text-secondary mb-3">
                              <span className="spinner-border spinner-border-sm me-2" />
                              Loading approved agencies...
                            </div>
                          )}

                          {!providersLoading &&
                            filteredAgencies.length === 0 && (
                              <div className="alert alert-info small">
                                No approved agencies currently offer this
                                service. Please check again later.
                              </div>
                            )}

                          <div className="row g-3">
                            {filteredAgencies.map((agency) => (
                              <div className="col-md-6" key={agency._id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedAgencyId(agency._id)
                                  }
                                  className="card w-100 h-100 text-start p-3"
                                  style={{
                                    border:
                                      selectedAgencyId === agency._id
                                        ? `2px solid ${colors.olive}`
                                        : "1px solid #deded1",
                                    backgroundColor:
                                      selectedAgencyId === agency._id
                                        ? "rgba(115, 121, 66, 0.08)"
                                        : colors.white,
                                    borderRadius: "14px",
                                  }}
                                >
                                  <div className="d-flex justify-content-between align-items-start gap-2">
                                    <strong>{agency.businessName}</strong>

                                    {selectedAgencyId === agency._id && (
                                      <i
                                        className="bi bi-check-circle-fill"
                                        style={{ color: colors.olive }}
                                      />
                                    )}
                                  </div>

                                  <span className="small text-secondary mt-2">
                                    <i className="bi bi-geo-alt me-1" />
                                    {agency.businessAddress},{" "}
                                    {agency.city}
                                  </span>

                                  <span className="small text-secondary mt-1">
                                    <i className="bi bi-telephone me-1" />
                                    {agency.phone}
                                  </span>

                                  <span
                                    className="badge rounded-pill mt-3 align-self-start"
                                    style={{
                                      backgroundColor: "rgba(115, 121, 66, 0.12)",
                                      color: colors.olive,
                                    }}
                                  >
                                    <i className="bi bi-patch-check-fill me-1"></i>
                                    Admin approved
                                  </span>
                                </button>
                              </div>
                            ))}
                          </div>

                          {selectedAgencyId && (
                            <div className="mt-4">
                              <MapPicker
                                title="Pickup Location"
                                value={collectionLocation}
                                onChange={(location) => {
                                  setCollectionLocation(location);
                                  setCollectionAddress(location.address || "");
                                }}
                              />
                            </div>
                          )}

                          <div className="rounded-3 p-3 mt-3 bg-white">
                            <p className="small text-secondary mb-0">
                              <i className="bi bi-info-circle me-2"></i>
                              The agency will physically inspect your device.
                              For parts recovery, it will assess individual
                              components and send you separate offers.
                              Submitting this request does not guarantee a
                              purchase price.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={handleResaleRequest}
                            disabled={
                              resaleLoading ||
                              !!resaleRequestNumber ||
                              !selectedAgencyId ||
                              !collectionLocation.address ||
                              collectionLocation.latitude === "" ||
                              collectionLocation.longitude === ""
                            }
                            className="btn rounded-pill px-4 py-2 mt-3 text-white"
                            style={{ backgroundColor: colors.olive }}
                          >
                            {resaleLoading
                              ? "Submitting..."
                              : resaleRequestNumber
                                ? "Request Submitted"
                                : "Submit Resale Request"}
                          </button>

                          {resaleMessage && (
                            <div
                              className="alert alert-info mt-3 mb-0"
                              role="alert"
                            >
                              {resaleMessage}

                              {resaleRequestNumber && (
                                <div className="fw-bold mt-2">
                                  Request Number: {resaleRequestNumber}
                                </div>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    <div className="d-flex flex-column flex-sm-row gap-2 mt-3">
                      <button
                        type="button"
                        onClick={resetForm}
                        className="btn rounded-pill px-4 py-2"
                        style={{
                          border: `1px solid ${colors.burgundy}`,
                          color: colors.burgundy,
                        }}
                      >
                        Assess another device
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="text-center mt-4">
              <Link
                to="/"
                className="text-decoration-none"
                style={{ color: colors.burgundy }}
              >
                <i className="bi bi-arrow-left me-2"></i>
                Back to homepage
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
