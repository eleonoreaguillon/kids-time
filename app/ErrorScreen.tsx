"use client";

// Ecran d'erreur : montre le message exact pour pouvoir nous envoyer une
// capture (utile sur les appareils anciens qu'on ne peut pas tester).
export default function ErrorScreen({ error }: { error: Error & { digest?: string } }) {
  const details = [
    `${error?.name || "Erreur"} : ${error?.message || "sans message"}`,
    (error?.stack || "").split("\n").slice(0, 6).join("\n"),
    typeof navigator !== "undefined" ? navigator.userAgent : "",
  ].filter(Boolean).join("\n\n");
  return (
    <div style={{ minHeight: "100vh", background: "#080d16", color: "#fff", padding: 20, fontFamily: "Arial, Helvetica, sans-serif" }}>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>L&apos;application a rencontré un problème</h1>
      <p style={{ fontSize: 14, color: "#94a3b8", marginBottom: 16 }}>Envoyez une capture de cet écran, puis touchez « Recharger ».</p>
      <button onClick={() => window.location.reload()} style={{ background: "#2563eb", color: "#fff", border: 0, borderRadius: 10, padding: "12px 20px", fontSize: 15, marginBottom: 20 }}>Recharger</button>
      <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: 11, color: "#fca5a5", background: "#111827", borderRadius: 10, padding: 12 }}>{details}</pre>
    </div>
  );
}
