import type {SavedDocument} from '../lib/records';
import {FileText} from './icons';
import s from '../pages/Chat.module.css';
export function documentTitle(document:SavedDocument){return document.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim()||document.name;}
export function documentMeta(document:SavedDocument){const extension=document.name.split('.').pop()?.toUpperCase()||'Document';return `${extension} · ${document.size<1024?'1':Math.ceil(document.size/1024)} KB`;}
export function ChatDocumentItem({document,selected=false,onSelect}:{document:SavedDocument;selected?:boolean;onSelect:()=>void}){return <button type="button" className={s.documentItem} aria-label={document.name} aria-current={selected?'true':undefined} onClick={onSelect}><span className={s.fileIcon}><FileText variant="bulk" size={21}/></span><span><strong>{documentTitle(document)}</strong><small>{documentMeta(document)}</small></span></button>;}
