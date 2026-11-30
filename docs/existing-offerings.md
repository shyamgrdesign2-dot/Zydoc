# Existing offerings audit

Inspected 20 Nov 2026. Source-only audit, no live service calls or customer files.

## Structured Document Extraction

Repository spelling confirmed: `DHSPL-Tatvacare/zyvleor-document-extractor-frontend`, `prod`, commit `b30d71f18b53fee5aef978f255d76f27ff7e137a`.

Screens: `/` login, `/dashboard` extraction workspace; unknown routes redirect to login. Login sets a browser authentication flag, not a verified server session. This must not become ZyDoc authentication.

Dashboard has an API-key input, document-type selection, schema builder, upload, extraction progress, results as recursive form or JSON, copy JSON, and a two-column comparison modal with original image/PDF. Schema builder supports string, number, boolean, date, array, object and JSON, nested fields, descriptions and schema import. Document types cover prescription, Indonesian prescription, invoice, policy, lab report and other. Built-in templates exist only for prescription, Indonesian prescription and invoice; the other choices require a custom schema. Preserve these capabilities during migration.

| Endpoint | Request | Consumed response |
|---|---|---|
| POST `/api/upload` | multipart `file`, PDF/JPG/JPEG/PNG | `{success, url}` |
| POST `/api/extract` | Bearer key; `{document_type, files:[{url}], fields:schema, options:{confidence_threshold:0.7}}` | `{success,data:{documents:[{data: nested object}]} }`; errors use `detail` |

Base URL configured by `REACT_APP_BASE_URL`. The frontend reads no typed field confidence, page, bounding box or classifier output. It uploads one file at a time. Comparison uses a browser object URL. JSON is copied, not downloaded. No dedicated classify endpoint, processor versions, review persistence, evaluation or audit screen was found. A backend contract is needed before a citation adapter can be completed; do not invent coordinates or certainty.

## Velora

`DHSPL-Tatvacare/velora-zydus-fe`, `prod`, commit `50425bd07e2963b01810f5c8066945737ae866f8`.

Screens: `/login` (organisation slug, username, password), `/chat/:sessionId?` (sessions, answers, evidence, charts and traces), `/ingestion` (document digitization plus spreadsheet mapping and history), `/explorer` (source catalog, text and field filters, paginated records/passages). Unknown routes redirect to chat/login. Bearer authentication comes from `/auth/login`. Bases: `VITE_BACKEND_URL`, then `VITE_API_BASE`.

Ingestion uploads PDF/DOCX/JPG/JPEG/PNG to documents, other supported CSV/XLSX files to ingestion. Document status is digitizing, digitization_failed, indexing, index_failed or ready. It polls, retries each stage, previews Markdown/JSON, downloads Markdown/JSON/PDF. Spreadsheet review edits source ID/category/title, stored field names, types, searchable fields and unique keys, includes/excludes parts, previews data, approves then reports rows/vectors.

| Endpoint | Method | Consumed shape |
|---|---|---|
| `/auth/login` | POST | `{access_token,user:{id,username},org:{id,name,slug}}` |
| `/documents` | GET | DocumentRecord[] |
| `/documents/upload` | POST multipart file | DocumentRecord |
| `/documents/:id` | GET | DocumentRecord |
| `/documents/:id/retry-digitization` | POST | DocumentRecord |
| `/documents/:id/retry-indexing` | POST | DocumentRecord |
| `/documents/:id/download/:kind` | GET | Markdown, JSON or PDF bytes; optional disposition filename |
| `/ingestions` | GET | IngestionRecord[] |
| `/ingestions/upload` | POST multipart file | IngestionRecord |
| `/ingestions/:id/approve` | POST `{parts}` | `{status,result:{rows,vectors}}` |
| `/explorer/catalog` | GET | `{namespace,sources,totals:{rows,vectors}}` |
| `/explorer/query` | POST source/category/text/filter/limit/cursor | `{kind,rows,has_more,next_after,namespace}` |
| `/chat/sessions` | GET / POST | Session[] / Session |
| `/chat/sessions/:id` | GET / DELETE | `{session,messages}` / `{id,deleted}` |
| `/chat/sessions/:id/messages` | POST `{question}` | `{log_id,status}` |
| `/chat/suggestions` | GET | `{questions,data_revision}` |
| `/chat/logs/:id` | GET | ChatLog |
| `/chat/logs/:id/trace` | GET | `{events,totals,status}` |

DocumentRecord: `id,document_id,filename,status,error?,page_count?,chunk_count,outputs_available,created_at,updated_at`.
IngestionRecord: `id,filename,status,parts,preview,created_at,result?`. Parts: `source_id,category,kind,sheet,title,selected,key_fields,fields`; fields: `source,name,type,embed`. Preview: `source_id,row_count?,sections?,characters?,sample`.
Session: `id,title,updated_at?`. ChatLog: `id,sequence,status,req:{question},res:{answer?,blocks?,evidence?,error?},created_at`. Explorer sources expose source/category/kind/title/filename/fields; filters use Eq, In, Gt, Gte, Lt, Lte. Trace events carry type/name/arguments/output/error/duration/status/call ID; totals include durations, calls and token counts.

Reusable: organisation scoping, ingestion mappings, asynchronous status, retries, downloadable artifacts. Client-specific chat formulas, investigations, Zia branding and sales-data assumptions stay outside ZyDoc. Artifact JSON is retrieved as text, so page/block/region structure is not asserted by the frontend.

## Case File reference and corrections

Read local `TP_Shyam_design-clone` on `feat/archived-records-digitization` and `TP_Shyam_design-main`: workspace, source viewer and review store. Store is in-memory, with an overlay for edits and reviewer stamps. It does not provide a persistent review backend. Rejected maps to ZyDoc removed; reference edits are verified plus an edited flag, while ZyDoc keeps explicit edited state and original readAs. Source viewer loads a local manifest and regions; no patient fixture or local scans were copied. The reference contains drawn fallback pages, but ZyDoc must not substitute those for a loading original. ZyDoc's demo uses its own explicitly synthetic source document.

## Required backend decisions

Citation-bearing extract response, parse artifact schema, classification endpoint and labels, workspace identity/RBAC, persistent review/audit service, signed image delivery, retention, file-set upload/global numbering and deployment remain integration work. The frontend alone cannot establish encryption, privacy controls or compliance certification.
