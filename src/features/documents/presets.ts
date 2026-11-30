import { extractionTemplates } from '../../lib/extraction-templates';
import { isRecord, type JsonRecord } from '../../lib/extraction-api';
import { DEMO } from './mode';
export type Preset={id:string;name:string;documentType:string;schema:JsonRecord;builtIn?:boolean};
const simple=(fields:string[]):JsonRecord=>Object.fromEntries(fields.map(name=>[name,{type:'string',description:`Read ${name.replaceAll('_',' ')} exactly as written. Leave blank if absent.`}]));
export const builtInPresets:Preset[]=[
 {id:'prescription',name:'Prescription',documentType:'prescription',schema:extractionTemplates.prescription,builtIn:true},
 {id:'invoice',name:'Invoice',documentType:'invoice',schema:extractionTemplates.invoice,builtIn:true},
 {id:'indonesian_prescription',name:'Indonesian prescription',documentType:'indonesian_prescription',schema:extractionTemplates.indonesian_prescription,builtIn:true},
 {id:'lab_report',name:'Lab report',documentType:'lab_report',schema:simple(['patient','report_number','collected_on','haemoglobin','fasting_glucose','hba1c','total_cholesterol']),builtIn:true},
 {id:'discharge',name:'Discharge summary',documentType:'other',schema:simple(['patient','admission_date','discharge_date','reason_for_admission','discharge_status','follow_up','discharge_advice']),builtIn:true},
 {id:'purchase_order',name:'Purchase order',documentType:'other',schema:simple(['order_number','supplier','order_date','item','quantity','delivery_date']),builtIn:true},
];
const key=DEMO?'zydoc-demo-presets-v1':'zydoc-presets-v1';
export function getPresets():Preset[]{try{const saved:unknown=JSON.parse(localStorage.getItem(key)||'[]');const custom=Array.isArray(saved)?saved.filter(p=>isRecord(p)&&typeof p.id==='string'&&typeof p.name==='string'&&typeof p.documentType==='string'&&isRecord(p.schema)) as Preset[]:[];return [...builtInPresets.filter(p=>!custom.some(c=>c.id===p.id)),...custom];}catch{return builtInPresets;}}
export function validateSchema(text:string):JsonRecord{
 let schema:unknown;try{schema=JSON.parse(text);}catch{throw new Error('Enter valid JSON. Check quotation marks, commas and brackets.');}
 if(!isRecord(schema)||!Object.keys(schema).length)throw new Error('Use a JSON object with at least one field instruction.');
 function fields(value:JsonRecord,path:string,depth:number){if(depth>15)throw new Error('The schema is too deeply nested. Use at most 15 levels.');for(const [name,def] of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(name)||!name.trim())throw new Error('Use a nonempty, safe field name.');if(!isRecord(def))throw new Error(`Each field needs an object definition: ${path}${name}.`);if(def.type!==undefined){if(!['string','number','integer','boolean','date','array','object','json'].includes(String(def.type)))throw new Error(`Unsupported type for ${path}${name}.`);if(def.properties!==undefined){if(!isRecord(def.properties))throw new Error('Object properties must be a JSON object.');fields(def.properties,`${path}${name}.`,depth+1);}if(def.items!==undefined){if(!isRecord(def.items))throw new Error('Array items must be an object definition.');fields({item:def.items},`${path}${name}.`,depth+1);}if(def.enum!==undefined&&!Array.isArray(def.enum))throw new Error('Allowed values must be an array.');}else fields(def,`${path}${name}.`,depth+1);}}
 fields(schema,'',0);return schema;
}
export function savePreset(name:string,text:string):Preset{const clean=name.trim();if(!clean)throw new Error('Enter a document type name.');const schema=validateSchema(text);if(getPresets().some(p=>p.name.toLowerCase()===clean.toLowerCase()))throw new Error('That document type already exists. Use a different name.');const preset={id:crypto.randomUUID(),name:clean,documentType:'other',schema};localStorage.setItem(key,JSON.stringify([...getPresets().filter(p=>!p.builtIn),preset]));return preset;}
export function savePresetRevision(preset:Preset,text:string):Preset{const next={...preset,builtIn:false,schema:validateSchema(text)};localStorage.setItem(key,JSON.stringify([...getPresets().filter(p=>!p.builtIn&&p.id!==preset.id),next]));return next;}
export function presetFor(name:string,category?:string){const presets=getPresets();return presets.find(p=>p.id===category)||presets.find(p=>name.toLowerCase().includes(p.name.toLowerCase())||p.id==='lab_report'&&/lab report/i.test(name));}
