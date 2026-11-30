import { useState } from 'react';
import { Button, Dropdown } from './ui';
import { Braces, FileText, MoreVertical } from './icons';
import s from './DocumentActions.module.css';
export function AnalyzeButton({name,onAnalyze}:{name:string;onAnalyze:(tool:'parse'|'extract')=>void}){
 const [open,setOpen]=useState(false);
 return <div className={s.analyze} role="group" aria-label={`Analyze ${name}`}><Button size="sm" variant="solid" open={open} onOpenChange={setOpen} onClick={()=>setOpen(true)} menu={[{id:'extract',label:'Extract fields',icon:<Braces size={16}/>,onClick:()=>onAnalyze('extract')},{id:'parse',label:'Parse content',icon:<FileText size={16}/>,onClick:()=>onAnalyze('parse')}]}>Analyze</Button></div>;
}
export function MoreActions({label,actions}:{label:string;actions:{id:string;label:string;onClick:()=>void}[]}){
 return <div className={s.more}><Dropdown ariaLabel={label} placeholder="" value={null} size="sm" variant="seamless" chevron={false} leadingIcon={<MoreVertical size={18}/>} options={actions.map(action=>({value:action.id,label:action.label}))} onChange={(id:string)=>actions.find(action=>action.id===id)?.onClick()}/></div>;
}
