import cleanedDataset from "./kartavya_cleaned.json";

export interface SourceUrl {
  originalUrl: string;
  checkedUrl: string;
  verificationStatus: string;
  httpStatus: number | string;
  finalUrl: string;
  contentType?: string;
  pdfMimeVerified?: boolean;
}

export interface CleanedRecord {
  id: string;
  domain: string;
  tradition: string | null;
  category: string | null;
  subcategory: string | null;
  subject: string | null;
  bookScriptureName: string | null;
  originalTitle: string | null;
  authorTranslator: string | null;
  originalSourceText: string | null;
  hindiMeaning: string | null;
  englishTranslation: string | null;
  explanationContext: string | null;
  chapterSection: string | null;
  verseNumber: string | null;
  pageNumber: string | null;
  sourceReferenceText: string | null;
  sourceUrls: SourceUrl[];
  pdfUrl: string | null;
  pdfVerified: boolean;
  pdfVerificationStatus: string;
  additionalReferenceUrls: string[];
  contentVerificationStatus: string;
  sourceLinkStatus: string;
  sourceSheet: string;
  sourceRow: number;
}

interface CleanedDataset {
  metadata: {
    generatedAt: string;
    recordCount: number;
    domainCounts: Record<string, number>;
    uniqueSourceUrlCount: number;
    pdfAudit: {
      candidateUniqueUrls: number;
      verifiedPdfFiles: number;
    };
  };
  records: CleanedRecord[];
}

export interface PdfDocument {
  url: string;
  mimeVerified?: boolean;
  title: string;
  subject: string | null;
  domain: string;
  category: string | null;
  sourceReferenceText: string | null;
  authorTranslator: string | null;
  description: string | null;
  recordIds: string[];
}

const dataset: CleanedDataset = cleanedDataset;

export const RECORDS = dataset.records;
export const DATASET_SUMMARY = dataset.metadata;

const pdfDocuments = new Map<string, PdfDocument>();

for (const record of RECORDS) {
  if (!record.pdfUrl || !record.pdfVerified) continue;

  const existing = pdfDocuments.get(record.pdfUrl);
  if (existing) {
    existing.recordIds.push(record.id);
    continue;
  }

  pdfDocuments.set(record.pdfUrl, {
    url: record.pdfUrl,
    mimeVerified: true,
    title:
      record.bookScriptureName?.trim() ||
      record.originalTitle?.trim() ||
      `Source PDF for ${record.id}`,
    subject: record.subject,
    domain: record.domain,
    category: record.category,
    sourceReferenceText: record.sourceReferenceText,
    authorTranslator: record.authorTranslator,
    description: record.explanationContext,
    recordIds: [record.id],
  });
}

export const PDF_DOCUMENTS = Array.from(pdfDocuments.values());
