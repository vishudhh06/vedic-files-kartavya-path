"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PdfDocument } from "@/data/library";
import { safeHttpUrl } from "@/lib/urls";

export default function PdfReader({
  pdf,
  onClose,
}: {
  pdf: PdfDocument;
  onClose: () => void;
}) {
  const readerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const isClosingRef = useRef(false);
  const [isClosing, setIsClosing] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  const safePdfUrl = safeHttpUrl(pdf.url);
  const beginClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(onClose, 180);
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") beginClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, [beginClose]);

  const toggleFullscreen = async () => {
    const reader = readerRef.current;
    if (!reader) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await reader.requestFullscreen();
      }
      setFullscreenError("");
    } catch {
      setFullscreenError("Fullscreen is unavailable in this browser.");
    }
  };

  return (
    <div
      className={`modal-backdrop ${isClosing ? "is-closing" : ""}`}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) beginClose();
      }}
    >
      <section
        ref={readerRef}
        className={`pdf-reader ${isClosing ? "animate-modal-out" : "animate-modal-in"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdf-reader-title"
      >
        <header className="pdf-reader-header">
          <div>
            <p className="eyebrow">
              {pdf.mimeVerified === false ? "User-supplied PDF · not verified" : "MIME-verified PDF"} · {pdf.domain}
            </p>
            <h2 id="pdf-reader-title">{pdf.title}</h2>
          </div>
          <button ref={closeRef} className="icon-button" type="button" onClick={beginClose} aria-label="Close PDF reader">
            ×
          </button>
        </header>

        <div className="pdf-reader-toolbar">
          <span>
            {pdf.authorTranslator ? `By ${pdf.authorTranslator}` : "Author / translator not specified"}
            {pdf.category ? ` · ${pdf.category}` : ""}
          </span>
          <div className="toolbar-actions">
            <button className="button button-secondary" type="button" onClick={toggleFullscreen}>
              Fullscreen
            </button>
            {safePdfUrl ? (
              <>
                <a className="button button-secondary" href={safePdfUrl} target="_blank" rel="noopener noreferrer">
                  Open PDF
                </a>
                <a
                  className="button button-primary"
                  href={safePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                >
                  Download PDF
                </a>
              </>
            ) : (
              <span className="disabled-action">PDF URL is invalid</span>
            )}
          </div>
        </div>

        {fullscreenError && <p className="inline-error" role="status">{fullscreenError}</p>}
        {safePdfUrl ? (
          <div className="pdf-frame-wrap">
            <iframe
              className="pdf-frame"
              src={safePdfUrl}
              title={`PDF reader: ${pdf.title}`}
              allowFullScreen
            />
          </div>
        ) : (
          <p className="inline-error" role="alert">This PDF URL is invalid and cannot be opened.</p>
        )}
        <p className="pdf-reader-note">
          {pdf.mimeVerified === false && "This user-supplied PDF link has not been MIME-verified. "}
          Page navigation, zoom, and text search depend on your browser&apos;s built-in PDF viewer. If the preview is blocked,
          use Open PDF to view it directly from its original host.
        </p>
      </section>
    </div>
  );
}
