
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  getMyRepairRequests,
  createRepairCheckoutSession,
  decideRepairQuote,
  verifyRepairPayment,
} from "../services/repairService";

const C = {
  olive: "#737942",
  cream: "#F6F0E3",
  burgundy: "#702D3B",
  dark: "#343525",
  white: "#FFFDF8",
};

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatAmount = (amount) => {
  if (amount === null || amount === undefined) return "Not quoted";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
};

const getPaymentBadge = (status) => {
  switch (status) {
    case "Paid":
      return { label: "Payment completed", color: "#287A45" };
    case "Failed":
      return { label: "Payment failed", color: C.burgundy };
    default:
      return { label: "Payment pending", color: "#A16A18" };
  }
};

const getDecisionStatus = (request) => {
  if (typeof request.quoteDecision === "string") {
    return ["Accepted", "Rejected"].includes(request.quoteDecision)
      ? request.quoteDecision
      : "Pending";
  }

  const savedDecision =
    request.quoteDecision?.status ||
    request.quoteDecision?.decision;

  if (savedDecision === "Accepted" || savedDecision === "Rejected") {
    return savedDecision;
  }

  // Fallback for existing or partially updated requests.
  if (
    [
      "Offer Accepted",
      "In Progress",
      "Delivery Scheduled",
      "Delivered",
      "Awaiting Payment",
      "Completed",
    ].includes(request.status)
  ) {
    return "Accepted";
  }

  if (
    ["Offer Rejected", "Return Scheduled", "Returned"].includes(request.status)
  ) {
    return "Rejected";
  }

  return "Pending";
};

export default function MyRepairRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payingId, setPayingId] = useState(null);
  const [decisionId, setDecisionId] = useState(null);
  const [notice, setNotice] = useState("");

  const [searchParams] = useSearchParams();

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getMyRepairRequests();
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your repair requests. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  useEffect(() => {
    const paymentResult = searchParams.get("payment");
    const sessionId = searchParams.get("session_id");

    if (paymentResult === "success") {
      const verifyPayment = async () => {
        try {
          if (sessionId) {
            const result = await verifyRepairPayment(sessionId);
            setNotice(
              result.paymentStatus === "Paid"
                ? "Payment successful."
                : "Payment is being confirmed."
            );
          } else {
            setNotice("Payment successful.");
          }
        } catch (err) {
          setNotice(
            err.response?.data?.message ||
              "Payment successful. Status is being confirmed."
          );
        } finally {
          await loadRequests();
        }
      };

      verifyPayment();
    } else if (paymentResult === "cancelled") {
      setNotice("Payment was cancelled. You can try again when you're ready.");
    }
  }, [searchParams, loadRequests]);

  useEffect(() => {
    const requestNumber = searchParams.get("request");
    if (!requestNumber) return;

    window.setTimeout(() => {
      document
        .getElementById(`repair-request-${requestNumber}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 450);
  }, [searchParams, requests]);

  const handleDecision = async (request, decision) => {
    const actionText =
      decision === "Accepted" ? "accept this repair quotation" : "reject this repair quotation";

    if (!window.confirm(`Are you sure you want to ${actionText}?`)) {
      return;
    }

    try {
      setDecisionId(request._id);
      setError("");
      setNotice("");

      const result = await decideRepairQuote(request._id, decision);

      setNotice(
        result?.data?.message ||
          result?.message ||
          `Quotation ${decision.toLowerCase()} successfully.`
      );

      await loadRequests();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update your quotation decision."
      );
    } finally {
      setDecisionId(null);
    }
  };

  const handlePayment = async (request) => {
    try {
      setPayingId(request._id);
      setError("");
      setNotice("");

      const result = await createRepairCheckoutSession(request._id);
      const checkoutData = result.data || result;

      if (!checkoutData.url) {
        throw new Error(
          checkoutData.message || "Stripe Checkout URL was not returned."
        );
      }

      window.location.href = checkoutData.url;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to start the payment. Please try again."
      );
      setPayingId(null);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.cream,
        padding: "40px 20px",
        color: C.dark,
      }}
    >
      <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
        <div style={{ marginBottom: "30px" }}>
          <p
            style={{
              color: C.olive,
              fontWeight: "700",
              textTransform: "uppercase",
              letterSpacing: "1.5px",
              fontSize: "12px",
              marginBottom: "8px",
            }}
          >
            Your ReViveX account
          </p>

          <h1 style={{ fontSize: "30px", margin: "0 0 10px" }}>
            My Repair Requests
          </h1>

          <p style={{ color: "#68685C", margin: 0 }}>
            Track your repair requests, review quotations and make payments
            securely.
          </p>
        </div>

        {notice && (
          <div
            style={{
              background: C.white,
              borderLeft: `4px solid ${C.olive}`,
              padding: "14px 16px",
              borderRadius: "8px",
              marginBottom: "20px",
              lineHeight: 1.5,
            }}
          >
            {notice}
          </div>
        )}

        {error && (
          <div
            style={{
              background: "#FCEBEC",
              color: C.burgundy,
              padding: "14px 16px",
              borderRadius: "8px",
              marginBottom: "20px",
            }}
          >
            {error}
          </div>
        )}

        <div style={{ textAlign: "right", marginBottom: "18px" }}>
          <button
            onClick={loadRequests}
            disabled={loading}
            style={{
              background: C.olive,
              color: C.white,
              border: "none",
              padding: "10px 18px",
              borderRadius: "7px",
              cursor: loading ? "not-allowed" : "pointer",
              fontWeight: "600",
            }}
          >
            {loading ? "Refreshing..." : "Refresh requests"}
          </button>
        </div>

        {loading ? (
          <div
            style={{
              background: C.white,
              padding: "35px",
              textAlign: "center",
              borderRadius: "12px",
            }}
          >
            Loading your repair requests...
          </div>
        ) : requests.length === 0 ? (
          <div
            style={{
              background: C.white,
              padding: "45px 25px",
              textAlign: "center",
              borderRadius: "12px",
            }}
          >
            <h3 style={{ marginTop: 0 }}>No repair requests yet</h3>
            <p style={{ color: "#68685C" }}>
              Your submitted repair requests will appear here.
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "20px" }}>
            {requests.map((request) => {
              const paymentStatus = request.payment?.status || "Pending";
              const badge = getPaymentBadge(paymentStatus);
              const decisionStatus = getDecisionStatus(request);

              const hasQuote =
                request.quote?.amount !== null &&
                request.quote?.amount !== undefined &&
                Number(request.quote.amount) > 0;

              // Payment is available only after acceptance and delivery.
              const canPay =
                hasQuote &&
                decisionStatus === "Accepted" &&
                (
                  request.status === "Awaiting Payment" ||
                  request.delivery?.status === "Delivered"
                ) &&
                paymentStatus !== "Paid";

              const canDecide =
                hasQuote &&
                request.status === "Quoted" &&
                decisionStatus === "Pending";

              return (
                <div
                  key={request._id}
                  id={`repair-request-${request.requestNumber}`}
                  style={{
                    background: C.white,
                    borderRadius: "12px",
                    padding: "24px",
                    boxShadow: "0 3px 14px rgba(52,53,37,0.06)",
                    border: "1px solid #E8E2D5",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      flexWrap: "wrap",
                      gap: "12px",
                      marginBottom: "18px",
                    }}
                  >
                    <div>
                      <h2 style={{ fontSize: "20px", margin: "0 0 6px" }}>
                        {request.deviceName}
                      </h2>
                      <p
                        style={{
                          color: "#77776B",
                          fontSize: "13px",
                          margin: 0,
                        }}
                      >
                        Request: {request.requestNumber}
                      </p>
                    </div>

                    <span
                      style={{
                        background: "#F0F0E7",
                        color: C.olive,
                        padding: "7px 12px",
                        borderRadius: "20px",
                        fontSize: "12px",
                        fontWeight: "700",
                      }}
                    >
                      {request.status}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(190px, 1fr))",
                      gap: "16px",
                      marginBottom: "18px",
                    }}
                  >
                    <div>
                      <p style={labelStyle}>Issue reported</p>
                      <p style={valueStyle}>{request.issue}</p>
                    </div>

                    <div>
                      <p style={labelStyle}>Request date</p>
                      <p style={valueStyle}>
                        {formatDate(request.createdAt)}
                      </p>
                    </div>

                    <div>
                      <p style={labelStyle}>Submitted to</p>
                      <p style={valueStyle}>
                        {request.repairProvider?.businessName ||
                          request.repairerId?.name ||
                          "Repair provider"}
                        {request.repairProvider?.city
                          ? ` · ${request.repairProvider.city}`
                          : ""}
                      </p>
                    </div>

                    <div>
                      <p style={labelStyle}>Quotation amount</p>
                      <p style={{ ...valueStyle, fontWeight: "700" }}>
                        {hasQuote
                          ? formatAmount(request.quote.amount)
                          : "Awaiting quotation"}
                      </p>
                    </div>
                  </div>

                  {request.quote?.notes && (
                    <div
                      style={{
                        background: "#F7F4EC",
                        padding: "14px",
                        borderRadius: "8px",
                        marginBottom: "18px",
                      }}
                    >
                      <p style={{ ...labelStyle, marginBottom: "6px" }}>
                        Repairer's quotation notes
                      </p>
                      <p style={{ margin: 0, lineHeight: 1.5 }}>
                        {request.quote.notes}
                      </p>
                    </div>
                  )}

                  {hasQuote && (
                    <div
                      style={{
                        background: "#F7F4EC",
                        padding: "14px",
                        borderRadius: "8px",
                        marginBottom: "18px",
                      }}
                    >
                      <p style={{ ...labelStyle, marginBottom: "6px" }}>
                        Your quotation decision
                      </p>

                      <p
                        style={{
                          margin: 0,
                          fontWeight: "700",
                          color:
                            decisionStatus === "Accepted"
                              ? "#287A45"
                              : decisionStatus === "Rejected"
                                ? C.burgundy
                                : "#A16A18",
                        }}
                      >
                        {decisionStatus === "Accepted"
                          ? "You accepted this quotation."
                          : decisionStatus === "Rejected"
                            ? "You rejected this quotation."
                            : "Please review and respond to this quotation."}
                      </p>

                      {canDecide && (
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "10px",
                            marginTop: "14px",
                          }}
                        >
                          <button
                            onClick={() =>
                              handleDecision(request, "Accepted")
                            }
                            disabled={decisionId === request._id}
                            style={{
                              background: C.olive,
                              color: C.white,
                              border: "none",
                              borderRadius: "7px",
                              padding: "11px 20px",
                              fontWeight: "700",
                              cursor: "pointer",
                              opacity: decisionId === request._id ? 0.7 : 1,
                            }}
                          >
                            {decisionId === request._id
                              ? "Updating..."
                              : "Accept quotation"}
                          </button>

                          <button
                            onClick={() =>
                              handleDecision(request, "Rejected")
                            }
                            disabled={decisionId === request._id}
                            style={{
                              background: C.burgundy,
                              color: C.white,
                              border: "none",
                              borderRadius: "7px",
                              padding: "11px 20px",
                              fontWeight: "700",
                              cursor: "pointer",
                              opacity: decisionId === request._id ? 0.7 : 1,
                            }}
                          >
                            Reject quotation
                          </button>
                        </div>
                      )}

                      {decisionStatus === "Accepted" &&
                        request.status !== "Awaiting Payment" &&
                        request.status !== "Completed" && (
                          <p
                            style={{
                              fontSize: "13px",
                              color: "#68685C",
                              margin: "10px 0 0",
                            }}
                          >
                            Your quotation is accepted. Payment will become
                            available after the repairer completes the repair
                            and delivers your device.
                          </p>
                        )}

                      {decisionStatus === "Rejected" && (
                        <p
                          style={{
                            fontSize: "13px",
                            color: "#68685C",
                            margin: "10px 0 0",
                          }}
                        >
                          The repairer will arrange the return of your device.
                        </p>
                      )}
                    </div>
                  )}

                  {request.delivery?.status && (
                    <div
                      style={{
                        background: "#F7F4EC",
                        padding: "14px",
                        borderRadius: "8px",
                        marginBottom: "18px",
                      }}
                    >
                      <p style={{ ...labelStyle, marginBottom: "6px" }}>
                        Device delivery
                      </p>

                      {request.delivery.status === "Delivered" ? (
                        <p
                          style={{
                            margin: 0,
                            fontWeight: "700",
                            color: "#287A45",
                          }}
                        >
                          ✓ Device delivered
                        </p>
                      ) : request.delivery.status === "Scheduled" ? (
                        <>
                          <p
                            style={{
                              margin: 0,
                              fontWeight: "700",
                              color: C.olive,
                            }}
                          >
                            Delivery scheduled
                          </p>
                          {request.delivery.scheduledDate && (
                            <p
                              style={{
                                fontSize: "13px",
                                color: "#68685C",
                                margin: "5px 0 0",
                              }}
                            >
                              {formatDate(request.delivery.scheduledDate)}
                            </p>
                          )}
                        </>
                      ) : (
                        <p
                          style={{
                            margin: 0,
                            color: "#68685C",
                            fontWeight: "700",
                          }}
                        >
                          Delivery not scheduled
                        </p>
                      )}

                      {request.delivery.notes && (
                        <p
                          style={{
                            fontSize: "13px",
                            color: "#68685C",
                            margin: "8px 0 0",
                          }}
                        >
                          {request.delivery.notes}
                        </p>
                      )}
                    </div>
                  )}

                  {request.returnHandover?.status &&
                    request.returnHandover.status !== "Not Scheduled" && (
                      <div
                        style={{
                          background: "#F7F4EC",
                          padding: "14px",
                          borderRadius: "8px",
                          marginBottom: "18px",
                        }}
                      >
                        <p style={{ ...labelStyle, marginBottom: "6px" }}>
                          Device return
                        </p>

                        {request.returnHandover.status === "Returned" ? (
                          <p
                            style={{
                              margin: 0,
                              fontWeight: "700",
                              color: "#287A45",
                            }}
                          >
                            ✓ Device returned
                          </p>
                        ) : (
                          <>
                            <p
                              style={{
                                margin: 0,
                                fontWeight: "700",
                                color: C.burgundy,
                              }}
                            >
                              Return scheduled
                            </p>
                            {request.returnHandover.scheduledDate && (
                              <p
                                style={{
                                  fontSize: "13px",
                                  color: "#68685C",
                                  margin: "5px 0 0",
                                }}
                              >
                                {formatDate(request.returnHandover.scheduledDate)}
                              </p>
                            )}
                          </>
                        )}

                        {request.returnHandover.notes && (
                          <p
                            style={{
                              fontSize: "13px",
                              color: "#68685C",
                              margin: "8px 0 0",
                            }}
                          >
                            {request.returnHandover.notes}
                          </p>
                        )}
                      </div>
                    )}

                  <div
                    style={{
                      borderTop: "1px solid #E8E2D5",
                      paddingTop: "17px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <p style={{ ...labelStyle, marginBottom: "6px" }}>
                        Payment status
                      </p>
                      <span
                        style={{
                          color: badge.color,
                          fontWeight: "700",
                          fontSize: "14px",
                        }}
                      >
                        {badge.label}
                      </span>

                      {request.payment?.paidAt && (
                        <p
                          style={{
                            fontSize: "12px",
                            color: "#77776B",
                            margin: "5px 0 0",
                          }}
                        >
                          Paid on {formatDate(request.payment.paidAt)}
                        </p>
                      )}
                    </div>

                    {canPay && (
                      <button
                        onClick={() => handlePayment(request)}
                        disabled={payingId === request._id}
                        style={{
                          background: C.burgundy,
                          color: C.white,
                          border: "none",
                          borderRadius: "7px",
                          padding: "12px 22px",
                          fontWeight: "700",
                          cursor:
                            payingId === request._id
                              ? "not-allowed"
                              : "pointer",
                          opacity: payingId === request._id ? 0.7 : 1,
                        }}
                      >
                        {payingId === request._id
                          ? "Redirecting..."
                          : paymentStatus === "Failed"
                            ? "Try Payment Again"
                            : "Pay Now"}
                      </button>
                    )}

                    {paymentStatus === "Paid" && (
                      <span
                        style={{
                          color: "#287A45",
                          fontWeight: "700",
                          fontSize: "14px",
                        }}
                      >
                        ✓ Payment verified
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const labelStyle = {
  color: "#77776B",
  fontSize: "12px",
  fontWeight: "600",
  margin: "0 0 5px",
};

const valueStyle = {
  margin: 0,
  fontSize: "14px",
  lineHeight: 1.5,
};
