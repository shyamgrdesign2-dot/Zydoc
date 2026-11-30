import { useEffect, useRef, useState, type ChangeEvent, type ComponentType, type CSSProperties, type PropsWithChildren } from 'react';
import { Link, useParams } from 'react-router-dom';
import * as Tesseract from '@dhspl-tatvacare/tesseract-ui';
import { ArrowLeft, ChevronRight, ChevronDown, Table2, ListChecks, FileText, Pencil, Trash2, Search, AlertTriangle, Check, Minus, Plus, ChevronLeft, Download, Eye, Info, MoreVertical, Sparkles, RotateCcw, X } from '../components/icons';
import { Button, Checkbox, Dropdown, Input } from '../components/ui';
import { useReview } from '../lib/store';
import { fieldLabel, sampleFile, samplePages } from '../lib/fixtures';
import { MOCK, type Value, type FileRecord, type PageInfo, type ReviewStatus } from '../lib/contracts';
import { downloadJson } from '../lib/api';
import s from './Document.module.css';
import shared from '../App.module.css';

// Tesseract 1.1.0 omits inferred component props from its declarations.
const asComponent = (component: unknown) => component as ComponentType<PropsWithChildren<Record<string, unknown>>>;
const Badge = asComponent(Tesseract.Badge);
const Tooltip = asComponent(Tesseract.Tooltip);
const SectionCard = asComponent(Tesseract.SectionCard);
const SegmentedControl = asComponent(Tesseract.SegmentedControl);
const FILTERS = ['All rows', 'To review', 'Needs a look', 'Verified', 'Removed'];
type EditDraft = { id: string; value: string };
const reviewed = (value: Value) => ['verified', 'edited'].includes(value.review.status);
const needsAttention = (value: Value) => value.confidence < .85 || Boolean(value.flags?.length);
const statusMatches = (value: Value, status: string) => status === 'All rows' || (status === 'To review' ? value.review.status === 'draft' : status === 'Needs a look' ? value.review.status === 'draft' && needsAttention(value) : status === 'Verified' ? reviewed(value) : value.review.status === 'removed');
const matches = (value: Value, search: string) => search.toLowerCase().split(/\s+/).filter(Boolean).every(word => `${value.field} ${value.value} ${value.asWritten} ${value.group}`.toLowerCase().includes(word));
function InfoTag({ children, note, ai = false }: { children: React.ReactNode; note: string; ai?: boolean }) {
  return <Tooltip content={note}><span className={s.infoTag} data-ai={ai} tabIndex={0}>{ai && <Sparkles size={13} />}<span>{children}</span><Info size={13} /></span></Tooltip>;
}
function ConfidenceTip({ value }: { value: Value }) {
  return <div className={s.confidenceTip}><h3>{value.confidence < .7 ? 'Low' : 'Medium'} confidence <span>{Math.round(value.confidence * 100)}%</span></h3><p>Read at {Math.round(value.confidence * 100)}% certainty. A clear reading needs 85% or more.</p><div><small>As written</small><p>{value.asWritten}</p></div><p>Compare it with the page, then verify, edit or remove it.</p></div>;
}
function ReviewRow({ value, active, selected, draft, onSelect, onOpen, onEdit, onDraft, onSave, onCancel, onVerify, onRemove, onRestore, onUndoEdit }: {
  value: Value; active: boolean; selected: boolean; draft: EditDraft | null;
  onSelect: () => void; onOpen: () => void; onEdit: () => void; onDraft: (value: string) => void;
  onSave: () => void; onCancel: () => void; onVerify: () => void; onRemove: () => void; onRestore: () => void; onUndoEdit: () => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (!active || !ref.current) return;
    const row = ref.current; const scroll = row.closest('[data-review-scroll]');
    if (scroll instanceof HTMLElement) {
      const r = row.getBoundingClientRect(); const p = scroll.getBoundingClientRect();
      if (r.bottom > p.bottom - 16) scroll.scrollTop += r.bottom - p.bottom + 32;
      else if (r.top < p.top + 16) scroll.scrollTop -= p.top - r.top + 32;
    }
  }, [active, draft]);
  const status = value.review.status;
  return <li ref={ref} className={s.row} data-active={active} data-selected={selected} data-removed={status === 'removed'} data-editing={Boolean(draft)} data-testid={`row-${value.id}`} tabIndex={draft ? -1 : 0} aria-current={active || undefined} onClick={onOpen} onKeyDown={event => { if (event.target === event.currentTarget && ['Enter', ' '].includes(event.key)) { event.preventDefault(); onOpen(); } }}>
    {draft ? <form className={s.editForm} onClick={event => event.stopPropagation()} onSubmit={event => { event.preventDefault(); onSave(); }}>
      <div className={s.editHeading}><h3>Correct {fieldLabel(value.field).toLowerCase()}</h3><small>{value.field}</small></div>
      <Input label={fieldLabel(value.field)} aria-label={`New ${fieldLabel(value.field)}`} value={draft.value} autoFocus onChange={(event: ChangeEvent<HTMLInputElement>) => onDraft(event.target.value)} />
      <div className={s.editFooter}><p><span>As written</span> {value.asWritten}</p><div><Button variant="ghost" theme="neutral" size="sm" type="button" onClick={onCancel}>Cancel</Button><Button size="sm" type="submit" disabled={!draft.value.trim()}>Save correction</Button></div></div>
    </form> : <>
      <div className={s.check} onClick={event => event.stopPropagation()}><Checkbox size="sm" checked={selected} onCheckedChange={onSelect} aria-label={`Select ${fieldLabel(value.field)}`} /></div>
      <div className={s.rowContent}>
        <div className={s.valueLine}><span className={s.field}>{fieldLabel(value.field)}:</span> <span className={s.value}>{value.value}</span>{value.cite.page>0&&<Button className={s.citation} variant="link" theme="neutral" size="sm" aria-label={`Source for ${fieldLabel(value.field)}`} onClick={onOpen}>[{value.cite.page}]</Button>}
          {value.also?.length ? <Tooltip content={`${value.also.length} additional source${value.also.length === 1 ? '' : 's'}.`}><span className={s.moreSources}>+{value.also.length}</span></Tooltip> : null}
          {status === 'draft' && value.confidence < .85 && <Tooltip content={<ConfidenceTip value={value} />}><span className={s.confidenceIcon} tabIndex={0} role="img" aria-label={`${value.confidence < .7 ? 'Low' : 'Medium'} confidence for ${fieldLabel(value.field)}`}><AlertTriangle size={15} /></span></Tooltip>}
        </div>
        {value.review.readAs !== undefined && <p className={s.readAs}><span>Read as</span> {value.review.readAs}<Button variant="link" theme="neutral" size="sm" onClick={onUndoEdit}>Undo edit</Button></p>}
        {active && <div className={s.details}><p><span>As written</span> {value.asWritten}</p>{value.review.by && <small>{status === 'edited' ? 'Corrected and verified' : status === 'verified' ? 'Verified' : status === 'removed' ? 'Removed' : 'Restored'} by {value.review.by}{value.review.at ? ` · ${new Date(value.review.at).toLocaleString('en-IN')}` : ''}</small>}</div>}
      </div>
      <div className={s.rowActions} onClick={event => event.stopPropagation()}>
        <span>{status === 'draft' ? <Button className={s.verify} variant="outline" theme="primary" size="sm" leftIcon={<Check size={14} />} onClick={onVerify}>Verify</Button> : <Badge variant="soft" color={status === 'removed' ? 'neutral' : 'success'} size="sm">{status === 'removed' ? 'Removed' : status === 'edited' ? 'Corrected' : 'Verified'}</Badge>}</span>
        <span>{status !== 'removed' && <Tooltip content="Correct this reading. Saving also verifies it."><Button variant="ghost" theme="neutral" size="sm" icon={<Pencil size={15} />} aria-label={`Edit ${fieldLabel(value.field)}`} onClick={onEdit} /></Tooltip>}</span>
        <span>{status === 'draft' ? <Tooltip content="Remove from the record. The original page stays unchanged."><Button variant="ghost" theme="neutral" size="sm" icon={<Trash2 size={15} />} aria-label={`Remove ${fieldLabel(value.field)}`} onClick={onRemove} /></Tooltip> : <Button variant="link" theme="neutral" size="sm" aria-label={`Restore ${fieldLabel(value.field)}`} onClick={onRestore}>Undo</Button>}</span>
      </div>
    </>}
  </li>;
}

export type ReviewModel={file:FileRecord;pages:PageInfo[];values:Value[];update:(ids:string[],status:ReviewStatus,value?:string)=>void;undo:(id:string)=>void;viewOnly?:boolean;leftContent?:React.ReactNode;hideReview?:boolean};
export function DocumentPage({review}:{review?:ReviewModel}={}) {
  const { id } = useParams(); const fallback = useReview();
  const {values,update,undo}=review||fallback;
  const file=review?.file||sampleFile,pages=review?.pages||samplePages;
  const [pageNumber,setPageNumber]=useState(1);
  const [tab, setTab] = useState(review?.viewOnly?'Structured record':'Review data'); const [kind, setKind] = useState('All'); const [status, setStatus] = useState('All rows');
  const [searches, setSearches] = useState<Record<string, string>>({}); const [active, setActive] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]); const [collapsed, setCollapsed] = useState<string[]>([]); const [draft, setDraft] = useState<EditDraft | null>(null);
  const [showOriginal, setShowOriginal] = useState(true); const [size, setSize] = useState(() => { try { return Number(localStorage.getItem('zydoc-review-text-size')) || 14; } catch { return 14; } });
  const [zoom, setZoom] = useState(100); const [loaded, setLoaded] = useState(false); const [failed, setFailed] = useState(false); const [notice, setNotice] = useState('');
  const [education, setEducation] = useState(true); const viewerRef = useRef<HTMLDivElement>(null); const dataRef = useRef<HTMLDivElement>(null);
  const search = searches[tab] || ''; const groups = Array.from(new Set(values.map(value => value.group))); const verified = values.filter(reviewed).length;
  const current = values.find(value => value.id === active); const page = pages.find(p=>p.page===pageNumber)||pages[0]; const box = current?.cite.region&&current.cite.page===page.page ? page.boxes[current.cite.region] : undefined;
  const visible = values.filter(value => value.id === draft?.id || ((kind === 'All' || value.group === kind) && statusMatches(value, status) && matches(value, search)));
  useEffect(() => {
    const viewport = viewerRef.current; const mark = viewport?.querySelector('[data-testid=citation-highlight]');
    if (viewport && mark) { const r = mark.getBoundingClientRect(); const p = viewport.getBoundingClientRect(); viewport.scrollTop += r.top - p.top - (viewport.clientHeight - r.height) / 2; }
  }, [active, loaded, zoom, showOriginal]);
  const open = (valueId: string) => { setActive(valueId); setPageNumber(values.find(v=>v.id===valueId)?.cite.page||1); setShowOriginal(true); };
  const setFilter = (which: 'kind' | 'status', value: string) => { if (which === 'kind') setKind(value); else setStatus(value); setSelected([]); };
  const next = () => {
    const start = values.findIndex(value => value.id === active); const target = [...values.slice(start + 1), ...values.slice(0, start + 1)].find(value => value.review.status === 'draft');
    if (target) { setTab('Review data'); setKind('All'); setStatus('To review'); setSearches(prev => ({ ...prev, 'Review data': '' })); setCollapsed(prev => prev.filter(group => group !== target.group)); open(target.id); }
  };
  const openEdit = (value: Value) => {
    if (draft && draft.id !== value.id && draft.value !== values.find(item => item.id === draft.id)?.value) { setNotice('Save or cancel the correction you have open first.'); open(draft.id); return; }
    setDraft({ id: value.id, value: value.value }); setNotice(''); open(value.id);
  };
  const verifyPicked = (ids: string[]) => {
    const clear = ids.filter(valueId => { const value = values.find(item => item.id === valueId)!; return value.review.status === 'draft' && !needsAttention(value); });
    const held = ids.filter(valueId => !clear.includes(valueId)); if (clear.length) update(clear, 'verified'); setSelected(prev => prev.filter(valueId => !clear.includes(valueId)));
    setNotice(`${clear.length} verified.${held.length ? ` ${held.length} ${held.length === 1 ? 'needs' : 'need'} a closer look and ${held.length === 1 ? 'stays' : 'stay'} selected. Check each against its page.` : ''}`);
  };
  const exportData = () => downloadJson({ schemaVersion: 'document-1', values }, `${file.name}-reviewed.json`);
  const changeTab = (value: string) => { setTab(value); setSelected([]); if (dataRef.current) dataRef.current.scrollTop = 0; };
  if (!review && (id !== sampleFile.id || !MOCK)) return <main className={shared.content}><h1>Document unavailable</h1><p>This file has no processed output in this workspace.</p><Button href="/review" variant="outline">Back to review</Button></main>;

  return <main className={s.page} data-embedded={Boolean(review)} style={{ '--review-size': `${size}px` } as CSSProperties}>
    {!review&&<div className={s.crumb}><Link to="/review"><ArrowLeft size={14} /> Review queue</Link><ChevronRight size={13} /><span>{file.name}</span><span className={s.example}>Example file</span></div>}
    <section className={s.workspace}>
      {!review&&<header className={s.header}><div className={s.identity}><span className={s.avatar}><FileText size={21} /></span><div><h1>{file.subject}</h1><p>{file.kind} <span>·</span> {file.processor}</p></div></div><InfoTag ai note="This data was read from a document and has not yet been checked. Compare each value with its source, then verify, correct or remove it.">AI draft</InfoTag><div className={s.headerRight}>
        <Tooltip content="Progress counts values verified or corrected. Removed values stay in review history and are excluded from the structured record."><span className={s.progress} tabIndex={0}><span className={s.track}><span style={{ width: `${verified / Math.max(1,values.length) * 100}%` }} /></span><span>{verified} of {values.length} verified</span></span></Tooltip>
        <div className={s.fontTools} role="group" aria-label="Text size">{[{ n: 13, label: 'Compact' }, { n: 14, label: 'Comfortable' }, { n: 16, label: 'Large' }].map(item => <Tooltip key={item.n} content={`${item.label} text`}><Button variant="ghost" theme="neutral" size="sm" style={{ fontSize: item.n }} aria-label={`${item.label} text`} aria-pressed={size === item.n} onClick={() => { setSize(item.n); try { localStorage.setItem('zydoc-review-text-size', String(item.n)); } catch { /* Session choice still applies. */ } }}>A</Button></Tooltip>)}</div>
        <div className={s.more}><Dropdown ariaLabel="More document actions" placeholder="" value={null} variant="seamless" chevron={false} leadingIcon={<MoreVertical size={19} />} options={[{ value: 'review', label: 'Show only rows to review' }, { value: 'original', label: showOriginal ? 'Hide original pages' : 'Show original pages' }, { value: 'download', label: 'Download data as JSON' }, { value: 'education', label: education ? 'Hide review guide' : 'Show review guide' }, { value: 'print', label: 'Print' }]} onChange={(action: string) => { if (action === 'review') { setTab('Review data'); setStatus('To review'); } if (action === 'original') setShowOriginal(v => !v); if (action === 'download') exportData(); if (action === 'print') window.print(); if (action === 'education') setEducation(value => !value); }} /></div>
      </div></header>}
      <div className={s.split} data-hidden={!showOriginal}>
        <div className={s.data}>{review?.leftContent}<div className={s.reviewBody} hidden={review?.hideReview}><section className={s.flowCard}><button className={s.cardHeading} aria-expanded={tab==='Documents'} onClick={()=>changeTab(tab==='Documents'?'':'Documents')}><FileText variant="bulk" size={20}/> Document <ChevronDown className={s.accordionChevron} size={18}/></button>            {tab === 'Documents' && <div className={s.documents}><p>Browse the original documents in this file.</p>{`${file.name} ${file.subject}`.toLowerCase().includes(search.toLowerCase()) ? <article className={s.documentCard}><FileText size={22} /><div><h2>{file.kind}</h2><p>{file.name}</p><span className={s.docMeta}>{file.kind} <span>·</span> {pages.length} pages</span></div><Button variant="ghost" theme="neutral" size="sm" icon={<Eye size={17} />} aria-label="View original document" onClick={() => { setShowOriginal(true); setActive(null); }} /></article> : <div className={s.empty}>No matching documents.</div>}</div>}</section><section className={s.flowCard}><button className={s.cardHeading} aria-expanded={tab==='Structured record'} onClick={()=>changeTab(tab==='Structured record'?'':'Structured record')}><Table2 variant="bulk" size={20}/> Structured record <ChevronDown className={s.accordionChevron} size={18}/></button>            {tab === 'Structured record' && <div className={s.record}><div className={s.recordHeading}><p>The stored fields, grouped by your schema. Removed values are left out.</p><Button variant="outline" theme="neutral" size="sm" leftIcon={<Download size={14} />} onClick={exportData}>JSON</Button></div>{groups.map(group => { const rows = values.filter(value => value.group === group && value.review.status !== 'removed' && matches(value, search)); return rows.length > 0 && <section className={s.recordSection} key={group}><h2>{group}</h2><dl>{rows.map(value => <div key={value.id}><dt>{fieldLabel(value.field)}</dt><dd>{value.value}{value.cite.page>0&&<Button className={s.citation} variant="link" theme="neutral" size="sm" aria-label={`Record source for ${fieldLabel(value.field)}`} onClick={() => open(value.id)}>[{value.cite.page}]</Button>}{reviewed(value) && <Check size={13} className={s.verifiedIcon} />}</dd></div>)}</dl></section>; })}</div>}
</section><section className={s.flowCard}><button className={s.cardHeading} aria-expanded={tab==='Review data'} onClick={()=>changeTab(tab==='Review data'?'':'Review data')}><ListChecks variant="bulk" size={20}/> Review data <ChevronDown className={s.accordionChevron} size={18}/></button><div className={s.reviewSection} hidden={tab!=='Review data'}>{review&&<div className={s.reviewToolbar}><span>{verified} of {values.length} verified</span><div role="group" aria-label="Review text size">{[13,14,16].map(n=><Button key={n} size="sm" variant="ghost" aria-label={`Text size ${n}`} aria-pressed={size===n} onClick={()=>setSize(n)}>A</Button>)}</div></div>}
          <div className={s.filter}>{tab === 'Review data' && <div className={s.kinds}><SegmentedControl size="md" radius={5} value={kind} onValueChange={(value: string) => setFilter('kind', value)} options={['All', ...groups].map(group => ({ value: group, label: <span className={s.kindLabel}>{group}<span>({values.filter(value => (group === 'All' || value.group === group) && statusMatches(value, status)).length})</span></span> }))} aria-label="Kinds of review data" /></div>}
            <div className={s.filterRow}><Input size="sm" fullWidth clearable aria-label={`Search ${tab}`} placeholder={tab === 'Review data' ? 'Search a value or words on the page' : `Search ${tab.toLowerCase()}`} leftIcon={<Search size={15} />} value={search} onChange={(event: ChangeEvent<HTMLInputElement>) => { setSearches(prev => ({ ...prev, [tab]: event.target.value })); setSelected([]); }} onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Escape' && search) { event.stopPropagation(); setSearches(prev => ({ ...prev, [tab]: '' })); } }} />{tab === 'Review data' && <div className={s.statusFilter}><Dropdown size="sm" ariaLabel="Review status" value={status} onChange={(value: string) => setFilter('status', value)} options={FILTERS.map(filter => ({ value: filter, label: `${filter} (${values.filter(value => (kind === 'All' || value.group === kind) && statusMatches(value, filter)).length})` }))} /></div>}</div>
          </div>
          <div className={s.dataScroll} ref={dataRef} data-review-scroll>
            {education && tab === 'Review data' && <div className={s.guide}><Info size={16} /><p><span>Review against the original.</span> Select a row or its page number to see the source. Verify a correct reading, edit a correction, or remove a value that does not belong.</p><Button variant="ghost" theme="neutral" size="sm" icon={<X size={14} />} aria-label="Dismiss review guide" onClick={() => setEducation(false)} /></div>}
            {notice && <div className={s.notice} role="status">{notice}<Button variant="ghost" theme="neutral" size="sm" icon={<X size={14} />} aria-label="Dismiss review notice" onClick={() => setNotice('')} /></div>}
            {tab === 'Review data' && <div className={s.sections}>{groups.map(group => {
              const rows = visible.filter(value => value.group === group); if (!rows.length) return null;
              const all = values.filter(value => value.group === group); const done = all.filter(reviewed).length; const removed = all.filter(value => value.review.status === 'removed').length;
              const picked = rows.filter(value => selected.includes(value.id)).map(value => value.id); const pending = rows.filter(value => picked.includes(value.id) && value.review.status === 'draft').map(value => value.id);
              return <SectionCard key={group} className={s.section} bordered={false} padding="12px" radius={10} iconBg="none" icon={<Checkbox size="sm" checked={picked.length === 0 ? false : picked.length === rows.length ? true : 'indeterminate'} aria-label={`Select all ${group.toLowerCase()}`} onCheckedChange={(checked: boolean) => setSelected(prev => checked ? [...new Set([...prev, ...rows.map(value => value.id)])] : prev.filter(valueId => !rows.some(value => value.id === valueId)))} />} title={<span className={s.sectionTitle}>{group}<Badge variant="soft" color={done + removed === all.length ? 'success' : 'warning'} size="sm">{done + removed === all.length ? 'Verified' : done ? `${done} of ${all.length} verified` : 'Not verified'}</Badge></span>} subtitle={removed ? `${removed} removed` : undefined} collapsible collapsed={collapsed.includes(group)} onCollapsedChange={(closed: boolean) => setCollapsed(prev => closed ? [...prev, group] : prev.filter(item => item !== group))} headerActions={picked.length ? <div className={s.selectedActions}><span>{picked.length} selected</span><Button variant="link" theme="neutral" size="sm" onClick={() => setSelected(prev => prev.filter(valueId => !picked.includes(valueId)))}>Clear selection</Button>{pending.length > 0 && <Button size="sm" onClick={() => verifyPicked(pending)}>Verify {pending.length}</Button>}</div> : null}>
                <ul className={s.rows} aria-label={group}>{rows.map(value => <ReviewRow key={value.id} value={value} active={active === value.id} selected={selected.includes(value.id)} draft={draft?.id === value.id ? draft : null} onSelect={() => setSelected(prev => prev.includes(value.id) ? prev.filter(valueId => valueId !== value.id) : [...prev, value.id])} onOpen={() => open(value.id)} onEdit={() => openEdit(value)} onDraft={text => setDraft({ id: value.id, value: text })} onCancel={() => setDraft(null)} onSave={() => { if (!draft?.value.trim()) return; update([value.id], 'edited', draft.value.trim()); setDraft(null); setNotice(`Corrected and verified: ${fieldLabel(value.field)}.`); }} onVerify={() => { update([value.id], 'verified'); setNotice(`Verified: ${fieldLabel(value.field)}.`); }} onRemove={() => { update([value.id], 'removed'); setNotice(`Removed: ${fieldLabel(value.field)}. You can restore it under Removed.`); }} onRestore={() => { update([value.id], 'draft'); setNotice(`${fieldLabel(value.field)} is back under To review.`); }} onUndoEdit={() => { undo(value.id); setNotice('The original reading is back under To review.'); }} />)}</ul>
              </SectionCard>;
            })}{visible.length === 0 && <div className={s.empty}><Check size={24} /><h3>{search ? 'No matching values' : status === 'To review' ? 'Everything here is reviewed' : 'No values in this view'}</h3><p>{search ? 'Try another word, kind or review status.' : 'Change the filters to see other values.'}</p><Button variant="outline" theme="neutral" onClick={() => { setKind('All'); setStatus('All rows'); setSearches(prev => ({ ...prev, [tab]: '' })); }}>Show everything</Button></div>}</div>}

          </div>
        </div></section></div></div>
        {showOriginal && <aside className={s.viewer} aria-label="Original file"><header className={s.viewerHead}><h2>Original file</h2><InfoTag note="Page references stay linked to the original source. Select a value to jump to its page and highlighted region.">{pages.length} pages, 1 document</InfoTag></header>
          <div className={s.index}><Dropdown size="sm" value={String(pageNumber)} options={pages.map(p=>({value:String(p.page),label:`${file.kind} · page ${p.page}`}))} onChange={(value:string)=>{setPageNumber(Number(value));setActive(null);}} ariaLabel="Document index" /></div>
          <div className={s.imageViewport} ref={viewerRef} tabIndex={0} role="region" aria-label="Original document pages">
            {!loaded && !failed && <div className={s.viewerStatus} role="status">Loading original page…</div>}
            {failed && <div className={s.viewerStatus} role="alert"><AlertTriangle size={22} /><p>The source image could not be loaded.</p><Button variant="outline" theme="neutral" size="sm" onClick={() => { setFailed(false); setLoaded(false); }}>Try again</Button></div>}
            {!failed && <div className={s.sheet} style={{ display: loaded ? 'block' : 'none' }}><div className={s.pageLabel}>Page {pageNumber}{current ? box ? ' · cited words marked' : ' · cited on this page' : ''}</div><div className={s.paper} data-page-cited={Boolean(current && !box)} style={{ width: `${zoom}%` }}><img src={page.image} alt={`${file.subject}, page ${pageNumber}`} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />{loaded && box && <div key={active} className={s.highlight} data-testid="citation-highlight" aria-label={`Highlighted source for ${current ? fieldLabel(current.field) : 'value'}`} style={{ left: `${box[0] * 100}%`, top: `${box[1] * 100}%`, width: `${box[2] * 100}%`, height: `${box[3] * 100}%` }} />}</div></div>}
          </div>
          <div className={s.dock}><Button variant="ghost" theme="neutral" size="sm" icon={<ChevronLeft size={14} />} aria-label="Previous page" disabled={pageNumber===1} onClick={()=>{setPageNumber(p=>p-1);setActive(null);}}/><span>{pageNumber} / {pages.length}</span><Button variant="ghost" theme="neutral" size="sm" icon={<ChevronRight size={14} />} aria-label="Next page" disabled={pageNumber===pages.length} onClick={()=>{setPageNumber(p=>p+1);setActive(null);}}/><span className={s.divider} /><Button variant="ghost" theme="neutral" size="sm" icon={<Minus size={14} />} aria-label="Zoom out" disabled={zoom <= 70} onClick={() => setZoom(value => value - 10)} /><span>{zoom}%</span><Button variant="ghost" theme="neutral" size="sm" icon={<Plus size={14} />} aria-label="Zoom in" disabled={zoom >= 180} onClick={() => setZoom(value => value + 10)} /><span className={s.divider} />{!review?.hideReview&&<Button variant="outline" theme="neutral" size="sm" onClick={next} disabled={!values.some(value => value.review.status === 'draft')}>Next to review</Button>}</div>
        </aside>}
      </div>
    </section>
    <div className={s.footer}><RotateCcw size={12} /> Synthetic example. Review changes are kept in this browser.</div>
  </main>;
}
