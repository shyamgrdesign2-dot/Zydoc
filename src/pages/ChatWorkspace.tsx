import { useSearchParams } from 'react-router-dom';
import { Button, Dropdown } from '../components/ui';
import { AiChat, Plus } from '../components/icons';
import { useRecords } from '../lib/use-records';
import { DEMO } from '../features/documents/mode';
import { ChatPage } from './Chat';
import s from './Chat.module.css';
export function ChatWorkspacePage(){
 const {documents,loading,error}=useRecords();const [params,setParams]=useSearchParams();
 const documentId=params.get('document')||'',sessionId=params.get('session')||'';
 const document=documents.find(item=>item.id===documentId);
 const select=(id:string,session?:string)=>setParams(session?{document:id,session}:{document:id});
 const recent=DEMO?documents.flatMap(doc=>{try{const entries:unknown=JSON.parse(localStorage.getItem(`zydoc-demo-conversations-${doc.id}`)||'[]');return Array.isArray(entries)?entries.filter(item=>typeof item.id==='string'&&typeof item.title==='string').map(item=>({id:item.id as string,title:item.title as string,documentId:doc.id,documentName:doc.name})):[];}catch{return [];}}):[];
 const sidebar=<aside className={s.history} aria-label="Chat documents and history"><Button variant="outline" leftIcon={<Plus size={16}/>} onClick={()=>setParams({})}>New chat</Button><h2>Documents</h2>{documents.map(doc=><Button key={doc.id} fullWidth variant={doc.id===documentId?'solid':'ghost'} onClick={()=>select(doc.id)}>{doc.name}</Button>)}{!documents.length&&!loading&&<p>No documents yet.</p>}<h2>Recent chats</h2>{recent.map(item=><Button key={item.id} variant="ghost" onClick={()=>select(item.documentId,item.id)} title={item.documentName}>{item.title}</Button>)}{!recent.length&&<p>Your conversations will appear here.</p>}</aside>;
 return <main id="main-content" className={s.fullChat}><header className={s.documentChatHeader}><div><h1>Chat</h1><p>One document. One conversation.</p></div><div className={s.documentPicker}><Dropdown ariaLabel="Chat document" placeholder="Select a document to chat" value={document?.id||null} options={documents.map(doc=>({value:doc.id,label:doc.name}))} onChange={(id:string)=>select(id)}/></div></header>{error&&<p role="alert">{error}</p>}{loading?<p role="status">Loading your documents…</p>:document&&DEMO?<ChatPage key={`${document.id}-${sessionId}`} document={document} documents={documents} onDocumentSelect={id=>select(id)} onNewChat={()=>setParams({})} initialSession={sessionId}/>:<div className={s.layout}>{sidebar}<section className={s.workspace} aria-label="Document conversation"><div className={s.empty}><AiChat size={44}/><h2>{document?'Document-scoped chat is not connected':'Select a document to start a chat'}</h2><p>{document?'The current service searches the whole workspace and cannot restrict answers to this document. Sending is unavailable until document-scoped chat is supported.':documentId?'That document is no longer in this library. Select another document.':'Choose a document from the sidebar or the selector above. Its conversations stay with it.'}</p>{document&&<strong>{document.name}</strong>}{!documents.length&&<Button href="/documents">Upload a document</Button>}</div></section></div>}</main>;
}
