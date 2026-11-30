/** Existing extractor transport. No invented gateway or browser-stored key. */
export const EXTRACT_API_BASE = (import.meta.env.VITE_EXTRACT_API_BASE || 'https://zy-doc-extractor-pillup-prod.zyvelorlabs.ai').replace(/\/$/, '');
export type JsonRecord = Record<string, unknown>;
export const isRecord = (value: unknown): value is JsonRecord => typeof value === 'object' && value !== null && !Array.isArray(value);
export class ExtractionError extends Error {
  constructor(message: string, public status?: number) { super(message); this.name = 'ExtractionError'; }
}
async function responseJson(response: Response): Promise<JsonRecord> {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = isRecord(body) && (typeof body.detail === 'string' ? body.detail : typeof body.message === 'string' ? body.message : null);
    throw new ExtractionError(response.status === 401 || response.status === 403 ? 'The extraction key was rejected. Check the key and try again.' : detail || `The extraction service returned ${response.status}. Try again.`, response.status);
  }
  if (!isRecord(body)) throw new ExtractionError('The service returned an unreadable response. No result has been saved.');
  return body;
}
export async function uploadForExtraction(file: File, signal: AbortSignal): Promise<string> {
  const body = new FormData(); body.append('file', file);
  const result = await responseJson(await fetch(`${EXTRACT_API_BASE}/api/upload`, {method:'POST', body, signal}));
  if (result.success !== true || typeof result.url !== 'string') throw new ExtractionError('The file could not be uploaded. The service did not return a file URL.');
  return result.url;
}
export async function extractDocument(args: {key:string;documentType:string;fileUrl:string;schema:JsonRecord;signal:AbortSignal}): Promise<JsonRecord> {
  const result = await responseJson(await fetch(`${EXTRACT_API_BASE}/api/extract`, {
    method:'POST', signal:args.signal,
    headers:{Authorization:`Bearer ${args.key}`, 'Content-Type':'application/json'},
    body:JSON.stringify({document_type:args.documentType,files:[{url:args.fileUrl}],fields:args.schema,options:{confidence_threshold:0.7}}),
  }));
  if (result.success === false) throw new ExtractionError(typeof result.error === 'string' ? result.error : 'The service could not extract this document. Try a different file or schema.');
  if(result.success!==true||!isRecord(result.data)||!Array.isArray(result.data.documents)||!result.data.documents.length)throw new ExtractionError('The service returned no structured documents. Your source and specification are kept; retry or inspect the service.');
  return result;
}
