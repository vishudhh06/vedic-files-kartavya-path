"use client";

import React, { useEffect, useRef } from "react";
import type { CleanedRecord } from "@/data/library";
import { safeHttpUrl } from "@/lib/urls";

let clickAudioContext: AudioContext | null = null;

export function playTactileClick(enabled: boolean) {
  if (!enabled || typeof window === "undefined") return;
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) return;

  try {
    if (!clickAudioContext) clickAudioContext = new AudioContextConstructor();
    const ctx = clickAudioContext;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(620, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.045);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.addEventListener("ended", () => {
      osc.disconnect();
      gain.disconnect();
    }, { once: true });
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch {
    // Ignore audio context restrictions if blocked before interaction
  }
}

export function AmbientCursorSpotlight() {
  const lightRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      !window.matchMedia("(pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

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

export function PaperQuoteCard({ record }: { record: CleanedRecord }) {
  if (!record.originalSourceText) return null;

  const sourceLinks = record.sourceUrls.filter(
    (source) => source.verificationStatus === "Working" || source.verificationStatus === "Redirected"
  );

  return (
    <figure className="paper-quote">
      <figcaption className="paper-label">Original source text</figcaption>
      <blockquote>{record.originalSourceText}</blockquote>
      {(record.hindiMeaning || record.englishTranslation || record.explanationContext) && (
        <div className="paper-context">
          {record.hindiMeaning && <p><strong>हिंदी अर्थ:</strong> {record.hindiMeaning}</p>}
          {record.englishTranslation && <p><strong>English translation:</strong> {record.englishTranslation}</p>}
          {record.explanationContext && <p><strong>Context:</strong> {record.explanationContext}</p>}
        </div>
      )}
      <figcaption className="paper-source">
        <span>
          {[record.bookScriptureName, record.chapterSection, record.verseNumber, record.pageNumber]
            .filter(Boolean)
            .join(" · ") || "Bibliographic details not provided"}
        </span>
        {sourceLinks.map((source) => {
          const href = safeHttpUrl(source.checkedUrl || source.originalUrl);
          return href ? (
            <a key={source.originalUrl} href={href} target="_blank" rel="noopener noreferrer">
              Open source ↗
            </a>
          ) : null;
        })}
      </figcaption>
    </figure>
  );
}