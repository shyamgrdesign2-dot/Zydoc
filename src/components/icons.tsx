import type { CSSProperties } from 'react';
import { TPIcon } from '@dhspl-tatvacare/tesseract-ui';
type IconProps = { size?: number; className?: string; style?: CSSProperties; color?: string; variant?: 'linear' | 'bulk'; 'aria-hidden'?: boolean; strokeWidth?: number };
const icon = (name:string) => function Icon({size=18,variant='linear',strokeWidth,...props}:IconProps) {
 void strokeWidth;
 return <TPIcon name={name} size={size} variant={variant} {...props}/>;
};
export const FolderOpen=icon('folder-open'),FileText=icon('document-text'),FileScan=icon('scan'),Braces=icon('code'),CheckCheck=icon('task-square'),BookOpen=icon('book'),Info=icon('info-circle'),CircleHelp=icon('info-circle'),HelpCircle=icon('info-circle'),Menu=icon('menu'),Moon=icon('moon'),Sun=icon('sun'),PanelLeftClose=icon('sidebar-left'),PanelLeftOpen=icon('sidebar-left'),Settings=icon('setting-2'),HardDrive=icon('driver'),ArrowLeft=icon('arrow-left'),ArrowRight=icon('arrow-right'),ArrowUpRight=icon('export'),ChevronDown=icon('chevron-down'),ChevronRight=icon('chevron-right'),ChevronLeft=icon('chevron-left'),Upload=icon('document-upload'),UploadCloud=icon('cloud-add'),Download=icon('document-download'),RefreshCw=icon('refresh'),LogOut=icon('logout'),Table2=icon('table'),ListChecks=icon('task-square'),KeyRound=icon('key'),Plus=icon('add'),Search=icon('search-normal'),Trash2=icon('trash'),UserRound=icon('user'),X=icon('close-circle'),Pencil=icon('edit'),AlertTriangle=icon('danger'),Check=icon('tick-circle'),Minus=icon('minus'),Eye=icon('eye'),Sparkles=icon('magic-star'),RotateCcw=icon('rotate-left'),Copy=icon('copy');

// The supplied SVG is white; a mask preserves its exact paths in both themes.
export function MoreVertical({size=18}:IconProps){return <span aria-hidden="true" style={{display:"inline-block",flexShrink:0,width:size,height:size,background:"currentColor",mask:"url(/tp-icons/straight/bold/settings/3-dots-more.svg) center / contain no-repeat",WebkitMask:"url(/tp-icons/straight/bold/settings/3-dots-more.svg) center / contain no-repeat"}}/>;}
export function AiChat({size=18}:IconProps){return <span aria-hidden="true" style={{display:'inline-block',flexShrink:0,width:size,height:size,background:'currentColor',mask:'url(/tp-icons/rounded/bulk/ai/ai-chatting.svg) center / contain no-repeat',WebkitMask:'url(/tp-icons/rounded/bulk/ai/ai-chatting.svg) center / contain no-repeat'}}/>;}

export const Home=icon("home-2");
