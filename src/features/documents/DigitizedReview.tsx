import { useEffect, useMemo, useState } from 'react';
import { ReviewHeader } from './ReviewDrawer';
import { DocumentPage } from '../../pages/Document';
import type { FileRecord, PageInfo, ReviewStatus, Value } from '../../lib/contracts';
import { Button, Dropdown } from '../../components/ui';
import { AiChat, Check, Download } from '../../components/icons';
import type { DemoOutput } from './demo';
import { downloadJson } from '../../lib/api';
import s from './Workspace.module.css';
export type ReviewedOutput=DemoOutput&{reviewValues?:Value[];reviewSaved?:boolean};
const escape=(text:string)=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function sourcePages(output:DemoOutput):PageInfo[]{return [...new Set(output.passages.map(p=>p.page))].map(page=>{
 const passages=output.passages.filter(p=>p.page===page);const height=Math.max(1040,220+passages.length*90);
 const blocks=passages.map((p,i)=>`<text x="60" y="${190+i*90}" font-size="13" fill="#776B63">${escape(p.heading)}</text><foreignObject x="60" y="${200+i*90}" width="680" height="65"><div xmlns="http://www.w3.org/1999/xhtml" style="font:18px Arial;color:#39312d;line-height:1.5">${escape(p.text.slice(p.heading.length+2))}</div></foreignObject>`).join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${height}" viewBox="0 0 800 ${height}"><rect width="800" height="${height}" fill="white"/><text x="60" y="55" font-family="Arial" font-size="11" fill="#776B63">SYNTHETIC SAMPLE · FOR PROTOTYPING</text><text x="60" y="108" font-family="Arial" font-size="25" fill="#39312d">${escape(output.title)}</text><path d="M60 135H740" stroke="#DF8254"/><g font-family="Arial">${blocks}</g><text x="360" y="${height-35}" font-family="Arial" font-size="12" fill="#776B63">Page ${page}</text></svg>`;
 return {page,width:800,height,image:`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,boxes:Object.fromEntries(passages.map((p,i)=>[p.id,[.065,(198+i*90)/height,.87,66/height]]))};
});}
export function DigitizedReview({output,name,onSave,onChat,initialSaved=false,leftContent,hideReview=false}:{output:ReviewedOutput;name:string;onSave?:(output:ReviewedOutput)=>Promise<void>;onChat?:()=>void;initialSaved?:boolean;leftContent?:React.ReactNode;hideReview?:boolean}){
 const [values,setValues]=useState<Value[]>(()=>output.reviewValues||output.fields.map((field,i)=>({id:field.id,field:field.label,group:field.group||((output.passages.find(p=>p.id===field.source)?.page||1)>1?'Additional details':'Document details'),value:field.value,asWritten:field.value,confidence:!field.source?0:i===4?.78:.98,cite:{page:output.passages.find(p=>p.id===field.source)?.page||0,region:field.source},review:{status:'draft'}})));
 const [dirty,setDirty]=useState(false);
 const [saved,setSaved]=useState(initialSaved||Boolean(output.reviewSaved)),[saving,setSaving]=useState(false),[error,setError]=useState(''),[viewOnly,setViewOnly]=useState(false);
 useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
 const pages=useMemo(()=>sourcePages(output),[output]);
 const file:FileRecord={id:name,name,subject:output.title,pages:pages.length,processor:'Document review',status:saved&&values.every(v=>v.review.status!=='draft')?'Verified':'Ready for review',kind:'Source document',created:new Date().toISOString()};
 function update(ids:string[],status:ReviewStatus,value?:string){setValues(current=>current.map(before=>ids.includes(before.id)?{...before,value:value??before.value,review:{...before.review,status,by:'Demo reviewer',at:new Date().toISOString(),...(value!==undefined?{readAs:before.review.readAs??before.value}:{})}}:before));setSaved(false);setDirty(true);}
 function undo(id:string){setValues(current=>current.map(before=>before.id===id?{...before,value:before.review.readAs??before.value,review:{status:'draft'}}:before));setSaved(false);setDirty(true);}
 async function save(){setSaving(true);setError('');try{await onSave?.({...output,reviewValues:values,reviewSaved:true});setSaved(true);setDirty(false);}catch(e){setError(e instanceof Error?e.message:'The review could not be saved.');}finally{setSaving(false);}}
 return <div className={s.reviewContainer} data-unsaved={dirty}>{!hideReview&&<ReviewHeader><header className={s.reviewHeader}><div><strong>{name}</strong><small>{saved?'Review saved':dirty?'Unsaved changes':`${values.filter(v=>v.review.status==='draft').length} fields to review`}</small></div><div className={s.actions}>{onChat&&<Button className={s.chatAction} size="md" variant="outline" icon={<AiChat size={26}/>} aria-label="Chat with this document" onClick={onChat}/>}{!hideReview&&<><Dropdown ariaLabel="Export document" placeholder="Export" value={null} leadingIcon={<Download size={15}/>} options={[{value:'review',label:'Export reviewed fields'},{value:'json',label:'Download JSON'}]} onChange={(choice:string)=>downloadJson(choice==='json'?{...output,reviewValues:values}:{values},'reviewed-document.json')}/>{saved?<Button size="sm" leftIcon={<Check size={15}/>} onClick={()=>setViewOnly(true)}>View document</Button>:<Button size="sm" loading={saving} onClick={()=>void save()}>Save review</Button>}</>}</div></header></ReviewHeader>}{error&&<p role="alert" className={s.error}>{error}</p>}{output.reference&&<p className={s.notice}>Demonstration output from the sample reference, not an extraction of your uploaded file.</p>}<DocumentPage key={String(viewOnly)} review={{file,pages,values,update,undo,viewOnly,leftContent,hideReview}}/></div>;
}
