
import axios from "axios";

const API_URL = `${
  import.meta.env.VITE_API_URL || "http://localhost:5000"
}/api/repair-requests`;

const getAuthHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem("token")}`,
});

const getMultipartHeaders = () => ({
  ...getAuthHeaders(),
  "Content-Type": "multipart/form-data",
});

// Fetch all repair requests assigned to the logged-in repairer
export const getRepairRequests = async () => {
  const response = await axios.get(API_URL, {
    headers: getAuthHeaders(),
  });

  const payload = response.data;

  return Array.isArray(payload)
    ? payload
    : payload.data || payload.requests || [];
};

// Fetch repair requests belonging to the logged-in customer
export const getMyRepairRequests = async () => {
  const response = await axios.get(`${API_URL}/my-requests`, {
    headers: getAuthHeaders(),
  });

  const payload = response.data;

  return Array.isArray(payload)
    ? payload
    : payload.data || payload.requests || [];
};

// Schedule collection or confirm that the device has been collected
export const updateRepairCollection = async (id, collectionData) => {
  const response = await axios.put(
    `${API_URL}/${id}/collection`,
    collectionData,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Submit physical inspection details and optional inspection photos
export const submitRepairInspection = async (id, inspectionData) => {
  const formData = new FormData();

  formData.append("condition", inspectionData.condition || "");
  formData.append("faults", inspectionData.faults || "");
  formData.append("report", inspectionData.report || "");
  formData.append(
    "estimatedAmount",
    String(inspectionData.estimatedAmount || 0)
  );

  (inspectionData.photos || []).forEach((photo) => {
    formData.append("inspectionPhotos", photo);
  });

  const response = await axios.put(
    `${API_URL}/${id}/inspection`,
    formData,
    { headers: getMultipartHeaders() }
  );

  return response.data;
};

// Submit repair quotation after inspection
export const submitQuote = async (id, quoteData) => {
  const response = await axios.put(
    `${API_URL}/${id}/quote`,
    quoteData,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Customer accepts or rejects the repair quotation
export const decideRepairQuote = async (id, decision) => {
  const response = await axios.put(
    `${API_URL}/${id}/decision`,
    { decision },
    { headers: getAuthHeaders() }
  );

  return response.data;
};

export const verifyRepairPayment = async (sessionId) => {
  const response = await axios.post(
    `${API_URL}/payment/verify`,
    { sessionId },
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Update repair progress
export const updateRepairStatus = async (id, status, message = "") => {
  const response = await axios.put(
    `${API_URL}/${id}/status`,
    { status, message },
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Schedule return or confirm device handover after a rejected quote
export const updateRepairReturn = async (id, returnData) => {
  const response = await axios.put(
    `${API_URL}/${id}/return`,
    returnData,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Schedule delivery or confirm device delivery after repair
export const updateRepairDelivery = async (id, deliveryData) => {
  const response = await axios.put(
    `${API_URL}/${id}/delivery`,
    deliveryData,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Create a Stripe Checkout session after repair delivery
export const createRepairCheckoutSession = async (id) => {
  const response = await axios.post(
    `${API_URL}/${id}/checkout`,
    {},
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Create a customer repair request
export const createRepairRequest = async (requestData) => {
  const response = await axios.post(API_URL, requestData, {
    headers: getAuthHeaders(),
  });

  return response.data;
};
