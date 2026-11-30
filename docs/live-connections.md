# Live connections and shared storage

## Enter processing credentials in the app

- **Extract → Connect API key → Extraction API key**: raw key without `Bearer `. The production extraction host comes from the supplied frontend.
- **Parse → Connect service**: enter the deployed parsing backend URL, choose **Bearer token**, enter **Parsing bearer token**, and choose **Connect workspace**. Alternatively choose **Organisation login** and enter organisation slug, username and password.
- Credentials stay in memory. Reloading disconnects the session. Browser access must be allowed by the service's CORS policy.

## Credentials for an agent-run live test

The owner-only, Git-ignored `.env.server.local` file is a secret handoff, **not an active server configuration**. Set `EXTRACT_API_KEY`, `PARSE_API_BASE`, and `PARSE_API_TOKEN`, or the organisation-login fields. Tell the agent only that the file is ready. Never use `VITE_` variables for secrets. A separate automated browser session cannot reuse a key entered in another browser session.

## Shared storage — supply the branch that applies

If an existing backend manages documents, supply its repository URL, deployed API base, API documentation and scoped authentication. Required contracts are patient/subject records, document metadata, upload/download and saved analysis. Use this backend's permissions and storage instead of exposing storage credentials to browsers.

If no such backend exists, supply:

- Storage provider, bucket/container name, region and API endpoint (if custom).
- Approved service/workload identity or restricted credentials, provided privately.
- Metadata database engine/name and server connection secret.
- Hosting project/environment and deployment access.
- App hostname, identity/SSO provider, test organisation and permitted user roles.

Do not send account root keys. Database/object-storage credentials belong in deployment server secrets, not the frontend. The final field names depend on the chosen provider; we have not selected a new provider on your behalf.

## Approved test documents

Supply the local folder/file paths or existing storage object references, the test organisation, and the expected patient/reference mapping. Identify the documents approved for processing by the connected APIs.

Verify: upload → choose Parse or Extract → inspect actual response → save → attach to record → search → reopen/download. With shared storage connected, verify from a second authenticated session, including a user who should not have access. Chat uses the existing indexed workspace; the current message endpoint cannot scope to an arbitrary list of selected documents.

## Source audit

Checked against GitHub prod on 23 November 2026:

- `DHSPL-Tatvacare/zyvleor-document-extractor-frontend`: `b30d71f18b53fee5aef978f255d76f27ff7e137a`
- `DHSPL-Tatvacare/velora-zydus-fe`: `50425bd07e2963b01810f5c8066945737ae866f8`

No patient-record/shared-library CRUD or automatic tagging endpoint is exposed in these frontend sources. Their processing API keys alone do not establish a shared ZyDoc library.
