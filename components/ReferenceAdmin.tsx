"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  makeAdminInput,
  REFERENCE_DOMAINS,
  type AdminReferenceInput,
  type ReferenceStatus,
  type StoredReference,
} from "@/lib/admin-reference";

const EMPTY_REFERENCE: AdminReferenceInput = {
  domain: REFERENCE_DOMAINS[0],
  tradition: "",
  category: "",
  subcategory: "",
  subject: "",
  bookScriptureName: "",
  originalTitle: "",
  authorTranslator: "",
  originalSourceText: "",
  hindiMeaning: "",
  englishTranslation: "",
  explanationContext: "",
  chapterSection: "",
  verseNumber: "",
  pageNumber: "",
  sourceReferenceText: "",
  sourceUrls: "",
  pdfUrl: "",
  additionalReferenceUrls: "",
};

interface ApiResponse {
  error?: string;
  configured?: boolean;
  authenticated?: boolean;
  setupIssues?: string[];
  references?: StoredReference[];
  reference?: StoredReference;
  deleted?: boolean;
}

async function readResponse(response: Response): Promise<ApiResponse> {
  try {
    return (await response.json()) as ApiResponse;
  } catch {
    throw new Error("The server returned an unreadable response.");
  }
}

export default function ReferenceAdmin() {
  const [view, setView] = useState<"checking" | "setup" | "login" | "editor" | "error">("checking");
  const [setupIssues, setSetupIssues] = useState<string[]>([]);
  const [entries, setEntries] = useState<StoredReference[]>([]);
  const [form, setForm] = useState<AdminReferenceInput>(EMPTY_REFERENCE);
  const [editingId, setEditingId] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const duplicate = useMemo(() => {
    const subject = form.subject.trim().toLocaleLowerCase();
    const book = form.bookScriptureName.trim().toLocaleLowerCase();
    if (!subject) return null;
    return entries.find(
      ({ id, record }) =>
        id !== editingId &&
        record.domain === form.domain &&
        record.subject?.trim().toLocaleLowerCase() === subject &&
        (record.bookScriptureName ?? "").trim().toLocaleLowerCase() === book,
    );
  }, [editingId, entries, form.bookScriptureName, form.domain, form.subject]);

  const loadEntries = useCallback(async () => {
    const response = await fetch("/api/admin/references", { cache: "no-store" });
    const data = await readResponse(response);
    if (!response.ok) throw new Error(data.error || "Could not load saved references.");
    setEntries(data.references ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then(readResponse)
      .then(async (data) => {
        if (!active) return;
        setSetupIssues(data.setupIssues ?? []);
        if (!data.configured) {
          setView("setup");
        } else if (data.authenticated) {
          await loadEntries();
          if (active) setView("editor");
        } else {
          setView("login");
        }
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Could not contact the admin service.");
        setView("error");
      });

    return () => {
      active = false;
    };
  }, [loadEntries]);

  const updateForm = (key: keyof AdminReferenceInput, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await readResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not sign in.");
      setPassword("");
      await loadEntries();
      setView("editor");
      setNotice("Signed in. New entries start as drafts.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  const saveReference = async (status: ReferenceStatus) => {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/references", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          status,
          record: form,
        }),
      });
      const data = await readResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not save this reference.");
      await loadEntries();
      setEditingId("");
      setForm(EMPTY_REFERENCE);
      setNotice(status === "published" ? "Reference published to the public library." : "Draft saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this reference.");
    } finally {
      setBusy(false);
    }
  };

  const deleteDraft = async (id: string) => {
    if (busy || !window.confirm("Delete this draft? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/references", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await readResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not delete the draft.");
      if (editingId === id) {
        setEditingId("");
        setForm(EMPTY_REFERENCE);
      }
      await loadEntries();
      setNotice("Draft deleted.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete the draft.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      const data = await readResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not sign out.");
      setView("login");
      setEntries([]);
      setEditingId("");
      setForm(EMPTY_REFERENCE);
      setNotice("Signed out.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign out.");
    } finally {
      setBusy(false);
    }
  };

  const beginEdit = (entry: StoredReference) => {
    setEditingId(entry.id);
    setForm(makeAdminInput(entry.record));
    setNotice(`Editing ${entry.record.subject || entry.id}.`);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId("");
    setForm(EMPTY_REFERENCE);
    setNotice("");
    setError("");
  };

  return (
    <main className="admin-page">
      <header className="admin-header">
        <Link className="admin-brand" href="/">
          <span className="admin-brand-mark">ॐ</span>
          <span><strong>THE VEDIC FILES</strong><small>Private reference editor</small></span>
        </Link>
        {view === "editor" && (
          <button className="admin-button admin-button-quiet" type="button" onClick={signOut} disabled={busy}>
            Sign out
          </button>
        )}
      </header>

      <div className="admin-content">
        {view === "checking" && <section className="admin-panel"><p>Checking editor setup…</p></section>}

        {view === "setup" && (
          <section className="admin-panel admin-setup-panel">
            <p className="admin-eyebrow">One-time setup required</p>
            <h1>Reference editor is not configured</h1>
            <p>Set up the private database and server-only environment variables before using this editor.</p>
            <ol>
              <li>Run <code>supabase/schema.sql</code> once in your Supabase SQL Editor.</li>
              <li>Add the required values in Vercel Project Settings → Environment Variables, then redeploy.</li>
            </ol>
            <p className="admin-help">Required names (never put the service-role key in browser code):</p>
            <ul className="admin-config-list">{setupIssues.map((item) => <li key={item}><code>{item}</code></li>)}</ul>
            <p className="admin-help">See the README section “No-code reference editor” for setup details.</p>
          </section>
        )}

        {view === "login" && (
          <section className="admin-panel admin-login-panel">
            <p className="admin-eyebrow">Editor sign in</p>
            <h1>Add a library reference</h1>
            <p>This private area is for adding and publishing reviewed entries.</p>
            <form onSubmit={login} className="admin-form">
              <label>
                Admin password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>
              {error && <p className="admin-message admin-message-error" role="alert">{error}</p>}
              <button className="admin-button admin-button-primary" type="submit" disabled={busy}>
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </section>
        )}

        {view === "error" && (
          <section className="admin-panel">
            <h1>Editor unavailable</h1>
            <p className="admin-message admin-message-error" role="alert">{error}</p>
            <button className="admin-button admin-button-quiet" type="button" onClick={() => window.location.reload()}>
              Try again
            </button>
          </section>
        )}

        {view === "editor" && (
          <>
            <section className="admin-intro">
              <p className="admin-eyebrow">Private content management</p>
              <h1>{editingId ? "Edit reference" : "Add a reference"}</h1>
              <p>Save a draft first, check the preview details, then publish. Source and PDF links are labelled unverified until independently checked.</p>
            </section>

            <div className="admin-editor-grid">
              <section className="admin-panel">
                <h2>{editingId ? `Editing ${editingId}` : "Reference details"}</h2>
                <form
                  className="admin-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void saveReference("draft");
                  }}
                >
                  <div className="admin-field-grid">
                    <label>
                      Knowledge domain *
                      <select value={form.domain} onChange={(event) => updateForm("domain", event.target.value)}>
                        {REFERENCE_DOMAINS.map((domain) => <option key={domain}>{domain}</option>)}
                      </select>
                    </label>
                    <label>
                      Topic / subject *
                      <input value={form.subject} onChange={(event) => updateForm("subject", event.target.value)} required maxLength={240} />
                    </label>
                    <label>
                      Tradition / philosophy
                      <input value={form.tradition} onChange={(event) => updateForm("tradition", event.target.value)} maxLength={200} />
                    </label>
                    <label>
                      Category
                      <input value={form.category} onChange={(event) => updateForm("category", event.target.value)} maxLength={200} />
                    </label>
                    <label>
                      Subcategory
                      <input value={form.subcategory} onChange={(event) => updateForm("subcategory", event.target.value)} maxLength={200} />
                    </label>
                    <label>
                      Book / scripture
                      <input value={form.bookScriptureName} onChange={(event) => updateForm("bookScriptureName", event.target.value)} maxLength={300} />
                    </label>
                    <label>
                      Original title
                      <input value={form.originalTitle} onChange={(event) => updateForm("originalTitle", event.target.value)} maxLength={300} />
                    </label>
                    <label>
                      Author / translator
                      <input value={form.authorTranslator} onChange={(event) => updateForm("authorTranslator", event.target.value)} maxLength={240} />
                    </label>
                    <label>
                      Chapter / section
                      <input value={form.chapterSection} onChange={(event) => updateForm("chapterSection", event.target.value)} maxLength={200} />
                    </label>
                    <label>
                      Verse number
                      <input value={form.verseNumber} onChange={(event) => updateForm("verseNumber", event.target.value)} maxLength={120} />
                    </label>
                    <label>
                      Page number
                      <input value={form.pageNumber} onChange={(event) => updateForm("pageNumber", event.target.value)} maxLength={120} />
                    </label>
                  </div>

                  <label>
                    Original source text
                    <textarea rows={4} value={form.originalSourceText} onChange={(event) => updateForm("originalSourceText", event.target.value)} maxLength={10000} />
                  </label>
                  <label>
                    Hindi meaning
                    <textarea rows={3} value={form.hindiMeaning} onChange={(event) => updateForm("hindiMeaning", event.target.value)} maxLength={10000} />
                  </label>
                  <label>
                    English translation
                    <textarea rows={3} value={form.englishTranslation} onChange={(event) => updateForm("englishTranslation", event.target.value)} maxLength={10000} />
                  </label>
                  <label>
                    Explanation / context
                    <textarea rows={4} value={form.explanationContext} onChange={(event) => updateForm("explanationContext", event.target.value)} maxLength={10000} />
                  </label>
                  <label>
                    Citation / reference text
                    <textarea rows={2} value={form.sourceReferenceText} onChange={(event) => updateForm("sourceReferenceText", event.target.value)} maxLength={1000} />
                  </label>
                  <label>
                    Source URLs <span className="admin-optional">(one URL per line)</span>
                    <textarea rows={3} value={form.sourceUrls} onChange={(event) => updateForm("sourceUrls", event.target.value)} placeholder="https://…" />
                  </label>
                  <label>
                    PDF URL <span className="admin-optional">(optional; not MIME-verified)</span>
                    <input type="url" value={form.pdfUrl} onChange={(event) => updateForm("pdfUrl", event.target.value)} placeholder="https://…" />
                  </label>
                  <label>
                    Additional reference URLs <span className="admin-optional">(one URL per line)</span>
                    <textarea rows={3} value={form.additionalReferenceUrls} onChange={(event) => updateForm("additionalReferenceUrls", event.target.value)} placeholder="https://…" />
                  </label>

                  {form.subject.trim() && (
                    <section className="admin-preview" aria-live="polite">
                      <p className="admin-eyebrow">Card preview</p>
                      <h3>{form.subject}</h3>
                      <p>{form.explanationContext || form.sourceReferenceText || "No summary supplied yet."}</p>
                      <span>{form.domain}{form.category ? ` · ${form.category}` : ""}</span>
                      <small>Source details are shown as not independently verified.</small>
                    </section>
                  )}
                  {duplicate && (
                    <p className="admin-message admin-message-warning" role="status">
                      Possible duplicate: “{duplicate.record.subject}” ({duplicate.record.bookScriptureName || "no book specified"}). Check it before publishing.
                    </p>
                  )}
                  {error && <p className="admin-message admin-message-error" role="alert">{error}</p>}
                  {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}

                  <div className="admin-actions">
                    <button className="admin-button admin-button-quiet" type="submit" disabled={busy || !form.subject.trim()}>
                      {busy ? "Saving…" : "Save draft"}
                    </button>
                    <button
                      className="admin-button admin-button-primary"
                      type="button"
                      onClick={() => void saveReference("published")}
                      disabled={busy || !form.subject.trim() || (!form.sourceUrls.trim() && !form.pdfUrl.trim())}
                    >
                      {busy ? "Saving…" : "Publish"}
                    </button>
                    {editingId && <button className="admin-button admin-button-quiet" type="button" onClick={cancelEdit} disabled={busy}>Cancel edit</button>}
                  </div>
                  <p className="admin-help">
                    Publishing requires a source or PDF URL. Links are not automatically verified, and the published record will say so.
                  </p>
                </form>
              </section>

              <aside className="admin-panel admin-entry-list">
                <div className="admin-list-heading">
                  <div><h2>Editor entries</h2><p>{entries.length} saved</p></div>
                  <button className="admin-button admin-button-quiet" type="button" onClick={() => void loadEntries()} disabled={busy}>Refresh</button>
                </div>
                {entries.length === 0 ? (
                  <p className="admin-empty">No entries yet. Save the first one as a draft.</p>
                ) : (
                  <ul>
                    {entries.map((entry) => (
                      <li key={entry.id}>
                        <div>
                          <span className={`admin-status admin-status-${entry.status}`}>{entry.status}</span>
                          <strong>{entry.record.subject || "Untitled reference"}</strong>
                          <small>{entry.record.domain} · {entry.id}</small>
                        </div>
                        <div className="admin-entry-actions">
                          <button className="admin-link-button" type="button" onClick={() => beginEdit(entry)} disabled={busy}>Edit</button>
                          {entry.status === "draft" && (
                            <button className="admin-link-button admin-link-danger" type="button" onClick={() => void deleteDraft(entry.id)} disabled={busy}>Delete</button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
