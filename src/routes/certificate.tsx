import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Download, Printer, ArrowLeft, Trophy } from "lucide-react";
import confetti from "canvas-confetti";
import { SiteHeader } from "@/components/SiteHeader";
import { curriculum } from "@/lib/curriculum";
import { useProgress } from "@/lib/progress-store";

export const Route = createFileRoute("/certificate")({
  head: () => ({
    meta: [
      { title: "Your Certificate — PromptCraft Academy" },
      {
        name: "description",
        content:
          "Downloadable completion certificate for the 14-day PromptCraft Academy course.",
      },
    ],
  }),
  component: CertificatePage,
});

function CertificatePage() {
  const progress = useProgress((s) => s.progress);
  const completedCount = curriculum.filter(
    (d) => progress[d.dayNumber] === "completed",
  ).length;
  const isComplete = completedCount === curriculum.length;

  const [name, setName] = useState("");
  const [issued, setIssued] = useState("");
  const svgRef = useRef<SVGSVGElement>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    setIssued(
      new Date().toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
    );
    const saved = localStorage.getItem("pc-cert-name");
    if (saved) setName(saved);
  }, []);

  useEffect(() => {
    if (isComplete && !firedRef.current) {
      firedRef.current = true;
      const burst = (origin: { x: number; y: number }) =>
        confetti({
          particleCount: 90,
          spread: 75,
          origin,
          colors: ["#7C3AED", "#06B6D4", "#F59E0B", "#10B981", "#F1F0FF"],
        });
      burst({ x: 0.2, y: 0.6 });
      setTimeout(() => burst({ x: 0.8, y: 0.6 }), 250);
      setTimeout(() => burst({ x: 0.5, y: 0.5 }), 500);
    }
  }, [isComplete]);

  const onSaveName = (v: string) => {
    setName(v);
    if (v) localStorage.setItem("pc-cert-name", v);
  };

  const downloadSVG = () => {
    if (!svgRef.current) return;
    const data = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([data], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `promptcraft-certificate-${(name || "graduate").replace(/\s+/g, "-").toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPNG = async () => {
    if (!svgRef.current) return;
    const data = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([data], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("image load"));
      img.src = url;
    });
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = 1600 * scale;
    canvas.height = 1100 * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, 1600, 1100);
    URL.revokeObjectURL(url);
    canvas.toBlob((png) => {
      if (!png) return;
      const pngUrl = URL.createObjectURL(png);
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `promptcraft-certificate-${(name || "graduate").replace(/\s+/g, "-").toLowerCase()}.png`;
      a.click();
      URL.revokeObjectURL(pngUrl);
    }, "image/png");
  };

  if (!isComplete) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-[var(--color-surface)]">
            <Trophy className="h-7 w-7 text-[var(--color-text-muted)]" />
          </div>
          <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
            Almost there.
          </h1>
          <p className="mt-3 text-[var(--color-text-muted)]">
            Finish all 14 days to unlock your certificate. You've completed{" "}
            <span className="font-semibold text-foreground">{completedCount}</span>{" "}
            of {curriculum.length}.
          </p>
          <Link
            to="/course"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-[var(--color-violet-dark)]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to curriculum
          </Link>
        </main>
      </div>
    );
  }

  const displayName = name.trim() || "Prompt Engineer";

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Course complete
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Your certificate is ready.
            </h1>
            <p className="mt-2 text-[var(--color-text-muted)]">
              Add your name, then download as PNG or SVG — or print to PDF.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              onClick={downloadPNG}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-[var(--color-violet-dark)]"
            >
              <Download className="h-4 w-4" /> Download PNG
            </button>
            <button
              onClick={downloadSVG}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-[var(--color-surface)] px-4 py-2 text-sm font-semibold hover:bg-[var(--color-surface-2)]"
            >
              <Download className="h-4 w-4" /> SVG
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-[var(--color-surface)] px-4 py-2 text-sm font-semibold hover:bg-[var(--color-surface-2)]"
            >
              <Printer className="h-4 w-4" /> Print
            </button>
          </div>
        </div>

        <div className="mt-6 print:hidden">
          <label className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            Your name (as it should appear)
          </label>
          <input
            value={name}
            onChange={(e) => onSaveName(e.target.value)}
            placeholder="Ada Lovelace"
            className="mt-2 w-full max-w-md rounded-lg border border-border bg-[var(--color-surface)] px-4 py-2 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_30px_80px_-30px_rgba(124,58,237,0.55)]">
          <CertificateSVG svgRef={svgRef} name={displayName} issued={issued} />
        </div>
      </main>
    </div>
  );
}

function CertificateSVG({
  svgRef,
  name,
  issued,
}: {
  svgRef: React.RefObject<SVGSVGElement | null>;
  name: string;
  issued: string;
}) {
  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1600 1100"
      role="img"
      aria-label={`Certificate of completion for ${name}`}
      className="block h-auto w-full"
    >
      <defs>
        <linearGradient id="cert-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0B0B14" />
          <stop offset="100%" stopColor="#191634" />
        </linearGradient>
        <linearGradient id="cert-title" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="50%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <radialGradient id="cert-orb1" cx="0.2" cy="0.15" r="0.4">
          <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cert-orb2" cx="0.85" cy="0.85" r="0.45">
          <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1600" height="1100" fill="url(#cert-bg)" />
      <rect width="1600" height="1100" fill="url(#cert-orb1)" />
      <rect width="1600" height="1100" fill="url(#cert-orb2)" />
      <rect x="40" y="40" width="1520" height="1020" rx="28" fill="none" stroke="#2A2A3D" strokeWidth="2" />
      <rect x="60" y="60" width="1480" height="980" rx="20" fill="none" stroke="url(#cert-title)" strokeOpacity="0.35" strokeWidth="1.5" />

      <g transform="translate(800 170)" textAnchor="middle">
        <circle r="44" fill="#0F0F1F" stroke="#7C3AED" strokeWidth="2" />
        <text y="14" fontFamily="'JetBrains Mono', ui-monospace, monospace" fontSize="34" fontWeight="700" fill="#F1F0FF">PC</text>
      </g>

      <text x="800" y="280" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="22" letterSpacing="6" fill="#9CA3AF">
        PROMPTCRAFT ACADEMY
      </text>

      <text x="800" y="400" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="78" fontWeight="800" fill="url(#cert-title)">
        Certificate of Completion
      </text>

      <text x="800" y="470" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="22" fill="#C7C7D6">
        This certifies that
      </text>

      <text x="800" y="580" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="68" fontWeight="700" fill="#F1F0FF">
        {name}
      </text>

      <line x1="450" y1="620" x2="1150" y2="620" stroke="#2A2A3D" strokeWidth="1" />

      <text x="800" y="690" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="24" fill="#C7C7D6">
        has completed the 14-day PromptCraft Academy course on writing
      </text>
      <text x="800" y="724" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="24" fill="#C7C7D6">
        production-grade prompts for real-world AI systems.
      </text>

      <g transform="translate(800 820)" textAnchor="middle">
        {[
          { label: "14 days", x: -340 },
          { label: "28 prompts", x: -110 },
          { label: "9 domains", x: 130 },
          { label: "1 shipped engineer", x: 360 },
        ].map((p) => (
          <g key={p.label} transform={`translate(${p.x} 0)`}>
            <rect x="-100" y="-26" width="200" height="52" rx="26" fill="#161628" stroke="#2A2A3D" />
            <text y="6" fontFamily="Inter, system-ui, sans-serif" fontSize="18" fontWeight="600" fill="#E8E8F0">
              {p.label}
            </text>
          </g>
        ))}
      </g>

      <g transform="translate(0 970)" fontFamily="Inter, system-ui, sans-serif">
        <text x="120" y="0" fontSize="14" letterSpacing="3" fill="#9CA3AF">ISSUED</text>
        <text x="120" y="30" fontSize="22" fontWeight="600" fill="#F1F0FF">{issued}</text>
        <text x="1480" y="0" textAnchor="end" fontSize="14" letterSpacing="3" fill="#9CA3AF">SIGNED</text>
        <text x="1480" y="30" textAnchor="end" fontFamily="'JetBrains Mono', ui-monospace, monospace" fontSize="20" fontWeight="600" fill="#F1F0FF">
          PromptCraft Academy
        </text>
      </g>
    </svg>
  );
}
