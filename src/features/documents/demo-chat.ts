import type { ChatLog, ChatSession, chatApi } from '../../lib/chat-api';
import type { DemoOutput } from './demo';
type Session=ChatSession&{messages:ChatLog[]};
export function demoChatApi(documentId:string,output:DemoOutput):ReturnType<typeof chatApi>{
 const key=`zydoc-demo-conversations-${documentId}`;
 const read=():Session[]=>{try{return JSON.parse(localStorage.getItem(key)||'[]');}catch{return [];}};
 const write=(sessions:Session[])=>localStorage.setItem(key,JSON.stringify(sessions));
 return {
 scope:`demo-${documentId}`,
 catalog:async()=>({sources:[{source_id:documentId,title:output.title}]}),
 explore:async(_id,query)=>({rows:output.passages.filter(p=>p.text.toLowerCase().includes(query.toLowerCase())).map(p=>({page:p.page,text:p.text})),has_more:false,next_after:null}),
 sessions:async()=>read(),create:async()=>{const session={id:crypto.randomUUID(),title:'New chat',messages:[]};write([session,...read()]);return session;},
 remove:async(id)=>{write(read().filter(s=>s.id!==id));return {id,deleted:true};},
 history:async(id)=>{const session=read().find(s=>s.id===id);if(!session)throw new Error('Conversation not found.');return {session,messages:session.messages};},
 suggestions:async()=>({questions:['Summarize this record',...output.fields.slice(-3).map(f=>`What is the ${f.label.toLowerCase()}?`)],data_revision:1}),
 send:async(id,question)=>{const sessions=read(),session=sessions.find(s=>s.id===id);if(!session)throw new Error('Conversation not found.');const terms=question.toLowerCase().split(/\W+/).filter(t=>t.length>2&&!['what','the','this','with','record','document'].includes(t));const matches=/summari[sz]e|overview/i.test(question)?output.passages:output.passages.filter(p=>terms.some(t=>p.text.toLowerCase().includes(t)));const entry:ChatLog={id:crypto.randomUUID(),sequence:session.messages.length+1,status:'completed',req:{question},res:{answer:matches.length?matches.map((p,i)=>`${p.text} [evidence:source-${i}]`).join('\n\n'):'No matching passage in this sample. Try a field name.',evidence:matches.map((p,i)=>({id:`source-${i}`,tool:'sample_passage_match',result:{source_id:output.title,page:p.page,text:p.text}}))},created_at:new Date().toISOString()};session.messages.push(entry);session.title=session.messages[0].req.question;session.updated_at=entry.created_at;write(sessions);return {log_id:entry.id,status:'completed'};},
 log:async(id)=>{const entry=read().flatMap(s=>s.messages).find(m=>m.id===id);if(!entry)throw new Error('Answer not found.');return entry;},
 trace:async()=>({status:'completed',events:[{type:'tool_call',name:'Local sample passage match',status:'completed',arguments:{document:output.title},output:{note:'Synthetic local response. No API request or AI inference.'}}]})
 };
}
