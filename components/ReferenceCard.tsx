"use client";

import type { CleanedRecord } from "@/data/library";
import { safeHttpUrl } from "@/lib/urls";
import { PaperQuoteCard } from "./PortalWidgets";

interface ReferenceCardProps {
  record: CleanedRecord;
  onOpen: (record: CleanedRecord) => void;
  onCopyCitation: (record: CleanedRecord) => void;
}

function verificationLabel(status: string) {
  if (status === "Working" || status === "Redirected") return "Link checked";
  if (status === "Broken") return "Broken link";
  if (status === "Unreachable") return "Unreachable";
  if (status === "Unverified") return "Not verified";
  if (status === "Mixed") return "Mixed link status";
  return "No source URL";
}

export default function ReferenceCard({
  record,
  onOpen,
  onCopyCitation,
}: ReferenceCardProps) {
  const links = record.sourceUrls;

  return (
    <article className="reference-card">
      <div className="reference-card-topline">
        <span className="eyebrow">{record.domain}</span>
        <span className={`status-pill status-${record.sourceLinkStatus.toLowerCase().replaceAll(" ", "-")}`}>
          {verificationLabel(record.sourceLinkStatus)}
        </span>
      </div>

      <h3>{record.subject || record.sourceReferenceText || "Untitled workbook entry"}</h3>
      <p className="reference-summary">
        {record.explanationContext ||
          record.sourceReferenceText ||
          "The source workbook does not include a separate explanation for this entry."}
      </p>

      <div className="reference-metadata">
        {record.tradition && <span>{record.tradition}</span>}
        {record.category && <span>{record.category}</span>}
        {record.subcategory && <span>{record.subcategory}</span>}
        {record.bookScriptureName && <span>{record.bookScriptureName}</span>}
      </div>

      <PaperQuoteCard record={record} />

      <div className="reference-footer">
        <span className="reference-id">
          {record.id} · {record.sourceSheet === "Admin entry" ? "Added via library editor" : `${record.sourceSheet}, row ${record.sourceRow}`}
        </span>
        <div className="reference-actions">
          <button className="text-button" type="button" onClick={() => onOpen(record)}>
            View details
          </button>
          <button className="text-button" type="button" onClick={() => onCopyCitation(record)}>
            Copy citation
          </button>
        </div>
      </div>

      {links.length > 0 && (
        <div className="reference-links" aria-label="Source links">
          {links.map((source, index) => {
            const href = safeHttpUrl(source.checkedUrl || source.originalUrl) || safeHttpUrl(source.originalUrl);
            return href ? (
              <a
                key={`${record.id}-${source.originalUrl}`}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
              >
                Source {index + 1} · {source.verificationStatus} ↗
              </a>
            ) : (
              <span key={`${record.id}-${source.originalUrl}`} className="source-link-text">
                Source {index + 1} · unsafe link omitted
              </span>
            );
          })}
        </div>
      )}
    </article>
  );
}
