import { useEffect, useState } from 'react';
import { addLibraryDocuments, listSavedDocuments, listSavedResults, saveAnalysis, type SavedDocument } from '../../lib/records';
import { DEMO } from './mode';
export { DEMO } from './mode';
export type Tool = 'digitize' | 'parse' | 'extract' | 'chat';
export type Passage = { id: string; page: number; heading: string; text: string };
export type Field = { id: string; label: string; value: string; source: string;group?:string };
export type DemoOutput = { demo: true; title: string; passages: Passage[]; fields: Field[]; reference?: boolean };
const make = (title:string, rows: [string,string,number][]):DemoOutput => ({demo:true,title,passages:rows.map(([heading,text,page],i)=>({id:`source-${i}`,page,heading,text:`${heading}: ${text}`})),fields:rows.map(([label,value],i)=>({id:`field-${i}`,label,value,source:`source-${i}`}))});
export const samples = [
 {name:'Northstar · Supply invoice.txt',kind:'Invoice',ready:true,output:make('Northstar Research Supplies',[
  ['Invoice number','INV-2026-0142',1],['Invoice date','18 Nov 2026',1],['Bill to','Cedar Research Laboratory',1],['Description','Sample collection kits',1],['Quantity','24',1],['Unit price','₹450.00',1],['Subtotal','₹10,800.00',1],['Tax','₹1,944.00',1],['Total amount','₹12,744.00',1]])},
 {name:'Ananya Rao · Lab report.txt',kind:'Lab report',ready:true,output:make('Cedar Diagnostics · Laboratory report',[
  ['Patient','Ananya Rao (F, 38y)',1],['Report number','LAB-2026-0824',1],['Collected on','24 Nov 2026',1],['Haemoglobin','12.8 g/dL',1],['Fasting glucose','96 mg/dL',1],['HbA1c','5.6%',2],['Total cholesterol','182 mg/dL',2],['Laboratory note','Fasting sample received. Results should be reviewed by the treating clinician.',2]])},
 {name:'Arjun Mehta · Discharge summary.txt',kind:'Discharge summary',ready:true,output:make('Cedar Hospital · Discharge summary',[
  ['Patient','Arjun Mehta (M, 46y)',1],['Admission date','21 Nov 2026',1],['Discharge date','24 Nov 2026',1],['Reason for admission','Observation following dehydration',1],['Discharge status','Stable at discharge',1],['Follow-up','Review in the outpatient clinic on 01 Dec 2026',2],['Discharge advice','Follow the discharge instructions provided by the treating team.',2]])},
 {name:'Cedar · Purchase order.txt',kind:'Purchase order',ready:false,output:make('Cedar Research Laboratory · Purchase order',[
  ['Order number','PO-2026-0639',1],['Supplier','Northstar Research Supplies',1],['Order date','27 Nov 2026',1],['Item','Sterile specimen containers',1],['Quantity','120',1],['Delivery date','04 Dec 2026',1]])},
];
let seeded: Promise<void>|undefined;
export function seedDemo(){
 if(!DEMO)return Promise.resolve();
 if(!seeded)seeded=(async()=>{
  if(localStorage.getItem('zydoc-demo-seeded-v1'))return;
  const existing=await listSavedDocuments();
  for(const sample of samples){
   if(existing.some(doc=>doc.name===sample.name))continue;
   const text=`SYNTHETIC SAMPLE · ${sample.output.title}\n\n${sample.output.passages.map(p=>`Page ${p.page}\n${p.text}`).join('\n\n')}`;
   const [doc]=await addLibraryDocuments([new File([text],sample.name,{type:'text/plain'})]);
   if(sample.ready){await saveAnalysis('',doc.id,'parse',sample.output);await saveAnalysis('',doc.id,'extract',sample.output);}
  }
  localStorage.setItem('zydoc-demo-seeded-v1','1');
 })().catch(error=>{seeded=undefined;throw error;});
 return seeded;
}
export async function demoOutput(doc:SavedDocument):Promise<DemoOutput>{
 const sample=samples.find(item=>item.name===doc.name);if(sample)return structuredClone(sample.output);
 if(/\.(txt|md|csv|json)$/i.test(doc.name)){
  const text=await doc.blob.text();
  const lines=text.split(/\r?\n/).filter(line=>line.trim()).slice(0,100);
  if(!lines.length)throw new Error('This file is empty. Choose a document with content.');
  return make(doc.name,lines.map((line,i)=>{const colon=line.indexOf(':');return colon>0?[line.slice(0,colon).trim(),line.slice(colon+1).trim(),Math.floor(i/8)+1]:[`Passage ${i+1}`,line,Math.floor(i/8)+1];}));
 }
 return {...structuredClone(samples[0].output),reference:true};
}
export function isDemoOutput(value:unknown):value is DemoOutput{return Boolean(value&&typeof value==='object'&&'demo' in value&&value.demo===true&&'passages' in value);}
export function useDemoOutput(doc:SavedDocument){
 const [output,setOutput]=useState<DemoOutput|null>(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;setOutput(null);setError('');void demoOutput(doc).then(value=>{if(active)setOutput(value);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[doc]);
 return {output,error};
}
export async function savedDemoOutput(id:string){const results=await listSavedResults();return results.filter(r=>r.documentId===id&&isDemoOutput(r.data)).at(-1)?.data as DemoOutput|undefined;}
