import { DEMO } from '../features/documents/mode';
/** Local records keep bytes in IndexedDB, never localStorage or remote logging. */
export type RecordKind = 'patient' | 'other';
export type SubjectRecord = { id: string; name: string; identifier: string; kind: RecordKind; notes: string; createdAt: string; updatedAt: string };
export type SavedDocument = { id: string; recordId: string; name: string; type: string; size: number; blob: Blob; createdAt: string; category: string };
export type SavedResult = { id: string; recordId: string; documentId: string; kind: 'digitize' | 'extract' | 'parse'; data: unknown; createdAt: string };
export const RECORDS_CHANGED = 'zydoc-records-changed';
let connection: Promise<IDBDatabase> | undefined;
function db(): Promise<IDBDatabase> {
 if (!connection) connection = new Promise((resolve,reject)=>{
  const request=indexedDB.open(DEMO ? 'zydoc-demo-records-v1' : 'zydoc-records-v1',1);
  request.onupgradeneeded=()=>{const store=request.result;store.createObjectStore('records',{keyPath:'id'});store.createObjectStore('documents',{keyPath:'id'});store.createObjectStore('results',{keyPath:'id'});};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>{connection=undefined;reject(new Error('Local storage could not be opened. Check browser storage permissions.'));};
 });
 return connection;
}
async function readAll<T>(store:string):Promise<T[]>{const database=await db();return new Promise((resolve,reject)=>{const request=database.transaction(store,'readonly').objectStore(store).getAll();request.onsuccess=()=>resolve(request.result as T[]);request.onerror=()=>reject(new Error('Saved records could not be read.'));});}
export const listRecords=()=>readAll<SubjectRecord>('records');
export const listSavedDocuments=()=>readAll<SavedDocument>('documents');
export const listSavedResults=()=>readAll<SavedResult>('results');
async function write(stores:string[],work:(tx:IDBTransaction)=>void){const database=await db();return new Promise<void>((resolve,reject)=>{const tx=database.transaction(stores,'readwrite');tx.oncomplete=()=>{window.dispatchEvent(new Event(RECORDS_CHANGED));resolve();};tx.onerror=()=>reject(new Error('Changes could not be saved. Your browser may be out of storage.'));tx.onabort=()=>reject(new Error('The save was interrupted. Try again.'));work(tx);});}
export async function saveRecord(record:Omit<SubjectRecord,'id'|'createdAt'|'updatedAt'>,id?:string){const previous=id?(await listRecords()).find(r=>r.id===id):undefined;const now=new Date().toISOString();const value:SubjectRecord={...record,id:id||crypto.randomUUID(),createdAt:previous?.createdAt||now,updatedAt:now};await write(['records'],tx=>tx.objectStore('records').put(value));return value;}
export async function addDocuments(record:SubjectRecord,files:File[]){if(files.some(f=>f.size>50*1024*1024))throw new Error('Each file must be 50 MB or smaller for local storage.');const now=new Date().toISOString();const documents:SavedDocument[]=files.map(f=>({id:crypto.randomUUID(),recordId:record.id,name:f.name,type:f.type,size:f.size,blob:f,createdAt:now,category:'Uncategorised'}));await write(['documents','records'],tx=>{documents.forEach(d=>tx.objectStore('documents').put(d));tx.objectStore('records').put({...record,updatedAt:now});});}
export async function removeDocument(id:string){const results=await listSavedResults();await write(['documents','results'],tx=>{tx.objectStore('documents').delete(id);results.filter(r=>r.documentId===id).forEach(r=>tx.objectStore('results').delete(r.id));});}
export async function removeRecord(id:string){const [docs,results]=await Promise.all([listSavedDocuments(),listSavedResults()]);await write(['records','documents','results'],tx=>{tx.objectStore('records').delete(id);docs.filter(d=>d.recordId===id).forEach(d=>tx.objectStore('documents').delete(d.id));results.filter(r=>r.recordId===id).forEach(r=>tx.objectStore('results').delete(r.id));});}
export async function saveAnalysis(recordId:string,documentId:string,kind:SavedResult['kind'],data:unknown){const documents=await listSavedDocuments();if(!documents.some(d=>d.id===documentId&&d.recordId===recordId))throw new Error('The original document is no longer saved in this record.');const result:SavedResult={id:crypto.randomUUID(),recordId,documentId,kind,data,createdAt:new Date().toISOString()};await write(['results'],tx=>tx.objectStore('results').put(result));}
export const fileFromDocument=(doc:SavedDocument)=>new File([doc.blob],doc.name,{type:doc.type});
export function downloadDocument(doc:SavedDocument){const url=URL.createObjectURL(doc.blob);const link=document.createElement('a');link.href=url;link.download=doc.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

// Empty recordId means a library document awaiting optional subject attachment.
export async function addLibraryDocuments(files: File[]) {
 if(files.some(file=>file.size>50*1024*1024)) throw new Error('Each file must be 50 MB or smaller.');
 const documents:SavedDocument[]=files.map(file=>({id:crypto.randomUUID(),recordId:'',name:file.name,type:file.type,size:file.size,blob:file,createdAt:new Date().toISOString(),category:'Uncategorised'}));
 await write(['documents'],tx=>documents.forEach(document=>tx.objectStore('documents').put(document)));
 return documents;
}
export async function attachDocument(documentId:string, recordId:string) {
 const database=await db();
 await new Promise<void>((resolve,reject)=>{
  const tx=database.transaction(['records','documents','results'],'readwrite');
  tx.oncomplete=()=>{window.dispatchEvent(new Event(RECORDS_CHANGED));resolve();};
  tx.onabort=()=>reject(new Error('Attachment could not be saved. Refresh and try again.'));
  tx.onerror=()=>reject(new Error('Attachment could not be saved.'));
  const recordRequest=tx.objectStore('records').get(recordId);
  recordRequest.onsuccess=()=>{
   const record=recordRequest.result as SubjectRecord|undefined;
   const request=tx.objectStore('documents').get(documentId);
   request.onsuccess=()=>{
    const document=request.result as SavedDocument|undefined;
    if(!record||!document||document.recordId){tx.abort();return;}
    tx.objectStore('documents').put({...document,recordId});
    tx.objectStore('records').put({...record,updatedAt:new Date().toISOString()});
    const results=tx.objectStore('results').openCursor();
    results.onsuccess=()=>{const cursor=results.result;if(cursor){if(cursor.value.documentId===documentId)cursor.update({...cursor.value,recordId});cursor.continue();}};
   };
  };
 });
}
export async function setDocumentType(documentId:string,presetId:string){const docs=await listSavedDocuments();const document=docs.find(d=>d.id===documentId);if(!document)throw new Error('This document is no longer available.');await write(['documents'],tx=>tx.objectStore('documents').put({...document,category:presetId}));}
