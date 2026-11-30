import type { WorkflowProps } from '../features/documents/Workflow';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Braces, Check, ChevronDown, ChevronRight, Copy, Download, FileText, Info, KeyRound, Plus, Search, Trash2, Upload, X } from '../components/icons';
import { Button, Dropdown, Input, Tabs, TabsList, TabsTrigger } from '../components/ui';
import { EXTRACT_API_BASE, extractDocument, isRecord, uploadForExtraction, type JsonRecord } from '../lib/extraction-api';
import { extractionTemplates } from '../lib/extraction-templates';
import { downloadJson } from '../lib/api';
import { saveAnalysis } from '../lib/records';
import { SectionHeader } from '../components/SectionHeader';
import { WorkspaceSurface } from '../components/WorkspaceSurface';
import s from './Extraction.module.css';

const documentTypes = [
  {value:'prescription',label:'Prescription'}, {value:'indonesian_prescription',label:'Indonesian prescription'},
  {value:'invoice',label:'Invoice'}, {value:'policy',label:'Policy'}, {value:'lab_report',label:'Lab report'}, {value:'other',label:'Other'},
];
const types = ['string','number','boolean','date','array','object','json'];
const prettify = (value:string) => value.replaceAll('_',' ').replace(/\b\w/g,letter=>letter.toUpperCase());
type Field = {path:string[]; label:string; definition:JsonRecord};
function listFields(schema:JsonRecord, path:string[]=[], display:string[]=[]):Field[] {
  return Object.entries(schema).flatMap(([key,value]) => {
    if (!isRecord(value)) return [];
    const next=[...path,key], label=[...display,key];
    if (typeof value.type==='string') {
      const children = isRecord(value.properties) ? listFields(value.properties,[...next,'properties'],label) : isRecord(value.items)&&isRecord(value.items.properties) ? listFields(value.items.properties,[...next,'items','properties'],[...label,'[]']) : [];
      return [{path:next,label:label.join('.').replace('.[]','[]'),definition:value},...children];
    }
    return listFields(value,next,label);
  });
}
function changeAt(schema:JsonRecord,path:string[],change:(parent:JsonRecord,key:string)=>void):JsonRecord {
  const next=structuredClone(schema);let parent=next;
  for(const key of path.slice(0,-1)){if(!isRecord(parent[key]))return schema;parent=parent[key] as JsonRecord;}
  change(parent,path[path.length-1]);return next;
}
function FormOutput({value,path='',search=''}:{value:unknown;path?:string;search?:string}) {
  if(Array.isArray(value))return <div className={s.resultArray}>{value.map((item,i)=><section key={i} className={s.resultGroup}><div className={s.resultGroupHead}>Item {i+1}</div><FormOutput value={item} path={`${path}[${i}]`} search={search}/></section>)}</div>;
  if(isRecord(value))return <>{Object.entries(value).map(([key,item])=>{
    const itemPath=path?`${path}.${key}`:key;
    if(search&&!`${itemPath} ${JSON.stringify(item)}`.toLowerCase().includes(search.toLowerCase()))return null;
    return isRecord(item)||Array.isArray(item)?<section className={s.resultGroup} key={key}><div className={s.resultGroupHead}>{prettify(key)}</div><FormOutput value={item} path={itemPath} search={search}/></section>:<div className={s.resultRow} key={key}><span>{prettify(key)}</span><span>{item===null||item===''?<small>Not provided</small>:String(item)}</span></div>;
  })}</>;
  return <p>{value==null?'Not provided':String(value)}</p>;
}
export function ExtractionPage({source,onComplete,onResult,schema:initialSchema,documentType:initialType}:WorkflowProps={}){
  const location=useLocation();
  const routeState=source||location.state;
  const incomingFile=routeState?.file instanceof File?routeState.file:null;
  const incomingSupported=incomingFile&&/\.(pdf|jpe?g|png)$/i.test(incomingFile.name);
  const [documentType,setDocumentType]=useState(initialType||'prescription');
  const [schemaText,setSchemaText]=useState(()=>JSON.stringify(initialSchema||extractionTemplates.prescription,null,2));
  const [editor,setEditor]=useState('Fields');
  const [schemaSearch,setSchemaSearch]=useState('');
  const [file,setFile]=useState<File|null>(()=>incomingSupported?incomingFile:null);
  const [fileUrl,setFileUrl]=useState('');
  const [apiKey,setApiKey]=useState('');
  const [keyOpen,setKeyOpen]=useState(false);
  const [helpOpen,setHelpOpen]=useState(false);
  const [schemaOpen,setSchemaOpen]=useState(()=>window.innerWidth>800);
  const [pendingType,setPendingType]=useState<string|null>(null);
  const [dirty,setDirty]=useState(false);
  const [error,setError]=useState(incomingFile&&!incomingSupported?'This saved document is not supported by Extract. Choose a PDF, JPG or PNG.':'');
  const [sourceChanged,setSourceChanged]=useState(false);
  const [notice,setNotice]=useState('');
  const [phase,setPhase]=useState<'idle'|'uploading'|'extracting'>('idle');
  const [result,setResult]=useState<JsonRecord|null>(null);
  const [resultTab,setResultTab]=useState('Extracted fields');
  const [resultSearch,setResultSearch]=useState('');
  const [copied,setCopied]=useState(false);
  const [saving,setSaving]=useState(false);
  const [saved,setSaved]=useState(false);
  const recordId=typeof routeState?.recordId==='string'?routeState.recordId:null;
  const documentId=typeof routeState?.documentId==='string'?routeState.documentId:null;
  const [showSource,setShowSource]=useState(true);
  const fileInput=useRef<HTMLInputElement>(null), jsonInput=useRef<HTMLInputElement>(null);
  const request=useRef<AbortController|null>(null);
  const busy=phase!=='idle';
  const schema=useMemo(()=>{try{const parsed:unknown=JSON.parse(schemaText);return isRecord(parsed)?parsed:null;}catch{return null;}},[schemaText]);
  const fields=useMemo(()=>schema?listFields(schema):[],[schema]);
  const validSchema=!!schema&&Object.keys(schema).length>0;
  const documents=isRecord(result?.data)&&Array.isArray(result.data.documents)?result.data.documents:[];
  const resultData=documents.filter(isRecord).filter(doc=>'data' in doc);

  useEffect(()=>{if(!file){setFileUrl('');return;}const url=URL.createObjectURL(file);setFileUrl(url);return()=>URL.revokeObjectURL(url);},[file]);
  useEffect(()=>()=>request.current?.abort(),[]);
  function updateSchema(next:JsonRecord){setSchemaText(JSON.stringify(next,null,2));setDirty(true);setNotice('');}
  function applyType(type:string){setDocumentType(type);setSchemaText(JSON.stringify(extractionTemplates[type]||{},null,2));setDirty(false);setPendingType(null);setResult(null);setError('');}
  function selectFile(next:File|undefined){
    if(!next)return;
    if(!/\.(pdf|jpe?g|png)$/i.test(next.name)){setError('Choose a PDF, JPG or PNG. These are the formats supported by the extraction service.');return;}
    setFile(next);setSourceChanged(next!==incomingFile);setResult(null);setError('');setNotice('');
  }
  async function importSchema(event:ChangeEvent<HTMLInputElement>){const chosen=event.target.files?.[0];event.target.value='';if(!chosen)return;try{const parsed:unknown=JSON.parse(await chosen.text());if(!isRecord(parsed))throw new Error();updateSchema(parsed);setNotice('Schema imported. Nested groups, arrays and instructions were preserved.');}catch{setError('The schema must be a valid JSON object. Your current schema has been kept.');}}
  function editField(field:Field,property:string,value:string){if(!schema)return;updateSchema(changeAt(schema,field.path,(parent,key)=>{const current=parent[key];if(isRecord(current))parent[key]={...current,[property]:value};}));}
  function renameField(field:Field,name:string){if(!schema)return;const cleaned=name.trim();if(!cleaned||cleaned===field.path.at(-1))return;let duplicate=false;const next=changeAt(schema,field.path,(parent,key)=>{if(cleaned in parent){duplicate=true;return;}parent[cleaned]=parent[key];delete parent[key];});if(duplicate){setError('That field name already exists in this group. Choose another name.');return;}updateSchema(next);}
  function addField(){if(!schema)return;let name='new_field';let n=2;while(name in schema)name=`new_field_${n++}`;updateSchema({...schema,[name]:{type:'string',description:''}});setSchemaSearch('');}
  async function run(event:FormEvent){
    event.preventDefault();if(!file||!validSchema||!schema)return;if(!/\.(pdf|jpe?g|png)$/i.test(file.name)){setError('Extraction supports PDF, JPG and PNG only.');return;}if(!apiKey.trim()){setKeyOpen(true);setError('Enter the extraction API key to run this document.');return;}
    const controller=new AbortController();request.current=controller;let timedOut=false;
    const timeout=setTimeout(()=>{timedOut=true;controller.abort();},180000);
    setError('');setNotice('');setResult(null);setSaved(false);setPhase('uploading');
    try{
      const url=await uploadForExtraction(file,controller.signal);setPhase('extracting');
      const response={...await extractDocument({key:apiKey.trim(),documentType,fileUrl:url,schema,signal:controller.signal}),specification:{documentType,schema}};setResult(response);onResult?.(response);setKeyOpen(false);setResultTab('Extracted fields');setResultSearch('');setNotice('Extraction finished. Compare the returned fields with the original before using them.');
      if(source){await saveAnalysis(source.recordId,source.documentId,'extract',response);setSaved(true);onComplete?.();}
    }catch(cause){
      if(controller.signal.aborted)setError(timedOut?'The request timed out. Check the service before starting another run.':'Run cancelled. If the file was already uploaded, cancelling does not delete it from the service.');
      else setError(cause instanceof TypeError?'The extraction service could not be reached. Check the service URL, network access and CORS configuration.':cause instanceof Error?cause.message:'Extraction failed. Try again.');
    }finally{clearTimeout(timeout);setPhase('idle');if(request.current===controller)request.current=null;}
  }
  async function saveResult(){if(!result||recordId===null||!documentId||sourceChanged)return;setSaving(true);try{await saveAnalysis(recordId,documentId,'extract',result);setSaved(true);setNotice('Extraction result saved with its original document.');}catch(cause){setError(cause instanceof Error?cause.message:'The result could not be saved to this record.');}finally{setSaving(false);}}
  async function copyResult(){try{await navigator.clipboard.writeText(JSON.stringify(result,null,2));setCopied(true);setTimeout(()=>setCopied(false),1800);}catch{setError('The browser could not copy the result. Use Download JSON instead.');}}
  return <main className={s.page} data-embedded={Boolean(source)} id={source?undefined:"main-content"}>
    <SectionHeader title="Structured extraction" description="Extract the fields you need, then verify the source." icon={<Braces size={24}/>} onHelp={()=>setHelpOpen(v=>!v)} helpLabel="How it works" helpExpanded={helpOpen}/>
    <WorkspaceSurface className={s.surface}>{documentId&&!source&&<div className={s.returnRecord}><Button variant="link" theme="neutral" size="sm" asChild><Link to={recordId?`/records/${recordId}`:'/documents'}>{recordId?'Back to record':'Back to documents'}</Link></Button></div>}
    {helpOpen&&<section className={s.guide} aria-label="How extraction works"><div><span>1</span><p><strong>Choose a schema</strong>Start with a supported template, or import your own field instructions.</p></div><div><span>2</span><p><strong>Add your document</strong>PDF, JPG and PNG are supported. The original stays beside the output.</p></div><div><span>3</span><p><strong>Run and check</strong>Your API key runs the existing extraction service. Compare every returned value.</p></div></section>}
    {error&&<div className={s.error} role="alert"><span>{error}</span><Button variant="ghost" size="sm" icon={<X size={14}/>} aria-label="Dismiss error" onClick={()=>setError('')}/></div>}
    {notice&&<div className={s.notice} role="status"><Check size={15}/>{notice}</div>}
    <div className={s.workspace}>
      <section className={s.config} aria-label="Extraction configuration"><div className={s.panelHeading}><h2>Extraction schema <small>({fields.length})</small></h2><Button size="sm" variant="ghost" aria-expanded={schemaOpen} aria-controls="schema-controls" onClick={()=>setSchemaOpen(open=>!open)}>{schemaOpen?'Collapse':'Edit schema'}</Button></div><div id="schema-controls" hidden={!schemaOpen}>
        <div className={s.typeControl}><label>Document type</label><Dropdown aria-label="Document type" value={documentType} disabled={busy} options={documentTypes} onChange={(type:string)=>{if(dirty&&type!==documentType)setPendingType(type);else applyType(type);}}/><p>{extractionTemplates[documentType]?'Template ready. Adjust fields as needed.':'Add fields or import a JSON schema.'}</p></div>
        {pendingType&&<div className={s.confirm} role="alert"><p>Replace your schema changes with the {documentTypes.find(t=>t.value===pendingType)?.label.toLowerCase()} template?</p><Button size="sm" onClick={()=>applyType(pendingType)}>Replace schema</Button><Button variant="ghost" size="sm" onClick={()=>setPendingType(null)}>Keep changes</Button></div>}
        <div className={s.editorToolbar}><Tabs value={editor} onValueChange={(value:string)=>setEditor(value)}><TabsList><TabsTrigger value="Fields">Fields</TabsTrigger><TabsTrigger value="JSON">JSON</TabsTrigger></TabsList></Tabs><Button size="sm" variant="ghost" leftIcon={<Upload size={14}/>} onClick={()=>jsonInput.current?.click()} disabled={busy}>Import</Button><input type="file" ref={jsonInput} accept=".json,application/json" hidden onChange={importSchema}/></div>
        {!schema&&<p className={s.validation} role="alert">The schema is not a valid JSON object. Correct it in the JSON editor before running.</p>}
        {editor==='Fields'?<><div className={s.fieldSearch}><Input fullWidth aria-label="Search schema fields" size="sm" placeholder="Find a field…" leftIcon={<Search size={14}/>} value={schemaSearch} onChange={(e:ChangeEvent<HTMLInputElement>)=>setSchemaSearch(e.target.value)}/></div><div className={s.fields}>
          {fields.filter(f=>`${f.label} ${f.definition.description}`.toLowerCase().includes(schemaSearch.toLowerCase())).map(field=><article className={s.field} key={field.path.join('/')}><div className={s.fieldHeading}><span title={field.label}>{field.label}</span><Button variant="ghost" size="sm" icon={<Trash2 size={13}/>} aria-label={`Remove schema field ${field.label}`} disabled={busy} onClick={()=>schema&&updateSchema(changeAt(schema,field.path,(parent,key)=>{delete parent[key];}))}/></div><div className={s.fieldControls}><Input fullWidth size="sm" aria-label={`Name for ${field.label}`} defaultValue={field.path.at(-1)} disabled={busy} onBlur={(e:ChangeEvent<HTMLInputElement>)=>renameField(field,e.target.value)}/><Dropdown size="sm" aria-label={`Type for ${field.label}`} value={String(field.definition.type)} disabled={busy} options={types.map(value=>({value,label:value}))} onChange={(value:string)=>editField(field,'type',value)}/></div><Input fullWidth size="sm" autoGrow maxHeight={110} aria-label={`Instruction for ${field.label}`} placeholder="Describe exactly what to extract…" value={typeof field.definition.description==='string'?field.definition.description:''} disabled={busy} onChange={(e:ChangeEvent<HTMLTextAreaElement>)=>editField(field,'description',e.target.value)}/>{Array.isArray(field.definition.enum)&&<small className={s.enum}>Allowed: {field.definition.enum.join(', ')}</small>}</article>)}
          {!fields.length&&<div className={s.emptySchema}><Braces size={23}/><p>Add a field to define what the service should return, or import an existing JSON schema.</p></div>}
        </div><div className={s.addField}><Button size="sm" variant="outline" leftIcon={<Plus size={14}/>} disabled={busy||!schema} onClick={addField}>Add field</Button><small>Use JSON for nested groups and arrays.</small></div></>:<div className={s.jsonEditor}><Input fullWidth autoGrow maxHeight={620} label="Schema JSON" aria-label="Schema JSON" value={schemaText} disabled={busy} onChange={(e:ChangeEvent<HTMLTextAreaElement>)=>{setSchemaText(e.target.value);setDirty(true);}}/><p>Nested properties, array items, enums and extra schema attributes are preserved.</p></div>}
      </div></section>
      <section className={s.document} aria-label="Document and result"><div className={s.panelHeading}><h2>Source document</h2><Button variant="ghost" size="sm" leftIcon={<KeyRound size={14}/>} onClick={()=>setKeyOpen(v=>!v)} aria-expanded={keyOpen}>{apiKey?'API key entered':'Connect API key'}</Button></div>
        {keyOpen&&<div className={s.connection}><Input fullWidth label="Extraction API key" aria-label="Extraction API key" type="password" autoComplete="off" value={apiKey} disabled={busy} placeholder="Enter your existing key" onChange={(e:ChangeEvent<HTMLInputElement>)=>setApiKey(e.target.value)}/><p>Session only. Not saved on this device.</p><details><summary>Service endpoint</summary><code>{EXTRACT_API_BASE}</code><p>Configured through VITE_EXTRACT_API_BASE.</p></details></div>}
        <input ref={fileInput} type="file" accept=".pdf,.jpg,.jpeg,.png" hidden disabled={busy} onChange={e=>{selectFile(e.target.files?.[0]);e.target.value='';}}/>
        {!file?<div className={s.dropzone} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy)selectFile(e.dataTransfer.files[0]);}}><FileText size={28}/><h3>Choose the document to extract</h3><p>Drop one PDF, JPG or PNG here.</p><Button variant="outline" size="sm" leftIcon={<Upload size={15}/>} onClick={()=>fileInput.current?.click()}>Choose file</Button><small>The file is uploaded only when you run extraction.</small><Button variant="link" size="sm" leftIcon={<Info size={15}/>} onClick={()=>setHelpOpen(true)}>About schemas and extraction</Button></div>:<div className={s.fileBar}><FileText size={20}/><div><span>{file.name}</span><small>{(file.size/1024).toFixed(1)} KB · {file.type==='application/pdf'||/\.pdf$/i.test(file.name)?'PDF':'Image'}</small></div><Button variant="ghost" size="sm" disabled={busy} onClick={()=>fileInput.current?.click()}>Replace</Button><Button variant="ghost" size="sm" icon={<X size={15}/>} aria-label="Remove source document" disabled={busy} onClick={()=>{setFile(null);setResult(null);}}/></div>}
        <form className={s.runbar} onSubmit={run}><div><span>{phase==='uploading'?'Uploading document…':phase==='extracting'?'Extracting your fields…':file&&validSchema?'Ready to run':'Add a document and a schema to begin'}</span><small>{busy?'You can cancel this request.':apiKey?'API key entered — ready for service validation.':'Connect your API key to continue.'}</small></div>{busy?<Button variant="outline" size="sm" type="button" onClick={()=>request.current?.abort()}>Cancel run</Button>:<Button size="sm" type="submit" disabled={!file||!validSchema} rightIcon={<ChevronRight size={14}/>} >Run extraction</Button>}</form>
        {result&&recordId!==null&&documentId&&!sourceChanged&&<div className={s.saveResult}><span>Keep this output with the saved source document.</span><Button variant="outline" size="sm" disabled={saved||saving} loading={saving} onClick={saveResult}>{saved?(recordId?'Saved to record':'Saved to library'):(recordId?'Save result to record':'Save result to library')}</Button></div>}
        {file&&<div className={s.resultToolbar}><Tabs value={resultTab} onValueChange={(value:string)=>setResultTab(value)}><TabsList><TabsTrigger value="Extracted fields">Extracted fields</TabsTrigger><TabsTrigger value="JSON">JSON</TabsTrigger></TabsList></Tabs><Button variant="ghost" size="sm" onClick={()=>setShowSource(v=>!v)} rightIcon={<ChevronDown size={13}/>}>{showSource?'Hide original':'Show original'}</Button></div>}
        {file&&<div className={s.comparison} data-source={showSource}><div className={s.output}>
          {result?<><div className={s.outputTools}><Input fullWidth size="sm" aria-label="Search extracted fields" placeholder="Search fields…" value={resultSearch} onChange={(e:ChangeEvent<HTMLInputElement>)=>setResultSearch(e.target.value)} leftIcon={<Search size={13}/>} disabled={resultTab==='JSON'}/><Button variant="ghost" size="sm" icon={copied?<Check size={14}/>:<Copy size={14}/>} aria-label="Copy extraction JSON" onClick={copyResult}/><Button variant="ghost" size="sm" icon={<Download size={14}/>} aria-label="Download extraction JSON" onClick={()=>downloadJson(result,'extraction-result.json')}/></div><details className={s.resultNote}><summary>About these results</summary><p>Returned by the extraction service. Page-level citations are not included; compare values with the original.</p></details>{resultTab==='JSON'?<pre className={s.rawJson}>{JSON.stringify(result,null,2)}</pre>:resultData.length?resultData.map((doc,index)=><div className={s.documentResult} key={index}>{resultData.length>1&&<h3>Document {index+1}</h3>}<FormOutput value={doc.data} search={resultSearch}/></div>):<div className={s.emptyOutput}><p>The response has no structured documents to display. Open JSON to inspect the full service response.</p></div>}</>:<div className={s.emptyOutput}><Braces size={25}/><h3>{busy?'Reading your document':'Your extracted fields will appear here'}</h3><p>{busy?'The original remains available while the service works.':'Run extraction to return the fields defined in your schema. Review the result against the original.'}</p></div>}
        </div>{showSource&&<div className={s.source}><div className={s.sourceHeading}>Original file <small>{file.name}</small></div>{fileUrl&&(file.type==='application/pdf'||/\.pdf$/i.test(file.name)?<iframe title="Original extraction document" src={fileUrl}/>:<img src={fileUrl} alt={`Original ${file.name}`}/>)}</div>}</div>}
      </section>
    </div>
    </WorkspaceSurface>
  </main>;
}
