# Kartavya Workbook Cleaning Report

Generated: 2026-12-11T19:27:38+05:30

## Phase 1 results

- Source: `Kartavya.xlsx` (original left unchanged; SHA-256 `20fbcb50bb00deb7e0e79cabade8660f0002c97c6d829bbf242c383c9335d3e8`).
- Worksheets inspected: 7; all seven sheets were visible, including the Index and six domain sheets.
- Populated source rows/cells preserved: 1620 rows / 4699 cells.
- Structured numbered entries: **951**. This counts numbered rows in column C of the six domain sheets; it does not mean every row is a verified citation.
- Existing website JSON contains 913 entries. Exact normalized subject-text matches to workbook entries: **828/951**. Its domain distribution differs; it was not used as the cleanup source.
- Exact duplicate records: **0 extra rows** under the matching rule below. No Duplicate Records tab was emitted because no exact duplicates were found.
- Records included in Missing Information / Review: **557**.

## Domain counts

| Domain (mapped from source worksheet) | Numbered entries |
|---|---:|
| Sanatan / Vedic | 306 |
| Buddhism | 156 |
| Islam | 145 |
| Christianity | 85 |
| Indian History & Reformers | 168 |
| Archaeology & Epigraphy | 91 |

## Source-link check

All 549 unique external URL strings found in cell values or hyperlink targets were checked. Checks test web reachability only, not whether a URL supports a claim or is the correct source. The check used HEAD requests, limited range-GET retries, and a second range-GET pass for initial timeouts / 404s; results are a point-in-time snapshot.

| Status | Unique URLs |
|---|---:|
| Working | 431 |
| Redirected | 91 |
| Broken | 9 |
| Unreachable | 9 |
| Unverified | 9 |

- Source hyperlink objects: 583; explicit URL text occurrences: 553.
- Exact URLs appearing at multiple source cells are marked `Duplicate + [status]`; original URLs are retained.
- Broken means HTTP 404/410 at check time. Unreachable includes repeated timeouts or DNS resolution failures. Unverified means access was denied. Redirected URLs retain the original value and list the final URL where available.
- The 9 broken, 9 unreachable, and 9 unverified URLs require manual follow-up. No replacement URLs were guessed.

## Automatic cleanup and preserved source data

- Domain names were normalized from the six domain worksheet names to the requested domain labels; original worksheet names remain on each record.
- Category and subcategory were read from the nearest source `Home` and `*|| ... ||*` headings.
- Outer whitespace was trimmed in structured fields only. Original values, hyperlink targets, and cell comments remain in `Raw Source Cells` and JSON `sourceRows`.
- Certain spelling corrections:
- `Christianity!Subject / Topic` row 11: `मुसा=Moses:- चेला(Desciple) Yawoha का` → `मुसा=Moses:- चेला(Disciple) Yawoha का`
- `History!Category` row 272: `Pending Reaserch` → `Pending Research`
- No Sanskrit, Hindi, or English quotations were rewritten or translated. Book titles, authors, verse/page references, and translations were left blank when not explicitly and reliably separable from the source cells.

## Unresolved / manual review

- 76 numbered entries have no point/subject text; 184 have no source-reference text; 473 have no source URL. These groups can overlap; the review tab lists record-level reasons.
- Claims, translations, and citation accuracy remain unverified. Domain assignment is inherited from the workbook sheet and has not been independently source-checked.
- Exact duplicate matching compares non-empty subject, reference text, notes, and URL list within the same domain after whitespace normalization. Fuzzy/near-duplicate detection was not used.
- A dedicated Sanskrit Texts & Quotations tab was omitted because the workbook does not reliably distinguish original Sanskrit verses from Hindi explanation text.
- `Books & Scriptures` is an index of the workbook's raw Reference column, not a standardized or independently verified bibliography.
- PDF URLs are populated only when an explicit URL ends in `.pdf`; no PDF links were invented.

## Direct PDF audit

- The workbook contains 30 unique URLs ending in `.pdf`.
- Only **6** returned `Content-Type: application/pdf`; only those are offered in the website's PDF reader.
- 24 PDF-looking URLs returned another content type, were unreachable, or could not be verified. They remain preserved as original source URLs but are not shown as downloadable PDFs.
- This checks MIME type and reachability, not copyright/access permission or the source document's academic accuracy.

## Output structure

- `Kartavya_Cleaned.xlsx`: Data Cleaning Report, Master Database, six domain worksheets, Books & Scriptures, Source Links & Verification, Missing Information - Review, and Raw Source Cells.
- `data/kartavya_cleaned.json`: metadata, 951 structured records, link audit, and all populated source rows/cells.
- No website files were changed; Phase 2 has not started.

## Structured record fields

`id`, `domain`, `tradition`, `category`, `subcategory`, `subject`, `bookScriptureName`, `originalTitle`, `authorTranslator`, `originalSourceText`, `hindiMeaning`, `englishTranslation`, `explanationContext`, `chapterSection`, `verseNumber`, `pageNumber`, `sourceReferenceText`, `sourceUrls`, `pdfUrl`, `additionalReferenceUrls`, `contentVerificationStatus`, `sourceLinkStatus`, `sourceSheet`, `sourceRow`.
