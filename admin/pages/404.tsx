import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
      <div>
        <h1 className="page-title">This page doesn't exist</h1>
        <p className="page-sub" style={{ marginBottom: 20 }}>
          The link may be old, or the person or product may have been removed.
        </p>
        <Link href="/" className="btn primary">
          Back to the overview
        </Link>
      </div>
    </main>
  );
}
