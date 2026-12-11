import type { CleanedRecord, SourceUrl } from "@/data/library";
import { safeHttpUrl } from "@/lib/urls";

export const REFERENCE_DOMAINS = [
  "Sanatan / Vedic",
  "Buddhism",
  "Islam",
  "Christianity",
  "Indian History & Reformers",
  "Archaeology & Epigraphy",
] as const;

export type ReferenceDomain = (typeof REFERENCE_DOMAINS)[number];
export type ReferenceStatus = "draft" | "published";
export type AdminReferenceContent = Omit<CleanedRecord, "id" | "sourceSheet" | "sourceRow">;

export interface AdminReferenceInput {
  domain: string;
  tradition: string;
  category: string;
  subcategory: string;
  subject: string;
  bookScriptureName: string;
  originalTitle: string;
  authorTranslator: string;
  originalSourceText: string;
  hindiMeaning: string;
  englishTranslation: string;
  explanationContext: string;
  chapterSection: string;
  verseNumber: string;
  pageNumber: string;
  sourceReferenceText: string;
  sourceUrls: string;
  pdfUrl: string;
  additionalReferenceUrls: string;
}

export interface StoredReference {
  id: string;
  status: ReferenceStatus;
  record: CleanedRecord;
  updatedAt: string;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(
  input: Record<string, unknown>,
  key: keyof AdminReferenceInput,
  label: string,
  limit: number,
  required = false,
) {
  const value = input[key];
  if (typeof value !== "string") {
    return { value: "", error: `${label} must be text.` };
  }

  const text = value.trim();
  if (required && !text) return { value: "", error: `${label} is required.` };
  if (text.length > limit) return { value: "", error: `${label} is too long (maximum ${limit} characters).` };
  return { value: text, error: "" };
}

function readUrlList(value: string, label: string, maximum: number) {
  const urls = value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
  if (urls.length > maximum) {
    return { urls: [], error: `${label} can contain at most ${maximum} URLs.` };
  }

  for (const url of urls) {
    if (url.length > 2048 || !safeHttpUrl(url)) {
      return { urls: [], error: `${label} contains an invalid URL. Use complete http:// or https:// links, one per line.` };
    }
  }

  return { urls, error: "" };
}

export function parseAdminReferenceInput(
  value: unknown,
):
  | { ok: true; content: AdminReferenceContent }
  | { ok: false; error: string } {
  if (!isObject(value)) return { ok: false, error: "Reference details are missing." };

  const fields: Array<[keyof AdminReferenceInput, string, number, boolean?]> = [
    ["domain", "Domain", 80, true],
    ["tradition", "Tradition / philosophy", 200],
    ["category", "Category", 200],
    ["subcategory", "Subcategory", 200],
    ["subject", "Topic / subject", 240, true],
    ["bookScriptureName", "Book / scripture", 300],
    ["originalTitle", "Original title", 300],
    ["authorTranslator", "Author / translator", 240],
    ["originalSourceText", "Original source text", 10000],
    ["hindiMeaning", "Hindi meaning", 10000],
    ["englishTranslation", "English translation", 10000],
    ["explanationContext", "Explanation / context", 10000],
    ["chapterSection", "Chapter / section", 200],
    ["verseNumber", "Verse number", 120],
    ["pageNumber", "Page number", 120],
    ["sourceReferenceText", "Reference / citation", 1000],
    ["sourceUrls", "Source URLs", 20000],
    ["pdfUrl", "PDF URL", 2048],
    ["additionalReferenceUrls", "Additional reference URLs", 20000],
  ];
  const parsed = new Map<keyof AdminReferenceInput, string>();

  for (const [key, label, limit, required] of fields) {
    const result = readText(value, key, label, limit, required);
    if (result.error) return { ok: false, error: result.error };
    parsed.set(key, result.value);
  }

  const domain = parsed.get("domain") ?? "";
  if (!REFERENCE_DOMAINS.includes(domain as ReferenceDomain)) {
    return { ok: false, error: "Choose one of the six listed knowledge domains." };
  }

  const subject = parsed.get("subject") ?? "";
  const rawSourceUrls = parsed.get("sourceUrls") ?? "";
  const rawPdfUrl = parsed.get("pdfUrl") ?? "";
  const rawAdditionalUrls = parsed.get("additionalReferenceUrls") ?? "";
  const sourceList = readUrlList(rawSourceUrls, "Source URLs", 10);
  if (sourceList.error) return { ok: false, error: sourceList.error };
  const additionalList = readUrlList(rawAdditionalUrls, "Additional reference URLs", 15);
  if (additionalList.error) return { ok: false, error: additionalList.error };
  if (rawPdfUrl && !safeHttpUrl(rawPdfUrl)) {
    return { ok: false, error: "PDF URL must be a complete http:// or https:// link." };
  }

  const sourceUrls: SourceUrl[] = sourceList.urls.map((url) => ({
    originalUrl: url,
    checkedUrl: "",
    verificationStatus: "Not independently verified",
    httpStatus: "Not checked",
    finalUrl: "",
  }));
  const nullable = (key: keyof AdminReferenceInput) => parsed.get(key) || null;

  return {
    ok: true,
    content: {
      domain,
      tradition: nullable("tradition"),
      category: nullable("category"),
      subcategory: nullable("subcategory"),
      subject,
      bookScriptureName: nullable("bookScriptureName"),
      originalTitle: nullable("originalTitle"),
      authorTranslator: nullable("authorTranslator"),
      originalSourceText: nullable("originalSourceText"),
      hindiMeaning: nullable("hindiMeaning"),
      englishTranslation: nullable("englishTranslation"),
      explanationContext: nullable("explanationContext"),
      chapterSection: nullable("chapterSection"),
      verseNumber: nullable("verseNumber"),
      pageNumber: nullable("pageNumber"),
      sourceReferenceText: nullable("sourceReferenceText"),
      sourceUrls,
      pdfUrl: rawPdfUrl || null,
      pdfVerified: false,
      pdfVerificationStatus: "Not independently verified",
      additionalReferenceUrls: additionalList.urls,
      contentVerificationStatus: "Not independently verified",
      sourceLinkStatus: sourceUrls.length ? "Not independently verified" : "No source URL supplied",
    },
  };
}

export function toCleanedRecord(id: string, content: AdminReferenceContent): CleanedRecord {
  return {
    ...content,
    id,
    sourceSheet: "Admin entry",
    sourceRow: 0,
  };
}

export function isCleanedRecord(value: unknown): value is CleanedRecord {
  if (!isObject(value)) return false;
  const nullableTextFields: Array<keyof CleanedRecord> = [
    "tradition",
    "category",
    "subcategory",
    "subject",
    "bookScriptureName",
    "originalTitle",
    "authorTranslator",
    "originalSourceText",
    "hindiMeaning",
    "englishTranslation",
    "explanationContext",
    "chapterSection",
    "verseNumber",
    "pageNumber",
    "sourceReferenceText",
    "pdfUrl",
  ];
  const sourceUrlsAreValid =
    Array.isArray(value.sourceUrls) &&
    value.sourceUrls.every(
      (source) =>
        isObject(source) &&
        typeof source.originalUrl === "string" &&
        typeof source.checkedUrl === "string" &&
        typeof source.verificationStatus === "string" &&
        (typeof source.httpStatus === "string" || typeof source.httpStatus === "number") &&
        typeof source.finalUrl === "string",
    );

  return (
    typeof value.id === "string" &&
    typeof value.domain === "string" &&
    REFERENCE_DOMAINS.includes(value.domain as ReferenceDomain) &&
    nullableTextFields.every((key) => value[key] === null || typeof value[key] === "string") &&
    sourceUrlsAreValid &&
    Array.isArray(value.additionalReferenceUrls) &&
    value.additionalReferenceUrls.every((url) => typeof url === "string") &&
    typeof value.pdfVerified === "boolean" &&
    typeof value.pdfVerificationStatus === "string" &&
    typeof value.sourceLinkStatus === "string" &&
    typeof value.contentVerificationStatus === "string" &&
    typeof value.sourceSheet === "string" &&
    typeof value.sourceRow === "number"
  );
}

export function makeAdminInput(record: CleanedRecord): AdminReferenceInput {
  return {
    domain: record.domain,
    tradition: record.tradition ?? "",
    category: record.category ?? "",
    subcategory: record.subcategory ?? "",
    subject: record.subject ?? "",
    bookScriptureName: record.bookScriptureName ?? "",
    originalTitle: record.originalTitle ?? "",
    authorTranslator: record.authorTranslator ?? "",
    originalSourceText: record.originalSourceText ?? "",
    hindiMeaning: record.hindiMeaning ?? "",
    englishTranslation: record.englishTranslation ?? "",
    explanationContext: record.explanationContext ?? "",
    chapterSection: record.chapterSection ?? "",
    verseNumber: record.verseNumber ?? "",
    pageNumber: record.pageNumber ?? "",
    sourceReferenceText: record.sourceReferenceText ?? "",
    sourceUrls: record.sourceUrls.map((source) => source.originalUrl).join("\n"),
    pdfUrl: record.pdfUrl ?? "",
    additionalReferenceUrls: record.additionalReferenceUrls.join("\n"),
  };
}
