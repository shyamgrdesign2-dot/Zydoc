import type { ReactNode } from 'react';
import { HeroBanner, Tooltip } from '@dhspl-tatvacare/tesseract-ui';
import type { ComponentType } from 'react';
import { Button } from './ui';
import { Info } from './icons';
import s from './SectionHeader.module.css';
const Banner=HeroBanner as ComponentType<Record<string,unknown>>;
const Tip=Tooltip as ComponentType<Record<string,unknown>>;
type Props={title:string;description?:ReactNode;onHelp?:()=>void;helpLabel?:string;helpExpanded?:boolean;children?:ReactNode;icon?:ReactNode};
export function SectionHeader({title,description,onHelp,helpLabel=`About ${title.toLowerCase()}`,helpExpanded,children,icon}:Props){
 return <header className={s.header} data-section-header>
  <Banner title="" size="sm" tone="blue" rays={false} pattern={false} bottomRadius={12} aria-hidden="true" className={s.surface} style={{position:'absolute',inset:0,height:'100%',borderRadius:'0 0 12px 12px',pointerEvents:'none'}}/>
  <div className={s.content}><div className={s.identity}>{icon&&<span className={s.icon}>{icon}</span>}<div className={s.copy}><div className={s.titleRow}><h1>{title}</h1>{onHelp&&<Tip content={helpLabel} side="bottom"><Button className={s.help} variant="ghost" theme="neutral" icon={<Info size={18}/>} aria-label={helpLabel} aria-expanded={helpExpanded} onClick={onHelp}/></Tip>}</div>{description&&<div className={s.description}>{description}</div>}</div></div>{children&&<div className={s.actions}>{children}</div>}</div>
 </header>;
}
