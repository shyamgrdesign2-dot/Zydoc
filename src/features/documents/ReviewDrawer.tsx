import {createContext,useContext,useState,type ReactNode,type ComponentType} from 'react';
import {createPortal} from 'react-dom';
import {DrawerHeader as Header} from '@dhspl-tatvacare/tesseract-ui';
import {DrawerContent} from '../../components/ui';
import s from './Workspace.module.css';
const DrawerHeader=Header as ComponentType<{children:ReactNode}>;
const HeaderTarget=createContext<HTMLDivElement|null>(null);
export function ReviewDrawer({title,children,className}:{title:string;children:ReactNode;className?:string}){
 const [target,setTarget]=useState<HTMLDivElement|null>(null);
 return <DrawerContent aria-label={title} className={className} header={<DrawerHeader><div ref={setTarget} className={s.drawerHeaderSlot}><strong className={s.headerFallback}>{title}</strong></div></DrawerHeader>}><HeaderTarget.Provider value={target}>{children}</HeaderTarget.Provider></DrawerContent>;
}
export function ReviewHeader({children}:{children:ReactNode}){const target=useContext(HeaderTarget);return target?createPortal(children,target):children;}
