# ZyDoc

A document-first workspace for clinical and non-clinical records, using Zyvelor colors/fonts and Tesseract components.

## Local recording preview

```sh
npm install
# Set VITE_DEMO=1 in ignored .env.local
npm run dev -- --port 5173
```

Demo originals, processing history and chat sessions stay in a separate browser database. The sample extractor matches supplied JSON field names to labeled sample text; it is not an AI extractor. Binary uploads display an explicitly labeled sample reference in demo mode. No demo processing calls external APIs.

## Connected build and Vercel

`npm run build` always disables demo and legacy fixtures, regardless of `.env.local`. `npm run build:demo` is an explicitly separate build. Vercel uses the connected build and SPA route rewrites.

The private Tesseract dependency is pinned to commit `8f7f6ee05151a46c40d605e4390081ab5485ede6`. Local installation requires repository access. For Vercel, set the server-side installation secret `TESSERACT_GITHUB_TOKEN` to a read-only token scoped to that repository. The install script uses a temporary credential helper; it never embeds the token in a URL or the client bundle. The design-system implementation is not vendored here.

Set `VITE_PARSE_API_BASE` to the parsing backend (not the frontend URL). Optionally override `VITE_EXTRACT_API_BASE`. Enter parsing login/bearer credentials and extraction API key through the application; these stay in memory. Do not put credentials in `VITE_` variables. Services must permit the deployed origin through CORS.

## Main flow

1. Home keeps original documents together. Record attachment is optional.
2. Upload/select a source and choose its document type. A saved preset reuses JSON instructions. New types require a specification; Configure supports entering/importing JSON, previewing structure, and testing it against a document.
3. Start Parse or Extract explicitly. Parse reads/indexes supported sources. Extract accepts the original PDF/image and field specification independently; parsing is not a prerequisite imposed by its API.
4. Review the structured result beside its source. Demo review includes source regions, field correction, verification, removal/restoration and next-to-review. Live results preserve nested objects, arrays, numbers and booleans in editable controls.
5. Save a new review snapshot and reopen it from Home/history. Previous outputs remain available.

The sidebar contains Home, Configure and Chat. Chat opens a full-page workspace with a document selector, document list and recent conversations. New chat requires choosing a document. Demo conversations support quick questions, source evidence, data-work traces, copy/export and persistent document-scoped history. Connected sending is unavailable until the backend supports document-scoped queries; the existing workspace-wide API is never silently used for a selected document.

## Verified integration boundaries

Source contracts were rechecked on 30 November 2026:

- Extraction: `DHSPL-Tatvacare/zyvleor-document-extractor-frontend`, `prod`, `b30d71f18b53fee5aef978f255d76f27ff7e137a`.
- Parsing/chat: `DHSPL-Tatvacare/velora-zydus-fe`, `prod`, `50425bd07e2963b01810f5c8066945737ae866f8`.

Extraction supports PDF/JPG/PNG; parsing supports PDF/DOCX/JPG/PNG and spreadsheet ingestion for CSV/XLSX. The extraction frontend does not expose field bounding boxes or confidence metadata; live review does not fabricate either. Classification has no supplied API contract. Chat reuses the supplied Velora chart renderer, including chart/table switching and its supported chart types.

The common library, presets and review snapshots are browser-local, not a shared backend. Processing credentials do not provide shared storage, team review permissions or a server audit log. Clearing site data removes local originals/history. Download required copies first.

## Validation

```sh
npm run lint
npm run build
npm run test:demo
npm run test:live
```

Browser tests use synthetic documents and intercepted API responses; they do not validate customer data or real credential access. See `docs/release-readiness.md` for scenarios and remaining service dependencies. Historical docs describe earlier iterations and are superseded by this README and the release-readiness document.

The latest live-chat contract audit and required backend work are documented in [Document-scoped Velora chat](docs/document-chat-integration.md). The chat hero and searchable New chat picker are available in both builds; live document-scoped sending remains blocked by the current backend contract.
