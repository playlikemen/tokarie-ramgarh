"use client";

export default function GlobalError({
  retry,
  reset,
}: {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}) {
  const handleRetry = retry ?? reset;

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FAF7EF",
          color: "#252923",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            backgroundColor: "#FDFBF6",
            border: "1px solid #E2D8C3",
            borderRadius: "16px",
            padding: "32px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontSize: "12px",
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "#B85C2E",
              margin: "0 0 8px",
            }}
          >
            Ramgarh की Tokrie
          </p>
          <h1
            style={{
              fontFamily: "Georgia, serif",
              fontSize: "26px",
              fontWeight: 400,
              margin: "0 0 10px",
            }}
          >
            We hit a snag
          </h1>
          <p style={{ fontSize: "14px", color: "#5C6057", margin: "0 0 24px" }}>
            Please reload the page to continue shopping on Ramgarh की Tokrie.
          </p>
          {handleRetry ? (
            <button
              type="button"
              onClick={() => handleRetry()}
              style={{
                backgroundColor: "#174C37",
                color: "#FDFBF6",
                border: "none",
                borderRadius: "10px",
                padding: "12px 20px",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reload page
            </button>
          ) : null}
        </div>
      </body>
    </html>
  );
}
