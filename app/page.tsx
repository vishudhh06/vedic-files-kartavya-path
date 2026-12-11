"use client";

import React, { useState, useMemo, useEffect } from "react";
import rawData from "../data/libraryData.json";
import { PDF_GRANTHA_LIST } from "../data/pdfLibrary";

function playTactileClick(enabled: boolean) {
  if (!enabled || typeof window === "undefined") return;

  try {
    const AudioContextClass =
      window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 720;
    gain.gain.setValueAtTime(0.035, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.035);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.035);
    oscillator.onended = () => void context.close();
  } catch {
    // Audio is optional; unsupported or blocked audio should not affect the page.
  }
}

function AmbientCursorSpotlight() {
  return null;
}

interface ManuscriptPaperSheetProps {
  shlokas: string[];
  notes: string[];
  citation: string;
  links: string[];
  compact?: boolean;
  isExpanded?: boolean;
  onExpandNote?: () => void;
  onActionSound?: () => void;
}

function ManuscriptPaperSheet({
  shlokas,
  notes,
  citation,
  links,
  compact = false,
  isExpanded = false,
  onExpandNote,
  onActionSound,
}: ManuscriptPaperSheetProps) {
  const visibleNotes = compact && !isExpanded ? notes.slice(0, 1) : notes;

  return (
    <div className="parchment-paper" style={{ margin: "12px 0" }}>
      <div className="parchment-frame">
        {shlokas.map((shloka, index) => (
          <div className="parchment-verse" key={`${index}-${shloka}`}>
            {shloka}
          </div>
        ))}
        {visibleNotes.map((note, index) => (
          <p className="parchment-meaning" key={`${index}-${note}`}>
            {note}
          </p>
        ))}
        {compact && notes.length > 1 && onExpandNote && (
          <button
            type="button"
            className="vf-btn-outline"
            onClick={() => {
              onActionSound?.();
              onExpandNote();
            }}
          >
            {isExpanded ? "Show less" : `Show ${notes.length - 1} more note${notes.length > 2 ? "s" : ""}`}
          </button>
        )}
        {citation && (
          <p className="parchment-footer">
            <strong>Reference:</strong> {citation}
          </p>
        )}
        {links.length > 0 && (
          <div>
            {links.map((link, index) => (
              <a key={`${index}-${link}`} href={link} target="_blank" rel="noopener noreferrer">
                Source {index + 1} ↗
              </a>
            ))}
          </div>
        )}
        {!shlokas.length && !notes.length && !citation && links.length === 0 && (
          <p className="parchment-meaning">No manuscript details available.</p>
        )}
      </div>
    </div>
  );
}

interface ArchiveRecord {
  id: number;
  domain: string;
  school: string;
  topic: string;
  subtopic: string;
  title: string;
  citation: string;
  period: string;
  language: string;
  shlokas: string[];
  notes: string[];
  links: string[];
}

type ActiveSection = "portal" | "references" | "pdfs";

const PAGE_SIZE = 20;

const RESEARCH_MODES = [
  {
    step: "01",
    title: "Primary Scriptures",
    desc: "Vedas, Upanishads, Ramayana, Mahabharata & Smritis with original Sanskrit verses.",
    domainFilter: "Sanatan & Vedic Literature",
  },
  {
    step: "02",
    title: "Comparative Theology",
    desc: "Primary texts from Buddhism, Islam & Christianity for direct source comparison.",
    domainFilter: "ALL",
  },
  {
    step: "03",
    title: "History & Reformers",
    desc: "Critical analysis of Ambedkar, Phule, Periyar, Bhagat Singh & modern narratives.",
    domainFilter: "Indian History, Society & Reformers",
  },
  {
    step: "04",
    title: "Archaeology & Evidence",
    desc: "Epigraphy, inscriptions, numismatics & manuscript chronology.",
    domainFilter: "Archaeology, Epigraphy & Chronology",
  },
];

const KEY_DEBATE_CHIPS = [
  { label: "वेद सर्वोच्च है", query: "वेद" },
  { label: "नारी सम्मान", query: "नारी" },
  { label: "वर्ण व्यवस्था", query: "वर्ण" },
  { label: "मांसाहार निषेध", query: "मांस" },
  { label: "खंडन एवं समीक्षा", query: "खंडन" },
  { label: "इतिहास व पुरातत्व", query: "Inscription" },
];

export default function TheVedicFilesPortal() {
  const records = rawData as ArchiveRecord[];

  const [darkMode, setDarkMode] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeSection, setActiveSection] = useState<ActiveSection>("portal");

  const [selectedDomain, setSelectedDomain] = useState("ALL");
  const [selectedTopic, setSelectedTopic] = useState("ALL");
  const [selectedSubtopic, setSelectedSubtopic] = useState("ALL");
  const [selectedSchool, setSelectedSchool] = useState("ALL");
  const [selectedLang, setSelectedLang] = useState("ALL");
  const [onlyLinks, setOnlyLinks] = useState(false);
  const [onlyShlokas, setOnlyShlokas] = useState(false);
  const [search, setSearch] = useState("");
  const [pdfSearch, setPdfSearch] = useState("");
  const [sortBy, setSortBy] = useState<"default" | "topic" | "title">("default");
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  /* Modal state with smooth Blur-In / Blur-Out */
  const [modalRecord, setModalRecord] = useState<ArchiveRecord | null>(null);
  const [isClosingModal, setIsClosingModal] = useState(false);

  const clickSound = () => playTactileClick(soundEnabled);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    selectedDomain,
    selectedTopic,
    selectedSubtopic,
    selectedSchool,
    selectedLang,
    onlyLinks,
    onlyShlokas,
    search,
    sortBy,
  ]);

  const closeModalWithBlur = () => {
    clickSound();
    setIsClosingModal(true);
    setTimeout(() => {
      setModalRecord(null);
      setIsClosingModal(false);
    }, 230);
  };

  const domains = useMemo(() => {
    const map: Record<string, number> = {};
    records.forEach((r) => {
      map[r.domain] = (map[r.domain] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [records]);

  const topics = useMemo(() => {
    const subset =
      selectedDomain === "ALL"
        ? records
        : records.filter((r) => r.domain === selectedDomain);
    const map: Record<string, number> = {};
    subset.forEach((r) => {
      if (r.topic) map[r.topic] = (map[r.topic] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [records, selectedDomain]);

  const subtopics = useMemo(() => {
    if (selectedTopic === "ALL") return [];
    const subset = records.filter(
      (r) =>
        (selectedDomain === "ALL" || r.domain === selectedDomain) &&
        r.topic === selectedTopic &&
        r.subtopic
    );
    return Array.from(new Set(subset.map((r) => r.subtopic)));
  }, [records, selectedDomain, selectedTopic]);

  const schools = useMemo(() => {
    const subset =
      selectedDomain === "ALL"
        ? records
        : records.filter((r) => r.domain === selectedDomain);
    return Array.from(new Set(subset.map((r) => r.school).filter(Boolean)));
  }, [records, selectedDomain]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = records.filter((r) => {
      if (selectedDomain !== "ALL" && r.domain !== selectedDomain) return false;
      if (selectedTopic !== "ALL" && r.topic !== selectedTopic) return false;
      if (selectedSubtopic !== "ALL" && r.subtopic !== selectedSubtopic) return false;
      if (selectedSchool !== "ALL" && r.school !== selectedSchool) return false;
      if (selectedLang !== "ALL" && r.language !== selectedLang) return false;
      if (onlyLinks && r.links.length === 0) return false;
      if (onlyShlokas && r.shlokas.length === 0) return false;

      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.citation.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q) ||
        r.school.toLowerCase().includes(q) ||
        r.topic.toLowerCase().includes(q) ||
        r.subtopic.toLowerCase().includes(q) ||
        r.shlokas.some((s) => s.toLowerCase().includes(q)) ||
        r.notes.some((n) => n.toLowerCase().includes(q))
      );
    });

    if (sortBy === "title") return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === "topic") return [...list].sort((a, b) => a.topic.localeCompare(b.topic));
    return list;
  }, [
    records,
    selectedDomain,
    selectedTopic,
    selectedSubtopic,
    selectedSchool,
    selectedLang,
    onlyLinks,
    onlyShlokas,
    search,
    sortBy,
  ]);

  const filteredPdfs = useMemo(() => {
    const q = pdfSearch.toLowerCase().trim();
    if (!q) return PDF_GRANTHA_LIST;
    return PDF_GRANTHA_LIST.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.authorOrTradition.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q)
    );
  }, [pdfSearch]);

  const jumpToDomain = (domainName: string, queryText = "") => {
    clickSound();
    setSelectedDomain(domainName);
    setSelectedTopic("ALL");
    setSelectedSubtopic("ALL");
    setSelectedSchool("ALL");
    if (queryText) setSearch(queryText);
    setActiveSection("references");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetToPortal = () => {
    clickSound();
    setSelectedDomain("ALL");
    setSelectedTopic("ALL");
    setSelectedSubtopic("ALL");
    setSelectedSchool("ALL");
    setSelectedLang("ALL");
    setOnlyLinks(false);
    setOnlyShlokas(false);
    setSearch("");
    setSortBy("default");
    setActiveSection("portal");
  };

  const handleCopy = (rec: ArchiveRecord) => {
    clickSound();
    const lines = [
      rec.title,
      rec.citation ? `Book Reference: ${rec.citation}` : "",
      rec.shlokas.length ? `Verse: ${rec.shlokas.join(" | ")}` : "",
      rec.notes.length ? `Meaning: ${rec.notes[0]}` : "",
      rec.links.length ? `Source: ${rec.links[0]}` : "",
      "— The Vedic Files (Researched by Kartavya)",
    ].filter(Boolean);
    navigator.clipboard.writeText(lines.join("\n"));
    setCopiedId(rec.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="vf-ambient-grid" style={{ minHeight: "100vh", position: "relative" }}>
      <AmbientCursorSpotlight />

      {/* Top Sacred Glowing ओ३म् Banner */}
      <div className="aum-top-bar">
        <div className="aum-glow-text">
          <span>॥ ओ३म् ॥</span>
          <span className="aum-sub-pill">AUM • कृण्वन्तो विश्वमार्यम्</span>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          backgroundColor: "var(--bg-surface)",
          borderBottom: "1px solid var(--border-color)",
          padding: "12px 0",
          backdropFilter: "blur(12px)",
        }}
      >
        <div
          className="vf-container"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "14px",
          }}
        >
          {/* Logo + Brand + Separate Attribution */}
          <div
            role="button"
            tabIndex={0}
            onClick={resetToPortal}
            onKeyDown={(e) => e.key === "Enter" && resetToPortal()}
            style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "14px" }}
          >
            <img
              src="/vedic-files-logo.jpg"
              alt="वैदिक FILES."
              style={{
                width: "52px",
                height: "52px",
                objectFit: "cover",
                borderRadius: "12px",
                border: "1.5px solid var(--accent)",
                boxShadow: "0 4px 14px rgba(180, 83, 9, 0.25)",
              }}
            />
            <div>
              <div
                style={{
                  fontFamily: "Georgia, serif",
                  fontSize: "22px",
                  fontWeight: 800,
                  letterSpacing: "0.03em",
                  lineHeight: 1.15,
                  textTransform: "uppercase",
                }}
              >
                The Vedic Files
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                  marginTop: "4px",
                }}
              >
                <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                  Comparative Scriptural &amp; Historical Repository
                </span>
                <span className="vf-badge-accent">Researched by Kartavya</span>
              </div>
            </div>
          </div>

          {/* Search Input */}
          <div style={{ flex: "1 1 280px", maxWidth: "410px", position: "relative" }}>
            <input
              type="text"
              className="vf-input"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (activeSection === "portal" && e.target.value.trim().length > 1) {
                  setActiveSection("references");
                }
              }}
              placeholder="Search shlokas, scriptures, debates, books..."
            />
            {search && (
              <button
                onClick={() => {
                  clickSound();
                  setSearch("");
                }}
                style={{
                  position: "absolute",
                  right: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            )}
          </div>

          {/* Sound & Theme Controls */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              className="vf-btn-outline"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playTactileClick(true);
              }}
              title="Toggle Click Sound"
            >
              {soundEnabled ? "🔊 Sound" : "🔇 Muted"}
            </button>
            <button
              className="vf-btn-outline"
              onClick={() => {
                clickSound();
                setDarkMode(!darkMode);
              }}
            >
              {darkMode ? "☀︎ Light" : "☽︎ Dark"}
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout: Clean Left Navigation Menu + Right Content Workspace */}
      <div
        className="vf-container"
        style={{
          paddingTop: "24px",
          paddingBottom: "60px",
          position: "relative",
          zIndex: 2,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "24px",
          alignItems: "start",
        }}
      >
        {/* LEFT SIDEBAR MENU (Separated & Organized) */}
        <aside className="vf-card animate-blur-in" style={{ padding: "18px", maxWidth: "340px" }}>
          {/* Section 1: Main Portal Navigation */}
          <div style={{ marginBottom: "18px" }}>
            <div
              style={{
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "0.09em",
                textTransform: "uppercase",
                color: "var(--accent)",
                marginBottom: "8px",
              }}
            >
              Portal Navigation
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <button
                onClick={resetToPortal}
                style={{
                  textAlign: "left",
                  padding: "9px 12px",
                  borderRadius: "10px",
                  border: "1px solid",
                  borderColor: activeSection === "portal" ? "var(--accent)" : "transparent",
                  backgroundColor: activeSection === "portal" ? "var(--accent-soft)" : "var(--bg-subtle)",
                  color: activeSection === "portal" ? "var(--accent-text)" : "var(--text-primary)",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                🏛 Portal Overview (Home)
              </button>

              <button
                onClick={() => {
                  clickSound();
                  setActiveSection("references");
                }}
                style={{
                  textAlign: "left",
                  padding: "9px 12px",
                  borderRadius: "10px",
                  border: "1px solid",
                  borderColor: activeSection === "references" ? "var(--accent)" : "transparent",
                  backgroundColor:
                    activeSection === "references" ? "var(--accent-soft)" : "var(--bg-subtle)",
                  color:
                    activeSection === "references" ? "var(--accent-text)" : "var(--text-primary)",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>📜 Scriptural References</span>
                <span>{records.length}</span>
              </button>

              <button
                onClick={() => {
                  clickSound();
                  setActiveSection("pdfs");
                }}
                style={{
                  textAlign: "left",
                  padding: "9px 12px",
                  borderRadius: "10px",
                  border: "1px solid",
                  borderColor: activeSection === "pdfs" ? "var(--accent)" : "transparent",
                  backgroundColor: activeSection === "pdfs" ? "var(--accent-soft)" : "var(--bg-subtle)",
                  color: activeSection === "pdfs" ? "var(--accent-text)" : "var(--text-primary)",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>📚 Grantha &amp; PDF Library</span>
                <span>{PDF_GRANTHA_LIST.length}</span>
              </button>
            </div>
          </div>

          {/* Section 2: 6 Domains Menu */}
          <div
            style={{
              paddingTop: "14px",
              borderTop: "1px solid var(--border-color)",
              marginBottom: "16px",
            }}
          >
            <div
              style={{
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "0.09em",
                textTransform: "uppercase",
                color: "var(--accent)",
                marginBottom: "8px",
              }}
            >
              6 Knowledge Domains
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <button
                onClick={() => jumpToDomain("ALL")}
                style={{
                  textAlign: "left",
                  padding: "7px 10px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: selectedDomain === "ALL" && activeSection === "references" ? 700 : 400,
                  backgroundColor:
                    selectedDomain === "ALL" && activeSection === "references"
                      ? "var(--accent-soft)"
                      : "transparent",
                  color:
                    selectedDomain === "ALL" && activeSection === "references"
                      ? "var(--accent-text)"
                      : "var(--text-primary)",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>All Domains</span>
                <span>{records.length}</span>
              </button>
              {domains.map((dom) => {
                const active = selectedDomain === dom.name && activeSection === "references";
                return (
                  <button
                    key={dom.name}
                    onClick={() => jumpToDomain(dom.name)}
                    style={{
                      textAlign: "left",
                      padding: "7px 10px",
                      borderRadius: "8px",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "13px",
                      fontWeight: active ? 700 : 400,
                      backgroundColor: active ? "var(--accent-soft)" : "transparent",
                      color: active ? "var(--accent-text)" : "var(--text-primary)",
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                  >
                    <span>{dom.name}</span>
                    <span style={{ opacity: 0.75 }}>{dom.count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Contextual Filters when browsing References */}
          {activeSection === "references" && (
            <div
              className="animate-blur-in"
              style={{
                paddingTop: "14px",
                borderTop: "1px solid var(--border-color)",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    color: "var(--accent)",
                    marginBottom: "6px",
                  }}
                >
                  Subjects &amp; Topics
                </div>
                <select
                  className="vf-input"
                  value={selectedTopic}
                  onChange={(e) => {
                    clickSound();
                    setSelectedTopic(e.target.value);
                    setSelectedSubtopic("ALL");
                  }}
                >
                  <option value="ALL">All Subjects ({topics.length})</option>
                  {topics.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} ({t.count})
                    </option>
                  ))}
                </select>
              </div>

              {subtopics.length > 0 && (
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "5px" }}>
                    Subtopic
                  </label>
                  <select
                    className="vf-input"
                    value={selectedSubtopic}
                    onChange={(e) => {
                      clickSound();
                      setSelectedSubtopic(e.target.value);
                    }}
                  >
                    <option value="ALL">All Subtopics</option>
                    {subtopics.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "5px" }}>
                  School / Tradition
                </label>
                <select
                  className="vf-input"
                  value={selectedSchool}
                  onChange={(e) => {
                    clickSound();
                    setSelectedSchool(e.target.value);
                  }}
                >
                  <option value="ALL">All Schools &amp; Corpora</option>
                  {schools.map((sc) => (
                    <option key={sc} value={sc}>
                      {sc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "5px" }}>
                  Language
                </label>
                <select
                  className="vf-input"
                  value={selectedLang}
                  onChange={(e) => {
                    clickSound();
                    setSelectedLang(e.target.value);
                  }}
                >
                  <option value="ALL">All Languages</option>
                  <option value="Sanskrit / Hindi">Sanskrit / Hindi</option>
                  <option value="Hindi">Hindi</option>
                  <option value="English">English</option>
                  <option value="Hindi & English">Hindi &amp; English</option>
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={onlyLinks}
                    onChange={(e) => {
                      clickSound();
                      setOnlyLinks(e.target.checked);
                    }}
                  />
                  <span>Has External Source Link</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={onlyShlokas}
                    onChange={(e) => {
                      clickSound();
                      setOnlyShlokas(e.target.checked);
                    }}
                  />
                  <span>Has Original Sanskrit Verse</span>
                </label>
              </div>
            </div>
          )}
        </aside>

        {/* RIGHT MAIN WORKSPACE (Cleanly Separated Views) */}
        <main style={{ gridColumn: "span 2" }}>
          {/* VIEW 1: HINDUONLINE-INSPIRED PORTAL OVERVIEW */}
          {activeSection === "portal" && (
            <div className="animate-blur-in" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              {/* 4-Step Research & Study Path */}
              <section className="vf-card" style={{ padding: "22px" }}>
                <div className="vf-badge-accent" style={{ marginBottom: "8px" }}>
                  01 | Guided Study &amp; Research Paths
                </div>
                <h1 style={{ fontFamily: "Georgia, serif", fontSize: "26px", margin: "0 0 6px" }}>
                  Sanatana Dharma, World Scriptures &amp; Historical Evidence
                </h1>
                <p style={{ fontSize: "14px", color: "var(--text-secondary)", margin: "0 0 18px" }}>
                  Explore {records.length} primary scriptural verses, comparative theological citations,
                  and archaeological proofs in one structured repository.
                </p>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "12px",
                  }}
                >
                  {RESEARCH_MODES.map((m) => (
                    <div
                      key={m.step}
                      role="button"
                      tabIndex={0}
                      onClick={() => jumpToDomain(m.domainFilter)}
                      onKeyDown={(e) => e.key === "Enter" && jumpToDomain(m.domainFilter)}
                      className="vf-card"
                      style={{
                        padding: "16px",
                        cursor: "pointer",
                        backgroundColor: "var(--bg-subtle)",
                      }}
                    >
                      <div style={{ fontSize: "11px", fontWeight: 800, color: "var(--accent)" }}>
                        PILLAR {m.step}
                      </div>
                      <h3 style={{ fontFamily: "Georgia, serif", fontSize: "16px", margin: "4px 0 6px" }}>
                        {m.title}
                      </h3>
                      <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", margin: 0 }}>
                        {m.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Featured Scriptural Wisdom Strip on Vintage Paper */}
              <section>
                <div className="parchment-paper">
                  <div className="parchment-frame">
                    <span className="parchment-tag">॥ शास्त्रीय प्रमाण • Featured Vedic Wisdom ॥</span>
                    <div className="parchment-verse">
                      इन्द्रं मित्रं वरुणमग्निमाहुरथो दिव्यः स सुपर्णो गरुत्मान् ।
                      एकं सद्विप्रा बहुधा वदन्त्यग्निं यमं मातरिश्वानमाहुः ॥
                    </div>
                    <div className="parchment-meaning">
                      <strong>भावार्थ:</strong> परम सत्य (ब्रह्म) एक ही है; ज्ञानी ऋषिगण उसी एक सत्ता को
                      इन्द्र, मित्र, वरुण, अग्नि आदि विविध नामों से पुकारते हैं।
                    </div>
                    <div className="parchment-footer">
                      <span>
                        <strong>ग्रंथ संदर्भ:</strong> ऋग्वेद (Rigveda Samhita) — मण्डल १, सूक्त १६४, मन्त्र ४६ (1.164.46)
                      </span>
                      <button
                        className="vf-btn-primary"
                        onClick={() => jumpToDomain("Sanatan & Vedic Literature")}
                      >
                        Explore Vedic Texts →
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* 6 Thematic Domain Pillar Cards */}
              <section className="vf-card" style={{ padding: "22px" }}>
                <div className="vf-badge-accent" style={{ marginBottom: "8px" }}>
                  02 | 6 Thematic Knowledge Pillars
                </div>
                <h2 style={{ fontFamily: "Georgia, serif", fontSize: "21px", margin: "0 0 14px" }}>
                  Browse by Tradition &amp; Discipline
                </h2>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                    gap: "12px",
                  }}
                >
                  {domains.map((dom) => (
                    <div
                      key={dom.name}
                      className="vf-card"
                      style={{
                        padding: "16px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        gap: "12px",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <strong style={{ fontFamily: "Georgia, serif", fontSize: "15px" }}>
                            {dom.name}
                          </strong>
                          <span className="vf-badge-accent">{dom.count}</span>
                        </div>
                        <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", margin: "6px 0 0" }}>
                          Primary verses, book citations &amp; comparative notes.
                        </p>
                      </div>
                      <button
                        className="vf-btn-outline"
                        style={{ alignSelf: "flex-start" }}
                        onClick={() => jumpToDomain(dom.name)}
                      >
                        Explore Domain →
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Key Debates & Scriptural Clarifications + PDF CTA */}
              <section
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: "16px",
                }}
              >
                <div className="vf-card" style={{ padding: "20px" }}>
                  <div className="vf-badge-accent" style={{ marginBottom: "8px" }}>
                    03 | Key Debates &amp; Clarifications
                  </div>
                  <h3 style={{ fontFamily: "Georgia, serif", fontSize: "18px", margin: "0 0 10px" }}>
                    Quick Scriptural Reference Topics
                  </h3>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {KEY_DEBATE_CHIPS.map((chip) => (
                      <button
                        key={chip.label}
                        className="vf-btn-outline"
                        onClick={() => jumpToDomain("ALL", chip.query)}
                      >
                        {chip.label} →
                      </button>
                    ))}
                  </div>
                </div>

                <div className="vf-card" style={{ padding: "20px" }}>
                  <div className="vf-badge-accent" style={{ marginBottom: "8px" }}>
                    04 | Digital Grantha Shelf
                  </div>
                  <h3 style={{ fontFamily: "Georgia, serif", fontSize: "18px", margin: "0 0 8px" }}>
                    Read &amp; Download Full Scripture PDFs
                  </h3>
                  <p style={{ fontSize: "13px", color: "var(--text-secondary)", margin: "0 0 14px" }}>
                    Access complete Vedas, Upanishads, Ramayana, Pali Canon &amp; Epigraphy volumes.
                  </p>
                  <button
                    className="vf-btn-primary"
                    onClick={() => {
                      clickSound();
                      setActiveSection("pdfs");
                    }}
                  >
                    Open Grantha PDF Library ({PDF_GRANTHA_LIST.length} Books) →
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* VIEW 2: ALL REFERENCES WITH PAPER TEXTURE FOR EVERY BOOK QUOTE/SHLOKA */}
          {activeSection === "references" && (
            <div className="animate-blur-in">
              <div
                className="vf-card"
                style={{
                  padding: "12px 16px",
                  marginBottom: "16px",
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <div style={{ fontSize: "13px" }}>
                  Showing <strong>{Math.min(visibleCount, filtered.length)}</strong> of{" "}
                  <strong>{filtered.length}</strong> references
                  {selectedDomain !== "ALL" && (
                    <span className="vf-badge-accent" style={{ marginLeft: "8px" }}>
                      {selectedDomain}
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <select
                    className="vf-input"
                    style={{ width: "auto", padding: "6px 10px", fontSize: "13px" }}
                    value={sortBy}
                    onChange={(e) => {
                      clickSound();
                      setSortBy(e.target.value as "default" | "topic" | "title");
                    }}
                  >
                    <option value="default">Archive Sequence</option>
                    <option value="topic">Subject / Topic</option>
                    <option value="title">Alphabetical</option>
                  </select>
                  <button
                    className="vf-btn-outline"
                    onClick={() => {
                      clickSound();
                      setSelectedDomain("ALL");
                      setSelectedTopic("ALL");
                      setSelectedSubtopic("ALL");
                      setSelectedSchool("ALL");
                      setSelectedLang("ALL");
                      setOnlyLinks(false);
                      setOnlyShlokas(false);
                      setSearch("");
                    }}
                  >
                    Reset
                  </button>
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="vf-card" style={{ padding: "40px 20px", textAlign: "center" }}>
                  <h3 style={{ fontFamily: "Georgia, serif", marginTop: 0 }}>No matching references</h3>
                  <button className="vf-btn-primary" onClick={resetToPortal}>
                    Return to Portal Home
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  {filtered.slice(0, visibleCount).map((rec) => (
                    <article key={rec.id} className="vf-card animate-blur-in" style={{ padding: "20px" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "8px" }}>
                        <span className="vf-badge-accent">{rec.domain}</span>
                        <span className="vf-badge">{rec.school}</span>
                        {rec.topic && <span className="vf-badge">{rec.topic}</span>}
                        {rec.subtopic && <span className="vf-badge">{rec.subtopic}</span>}
                        <span className="vf-badge">{rec.language}</span>
                      </div>

                      <h2 style={{ fontFamily: "Georgia, serif", fontSize: "18px", margin: "0 0 4px" }}>
                        {rec.title}
                      </h2>

                      {/* Every Shloka, Mantra & Book Quote rendered on Aged Paper Texture */}
                      <ManuscriptPaperSheet
                        shlokas={rec.shlokas}
                        notes={rec.notes}
                        citation={rec.citation}
                        links={rec.links}
                        compact
                        isExpanded={!!expanded[rec.id]}
                        onExpandNote={() =>
                          setExpanded((prev) => ({ ...prev, [rec.id]: !prev[rec.id] }))
                        }
                        onActionSound={clickSound}
                      />

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <button
                          className="vf-btn-primary"
                          onClick={() => {
                            clickSound();
                            setModalRecord(rec);
                          }}
                        >
                          Open Full Manuscript Sheet →
                        </button>
                        <button className="vf-btn-outline" onClick={() => handleCopy(rec)}>
                          {copiedId === rec.id ? "✓ Copied Citation" : "Copy Citation"}
                        </button>
                      </div>
                    </article>
                  ))}

                  {visibleCount < filtered.length && (
                    <div style={{ textAlign: "center", marginTop: "8px" }}>
                      <button
                        className="vf-btn-outline"
                        onClick={() => {
                          clickSound();
                          setVisibleCount((prev) => prev + PAGE_SIZE);
                        }}
                      >
                        Load More References ({filtered.length - visibleCount} remaining)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* VIEW 3: DEDICATED GRANTHA & PDF LIBRARY */}
          {activeSection === "pdfs" && (
            <div className="animate-blur-in" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="vf-card" style={{ padding: "22px" }}>
                <div className="vf-badge-accent" style={{ marginBottom: "8px" }}>
                  Digital Grantha Shelf • PDF Repository
                </div>
                <h2 style={{ fontFamily: "Georgia, serif", fontSize: "23px", margin: "0 0 6px" }}>
                  Scriptures, Bhashyas &amp; Historical PDF Books
                </h2>
                <p style={{ fontSize: "13.5px", color: "var(--text-secondary)", margin: "0 0 14px" }}>
                  Read or download complete primary texts and reference volumes.
                </p>
                <input
                  type="text"
                  className="vf-input"
                  value={pdfSearch}
                  onChange={(e) => setPdfSearch(e.target.value)}
                  placeholder="Filter PDF books by title, Veda, tradition..."
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: "16px",
                }}
              >
                {filteredPdfs.map((book) => (
                  <div
                    key={book.id}
                    className="vf-card"
                    style={{
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "6px" }}>
                        <span className="vf-badge-accent">{book.category}</span>
                        {book.pages && <span className="vf-badge">{book.pages}</span>}
                      </div>
                      <h3 style={{ fontFamily: "Georgia, serif", fontSize: "17px", margin: "10px 0 6px" }}>
                        {book.title}
                      </h3>
                      <div style={{ fontSize: "12px", color: "var(--accent)", fontWeight: 600 }}>
                        {book.authorOrTradition} • {book.language}
                      </div>
                      <p style={{ fontSize: "13px", color: "var(--text-secondary)", margin: "8px 0 0" }}>
                        {book.description}
                      </p>
                    </div>

                    <a
                      href={book.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={clickSound}
                      className="vf-btn-primary"
                      style={{ alignSelf: "flex-start" }}
                    >
                      📖 Read / Download PDF ↗
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Blur-In / Blur-Out Manuscript Detail Modal */}
      {modalRecord && (
        <div
          onClick={closeModalWithBlur}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 50,
            backgroundColor: "rgba(0, 0, 0, 0.75)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`vf-card ${isClosingModal ? "animate-modal-out" : "animate-modal-in"}`}
            style={{
              maxWidth: "760px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "24px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "12px",
                paddingBottom: "12px",
                borderBottom: "1px solid var(--border-color)",
              }}
            >
              <div>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--accent)" }}>
                  {modalRecord.domain} • {modalRecord.school}
                </div>
                <h2 style={{ fontFamily: "Georgia, serif", fontSize: "20px", margin: "6px 0 0" }}>
                  {modalRecord.title}
                </h2>
              </div>
              <button className="vf-btn-outline" onClick={closeModalWithBlur}>
                ✕ Close
              </button>
            </div>

            <ManuscriptPaperSheet
              shlokas={modalRecord.shlokas}
              notes={modalRecord.notes}
              citation={modalRecord.citation}
              links={modalRecord.links}
              onActionSound={clickSound}
            />

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <button className="vf-btn-outline" onClick={() => handleCopy(modalRecord)}>
                {copiedId === modalRecord.id ? "✓ Copied Citation" : "Copy Complete Reference"}
              </button>
              <button className="vf-btn-primary" onClick={closeModalWithBlur}>
                Done Reading
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}