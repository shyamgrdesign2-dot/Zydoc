import type { ReactNode } from 'react';
import s from './WorkspaceSurface.module.css';
export function WorkspaceSurface({children,className=''}:{children:ReactNode;className?:string}){
 return <section data-workspace-surface className={`${s.surface} ${className}`}>{children}</section>;
}
