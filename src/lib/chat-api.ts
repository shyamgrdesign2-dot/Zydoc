import type { ParseConnection } from './parse-api';

// velora-zydus-fe/prod src/lib/api.ts: workspace chat has no document filter.
export type ChatSession = { id: string; title: string; updated_at?: string };
export type ChatEvidence = { id: string; tool: string; result: Record<string, unknown> };
export type ChatLog = { id: string; sequence: number; status: string; req: { question: string }; res: { answer?: string; blocks?: unknown[]; evidence?: ChatEvidence[]; error?: string }; created_at: string };
export type ChatTrace={events:{type:string;name?:string;arguments?:unknown;output?:unknown;error?:string;duration_ms?:number;status?:string}[];status:string};
export function chatApi(connection: ParseConnection) {
 async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try { response = await fetch(connection.base + path, { ...init, headers: { Authorization: `Bearer ${connection.accessToken}`, 'Content-Type': 'application/json' } }); }
  catch { throw new Error('The chat service could not be reached. Your question has been kept.'); }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? 'Your chat connection was rejected. Reconnect in Parse.' : 'The chat service could not complete this request.');
  if (body === null) throw new Error('The chat service returned an unreadable response.');
  return body as T;
 }
 return {
  scope:connection.session,
  catalog: ()=>call<{sources:{source_id:string;title?:string;category?:string}[]}>('/explorer/catalog'),
  explore: (source_id:string,text_query:string,after_id?:string)=>call<{rows:Record<string,unknown>[];has_more:boolean;next_after:string|null}>('/explorer/query',{method:'POST',body:JSON.stringify({source_id,text_query,limit:50,after_id})}),
  remove: (id:string)=>call<{id:string;deleted:boolean}>(`/chat/sessions/${encodeURIComponent(id)}`,{method:'DELETE'}),
  trace: (id:string)=>call<ChatTrace>(`/chat/logs/${encodeURIComponent(id)}/trace`),
  sessions: () => call<ChatSession[]>('/chat/sessions'),
  create: () => call<ChatSession>('/chat/sessions', { method: 'POST', body: '{}' }),
  history: (id: string) => call<{ session: ChatSession; messages: ChatLog[] }>(`/chat/sessions/${encodeURIComponent(id)}`),
  send: (id: string, question: string) => call<{ log_id: string; status: string }>(`/chat/sessions/${encodeURIComponent(id)}/messages`, { method: 'POST', body: JSON.stringify({ question }) }),
  log: (id: string) => call<ChatLog>(`/chat/logs/${encodeURIComponent(id)}`),
  suggestions: () => call<{ questions: string[]; data_revision: number }>('/chat/suggestions'),
 };
}
