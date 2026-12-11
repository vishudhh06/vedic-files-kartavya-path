"use client";

import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Database,
  ExternalLink,
  FileText,
  Filter,
  Landmark,
  Menu,
  Microscope,
  Moon,
  PanelLeftClose,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { CleanedRecord, PdfDocument } from "@/data/library";
import { isCleanedRecord } from "@/lib/admin-reference";
import { safeHttpUrl } from "@/lib/urls";
import PdfReader from "./PdfReader";
import ReferenceCard from "./ReferenceCard";
import { AmbientCursorSpotlight, PaperQuoteCard, playTactileClick } from "./PortalWidgets";

type View = "home" | "references" | "pdfs" | "about";
type Mode = "scriptures" | "comparative" | "history" | "archaeology" | null;
type Theme = "light" | "dark";

interface PortalSummary {
  recordCount: number;
  domainCounts: Record<string, number>;
  uniqueSourceUrlCount: number;
  pdfAudit: {
    candidateUniqueUrls: number;
    verifiedPdfFiles: number;
  };
}

interface KnowledgePortalProps {
  records: CleanedRecord[];
  summary: PortalSummary;
  pdfDocuments: PdfDocument[];
  cmsEnabled: boolean;
}

const ALL_DOMAINS = "All domains";
const PAGE_SIZE = 24;
const DOMAIN_ICONS: Record<string, LucideIcon> = {
  "Sanatan / Vedic": BookOpen,
  Buddhism: Sparkles,
  Islam: Landmark,
  Christianity: BookOpen,
  "Indian History & Reformers": Landmark,
  "Archaeology & Epigraphy": Microscope,
};

const DOMAIN_DESCRIPTIONS: Record<string, string> = {
  "Sanatan / Vedic": "Entries classified in the source workbook under Sanatan and Vedic material.",
  Buddhism: "Entries classified in the source workbook under Buddhism.",
  Islam: "Entries classified in the source workbook under Islam.",
  Christianity: "Entries classified in the source workbook under Christianity.",
  "Indian History & Reformers": "Entries classified in the source workbook under Indian history and reformers.",
  "Archaeology & Epigraphy": "Entries classified in the source workbook under archaeology and epigraphy.",
};

const DOMAIN_ORDER = [
  "Sanatan / Vedic",
  "Buddhism",
  "Islam",
  "Christianity",
  "Indian History & Reformers",
  "Archaeology & Epigraphy",
];

const MODE_DETAILS: Array<{
  id: Exclude<Mode, null>;
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    id: "scriptures",
    title: "Primary Scriptures",
    description: "Entries with a separately identified original text or book title.",
    icon: BookOpen,
  },
  {
    id: "comparative",
    title: "Comparative Theology",
    description: "Browse the six domains side by side; comparisons are not inferred.",
    icon: Sparkles,
  },
  {
    id: "history",
    title: "History & Reformers",
    description: "Explore the workbook's Indian history and reformer entries.",
    icon: Landmark,
  },
  {
    id: "archaeology",
    title: "Archaeology & Evidence",
    description: "Explore entries classified under archaeology and epigraphy.",
    icon: Microscope,
  },
];

function displayStatus(status: string) {
  if (status === "No source URL supplied") return "No URL supplied";
  if (status === "Not independently verified") return "Content not verified";
  return status;
}

function cleanValue(value: string | null | undefined) {
  return value?.trim() || "";
}

function recordSearchText(record: CleanedRecord) {
  return [
    record.id,
    record.domain,
    record.tradition,
    record.category,
    record.subcategory,
    record.subject,
    record.bookScriptureName,
    record.originalTitle,
    record.authorTranslator,
    record.originalSourceText,
    record.hindiMeaning,
    record.englishTranslation,
    record.explanationContext,
    record.chapterSection,
    record.verseNumber,
    record.pageNumber,
    record.sourceReferenceText,
    record.sourceLinkStatus,
    record.sourceUrls.map((source) => source.originalUrl).join(" "),
    record.additionalReferenceUrls.join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase();
}

function RecordDetails({
  record,
  associatedPdfs,
  onClose,
  onReadPdf,
}: {
  record: CleanedRecord;
  associatedPdfs: PdfDocument[];
  onClose: () => void;
  onReadPdf: (pdf: PdfDocument) => void;
}) {
  const [isClosing, setIsClosing] = useState(false);
  const isClosingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const beginClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(onClose, 180);
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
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

  const fields: Array<[string, string | null]> = [
    ["Tradition / philosophy", record.tradition],
    ["Category", record.category],
    ["Subcategory", record.subcategory],
    ["Subject / topic", record.subject],
    ["Book / scripture", record.bookScriptureName],
    ["Original title", record.originalTitle],
    ["Author / translator", record.authorTranslator],
    ["Chapter / section", record.chapterSection],
    ["Verse number", record.verseNumber],
    ["Page number", record.pageNumber],
    ["Reference text", record.sourceReferenceText],
    ["Hindi meaning", record.hindiMeaning],
    ["English translation", record.englishTranslation],
    ["Explanation / context", record.explanationContext],
  ];
  const recordPdf =
    record.pdfUrl && !associatedPdfs.some((pdf) => pdf.url === record.pdfUrl)
      ? {
          url: record.pdfUrl,
          mimeVerified: record.pdfVerified,
          title: record.bookScriptureName || record.originalTitle || `PDF for ${record.id}`,
          subject: record.subject,
          domain: record.domain,
          category: record.category,
          sourceReferenceText: record.sourceReferenceText,
          authorTranslator: record.authorTranslator,
          description: record.explanationContext,
          recordIds: [record.id],
        }
      : null;
  const linkedPdfs = recordPdf ? [...associatedPdfs, recordPdf] : associatedPdfs;

  return (
    <div
      className={`modal-backdrop ${isClosing ? "is-closing" : ""}`}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) beginClose();
      }}
    >
      <section
        className={`record-dialog ${isClosing ? "animate-modal-out" : "animate-modal-in"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-dialog-title"
      >
        <header className="dialog-header">
          <div>
            <p className="eyebrow">{record.id} · {record.domain}</p>
            <h2 id="record-dialog-title">{record.subject || record.sourceReferenceText || "Workbook entry"}</h2>
          </div>
          <button className="icon-button" type="button" onClick={beginClose} aria-label="Close record details">
            <X size={20} />
          </button>
        </header>

        <div className="record-dialog-content">
          <p className="verification-note">
            <ShieldCheck size={16} aria-hidden="true" />
            Source URL reachability is reported separately. This record&apos;s citation and claims have not been independently verified.
          </p>

          {record.originalSourceText && <PaperQuoteCard record={record} />}

          <dl className="detail-grid">
            {fields.filter(([, value]) => cleanValue(value)).map(([label, value]) => (
              <div key={label} className="detail-field">
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            <div className="detail-field">
              <dt>Content verification</dt>
              <dd>{displayStatus(record.contentVerificationStatus)}</dd>
            </div>
            {record.sourceSheet === "Admin entry" ? (
              <div className="detail-field">
                <dt>Record origin</dt>
                <dd>Added through the library editor</dd>
              </div>
            ) : (
              <div className="detail-field">
                <dt>Source workbook location</dt>
                <dd>{record.sourceSheet}, row {record.sourceRow}</dd>
              </div>
            )}
          </dl>

          <section className="detail-link-section">
            <h3>Original source URLs</h3>
            {record.sourceUrls.length === 0 ? (
              <p>No source URL was supplied for this entry.</p>
            ) : (
              <ul className="source-list">
                {record.sourceUrls.map((source) => {
                  const href = safeHttpUrl(source.checkedUrl || source.originalUrl) || safeHttpUrl(source.originalUrl);
                  return (
                    <li key={source.originalUrl}>
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          {source.originalUrl} <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      ) : (
                        <span>{source.originalUrl}</span>
                      )}
                      <span className="source-status">{displayStatus(source.verificationStatus)}</span>
                      {source.finalUrl && source.finalUrl !== source.originalUrl && (
                        <small>Redirect destination: {source.finalUrl}</small>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {record.additionalReferenceUrls.length > 0 && (
              <>
                <h3>Additional references</h3>
                <ul className="source-list">
                  {record.additionalReferenceUrls.map((url) => {
                    const href = safeHttpUrl(url);
                    return (
                      <li key={url}>
                        {href ? <a href={href} target="_blank" rel="noopener noreferrer">{url}</a> : <span>{url}</span>}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>

          {linkedPdfs.length > 0 && (
            <section className="detail-link-section">
              <h3>PDF files linked to this record</h3>
              <div className="associated-pdfs">
                {linkedPdfs.map((pdf) => (
                  <div key={pdf.url}>
                    <button className="button button-secondary" type="button" onClick={() => onReadPdf(pdf)}>
                      <FileText size={15} /> Read {pdf.title}
                    </button>
                    {pdf.mimeVerified === false && <small className="pdf-unverified-note">Not MIME-verified</small>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </section>
    </div>
  );
}

export default function KnowledgePortal({
  records: workbookRecords,
  summary: datasetSummary,
  pdfDocuments,
  cmsEnabled,
}: KnowledgePortalProps) {
  const [activeView, setActiveView] = useState<View>("home");
  const [query, setQuery] = useState("");
  const [selectedDomain, setSelectedDomain] = useState(ALL_DOMAINS);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [mode, setMode] = useState<Mode>(null);
  const [referencesOnly, setReferencesOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState("workbook");
  const [page, setPage] = useState(1);
  const [expandedDomain, setExpandedDomain] = useState("");
  const [expandedCategory, setExpandedCategory] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [detailRecord, setDetailRecord] = useState<CleanedRecord | null>(null);
  const [pdfInReader, setPdfInReader] = useState<PdfDocument | null>(null);
  const [copyNotice, setCopyNotice] = useState("");
  const [editorRecords, setEditorRecords] = useState<CleanedRecord[]>([]);
  const [cmsLoadError, setCmsLoadError] = useState("");

  const records = useMemo(
    () => [...workbookRecords, ...editorRecords],
    [editorRecords, workbookRecords],
  );
  const domainCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const record of records) counts[record.domain] = (counts[record.domain] ?? 0) + 1;
    return counts;
  }, [records]);
  const summary = useMemo(
    () => ({ ...datasetSummary, recordCount: records.length, domainCounts }),
    [datasetSummary, domainCounts, records.length],
  );
  const libraryPdfDocuments = useMemo(() => {
    const documents = new Map<string, PdfDocument>();
    const editorPdfs = editorRecords.flatMap((record) =>
      record.pdfUrl
        ? [{
            url: record.pdfUrl,
            mimeVerified: record.pdfVerified,
            title: record.bookScriptureName || record.originalTitle || `PDF for ${record.id}`,
            subject: record.subject,
            domain: record.domain,
            category: record.category,
            sourceReferenceText: record.sourceReferenceText,
            authorTranslator: record.authorTranslator,
            description: record.explanationContext,
            recordIds: [record.id],
          }]
        : [],
    );

    for (const pdf of [...pdfDocuments, ...editorPdfs]) {
      const current = documents.get(pdf.url);
      if (current) {
        current.recordIds = [...new Set([...current.recordIds, ...pdf.recordIds])];
        if (pdf.mimeVerified === true) current.mimeVerified = true;
      } else {
        documents.set(pdf.url, { ...pdf, recordIds: [...pdf.recordIds] });
      }
    }

    return [...documents.values()];
  }, [editorRecords, pdfDocuments]);

  useEffect(() => {
    if (!cmsEnabled) return;
    let active = true;

    const loadEditorRecords = async () => {
      try {
        const response = await fetch("/api/references", { cache: "no-store" });
        const body: unknown = await response.json();
        if (!response.ok) {
          const errorMessage =
            typeof body === "object" &&
            body !== null &&
            "error" in body &&
            typeof body.error === "string"
              ? body.error
              : "Additional references could not be loaded.";
          throw new Error(errorMessage);
        }
        if (
          typeof body !== "object" ||
          body === null ||
          !("records" in body) ||
          !Array.isArray(body.records) ||
          !body.records.every(isCleanedRecord)
        ) {
          throw new Error("The editor records response was invalid.");
        }
        if (active) setEditorRecords(body.records);
      } catch (reason) {
        if (active) {
          setCmsLoadError(
            reason instanceof Error
              ? reason.message
              : "Additional references could not be loaded. The source-workbook archive remains available.",
          );
        }
      }
    };

    void loadEditorRecords();
    return () => {
      active = false;
    };
  }, [cmsEnabled]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const domainNames = useMemo(
    () => DOMAIN_ORDER.filter((domain) => Object.prototype.hasOwnProperty.call(summary.domainCounts, domain)),
    [summary.domainCounts],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const record of records) {
      if (selectedDomain !== ALL_DOMAINS && record.domain !== selectedDomain) continue;
      const category = cleanValue(record.category);
      if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], "und"));
  }, [records, selectedDomain]);

  const subcategoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const record of records) {
      if (selectedDomain !== ALL_DOMAINS && record.domain !== selectedDomain) continue;
      if (selectedCategory && record.category !== selectedCategory) continue;
      const subcategory = cleanValue(record.subcategory);
      if (subcategory) counts.set(subcategory, (counts.get(subcategory) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], "und"));
  }, [records, selectedCategory, selectedDomain]);

  const sourceStatuses = useMemo(
    () => [...new Set(records.map((record) => record.sourceLinkStatus))].sort(),
    [records],
  );

  const topicCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const record of records) {
      const category = cleanValue(record.category);
      if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [records]);

  const featuredQuotes = useMemo(
    () =>
      records
        .filter(
          (record) =>
            Boolean(record.originalSourceText) &&
            record.sourceUrls.some(
              (source) =>
                source.verificationStatus === "Working" || source.verificationStatus === "Redirected",
            ),
        )
        .slice(0, 3),
    [records],
  );

  const filteredRecords = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    let matches = records.filter((record) => {
      if (selectedDomain !== ALL_DOMAINS && record.domain !== selectedDomain) return false;
      if (selectedCategory && record.category !== selectedCategory) return false;
      if (selectedSubcategory && record.subcategory !== selectedSubcategory) return false;
      if (selectedStatus && record.sourceLinkStatus !== selectedStatus) return false;
      if (referencesOnly && !record.sourceReferenceText) return false;
      if (mode === "scriptures" && !record.bookScriptureName && !record.originalSourceText) return false;
      if (mode === "history" && record.domain !== "Indian History & Reformers") return false;
      if (mode === "archaeology" && record.domain !== "Archaeology & Epigraphy") return false;
      if (normalizedQuery && !recordSearchText(record).includes(normalizedQuery)) return false;
      return true;
    });

    if (sortOrder === "subject") {
      matches = [...matches].sort((a, b) =>
        (a.subject || a.sourceReferenceText || "").localeCompare(
          b.subject || b.sourceReferenceText || "",
          "und",
        ),
      );
    } else if (sortOrder === "domain") {
      matches = [...matches].sort((a, b) => {
        const domainCompare = a.domain.localeCompare(b.domain, "und");
        return domainCompare || a.sourceRow - b.sourceRow;
      });
    }
    return matches;
  }, [
    mode,
    query,
    records,
    referencesOnly,
    selectedCategory,
    selectedDomain,
    selectedSubcategory,
    selectedStatus,
    sortOrder,
  ]);

  const pageCount = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const pageRecords = filteredRecords.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const scriptureRecordCount = records.filter(
    (record) => record.bookScriptureName || record.originalSourceText,
  ).length;

  const openReferences = useCallback(
    (
      domain = ALL_DOMAINS,
      category = "",
      selectedMode: Mode = null,
      withReferences = false,
      subcategory = "",
    ) => {
      setActiveView("references");
      setSelectedDomain(domain);
      setSelectedCategory(category);
      setSelectedSubcategory(subcategory);
      setSelectedStatus("");
      setMode(selectedMode);
      setReferencesOnly(withReferences);
      setPage(1);
      setMobileMenuOpen(false);
    },
    [],
  );

  const resetHome = useCallback(() => {
    setActiveView("home");
    setSelectedDomain(ALL_DOMAINS);
    setSelectedCategory("");
    setSelectedSubcategory("");
    setSelectedStatus("");
    setMode(null);
    setReferencesOnly(false);
    setQuery("");
    setMobileMenuOpen(false);
    setPage(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const closePdfReader = useCallback(() => setPdfInReader(null), []);
  const closeRecordDetails = useCallback(() => setDetailRecord(null), []);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMode(null);
    setReferencesOnly(false);
    setActiveView("references");
    setPage(1);
    setMobileMenuOpen(false);
  };

  const handleCopyCitation = async (record: CleanedRecord) => {
    const lines = [
      record.subject || record.bookScriptureName || record.sourceReferenceText || "Workbook entry",
      record.sourceReferenceText ? `Citation: ${record.sourceReferenceText}` : "",
      record.authorTranslator ? `Author / translator: ${record.authorTranslator}` : "",
      record.chapterSection ? `Section: ${record.chapterSection}` : "",
      record.verseNumber ? `Verse: ${record.verseNumber}` : "",
      record.pageNumber ? `Page: ${record.pageNumber}` : "",
      record.sourceUrls[0]?.originalUrl ? `Source: ${record.sourceUrls[0].originalUrl}` : "",
      `Record ID: ${record.id} · ${record.domain}`,
      "— The Vedic Files (Researched by Kartavya)",
    ].filter(Boolean);

    try {
      if (!navigator.clipboard) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopyNotice(`Citation copied for ${record.id}.`);
    } catch {
      setCopyNotice("Could not access the clipboard. You can copy the source details from View details.");
    }
    window.setTimeout(() => setCopyNotice(""), 3200);
  };

  const domainCategories = (domain: string) => {
    const counts = new Map<string, number>();
    for (const record of records) {
      if (record.domain !== domain) continue;
      const category = cleanValue(record.category);
      if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  };

  const categorySubcategories = (domain: string, category: string) => {
    const counts = new Map<string, number>();
    for (const record of records) {
      if (record.domain !== domain || record.category !== category) continue;
      const subcategory = cleanValue(record.subcategory);
      if (subcategory) counts.set(subcategory, (counts.get(subcategory) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  };

  const renderDomainButton = (domain: string, compact = false) => {
    const Icon = DOMAIN_ICONS[domain] || BookOpen;
    const isExpanded = expandedDomain === domain;
    return (
      <div key={domain} className="sidebar-domain-group">
        <button
          className={`sidebar-link sidebar-domain-link ${selectedDomain === domain && activeView === "references" ? "is-active" : ""}`}
          type="button"
          onClick={() => {
            openReferences(domain);
            setExpandedDomain(isExpanded ? "" : domain);
          }}
          aria-expanded={isExpanded}
          title={compact ? domain : undefined}
        >
          <Icon size={17} aria-hidden="true" />
          {!compact && <span>{domain}</span>}
          {!compact && <span className="sidebar-count">{summary.domainCounts[domain] ?? 0}</span>}
          {!compact && <ChevronDown size={14} className={`chevron ${isExpanded ? "is-open" : ""}`} />}
        </button>
        {!compact && isExpanded && (
          <div className="sidebar-nested">
            {domainCategories(domain).map(([category, count]) => {
              const subcategories = categorySubcategories(domain, category);
              const categoryKey = `${domain}:${category}`;
              const categoryIsExpanded = expandedCategory === categoryKey;
              return (
                <div className="sidebar-nested-group" key={category}>
                  <div className="sidebar-nested-row">
                    <button
                      className="sidebar-category-button"
                      type="button"
                      onClick={() => openReferences(domain, category)}
                      title={category}
                    >
                      <span>{category}</span><small>{count}</small>
                    </button>
                    {subcategories.length > 0 && (
                      <button
                        className="sidebar-subcategory-toggle"
                        type="button"
                        aria-label={`${categoryIsExpanded ? "Collapse" : "Expand"} ${category} subcategories`}
                        aria-expanded={categoryIsExpanded}
                        onClick={() => setExpandedCategory(categoryIsExpanded ? "" : categoryKey)}
                      >
                        <ChevronDown size={13} className={categoryIsExpanded ? "is-open" : ""} />
                      </button>
                    )}
                  </div>
                  {categoryIsExpanded && (
                    <div className="sidebar-subcategories">
                      {subcategories.map(([subcategory, subcategoryCount]) => (
                        <button
                          key={subcategory}
                          type="button"
                          title={subcategory}
                          onClick={() => openReferences(domain, category, null, false, subcategory)}
                        >
                          <span>{subcategory}</span><small>{subcategoryCount}</small>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <button type="button" className="all-categories" onClick={() => openReferences(domain)}>
              View all in domain <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="portal-root"
      onClickCapture={(event) => {
        if (event.target instanceof HTMLElement && event.target.closest("button, a")) {
          playTactileClick(soundEnabled);
        }
      }}
    >
      <AmbientCursorSpotlight />
      <div className={`portal-layout ${sidebarCollapsed ? "sidebar-is-collapsed" : ""}`}>
        <aside className={`portal-sidebar ${mobileMenuOpen ? "mobile-open" : ""}`} aria-label="Main navigation">
          <div className="sidebar-brand">
            <button className="brand-mark" type="button" onClick={resetHome} aria-label="The Vedic Files home">
              ॐ
            </button>
            <div className="sidebar-brand-copy">
              <strong>THE VEDIC FILES</strong>
              <span>Research library</span>
            </div>
            <button
              className="icon-button sidebar-mobile-close"
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="sidebar-nav">
            <p className="sidebar-section-label">Library</p>
            <button className={`sidebar-link ${activeView === "home" ? "is-active" : ""}`} type="button" onClick={resetHome}>
              <Sparkles size={17} /><span>Home</span>
            </button>
            <button
              className={`sidebar-link ${activeView === "references" && selectedDomain === ALL_DOMAINS && !selectedCategory && !selectedSubcategory ? "is-active" : ""}`}
              type="button"
              onClick={() => openReferences()}
            >
              <Database size={17} /><span>All references</span><span className="sidebar-count">{summary.recordCount}</span>
            </button>

            <p className="sidebar-section-label">Knowledge domains</p>
            {domainNames.map((domain) => renderDomainButton(domain, sidebarCollapsed))}

            <p className="sidebar-section-label">Research tools</p>
            <button
              className={`sidebar-link ${activeView === "references" && referencesOnly ? "is-active" : ""}`}
              type="button"
              onClick={() => openReferences(ALL_DOMAINS, "", null, true)}
              title={sidebarCollapsed ? "Books & references" : undefined}
            >
              <BookOpen size={17} />{!sidebarCollapsed && <span>Books & references</span>}
            </button>
            <button
              className={`sidebar-link ${activeView === "pdfs" ? "is-active" : ""}`}
              type="button"
              onClick={() => {
                setActiveView("pdfs");
                setMobileMenuOpen(false);
              }}
              title={sidebarCollapsed ? "Grantha & PDF library" : undefined}
            >
              <FileText size={17} />{!sidebarCollapsed && <span>Grantha & PDF library</span>}
              {!sidebarCollapsed && <span className="sidebar-count">{libraryPdfDocuments.length}</span>}
            </button>
            <button
              className="sidebar-link"
              type="button"
              onClick={() => openReferences(ALL_DOMAINS, "", "comparative")}
              title={sidebarCollapsed ? "Comparative studies" : undefined}
            >
              <Sparkles size={17} />{!sidebarCollapsed && <span>Comparative studies</span>}
            </button>
            <button
              className="sidebar-link"
              type="button"
              onClick={() => {
                setActiveView("home");
                setMobileMenuOpen(false);
                window.setTimeout(
                  () => document.getElementById("topics")?.scrollIntoView({ behavior: "smooth", block: "start" }),
                  0,
                );
              }}
              title={sidebarCollapsed ? "Topics in source workbook" : undefined}
            >
              <Filter size={17} />{!sidebarCollapsed && <span>Topics & clarifications</span>}
            </button>
            <button
              className={`sidebar-link ${activeView === "about" ? "is-active" : ""}`}
              type="button"
              onClick={() => {
                setActiveView("about");
                setMobileMenuOpen(false);
              }}
              title={sidebarCollapsed ? "About the project" : undefined}
            >
              <ShieldCheck size={17} />{!sidebarCollapsed && <span>About the project</span>}
            </button>
          </nav>

          <div className="sidebar-bottom">
            <span className="sidebar-credit">Researched by Kartavya</span>
            <button
              className="sidebar-collapse-button"
              type="button"
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <PanelLeftClose size={17} />
              {!sidebarCollapsed && <span>Collapse sidebar</span>}
            </button>
          </div>
        </aside>

        {mobileMenuOpen && (
          <button
            className="mobile-sidebar-scrim"
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Dismiss navigation overlay"
          />
        )}

        <div className="portal-main">
          <div className="aum-top-bar">
            <span className="aum-glow-text">॥ ओ३म् ॥</span>
            <span className="aum-sub-pill">कृण्वन्तो विश्वमार्यम्</span>
          </div>

          <header className="site-header">
            <div className="header-brand">
              <button className="mobile-menu-button icon-button" type="button" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation">
                <Menu size={20} />
              </button>
              <button className="header-logo" type="button" onClick={resetHome} aria-label="The Vedic Files home">
                ॐ
              </button>
              <div className="header-brand-copy">
                <strong>The Vedic Files</strong>
                <span>Digital Knowledge &amp; Reference Library</span>
              </div>
            </div>

            <form className="global-search" role="search" onSubmit={handleSearch}>
              <Search size={18} aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Search texts, topics, domains, sources…"
                aria-label="Search all records"
              />
              <button type="submit">Search</button>
            </form>

            <div className="header-tools">
              <button
                className="icon-button"
                type="button"
                onClick={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
                aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
                title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              >
                {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
              </button>
              <button
                className={`icon-button ${soundEnabled ? "tool-active" : ""}`}
                type="button"
                onClick={() => setSoundEnabled((enabled) => !enabled)}
                aria-label={`Turn sound ${soundEnabled ? "off" : "on"}`}
                aria-pressed={soundEnabled}
                title={`Sound ${soundEnabled ? "on" : "off"}`}
              >
                {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
            </div>
          </header>

          <main className="page-content">
            {cmsLoadError && (
              <p className="portal-data-warning" role="alert">
                {cmsLoadError} The source-workbook archive remains available.
              </p>
            )}
            {activeView === "home" && (
              <>
                <section className="hero-panel">
                  <div className="hero-copy">
                    <p className="eyebrow"><span className="eyebrow-dot" /> A structured, cross-domain archive</p>
                    <h1>Knowledge deserves<br /><em>careful context.</em></h1>
                    <p className="hero-description">
                      Explore a source-preserving research library across six knowledge domains. Find each entry&apos;s
                      workbook context, original URLs, and verification limits in one place.
                    </p>
                    <div className="hero-actions">
                      <button className="button button-primary" type="button" onClick={() => openReferences()}>
                        Explore all references <ArrowRight size={17} />
                      </button>
                      <button className="button button-secondary" type="button" onClick={() => setActiveView("about")}>
                        How this archive works
                      </button>
                    </div>
                    <div className="hero-attribution">
                      <span className="attribution-line" />
                      <span>Researched by Kartavya</span>
                    </div>
                  </div>
                  <div className="hero-index-card">
                    <div className="index-card-top">
                      <span>ARCHIVE INDEX</span>
                      <span className="index-live"><i /> DATASET LOADED</span>
                    </div>
                    <div className="index-number">{summary.recordCount.toLocaleString()}</div>
                    <div className="index-caption">records in the public archive</div>
                    <div className="index-divider" />
                    <div className="index-grid">
                      <div><strong>{domainNames.length}</strong><span>knowledge domains</span></div>
                      <div><strong>{summary.uniqueSourceUrlCount.toLocaleString()}</strong><span>workbook URLs checked</span></div>
                      <div><strong>{pdfDocuments.length}</strong><span>PDF files MIME-verified</span></div>
                      <div><strong>{summary.pdfAudit.candidateUniqueUrls}</strong><span>PDF-looking URLs audited</span></div>
                    </div>
                  </div>
                  <div className="hero-watermark" aria-hidden="true">ॐ</div>
                </section>

                <section className="content-section">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Choose a lens</p>
                      <h2>Four ways into the archive</h2>
                    </div>
                    <span className="section-note">Views use fields actually present in the source records.</span>
                  </div>
                  <div className="mode-grid">
                    {MODE_DETAILS.map((item, index) => {
                      const Icon = item.icon;
                      const count =
                        item.id === "scriptures"
                          ? scriptureRecordCount
                          : item.id === "history"
                            ? summary.domainCounts["Indian History & Reformers"] ?? 0
                            : item.id === "archaeology"
                              ? summary.domainCounts["Archaeology & Epigraphy"] ?? 0
                              : summary.recordCount;
                      return (
                        <button
                          key={item.id}
                          className="mode-card"
                          type="button"
                          onClick={() =>
                            openReferences(
                              item.id === "history"
                                ? "Indian History & Reformers"
                                : item.id === "archaeology"
                                  ? "Archaeology & Epigraphy"
                                  : ALL_DOMAINS,
                              "",
                              item.id,
                            )
                          }
                        >
                          <span className="mode-index">0{index + 1}</span>
                          <span className="mode-icon"><Icon size={20} /></span>
                          <strong>{item.title}</strong>
                          <span className="mode-description">{item.description}</span>
                          <span className="mode-count">{count.toLocaleString()} {count === 1 ? "entry" : "entries"} <ArrowRight size={14} /></span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="content-section" id="domains">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Six domains · one research library</p>
                      <h2>Explore by knowledge domain</h2>
                    </div>
                    <button className="text-button" type="button" onClick={() => openReferences()}>
                      Browse every record <ArrowRight size={15} />
                    </button>
                  </div>
                  <div className="domain-grid">
                    {domainNames.map((domain, index) => {
                      const Icon = DOMAIN_ICONS[domain] || BookOpen;
                      return (
                        <button
                          className="domain-card"
                          type="button"
                          key={domain}
                          onClick={() => openReferences(domain)}
                        >
                          <span className="domain-card-top">
                            <span className="domain-icon"><Icon size={20} /></span>
                            <span className="domain-number">0{index + 1}</span>
                          </span>
                          <strong>{domain}</strong>
                          <span className="domain-description">{DOMAIN_DESCRIPTIONS[domain]}</span>
                          <span className="domain-card-bottom">
                            <span><b>{(summary.domainCounts[domain] ?? 0).toLocaleString()}</b> records</span>
                            <span>Explore <ArrowRight size={15} /></span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="featured-section content-section">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Source material</p>
                      <h2>Scriptural wisdom, with provenance</h2>
                    </div>
                    <span className="verification-tag"><ShieldCheck size={15} /> No unsourced quotations</span>
                  </div>
                  {featuredQuotes.length > 0 ? (
                    <div className="featured-quote-grid">
                      {featuredQuotes.map((record) => (
                        <article className="featured-quote-card" key={record.id}>
                          <PaperQuoteCard record={record} />
                          <button className="text-button" type="button" onClick={() => setDetailRecord(record)}>
                            Open record details <ArrowRight size={14} />
                          </button>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="honesty-panel">
                      <span className="honesty-icon"><BookOpen size={20} /></span>
                      <div>
                        <strong>No original quotation is separately identified in the cleaned data.</strong>
                        <p>The workbook does not supply structured original-text fields, so this library does not invent or relabel quotations. Source/reference text remains available on each record.</p>
                      </div>
                    </div>
                  )}
                </section>

                <section className="content-section topics-section" id="topics">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Source workbook labels</p>
                      <h2>Topics &amp; scriptural clarifications</h2>
                    </div>
                    <span className="section-note">Categories are reproduced from source records; they are not adjudicated findings.</span>
                  </div>
                  <div className="topic-list">
                    {topicCategories.map(([category, count]) => (
                      <button
                        key={category}
                        type="button"
                        title={category}
                        onClick={() => openReferences(ALL_DOMAINS, category)}
                      >
                        <span>{category}</span><small>{count} {count === 1 ? "record" : "records"}</small><ArrowRight size={15} />
                      </button>
                    ))}
                    {topicCategories.length === 0 && <p>No topic categories were provided.</p>}
                  </div>
                </section>

                <section className="integrity-strip">
                  <ShieldCheck size={20} />
                  <div>
                    <strong>Reachability is not citation verification.</strong>
                    <span>URL checks report whether a link responded; they do not confirm the linked page supports an entry&apos;s claims.</span>
                  </div>
                  <button className="text-button" type="button" onClick={() => setActiveView("about")}>
                    Read methodology <ArrowRight size={14} />
                  </button>
                </section>
              </>
            )}

            {activeView === "references" && (
              <section className="library-view animate-blur-in">
                <div className="view-heading">
                  <div>
                    <p className="eyebrow">{mode === "comparative" ? "Cross-domain browsing" : "Research index"}</p>
                    <h1>{selectedDomain === ALL_DOMAINS ? "All references" : selectedDomain}</h1>
                    <p>
                      {mode === "comparative"
                        ? "Browse across all six workbook domains. The source does not label formal comparisons."
                        : referencesOnly
                          ? "Entries that include source/reference text in the workbook."
                          : "Searchable entries from the cleaned workbook, with source status kept distinct from content verification."}
                    </p>
                  </div>
                  <div className="view-heading-count">
                    <strong>{filteredRecords.length.toLocaleString()}</strong><span>matching records</span>
                  </div>
                </div>

                {mode === "scriptures" && scriptureRecordCount === 0 && (
                  <div className="notice-panel">
                    No records have a separately supplied book/scripture title or original-text field. The cleaned workbook preserves other reference text without recasting it as a quotation.
                  </div>
                )}

                <div className="filter-panel">
                  <div className="filter-heading"><Filter size={17} /><strong>Filter records</strong></div>
                  <div className="filter-grid">
                    <label className="filter-field">
                      <span>Search within records</span>
                      <div className="filter-search">
                        <Search size={16} />
                        <input
                          value={query}
                          onChange={(event) => {
                            setQuery(event.target.value);
                            setPage(1);
                          }}
                          placeholder="Title, author, text, URL…"
                        />
                      </div>
                    </label>
                    <label className="filter-field">
                      <span>Domain</span>
                      <select
                        value={selectedDomain}
                        onChange={(event) => {
                          setSelectedDomain(event.target.value);
                          setSelectedCategory("");
                          setSelectedSubcategory("");
                          setMode(null);
                          setPage(1);
                        }}
                      >
                        <option>{ALL_DOMAINS}</option>
                        {domainNames.map((domain) => <option key={domain}>{domain}</option>)}
                      </select>
                    </label>
                    <label className="filter-field">
                      <span>Category</span>
                      <select
                        value={selectedCategory}
                        onChange={(event) => {
                          setSelectedCategory(event.target.value);
                          setSelectedSubcategory("");
                          setPage(1);
                        }}
                      >
                        <option value="">All categories</option>
                        {categoryCounts.map(([category, count]) => (
                          <option key={category} value={category}>{category} ({count})</option>
                        ))}
                      </select>
                    </label>
                    <label className="filter-field">
                      <span>Subcategory</span>
                      <select
                        value={selectedSubcategory}
                        onChange={(event) => {
                          setSelectedSubcategory(event.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="">All subcategories</option>
                        {subcategoryCounts.map(([subcategory, count]) => (
                          <option key={subcategory} value={subcategory}>{subcategory} ({count})</option>
                        ))}
                      </select>
                    </label>
                    <label className="filter-field">
                      <span>Source URL status</span>
                      <select
                        value={selectedStatus}
                        onChange={(event) => {
                          setSelectedStatus(event.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="">All statuses</option>
                        {sourceStatuses.map((status) => <option key={status} value={status}>{displayStatus(status)}</option>)}
                      </select>
                    </label>
                    <label className="filter-field">
                      <span>Sort by</span>
                      <select
                        value={sortOrder}
                        onChange={(event) => {
                          setSortOrder(event.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="workbook">Workbook order</option>
                        <option value="subject">Subject A–Z</option>
                        <option value="domain">Domain</option>
                      </select>
                    </label>
                  </div>
                  <div className="filter-bottom">
                    <span>Content verification: not independently verified for all {summary.recordCount.toLocaleString()} records.</span>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setSelectedDomain(ALL_DOMAINS);
                        setSelectedCategory("");
                        setSelectedSubcategory("");
                        setSelectedStatus("");
                        setMode(null);
                        setReferencesOnly(false);
                        setSortOrder("workbook");
                        setPage(1);
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                </div>

                {pageRecords.length > 0 ? (
                  <div className="reference-grid">
                    {pageRecords.map((record) => (
                      <ReferenceCard
                        key={record.id}
                        record={record}
                        onOpen={setDetailRecord}
                        onCopyCitation={handleCopyCitation}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <Search size={26} />
                    <h2>No records match these filters</h2>
                    <p>Try a different search term or clear one or more filters.</p>
                  </div>
                )}

                {filteredRecords.length > PAGE_SIZE && (
                  <nav className="pagination" aria-label="Reference result pages">
                    <button type="button" className="button button-secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
                      Previous
                    </button>
                    <span>Page {page} of {pageCount}</span>
                    <button type="button" className="button button-secondary" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>
                      Next
                    </button>
                  </nav>
                )}
              </section>
            )}

            {activeView === "pdfs" && (
              <section className="library-view animate-blur-in">
                <div className="view-heading">
                  <div>
                    <p className="eyebrow">Grantha &amp; PDF library</p>
                    <h1>PDF and document library</h1>
                    <p>Workbook-audited PDFs and editor-supplied PDF links are listed here. User-supplied links are clearly marked until independently checked.</p>
                  </div>
                  <div className="view-heading-count">
                    <strong>{libraryPdfDocuments.length}</strong><span>linked PDF files</span>
                  </div>
                </div>

                <div className="notice-panel">
                  {summary.pdfAudit.candidateUniqueUrls} workbook URLs looked like PDFs; {pdfDocuments.length} were confirmed by an <code>application/pdf</code> response. The remaining {libraryPdfDocuments.length - pdfDocuments.length} editor-linked PDFs are not MIME-verified. No source details are invented where the data is silent.
                </div>

                {libraryPdfDocuments.length > 0 ? (
                  <div className="pdf-library-grid">
                    {libraryPdfDocuments.map((pdf) => {
                      const sourceUrl = safeHttpUrl(pdf.url);
                      return (
                        <article className="pdf-card" key={pdf.url}>
                          <div className="pdf-card-cover"><FileText size={34} /><span>PDF</span></div>
                          <div className="pdf-card-content">
                            <div className="pdf-domain-label">
                              {pdf.domain} · {pdf.mimeVerified === false ? "Editor link · not verified" : "MIME-verified"}
                            </div>
                            <h2>{pdf.title}</h2>
                            {pdf.subject && <p className="pdf-subject"><strong>Workbook subject:</strong> {pdf.subject}</p>}
                            {pdf.sourceReferenceText && <p>{pdf.sourceReferenceText}</p>}
                            <dl className="pdf-metadata">
                              <div><dt>Author / translator</dt><dd>{pdf.authorTranslator || "Not provided"}</dd></div>
                              <div><dt>Language</dt><dd>Not provided</dd></div>
                              <div><dt>Category</dt><dd>{pdf.category || "Not provided"}</dd></div>
                              <div><dt>Linked records</dt><dd>{pdf.recordIds.length}</dd></div>
                            </dl>
                            <p className="pdf-source-host">
                              Original source: {sourceUrl ? new URL(sourceUrl).hostname : "URL omitted"}
                            </p>
                            <div className="pdf-card-actions">
                              <button className="button button-primary" type="button" onClick={() => setPdfInReader(pdf)}>
                                Read PDF <ArrowRight size={15} />
                              </button>
                              {sourceUrl ? (
                                <a className="button button-secondary" href={sourceUrl} target="_blank" rel="noopener noreferrer" download>
                                  Download PDF <ExternalLink size={14} />
                                </a>
                              ) : (
                                <span className="disabled-action">Download unavailable</span>
                              )}
                            </div>
                            {pdf.recordIds.length > 0 && (
                              <div className="pdf-record-links">
                                Linked record IDs:{" "}
                                {pdf.recordIds.map((id, index) => (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => {
                                      const linkedRecord = records.find((record) => record.id === id);
                                      if (linkedRecord) setDetailRecord(linkedRecord);
                                    }}
                                  >
                                    {id}{index < pdf.recordIds.length - 1 ? ", " : ""}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-state"><FileText size={26} /><h2>No linked PDF files yet</h2></div>
                )}
              </section>
            )}

            {activeView === "about" && (
              <section className="library-view about-view animate-blur-in">
                <div className="view-heading">
                  <div>
                    <p className="eyebrow">Project notes</p>
                    <h1>About The Vedic Files</h1>
                    <p>A research index built from a cleaned, preserved copy of the supplied workbook.</p>
                  </div>
                  <div className="about-om">ॐ</div>
                </div>
                <div className="about-grid">
                  <article className="about-card about-wide">
                    <span className="about-icon"><Database size={19} /></span>
                    <h2>Data preserved, fields made explicit</h2>
                    <p>The site combines the cleaned structured dataset with published entries from the private library editor. The original workbook is unchanged; source cells and source-row references are preserved in the project deliverables. Missing bibliographic details remain blank rather than being guessed.</p>
                    <div className="about-stats">
                      <span><strong>{summary.recordCount.toLocaleString()}</strong> records in archive</span>
                      <span><strong>{domainNames.length}</strong> domains</span>
                      <span><strong>{summary.uniqueSourceUrlCount.toLocaleString()}</strong> workbook URLs checked</span>
                    </div>
                  </article>
                  <article className="about-card">
                    <span className="about-icon"><ShieldCheck size={19} /></span>
                    <h2>Link checks have limits</h2>
                    <p>Working or redirected means a URL responded during the audit. It does not confirm that the page supports the associated claim. Content verification remains explicitly unverified.</p>
                  </article>
                  <article className="about-card">
                    <span className="about-icon"><FileText size={19} /></span>
                    <h2>PDFs are MIME-checked</h2>
                    <p>The PDF shelf contains direct URLs that returned <code>application/pdf</code> during the workbook audit. Editor-added PDF links remain labelled unverified until separately checked. Browser controls depend on the browser and host.</p>
                  </article>
                  <article className="about-card about-wide">
                    <span className="about-icon"><BookOpen size={19} /></span>
                    <h2>Attribution &amp; scope</h2>
                    <p><strong>The Vedic Files</strong> is a digital knowledge and reference library, researched by Kartavya. The archive organizes workbook entries across Sanatan / Vedic, Buddhism, Islam, Christianity, Indian History &amp; Reformers, and Archaeology &amp; Epigraphy. Category names are source labels, not settled scholarly conclusions.</p>
                    <button className="button button-secondary" type="button" onClick={() => openReferences()}>
                      Browse source records <ArrowRight size={15} />
                    </button>
                  </article>
                </div>
                <div className="about-tagline">॥ ओ३म् ॥ <span>कृण्वन्तो विश्वमार्यम्</span></div>
              </section>
            )}
          </main>

          <footer className="site-footer">
            <span>THE VEDIC FILES <i>·</i> Researched by Kartavya</span>
            <span>Preserve sources. Distinguish evidence from interpretation.</span>
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setActiveView("about");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              About the data <ArrowRight size={14} />
            </button>
            <Link className="text-button" href="/admin">Editor sign in</Link>
          </footer>
        </div>
      </div>

      {detailRecord && (
        <RecordDetails
          record={detailRecord}
          associatedPdfs={libraryPdfDocuments.filter((pdf) => pdf.recordIds.includes(detailRecord.id))}
          onClose={closeRecordDetails}
          onReadPdf={(pdf) => {
            setDetailRecord(null);
            setPdfInReader(pdf);
          }}
        />
      )}
      {pdfInReader && <PdfReader pdf={pdfInReader} onClose={closePdfReader} />}
      {copyNotice && <div className="copy-toast" role="status"><Check size={16} />{copyNotice}</div>}
    </div>
  );
}
