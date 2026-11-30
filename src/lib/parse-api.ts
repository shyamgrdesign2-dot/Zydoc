import { create } from 'zustand';

// Contracts copied from velora-zydus-fe/prod. Keep upstream shapes at this boundary.
export type ParseIdentity = { access_token: string; user: { id: string; username: string }; org: { id: string; name: string; slug: string } };
export type IngestionField = { source: string; name: string; type: 'text' | 'integer' | 'number' | 'date' | 'boolean'; embed: boolean };
export type IngestionPart = { source_id: string; category: string; kind: 'rows' | 'document'; sheet: string | null; title: string; selected: boolean; key_fields: string[]; fields: IngestionField[] };
export type IngestionRecord = { id: string; filename: string; status: string; parts: IngestionPart[]; preview: { source_id: string; row_count?: number; sections?: number; characters?: number; sample: unknown }[]; created_at: string; result?: { rows: number; vectors: number } };
export type ParseDocument = { id: string; document_id: string; filename: string; status: 'digitizing' | 'digitization_failed' | 'indexing' | 'index_failed' | 'ready'; error?: string | null; page_count?: number | null; chunk_count: number; outputs_available: boolean; created_at: string; updated_at: string };
export type ArtifactKind = 'markdown' | 'json' | 'pdf';
export type ParseConnection = { base: string; identity?: ParseIdentity; accessToken: string; session: string };
// Credentials intentionally live only in memory. A refresh requires sign-in again.
export const useParseConnection = create<{ connection: ParseConnection | null; setConnection: (connection: ParseConnection | null) => void }>(set => ({ connection: null, setConnection: connection => set({ connection }) }));
export const configuredParseBase = String(import.meta.env.VITE_PARSE_API_BASE || '').replace(/\/$/, '');

function message(body: unknown, fallback: string) {
  if (body && typeof body === 'object') {
    const data = body as Record<string, unknown>;
    if (typeof data.detail === 'string') return data.detail;
    if (typeof data.message === 'string') return data.message;
  }
  return fallback;
}
export function validateParseBase(base: string) {
  const value = base.trim().replace(/\/$/, '');
  if (!value) throw new Error('Enter the URL of your existing parsing service.');
  let url: URL;
  try { url = new URL(value); } catch { throw new Error('Enter a complete service URL, including https://.'); }
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) throw new Error('Use HTTPS for the parsing service, or HTTP on localhost for development.');
  if (url.username || url.password || url.search || url.hash) throw new Error('Use the service base URL without credentials, query parameters or fragments.');
  return value;
}
async function request<T>(base: string, token: string | null, path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  let response: Response;
  try { response = await fetch(base + path, { ...init, headers }); }
  catch { throw new Error('The parsing service could not be reached. Check the service URL and its browser access settings.'); }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(message(body, response.status === 401 ? 'Your session has expired. Sign out and sign in again.' : 'The parsing service could not complete this request.'));
  if (body === null) throw new Error('The parsing service returned an unreadable response.');
  return body as T;
}
export async function signInParse(base: string, org_slug: string, username: string, password: string): Promise<ParseConnection> {
  const validBase = validateParseBase(base);
  const identity = await request<ParseIdentity>(validBase, null, '/auth/login', { method: 'POST', body: JSON.stringify({ org_slug, username, password }) });
  if (!identity.access_token || !identity.user?.id || !identity.org?.id) throw new Error('The parsing service did not return a valid organisation session.');
  return { base: validBase, identity, accessToken: identity.access_token, session: crypto.randomUUID() };
}
export async function connectParseToken(base: string, token: string): Promise<ParseConnection> {
  const validBase = validateParseBase(base);
  const accessToken = token.trim();
  if (!accessToken) throw new Error('Enter the bearer token issued by your parsing service.');
  const documents = await request<unknown>(validBase, accessToken, '/documents');
  if (!Array.isArray(documents)) throw new Error('This URL did not return the expected parsing document list. Check the service URL.');
  return { base: validBase, accessToken, session: crypto.randomUUID() };
}
export function parseApi(connection: ParseConnection) {
  const call = <T>(path: string, init?: RequestInit) => request<T>(connection.base, connection.accessToken, path, init);
  const upload = <T>(path: string, file: File) => { const form = new FormData(); form.append('file', file); return call<T>(path, { method: 'POST', body: form }); };
  const artifact = async (id: string, kind: ArtifactKind) => {
    let response: Response;
    try { response = await fetch(`${connection.base}/documents/${encodeURIComponent(id)}/download/${kind}`, { headers: { Authorization: `Bearer ${connection.accessToken}` } }); }
    catch { throw new Error('The document output could not be reached. Try again.'); }
    if (!response.ok) { const body: unknown = await response.json().catch(() => null); throw new Error(message(body, 'The document output could not be loaded.')); }
    return response;
  };
  return {
    documents: () => call<ParseDocument[]>('/documents'),
    ingestions: () => call<IngestionRecord[]>('/ingestions'),
    uploadDocument: (file: File) => upload<ParseDocument>('/documents/upload', file),
    uploadSpreadsheet: (file: File) => upload<IngestionRecord>('/ingestions/upload', file),
    retry: (id: string, stage: 'digitization' | 'indexing') => call<ParseDocument>(`/documents/${encodeURIComponent(id)}/retry-${stage}`, { method: 'POST' }),
    approve: (id: string, parts: IngestionPart[]) => call<{ status: string; result: { rows: number; vectors: number } }>(`/ingestions/${encodeURIComponent(id)}/approve`, { method: 'POST', body: JSON.stringify({ parts }) }),
    preview: async (id: string, kind: 'markdown' | 'json') => (await artifact(id, kind)).text(),
    download: async (id: string, kind: ArtifactKind) => {
      const response = await artifact(id, kind), blob = await response.blob();
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url;
      link.download = response.headers.get('Content-Disposition')?.match(/filename="?([^";]+)"?/)?.[1]?.replace(/[\\/]/g, '_') || `digitized.${kind === 'markdown' ? 'md' : kind}`;
      link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  };
}
