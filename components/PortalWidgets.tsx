"use client";

import React, { useEffect, useRef } from "react";

/* Crisp Tactile Click Sound using Web Audio API (Zero external audio files needed) */
export function playTactileClick(enabled: boolean) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(620, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.045);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch {
    // Ignore audio context restrictions if blocked before interaction
  }
}

/* Capsule Hub Style Cursor Light Glow */
export function AmbientCursorSpotlight() {
  const lightRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mx = -200;
    let my = -200;
    let rx = -200;
    let ry = -200;
    let raf: number;

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (lightRef.current) {
        lightRef.current.style.left = `${mx}px`;
        lightRef.current.style.top = `${my}px`;
      }
      if (dotRef.current) {
        dotRef.current.style.left = `${mx}px`;
        dotRef.current.style.top = `${my}px`;
      }
      const el = e.target as HTMLElement | null;
      const hoverable = el?.closest("button, a, input, select, label, [role='button']");
      if (ringRef.current) {
        ringRef.current.classList.toggle("is-hovering", Boolean(hoverable));
      }
    };

    const tick = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.left = `${rx}px`;
        ringRef.current.style.top = `${ry}px`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div ref={lightRef} className="vf-cursor-light" />
      <div ref={ringRef} className="vf-cursor-ring" />
      <div ref={dotRef} className="vf-cursor-dot" />
    </>
  );
}

/* Vintage Paper / Bhojpatra Sheet for Any Book Quote, Shloka, Mantra or Reference Text */
interface ManuscriptPaperProps {
  shlokas: string[];
  notes: string[];
  citation: string;
  links: string[];
  compact?: boolean;
  onExpandNote?: () => void;
  isExpanded?: boolean;
  onActionSound?: () => void;
}

export function ManuscriptPaperSheet({
  shlokas,
  notes,
  citation,
  links,
  compact = false,
  onExpandNote,
  isExpanded = false,
  onActionSound,
}: ManuscriptPaperProps) {
  const fullNotes = notes.join("\n\n");
  const shouldTruncate = compact && fullNotes.length > 280 && !isExpanded;
  const displayedNotes = shouldTruncate ? fullNotes.slice(0, 280) + "..." : fullNotes;

  if (!shlokas.length && !notes.length && !citation && !links.length) return null;

  return (
    <div className="parchment-paper" style={{ marginTop: "12px", marginBottom: "14px" }}>
      <div className="parchment-frame">
        {/* Original Sanskrit Shloka / Mantra / Primary Book Text */}
        {shlokas.length > 0 && (
          <div>
            <span className="parchment-tag">॥ मूल ग्रंथ पाठ / मंत्र / श्लोक ॥</span>
            <div className="parchment-verse">{shlokas.join("\n\n")}</div>
          </div>
        )}

        {/* Arth / Meaning / Reference Explanation */}
        {notes.length > 0 && (
          <div className={shlokas.length > 0 ? "parchment-meaning" : ""}>
            <span className="parchment-tag">भावार्थ एवं संदर्भ (Meaning &amp; Context)</span>
            <div style={{ fontSize: "14.5px", lineHeight: 1.72, whiteSpace: "pre-line" }}>
              {displayedNotes}
            </div>
            {compact && fullNotes.length > 280 && onExpandNote && (
              <button
                onClick={() => {
                  onActionSound?.();
                  onExpandNote();
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--accent)",
                  fontWeight: 700,
                  fontSize: "12px",
                  cursor: "pointer",
                  padding: "6px 0 0",
                }}
              >
                {isExpanded ? "Show Less ▲" : "Read Complete Meaning ▼"}
              </button>
            )}
          </div>
        )}

        {/* Book Reference & Original Source Link Footer inside the Paper */}
        <div className="parchment-footer">
          <div>
            <strong>ग्रंथ संदर्भ (Book Reference):</strong>{" "}
            <span>{citation || "Primary Archive Record"}</span>
          </div>

          {links.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {links.map((url, idx) => (
                <a
                  key={idx}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onActionSound?.()}
                  style={{
                    color: "var(--accent)",
                    fontWeight: 700,
                    textDecoration: "underline",
                    fontSize: "12px",
                  }}
                >
                  Original Source {links.length > 1 ? idx + 1 : ""} ↗
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}