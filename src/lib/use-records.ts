import { seedDemo } from '../features/documents/demo';
import { useCallback, useEffect, useState } from 'react';
import { listRecords, listSavedDocuments, listSavedResults, RECORDS_CHANGED, type SubjectRecord, type SavedDocument, type SavedResult } from './records';
export function useRecords(){
 const [records,setRecords]=useState<SubjectRecord[]>([]);const [documents,setDocuments]=useState<SavedDocument[]>([]);const [results,setResults]=useState<SavedResult[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 const reload=useCallback(async()=>{try{await seedDemo();const [r,d,o]=await Promise.all([listRecords(),listSavedDocuments(),listSavedResults()]);setRecords(r.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)));setDocuments(d);setResults(o);setError('');}catch(e){setError(e instanceof Error?e.message:'Records could not be loaded.');}finally{setLoading(false);}},[]);
 useEffect(()=>{void reload();const handler=()=>void reload();window.addEventListener(RECORDS_CHANGED,handler);return()=>window.removeEventListener(RECORDS_CHANGED,handler);},[reload]);
 return {records,documents,results,loading,error,reload};
}
