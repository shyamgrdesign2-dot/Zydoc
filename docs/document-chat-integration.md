# Document-scoped Velora chat

## Verified on 30 November 2026

Sources:
- https://github.com/DHSPL-Tatvacare/velora-zydus-fe/blob/prod/src/lib/api.ts
- https://velora-zydus-be.zyvelorlabs.ai/openapi.json

The production frontend creates sessions with `{}` and sends messages with `{question}`. The deployed `ChatInput` schema contains only `question` (1–20,000 characters). Session creation has no request body. Neither contract exposes a document filter. The repository README describes an older `/runtime/chat` flow and is inconsistent with the deployed schema; implementation must follow the actual service contract.

The Explorer API supports `source_id`, but that is a source-query endpoint, not a chat scope. Passing an undocumented document ID to chat or embedding it in the question cannot enforce retrieval isolation. Filtering citations after generation would not remove other documents from the answer context.

Only `velora-zydus-fe` is visible among accessible DHSPL-Tatvacare repositories. Backend source/access is needed to implement and deploy the change below. No authenticated customer-data calls were made during this audit.

## Required backend change (proposed, not currently implemented)

1. Create a session with a required immutable `document_id`; validate organization membership and document readiness before accepting it. Return the bound document ID.
2. Keep the session document fixed across follow-ups. Ignore/reject client attempts to switch scope in a message; starting with another document creates a new session.
3. Apply organization and document/source filters inside every retrieval and analytics tool before results reach the model, including SQL, vector, text, catalog, suggestions, cached results, and source lookup. Never broaden the search when the selected document has no answer.
4. Scope session listing/history/deletion, logs, traces, and evidence access to the authenticated organization/user. Return source document/page identifiers for citations. Reject deleted or inaccessible documents even for existing sessions.
5. Version/advertise document-scoped support so the frontend can distinguish it from the current workspace-only API.

## ZyDoc wiring after that contract is available

- Persist the returned remote document ID alongside the local library ID and service/organization identity when ingestion succeeds. Never match by filename.
- On first chat, explicitly upload/index the selected source if it has no matching remote binding; show progress/retry and wait for `ready`.
- Use the remote ID when creating a session; verify the response binding, and retain it with conversation history.
- Restore chats from server sessions rather than demo browser storage. Reconnect credentials without silently changing organizations/documents.
- Use the configured HTTPS API base and authorize the Vercel deployment origin in backend CORS. Credentials remain outside committed source and browser-persisted settings.

## Acceptance tests before enabling live sending

Use two documents with conflicting facts. Ask the same question in each chat and confirm each answer and every citation use only its bound document. Also test follow-ups asking for the other document, duplicate filenames, unknown facts, malicious instructions embedded in the source, cross-organization document/session IDs, deleted documents, unready indexing, retry/refresh, session restoration, and Vercel CORS/authentication. Backend tests must check retrieval filters, not just the displayed citation labels.

The current production UI deliberately does not send document questions to the workspace-wide endpoint. Demo chat remains document-scoped. The UI update alone does not complete live document chat.
