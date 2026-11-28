import { Link } from "react-router-dom";

const C = {
  olive: "#737942",
  cream: "#F6F0E3",
  burgundy: "#702D3B",
  dark: "#343525",
  white: "#FFFDF8",
};

const services = [
  {
    icon: "bi-arrow-left-right",
    title: "Reuse & Exchange",
    description:
      "Give your unwanted electronic devices a second life. Submit a device for resale or parts recovery and connect with an approved agency.",
    action: "Start an exchange",
    link: "/identify",
    color: C.olive,
  },
  {
    icon: "bi-tools",
    title: "Repair & Refurbish",
    description:
      "Choose an approved repairer to diagnose, repair or refurbish your electronic device instead of discarding it.",
    action: "Find repair services",
    link: "/approved-providers",
    color: C.burgundy,
  },
  {
    icon: "bi-recycle",
    title: "Responsible Recycling",
    description:
      "When a device cannot be reused or repaired, help ensure it reaches an appropriate e-waste recycling facility.",
    action: "Explore providers",
    link: "/approved-providers",
    color: C.olive,
  },
];

export default function Services() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background: C.cream,
        color: C.dark,
      }}
    >
      <section className="py-5">
        <div className="container py-md-4">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 720 }}>
            <p
              className="text-uppercase fw-bold small mb-2"
              style={{ color: C.olive, letterSpacing: "2px" }}
            >
              What ReViveX offers
            </p>

            <h1 className="display-5 fw-bold mb-3">
              Give electronics a <span style={{ color: C.olive }}>new life</span>
            </h1>

            <p className="lead text-secondary mb-0">
              Choose a sustainable path for your unused or damaged electronic
              devices. Reuse, repair, exchange or recycle responsibly.
            </p>
          </div>

          <div className="row g-4">
            {services.map((service) => (
              <div className="col-12 col-md-6 col-lg-4" key={service.title}>
                <article
                  className="h-100 p-4 p-lg-4 rounded-4 shadow-sm d-flex flex-column"
                  style={{
                    background: C.white,
                    border: "1px solid #E8E2D5",
                  }}
                >
                  <div
                    className="d-flex align-items-center justify-content-center rounded-3 mb-4"
                    style={{
                      width: 62,
                      height: 62,
                      background: `${service.color}18`,
                      color: service.color,
                      fontSize: 28,
                    }}
                  >
                    <i className={`bi ${service.icon}`} />
                  </div>

                  <h3 className="h4 fw-bold mb-3">{service.title}</h3>

                  <p className="text-secondary lh-lg flex-grow-1">
                    {service.description}
                  </p>

                  <Link
                    to={service.link}
                    className="btn rounded-pill text-white mt-3 align-self-start px-4 py-2"
                    style={{ background: service.color }}
                  >
                    {service.action}
                    <i className="bi bi-arrow-right ms-2" />
                  </Link>
                </article>
              </div>
            ))}
          </div>

          <div
            className="rounded-4 p-4 p-md-5 mt-5 text-center"
            style={{ background: C.dark, color: C.white }}
          >
            <h2 className="h3 fw-bold mb-3">
              Not sure what to do with your device?
            </h2>

            <p className="mb-4" style={{ color: "#E2E0D4" }}>
              Upload a picture and let ReViveX AI help identify your electronic
              device and guide you towards a suitable option.
            </p>

            <Link
              to="/identify"
              className="btn rounded-pill px-4 py-3 fw-semibold"
              style={{ background: C.cream, color: C.dark }}
            >
              <i className="bi bi-camera me-2" />
              Identify My Device
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}