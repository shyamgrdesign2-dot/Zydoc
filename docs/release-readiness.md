# Release readiness — 30 November 2026

## User journeys

| Scenario | Behavior |
| --- | --- |
| Clinician reviewing a lab/discharge document | Pick source and preset, explicitly extract requested fields, compare with original, correct/verify values, save a review snapshot. No diagnosis or image interpretation is implied. |
| Operations user reviewing an invoice/order | Same flow, with a business document preset or supplied JSON. No patient attachment is required. |
| New document type | Select new type, enter/import JSON, validate instructions and name, preview expected fields in Configure, save and test. |
| Known document type | Reuse saved rules. No repeated field checklist. |
| Parse-only work | Skip extraction specification and explicitly run parsing. Supported source formats and spreadsheet approval follow Velora. |
| Extraction-only work | Supply field JSON and PDF/image; parsing is not a prerequisite for this service. |
| Review and rerun | Reopen earlier steps. New results are additional history snapshots; unsaved edits require deliberate discard. |
| Chat | Full-page document-scoped demo with document picker, conversation history, new/delete, quick questions, Markdown, evidence, data-work trace and copy/export. |

## Interaction and state checks

- Home remains the common library. Source and processing live in a 90% right drawer; narrow screens use full width.
- Document type is selected during upload; new type rules precede extraction/review. Processing does not automatically chain actions.
- Structured record and review appear after extraction. Review cards and source viewer are separate, with source page navigation/zoom and sample source-region tracking.
- Save creates a review snapshot. Home changes to View document. Parsed-only and unreviewed extraction outputs are distinguished from saved digitization.
- Originals, history and optional record attachment use IndexedDB transactions. Removing a document removes its local outputs after confirmation.
- Invalid/empty files, oversized files, unsupported live extraction formats, malformed schemas, duplicate preset names, missing fields, service/authentication failures and storage errors show actionable errors.
- Nested objects/arrays are retained in live review. Edits preserve numeric and boolean types; null/absent readings remain visible rather than fabricated.
- Demo citation controls are absent for requested fields not found in the sample. The sample review preserves the first reading after correction.
- Unsaved edits are guarded on drawer close, rerun and page unload. Saving clears the dirty state. Original data is not overwritten by review.
- Demo and connected libraries and custom presets are separated. Production build forces connected mode; secrets are not compiled into the client.

## Source-grounded limits

- This is a deployment-ready frontend prototype, not a shared medical-record backend. Local library/presets/review history are browser-specific.
- Real extraction, parsing and chat require the deployed backend URL, valid service credentials and CORS permission for the Vercel origin.
- The supplied extraction frontend has no consumed contract for confidence or page-region coordinates. Live comparison does not invent them; the rich citation demo uses explicitly synthetic pages.
- Connected document chat cannot send until a document-only backend filter is available. The supplied service searches the full workspace, so it is not used as a fallback.
- Classification has no supplied frontend/API contract. No classifier or claimed accuracy was added.
- Binary files in local demo use a clearly marked sample reference. Only the connected service extracts an actual PDF/image.
- Preset definitions are extraction field maps, including nested groups. They are not arbitrary executable JSON or automatic Form Studio generation.
- Review snapshots are local, not an immutable server audit trail or concurrent multi-user review service.

## Release procedure

Run lint, connected build, demo browser suite and intercepted connected suite. Tests use synthetic data, never the credentials supplied in conversation. Check both desktop source review and narrow mobile chat. Confirm the built app contains no demo fixtures as its default flow.

Vercel needs `TESSERACT_GITHUB_TOKEN` as an installation-only secret with read access to the pinned private design-system repository. Configure public backend base URLs separately. Keep credentials out of repository files and `VITE_` variables.

The original offering audit remains in `existing-offerings.md`. The current README and this document supersede older navigation/design notes.

## Verification result

- 9 demo browser scenarios passed, including source page tracking, JSON import, missing fields, persistent conversations, mobile widths, save/reopen and unsaved-edit protection.
- 13 connected browser scenarios passed using intercepted HTTP responses, covering extraction payloads, rejected credentials, ingestion/mapping, chat document-selection and deleted-document guards and the complete source + JSON → editable result → saved review journey.
- TypeScript production build and ESLint passed before the release commit. Live service credentials and customer-document processing were not exercised.
