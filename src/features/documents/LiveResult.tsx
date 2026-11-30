import { ReviewHeader } from './ReviewDrawer';
import { useEffect, useState } from 'react';
import { FileText, Table2, ListChecks, ChevronDown } from '../../components/icons';
import { Button, Dropdown } from '../../components/ui';
import { downloadJson } from '../../lib/api';
import { isRecord } from '../../lib/extraction-api';
import { downloadDocument, saveAnalysis, type SavedDocument } from '../../lib/records';
import s from './Workspace.module.css';
export function OriginalSource({document}:{document:SavedDocument}){
 const [url,setUrl]=useState(''),[text,setText]=useState('');
 useEffect(()=>{const next=URL.createObjectURL(document.blob);setUrl(next);let active=true;if(/\.(txt|md|csv|json)$/i.test(document.name))void document.blob.text().then(value=>{if(active)setText(value);});return()=>{active=false;URL.revokeObjectURL(next);};},[document]);
 return <aside className={s.originalSource}><header><strong>Original document</strong><Button size="sm" variant="link" onClick={()=>downloadDocument(document)}>Download</Button></header>{/\.pdf$/i.test(document.name)?<iframe title="Original document" src={url}/>:/\.(png|jpe?g)$/i.test(document.name)?<img alt={`Original ${document.name}`} src={url}/>:text?<pre>{text}</pre>:<p>Preview is unavailable for this format. Download the original to inspect it.</p>}</aside>;
}
function Fields({value,onChange,path='result'}:{value:unknown;onChange:(value:unknown)=>void;path?:string}){
 if(Array.isArray(value))return <div>{value.map((item,i)=><fieldset key={i}><legend>Item {i+1}</legend><Fields value={item} path={`${path}[${i}]`} onChange={next=>onChange(value.map((v,j)=>i===j?next:v))}/></fieldset>)}</div>;
 if(isRecord(value))return <div>{Object.entries(value).map(([key,item])=><label className={s.reviewInput} key={key}><span>{key.replaceAll('_',' ')}</span><Fields value={item} path={`${path}.${key}`} onChange={next=>onChange({...value,[key]:next})}/></label>)}</div>;
 if(typeof value==='boolean')return <select aria-label={path} value={String(value)} onChange={e=>onChange(e.target.value==='true')}><option>true</option><option>false</option></select>;
 return <input aria-label={path} type={typeof value==='number'?'number':'text'} value={value==null?'':String(value)} placeholder="Not provided" onChange={e=>onChange(typeof value==='number'?(e.target.value===''?null:Number(e.target.value)):e.target.value)}/>;
}
export function LiveResult({response,document,leftContent}:{response:unknown;document:SavedDocument;leftContent?:React.ReactNode}){
 const record=isRecord(response)?response:{};
 const [value,setValue]=useState<unknown>(()=>record.reviewedData??(isRecord(record.data)&&Array.isArray(record.data.documents)?record.data.documents.filter(isRecord).map(d=>d.data):response));
 const [dirty,setDirty]=useState(false);
 const [saved,setSaved]=useState(Boolean(record.reviewSaved)),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
 async function save(){setBusy(true);setError('');try{await saveAnalysis(document.recordId,document.id,'digitize',{...record,reviewedData:value,reviewSaved:true,reviewedAt:new Date().toISOString()});setSaved(true);setDirty(false);}catch(e){setError(e instanceof Error?e.message:'Unable to save review.');}finally{setBusy(false);}}
 return <div data-unsaved={dirty}><ReviewHeader><header className={s.reviewHeader}><strong>{document.name}</strong><div className={s.actions}><small>{saved?'Review saved':'Unsaved review'}</small><Dropdown ariaLabel="Export document" placeholder="Export" value={null} options={[{value:"review",label:"Export reviewed fields"},{value:"json",label:"Download JSON"}]} onChange={(choice:string)=>downloadJson(choice==="json"?{...record,reviewedData:value}:value,"reviewed-document.json")}/><Button size="sm" loading={busy} disabled={saved} onClick={()=>void save()}>{saved?'Saved':'Save review'}</Button></div></header></ReviewHeader>{error&&<p role="alert" className={s.error}>{error}</p>}<div className={s.workflowSplit}><div>{leftContent}<details><summary><FileText variant="bulk" size={20}/>Document<ChevronDown className={s.liveChevron} size={18}/></summary><p>{document.name}</p></details><details><summary><Table2 variant="bulk" size={20}/>Structured record<ChevronDown className={s.liveChevron} size={18}/></summary><pre>{JSON.stringify(value,null,2)}</pre></details><details open><summary><ListChecks variant="bulk" size={20}/>Review data<ChevronDown className={s.liveChevron} size={18}/></summary><p className={s.notice}>Compare with the original. This service response does not provide validated page regions or field confidence.</p><Fields value={value} onChange={next=>{setValue(next);setSaved(false);setDirty(true);}}/></details></div><OriginalSource document={document}/></div></div>;
}
