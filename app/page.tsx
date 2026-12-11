"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import rawData from "../data/libraryData.json";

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

const PAGE_SIZE = 20;

/* Smooth Physics Trailing Cursor + Ambient Spotlight (CapsuleHub Style) */
function InteractiveCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId: number;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (dotRef.current) {
        dotRef.current.style.left = `${mouseX}px`;
        dotRef.current.style.top = `${mouseY}px`;
      }
      if (glowRef.current) {
        glowRef.current.style.left = `${mouseX}px`;
        glowRef.current.style.top = `${mouseY}px`;
      }

      const target = e.target as HTMLElement | null;
      const isInteractive = target?.closest(
        "button, a, input, select, label, [role='button'], .ch-interactive"
      );
      if (ringRef.current) {
        if (isInteractive) {
          ringRef.current.classList.add("is-hovering");
        } else {
          ringRef.current.classList.remove("is-hovering");
        }
      }
    };

    const animateRing = () => {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.left = `${ringX}px`;
        ringRef.current.style.top = `${ringY}px`;
      }
      rafId = requestAnimationFrame(animateRing);
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    rafId = requestAnimationFrame(animateRing);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <div ref={glowRef} className="custom-cursor-glow" />
      <div ref={ringRef} className="custom-cursor-ring" />
      <div ref={dotRef} className="custom-cursor-dot" />
    </>
  );
}

export default function KartavyaLibraryApp() {
  const records: ArchiveRecord[] = (
    rawData as unknown as Array<{
      id?: number;
      category?: string;
      domain?: string;
      school?: string;
      topic?: string;
      subtopic?: string;
      title?: string;
      citation?: string;
      period?: string;
      language?: string;
      shlokas?: string[];
      details?: string[];
      notes?: string[];
      links?: string[];
    }>
  ).map((record, index) => ({
    id: record.id ?? index + 1,
    domain: record.domain || record.category || "Uncategorized",
    school: record.school || "General",
    topic: record.topic || "",
    subtopic: record.subtopic || "",
    title: record.title || "Untitled",
    citation: record.citation || "",
    period: record.period || "",
    language: record.language || "Sanskrit / Hindi",
    shlokas: Array.isArray(record.shlokas) ? record.shlokas : [],
    notes: Array.isArray(record.notes)
      ? record.notes
      : Array.isArray(record.details)
        ? record.details
        : [],
    links: Array.isArray(record.links) ? record.links : [],
  }));

  const [darkMode, setDarkMode] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState("ALL");
  const [selectedTopic, setSelectedTopic] = useState("ALL");
  const [selectedSubtopic, setSelectedSubtopic] = useState("ALL");
  const [selectedSchool, setSelectedSchool] = useState("ALL");
  const [selectedLang, setSelectedLang] = useState("ALL");
  const [onlyLinks, setOnlyLinks] = useState(false);
  const [onlyShlokas, setOnlyShlokas] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"default" | "topic" | "title">("default");
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [modalRecord, setModalRecord] = useState<ArchiveRecord | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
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

    if (sortBy === "title") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === "topic") {
      return [...list].sort((a, b) => a.topic.localeCompare(b.topic));
    }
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

  const resetAll = () => {
    setSelectedDomain("ALL");
    setSelectedTopic("ALL");
    setSelectedSubtopic("ALL");
    setSelectedSchool("ALL");
    setSelectedLang("ALL");
    setOnlyLinks(false);
    setOnlyShlokas(false);
    setSearch("");
    setSortBy("default");
  };

  const handleCopy = (rec: ArchiveRecord) => {
    const lines = [
      rec.title,
      rec.citation ? `Citation: ${rec.citation}` : "",
      rec.shlokas.length ? `Verse: ${rec.shlokas.join(" | ")}` : "",
      rec.links.length ? `Source: ${rec.links[0]}` : "",
      "— The Vedic Files (Researched by Kartavya)",
    ].filter(Boolean);
    navigator.clipboard.writeText(lines.join("\n"));
    setCopiedId(rec.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div style={{ minHeight: "100vh", position: "relative" }}>
      <InteractiveCursor />

      {/* Top Sticky Navbar */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          backgroundColor: "var(--bg-surface)",
          borderBottom: "1px solid var(--border-color)",
          padding: "13px 0",
        }}
      >
        <div
          className="ch-container"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          <div
            role="button"
            tabIndex={0}
            onClick={resetAll}
            onKeyDown={(e) => e.key === "Enter" && resetAll()}
            style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "14px" }}
          >
            {/* Prominent Emblem / Logo */}
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, var(--accent) 0%, var(--accent-hover) 100%)",
                color: darkMode ? "#09090b" : "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "22px",
                fontFamily: "Georgia, serif",
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.12)",
                flexShrink: 0,
              }}
            >
              ॐ
            </div>

            {/* Brand Title + Separate Research Credit */}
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
                  Digital Knowledge &amp; Reference Library
                </span>
                <span className="ch-badge-accent" style={{ fontSize: "11px" }}>
                  Researched by Kartavya
                </span>
              </div>
            </div>
          </div>

          <div style={{ flex: "1 1 300px", maxWidth: "430px", position: "relative" }}>
            <input
              type="text"
              className="ch-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scriptures, authors, traditions, shlokas..."
            />
            {search && (
              <button
                onClick={() => setSearch("")}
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

          <button className="ch-btn-outline" onClick={() => setDarkMode(!darkMode)}>
            {darkMode ? "☀︎ Light" : "☽︎ Dark"}
          </button>
        </div>
      </header>

      {/* Hero + Domain Taxonomy Section */}
      <section
        className="ch-grid-bg"
        style={{
          borderBottom: "1px solid var(--border-color)",
          padding: "32px 0",
          position: "relative",
          zIndex: 2,
        }}
      >
        <div className="ch-container">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              marginBottom: "18px",
              gap: "12px",
            }}
          >
            <div>
              <div className="ch-badge-accent" style={{ marginBottom: "8px" }}>
                01 | Knowledge Taxonomy
              </div>
              <h1
                style={{
                  fontFamily: "Georgia, serif",
                  fontSize: "28px",
                  margin: 0,
                  letterSpacing: "-0.02em",
                }}
              >
                Explore by Religion, Philosophy &amp; Discipline
              </h1>
            </div>
            <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
              <strong>{records.length}</strong> Verified References •{" "}
              <strong>{domains.length}</strong> Distinct Domains
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(255px, 1fr))",
              gap: "12px",
            }}
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelectedDomain("ALL");
                setSelectedTopic("ALL");
                setSelectedSubtopic("ALL");
                setSelectedSchool("ALL");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setSelectedDomain("ALL");
                  setSelectedTopic("ALL");
                  setSelectedSubtopic("ALL");
                  setSelectedSchool("ALL");
                }
              }}
              className="ch-card ch-interactive"
              style={{
                padding: "14px 16px",
                cursor: "pointer",
                borderColor: selectedDomain === "ALL" ? "var(--accent)" : undefined,
                backgroundColor: selectedDomain === "ALL" ? "var(--accent-soft)" : undefined,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "14px" }}>All Traditions &amp; Disciplines</strong>
                <span className="ch-badge-accent">{records.length}</span>
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                Complete Cross-Disciplinary Index
              </div>
            </div>

            {domains.map((dom) => {
              const active = selectedDomain === dom.name;
              return (
                <div
                  key={dom.name}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSelectedDomain(dom.name);
                    setSelectedTopic("ALL");
                    setSelectedSubtopic("ALL");
                    setSelectedSchool("ALL");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setSelectedDomain(dom.name);
                      setSelectedTopic("ALL");
                      setSelectedSubtopic("ALL");
                      setSelectedSchool("ALL");
                    }
                  }}
                  className="ch-card ch-interactive"
                  style={{
                    padding: "14px 16px",
                    cursor: "pointer",
                    borderColor: active ? "var(--accent)" : undefined,
                    backgroundColor: active ? "var(--accent-soft)" : undefined,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <strong style={{ fontSize: "14px" }}>{dom.name}</strong>
                    <span className="ch-badge-accent">{dom.count}</span>
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                    Primary Texts &amp; Citations
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Breadcrumb Navigation */}
      <div
        style={{
          borderBottom: "1px solid var(--border-color)",
          backgroundColor: "var(--bg-surface)",
          padding: "10px 0",
          fontSize: "12px",
          position: "relative",
          zIndex: 2,
        }}
      >
        <div
          className="ch-container"
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
            <button
              onClick={resetAll}
              style={{
                background: "none",
                border: "none",
                color: "var(--accent)",
                fontWeight: 600,
                cursor: "pointer",
                padding: 0,
              }}
            >
              The Vedic Files Home
            </button>
            {selectedDomain !== "ALL" && (
              <>
                <span style={{ color: "var(--text-secondary)" }}>›</span>
                <span>{selectedDomain}</span>
              </>
            )}
            {selectedTopic !== "ALL" && (
              <>
                <span style={{ color: "var(--text-secondary)" }}>›</span>
                <span>{selectedTopic}</span>
              </>
            )}
            {selectedSubtopic !== "ALL" && (
              <>
                <span style={{ color: "var(--text-secondary)" }}>›</span>
                <span style={{ color: "var(--text-secondary)" }}>{selectedSubtopic}</span>
              </>
            )}
          </div>

          <button
            onClick={resetAll}
            style={{
              background: "none",
              border: "none",
              color: "var(--accent)",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <main
        className="ch-container"
        style={{ paddingTop: "24px", paddingBottom: "56px", position: "relative", zIndex: 2 }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "24px",
            alignItems: "start",
          }}
        >
          {/* Left Sidebar */}
          <aside className="ch-card" style={{ padding: "18px", maxWidth: "340px" }}>
            <div style={{ marginBottom: "18px" }}>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginBottom: "8px",
                  color: "var(--accent)",
                }}
              >
                02 | Subjects &amp; Topics
              </div>
              <div
                style={{
                  maxHeight: "260px",
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                }}
              >
                <button
                  onClick={() => {
                    setSelectedTopic("ALL");
                    setSelectedSubtopic("ALL");
                  }}
                  style={{
                    textAlign: "left",
                    padding: "7px 10px",
                    borderRadius: "8px",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: selectedTopic === "ALL" ? 700 : 400,
                    backgroundColor: selectedTopic === "ALL" ? "var(--accent-soft)" : "transparent",
                    color: selectedTopic === "ALL" ? "var(--accent-text)" : "var(--text-primary)",
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <span>All Subjects</span>
                  <span>{topics.length}</span>
                </button>
                {topics.map((t) => {
                  const active = selectedTopic === t.name;
                  return (
                    <button
                      key={t.name}
                      onClick={() => {
                        setSelectedTopic(t.name);
                        setSelectedSubtopic("ALL");
                      }}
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
                      <span>{t.name}</span>
                      <span style={{ opacity: 0.75 }}>{t.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {subtopics.length > 0 && (
              <div
                style={{
                  marginBottom: "18px",
                  paddingTop: "14px",
                  borderTop: "1px solid var(--border-color)",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    marginBottom: "8px",
                    color: "var(--accent)",
                  }}
                >
                  Subtopics
                </div>
                <div
                  style={{
                    maxHeight: "180px",
                    overflowY: "auto",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                  }}
                >
                  <button
                    onClick={() => setSelectedSubtopic("ALL")}
                    style={{
                      textAlign: "left",
                      padding: "6px 10px",
                      borderRadius: "8px",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "12px",
                      backgroundColor: selectedSubtopic === "ALL" ? "var(--accent-soft)" : "transparent",
                      color: selectedSubtopic === "ALL" ? "var(--accent-text)" : "var(--text-primary)",
                    }}
                  >
                    All Subtopics
                  </button>
                  {subtopics.map((sub) => (
                    <button
                      key={sub}
                      onClick={() => setSelectedSubtopic(sub)}
                      style={{
                        textAlign: "left",
                        padding: "6px 10px",
                        borderRadius: "8px",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "12px",
                        backgroundColor: selectedSubtopic === sub ? "var(--accent-soft)" : "transparent",
                        color: selectedSubtopic === sub ? "var(--accent-text)" : "var(--text-primary)",
                      }}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div
              style={{
                marginBottom: "14px",
                paddingTop: "14px",
                borderTop: "1px solid var(--border-color)",
              }}
            >
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "6px" }}>
                Tradition / School / Corpus
              </label>
              <select
                className="ch-input"
                value={selectedSchool}
                onChange={(e) => setSelectedSchool(e.target.value)}
              >
                <option value="ALL">All Traditions &amp; Schools</option>
                {schools.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: "14px" }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "6px" }}>
                Language
              </label>
              <select
                className="ch-input"
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
              >
                <option value="ALL">All Languages</option>
                <option value="Sanskrit / Hindi">Sanskrit / Hindi</option>
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
                <option value="Hindi & English">Hindi &amp; English</option>
              </select>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                fontSize: "13px",
                paddingTop: "10px",
                borderTop: "1px solid var(--border-color)",
              }}
            >
              <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={onlyLinks}
                  onChange={(e) => setOnlyLinks(e.target.checked)}
                />
                <span>Has External Source Link</span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={onlyShlokas}
                  onChange={(e) => setOnlyShlokas(e.target.checked)}
                />
                <span>Includes Sanskrit / Primary Verse</span>
              </label>
            </div>
          </aside>

          {/* Right Reference Cards Column */}
          <div style={{ gridColumn: "span 2" }}>
            <div
              className="ch-card"
              style={{
                padding: "12px 16px",
                marginBottom: "16px",
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div style={{ fontSize: "13px" }}>
                Showing <strong>{Math.min(visibleCount, filtered.length)}</strong> of{" "}
                <strong>{filtered.length}</strong> structured references
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" }}>
                <span style={{ color: "var(--text-secondary)" }}>Sort by:</span>
                <select
                  className="ch-input"
                  style={{ width: "auto", padding: "6px 10px", fontSize: "13px" }}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "default" | "topic" | "title")}
                >
                  <option value="default">Archive Sequence</option>
                  <option value="topic">Subject / Topic</option>
                  <option value="title">Alphabetical (Title)</option>
                </select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="ch-card" style={{ padding: "40px 20px", textAlign: "center" }}>
                <h3 style={{ fontFamily: "Georgia, serif", marginTop: 0 }}>
                  No matching references found
                </h3>
                <p style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
                  Try clearing active filters or searching with different keywords.
                </p>
                <button className="ch-btn-primary" onClick={resetAll}>
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {filtered.slice(0, visibleCount).map((rec) => {
                  const isExp = !!expanded[rec.id];
                  const notesStr = rec.notes.join("\n");
                  const isLong = notesStr.length > 260;

                  return (
                    <article key={rec.id} className="ch-card" style={{ padding: "20px" }}>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "6px",
                          marginBottom: "10px",
                        }}
                      >
                        <span className="ch-badge-accent">{rec.domain}</span>
                        <span className="ch-badge">{rec.school}</span>
                        {rec.topic && <span className="ch-badge">{rec.topic}</span>}
                        {rec.subtopic && <span className="ch-badge">{rec.subtopic}</span>}
                      </div>

                      <h2
                        style={{
                          fontFamily: "Georgia, serif",
                          fontSize: "18px",
                          lineHeight: 1.4,
                          margin: "0 0 8px",
                        }}
                      >
                        {rec.title}
                      </h2>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "14px",
                          fontSize: "12px",
                          color: "var(--text-secondary)",
                          marginBottom: "12px",
                        }}
                      >
                        {rec.citation && (
                          <span>
                            <strong>Citation:</strong> {rec.citation}
                          </span>
                        )}
                        <span>
                          <strong>Language:</strong> {rec.language}
                        </span>
                        {rec.period && (
                          <span>
                            <strong>Period:</strong> {rec.period}
                          </span>
                        )}
                      </div>

                      {rec.shlokas.length > 0 && (
                        <div className="ch-shloka" style={{ marginBottom: "12px" }}>
                          {rec.shlokas.join("\n\n")}
                        </div>
                      )}

                      {rec.notes.length > 0 && (
                        <div
                          style={{
                            fontSize: "14px",
                            lineHeight: 1.65,
                            color: "var(--text-secondary)",
                            marginBottom: "14px",
                          }}
                        >
                          <div style={{ whiteSpace: "pre-line" }}>
                            {isLong && !isExp ? notesStr.slice(0, 260) + "..." : notesStr}
                          </div>
                          {isLong && (
                            <button
                              onClick={() => setExpanded((p) => ({ ...p, [rec.id]: !p[rec.id] }))}
                              style={{
                                background: "none",
                                border: "none",
                                color: "var(--accent)",
                                fontWeight: 700,
                                fontSize: "12px",
                                cursor: "pointer",
                                padding: "4px 0 0",
                              }}
                            >
                              {isExp ? "Show Less ▲" : "Read Full Note ▼"}
                            </button>
                          )}
                        </div>
                      )}

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "10px",
                          paddingTop: "12px",
                          borderTop: "1px solid var(--border-color)",
                        }}
                      >
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                          <button className="ch-btn-primary" onClick={() => setModalRecord(rec)}>
                            Open Reference Sheet →
                          </button>
                          <button className="ch-btn-outline" onClick={() => handleCopy(rec)}>
                            {copiedId === rec.id ? "✓ Copied" : "Copy Citation"}
                          </button>
                        </div>

                        {rec.links.length > 0 && (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                            {rec.links.map((url, idx) => (
                              <a
                                key={idx}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ch-btn-outline"
                              >
                                Primary Source {rec.links.length > 1 ? idx + 1 : ""} ↗
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}

                {visibleCount < filtered.length && (
                  <div style={{ textAlign: "center", marginTop: "12px" }}>
                    <button
                      className="ch-btn-outline"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    >
                      Load More References ({filtered.length - visibleCount} remaining)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Reference Detail Modal */}
      {modalRecord && (
        <div
          onClick={() => setModalRecord(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 50,
            backgroundColor: "rgba(0,0,0,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ch-card"
            style={{
              maxWidth: "720px",
              width: "100%",
              maxHeight: "88vh",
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
                paddingBottom: "14px",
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
              <button className="ch-btn-outline" onClick={() => setModalRecord(null)}>
                ✕ Close
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "12px",
                backgroundColor: "var(--bg-subtle)",
                padding: "14px",
                borderRadius: "10px",
                marginTop: "16px",
                fontSize: "13px",
              }}
            >
              <div>
                <div style={{ color: "var(--text-secondary)", fontSize: "11px" }}>
                  Tradition / School
                </div>
                <strong>{modalRecord.school}</strong>
              </div>
              <div>
                <div style={{ color: "var(--text-secondary)", fontSize: "11px" }}>
                  Subject &amp; Subtopic
                </div>
                <strong>
                  {modalRecord.topic}
                  {modalRecord.subtopic ? ` › ${modalRecord.subtopic}` : ""}
                </strong>
              </div>
              <div>
                <div style={{ color: "var(--text-secondary)", fontSize: "11px" }}>Citation</div>
                <strong>{modalRecord.citation || "Unspecified in source"}</strong>
              </div>
              <div>
                <div style={{ color: "var(--text-secondary)", fontSize: "11px" }}>
                  Language &amp; Period
                </div>
                <strong>
                  {modalRecord.language}
                  {modalRecord.period ? ` (${modalRecord.period})` : ""}
                </strong>
              </div>
            </div>

            {modalRecord.shlokas.length > 0 && (
              <div style={{ marginTop: "16px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "6px" }}>
                  Original Verse / Shloka
                </div>
                <div className="ch-shloka">{modalRecord.shlokas.join("\n\n")}</div>
              </div>
            )}

            {modalRecord.notes.length > 0 && (
              <div style={{ marginTop: "16px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "6px" }}>
                  Context &amp; Commentary
                </div>
                <div
                  style={{
                    fontSize: "14px",
                    lineHeight: 1.7,
                    color: "var(--text-secondary)",
                    whiteSpace: "pre-line",
                  }}
                >
                  {modalRecord.notes.join("\n\n")}
                </div>
              </div>
            )}

            <div
              style={{
                marginTop: "20px",
                paddingTop: "14px",
                borderTop: "1px solid var(--border-color)",
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              <button className="ch-btn-outline" onClick={() => handleCopy(modalRecord)}>
                {copiedId === modalRecord.id ? "✓ Citation Copied" : "Copy Full Citation"}
              </button>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {modalRecord.links.map((url, idx) => (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ch-btn-primary"
                  >
                    Open Primary Source {modalRecord.links.length > 1 ? idx + 1 : ""} ↗
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}