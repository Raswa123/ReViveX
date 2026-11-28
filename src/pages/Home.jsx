import { Link } from "react-router-dom";

const colors = {
  olive: "#737942",
  cream: "#F6F0E3",
  burgundy: "#702D3B",
  dark: "#343525",
  white: "#FFFDF8",
  muted: "#77766A",
};

const services = [
  {
    icon: "bi-arrow-left-right",
    title: "Reuse & Exchange",
    description: "Give a working device a second life through resale or exchange.",
    action: "Start an exchange",
    link: "/identify",
    color: colors.olive,
  },
  {
    icon: "bi-tools",
    title: "Repair & Refurbish",
    description: "Connect with an approved professional to repair or refurbish your device.",
    action: "Find repair services",
    link: "/approved-providers",
    color: colors.burgundy,
  },
  {
    icon: "bi-recycle",
    title: "Responsible Recycling",
    description: "Find a verified facility for safe, responsible e-waste recycling.",
    action: "Explore providers",
    link: "/approved-providers",
    color: "#5F7662",
  },
];

export default function Home() {
  return (
    <main style={{ backgroundColor: colors.cream, color: colors.dark }}>
      <section className="py-5">
        <div className="container py-lg-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <p
                className="text-uppercase fw-bold mb-3"
                style={{
                  color: colors.olive,
                  fontSize: "0.78rem",
                  letterSpacing: "2px",
                }}
              >
                Give your device another chance
              </p>

              <h1
                className="fw-semibold mb-4"
                style={{
                  maxWidth: 620,
                  fontSize: "clamp(3rem, 6vw, 5.25rem)",
                  lineHeight: 0.98,
                  letterSpacing: "-3px",
                }}
              >
                Old tech.
                <br />
                <span
                  style={{
                    color: colors.olive,
                    fontFamily: "Georgia, serif",
                    fontStyle: "italic",
                    fontWeight: 400,
                  }}
                >
                  New life.
                </span>
              </h1>

              <p
                className="mb-4"
                style={{
                  maxWidth: 520,
                  color: colors.muted,
                  fontSize: "1.05rem",
                  lineHeight: 1.75,
                }}
              >
                Choose whether to reuse, repair or recycle your old
                electronics. ReViveX helps you find the right next step.
              </p>

              <Link
                to="/identify"
                className="btn rounded-pill px-5 py-3 text-white fw-semibold"
                style={{ backgroundColor: colors.olive, border: "none" }}
              >
                Identify my device
                <i className="bi bi-arrow-right ms-2" />
              </Link>
            </div>

            <div className="col-lg-6">
              <img
                src="https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1100&q=85"
                alt="Desktop computer and electronic devices ready for reuse"
                className="w-100"
                style={{
                  height: "clamp(320px, 42vw, 500px)",
                  objectFit: "cover",
                  borderRadius: "32px",
                }}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="pb-5">
        <div className="container pb-lg-4">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <div>
              <p
                className="text-uppercase fw-bold mb-2"
                style={{
                  color: colors.burgundy,
                  fontSize: "0.75rem",
                  letterSpacing: "2px",
                }}
              >
                Our services
              </p>
              <h2 className="fw-semibold mb-0" style={{ letterSpacing: "-1px" }}>
                Choose what happens next
              </h2>
            </div>
          </div>

          <div className="row g-3">
            {services.map((service) => (
              <div className="col-md-4" key={service.title}>
                <article
                  className="h-100 d-flex flex-column p-4"
                  style={{
                    minHeight: 150,
                    color: colors.dark,
                    backgroundColor: colors.white,
                    border: "1px solid rgba(115, 121, 66, 0.16)",
                    borderRadius: 20,
                  }}
                >
                  <div className="d-flex align-items-start gap-3 mb-3">
                    <span
                      className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                      style={{
                        width: 48,
                        height: 48,
                        backgroundColor: `${service.color}18`,
                        color: service.color,
                      }}
                    >
                      <i className={`bi ${service.icon} fs-5`} />
                    </span>
                    <h3 className="h5 fw-semibold mb-0 pt-2">
                      {service.title}
                    </h3>
                  </div>

                  <p
                    className="small flex-grow-1 mb-3"
                    style={{ color: colors.muted, lineHeight: 1.6 }}
                  >
                    {service.description}
                  </p>

                  <Link
                    to={service.link}
                    className="text-decoration-none fw-semibold small"
                    style={{ color: service.color }}
                  >
                    {service.action}
                    <i className="bi bi-arrow-right ms-2" />
                  </Link>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="pb-5"
        style={{ scrollMarginTop: "90px" }}
      >
        <div className="container pb-lg-4">
          <div className="rounded-4 p-4 p-lg-5" style={{ backgroundColor: "#E9EBD9" }}>
            <p
              className="text-uppercase fw-bold mb-2"
              style={{
                color: colors.burgundy,
                fontSize: "0.75rem",
                letterSpacing: "2px",
              }}
            >
              How it works
            </p>
            <div className="row g-4">
              {[
                ["1", "Identify", "Show us your old or damaged device."],
                ["2", "Choose", "Select reuse, repair or recycling."],
                ["3", "Continue", "Connect with the right service or provider."],
              ].map(([number, title, description]) => (
                <div className="col-md-4" key={number}>
                  <div className="d-flex gap-3">
                    <span
                      className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0 fw-bold"
                      style={{
                        width: 38,
                        height: 38,
                        backgroundColor: colors.olive,
                        color: colors.white,
                      }}
                    >
                      {number}
                    </span>
                    <div>
                      <h3 className="h5 fw-semibold mb-1">{title}</h3>
                      <p className="small mb-0" style={{ color: colors.muted }}>
                        {description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
