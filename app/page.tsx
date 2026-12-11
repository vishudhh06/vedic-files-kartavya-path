import { DATASET_SUMMARY, PDF_DOCUMENTS, RECORDS } from "@/data/library";
import KnowledgePortal from "@/components/KnowledgePortal";
import { isReferenceCmsConfigured } from "@/lib/admin-auth";

export default function HomePage() {
  return (
    <KnowledgePortal
      records={RECORDS}
      summary={DATASET_SUMMARY}
      pdfDocuments={PDF_DOCUMENTS}
      cmsEnabled={isReferenceCmsConfigured()}
    />
  );
}
