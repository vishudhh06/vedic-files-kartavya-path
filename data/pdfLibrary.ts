export interface PdfGrantha {
  id: string;
  title: string;
  category: string;
  authorOrTradition: string;
  language: string;
  description: string;
  pdfUrl: string;
  pages?: string;
}

export const PDF_GRANTHA_LIST: PdfGrantha[] = [
  {
    id: "rigveda-samhita",
    title: "Rigveda Samhita (Sanskrit + Hindi Bhashya)",
    category: "Sanatan & Vedic Literature",
    authorOrTradition: "Maharshi Dayanand Saraswati / Pandit Shriram Sharma",
    language: "Sanskrit & Hindi",
    description: "Complete Rigveda Mandalas with traditional padapatha, padartha, and bhavartha.",
    pdfUrl: "https://archive.org/details/RigvedaSamhitaHindi",
    pages: "Complete Set",
  },
  {
    id: "yajurveda-samhita",
    title: "Shukla Yajurveda Samhita",
    category: "Sanatan & Vedic Literature",
    authorOrTradition: "Vedic Corpus",
    language: "Sanskrit & Hindi",
    description: "40 Adhyayas including Isha Upanishad (40th Adhyaya) and Rudrashtadhyayi.",
    pdfUrl: "https://archive.org/details/YajurvedaHindi",
    pages: "40 Chapters",
  },
  {
    id: "principal-upanishads",
    title: "108 Upanishads (Isha, Kena, Katha, Mundaka, Mandukya)",
    category: "Sanatan & Vedic Literature",
    authorOrTradition: "Upanishadic Philosophy",
    language: "Sanskrit & Hindi",
    description: "Core Vedantic treatises exploring Brahman, Atman, and self-realization.",
    pdfUrl: "https://archive.org/details/108UpanishadsHindi",
    pages: "Multi-Volume",
  },
  {
    id: "valmiki-ramayana",
    title: "Shrimad Valmiki Ramayana (Critical & Traditional Text)",
    category: "Sanatan & Vedic Literature",
    authorOrTradition: "Maharshi Valmiki",
    language: "Sanskrit & Hindi",
    description: "Original Sanskrit shlokas across all 7 Kandas with Hindi translation.",
    pdfUrl: "https://archive.org/details/ValmikiRamayanaGitaPress",
    pages: "2 Volumes",
  },
  {
    id: "tripitaka-dhammapada",
    title: "Dhammapada & Sutta Pitaka Selections",
    category: "Buddhism & Shramana Traditions",
    authorOrTradition: "Pali Canon",
    language: "Pali, Hindi & English",
    description: "Primary Buddhist discourses and verses for comparative philosophical study.",
    pdfUrl: "https://archive.org/details/DhammapadaPaliHindi",
    pages: "Primary Canon",
  },
  {
    id: "epigraphia-indica",
    title: "Epigraphia Indica & Ancient Indian Inscriptions",
    category: "Archaeology, Epigraphy & Chronology",
    authorOrTradition: "Archaeological Survey of India",
    language: "English & Sanskrit",
    description: "Verified stone and copper-plate inscriptions documenting ancient Indian history.",
    pdfUrl: "https://archive.org/details/epigraphiaindica",
    pages: "Archival Volumes",
  },
];