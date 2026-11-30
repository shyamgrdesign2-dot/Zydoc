import { ramp } from '@dhspl-tatvacare/tesseract-ui';
export const roles = {
 light: {canvas:'#F6F3EC',surface:'#FFFDFA',raised:'#FFFFFF',text:'#39312D',muted:'#514740',meta:'#776B63',border:'#C8BBB0',subtle:'#E9E1D8',primary:'#DF8254',accent:'#AC5833',action:'#B45F38',actionLabel:'#FFFFFF',success:'#236843',warning:'#79500B',error:'#B12D22',wash:'#FBEEE5'},
 dark: {canvas:'#000000',surface:'#0B0E12',raised:'#15191F',text:'#F7EFE8',muted:'#BEB8B3',meta:'#BEB8B3',border:'#42474F',subtle:'#30343B',primary:'#DF8254',accent:'#DF8254',action:'#FFFFFF',actionLabel:'#06090F',success:'#7AC99C',warning:'#E9BF73',error:'#FFAAA2',wash:'#302018'},
};
export type Appearance = keyof typeof roles;
export function themeFor(mode: Appearance) {
 const r = roles[mode];
 return {foundation: {colors: {blue:ramp(r.primary), violet:ramp(r.primary), success:ramp(r.success),warning:ramp(r.warning),error:ramp(r.error),slate:{0:r.raised,50:r.surface,100:r.canvas,200:r.subtle,300:r.border,400:r.meta,500:r.meta,600:r.muted,700:r.text,800:r.text,900:r.text}}},components:{button:{radius:'6px'},input:{radius:'8px'},dropdown:{radius:'8px'},badge:{radius:'4px'},card:{radius:'16px'}}};
}
export function varsFor(mode: Appearance) {
 const r = roles[mode];
 return {...(mode==='dark'?{'--tesseract-blue-600':r.accent,'--tesseract-blue-700':r.accent,'--tesseract-violet-600':r.accent,'--tesseract-blue-50':r.wash}:{}),...Object.fromEntries(Object.entries(r).map(([k,v])=>[`--zy-${k}`,v])), '--tesseract-bg-page':r.canvas,'--tesseract-bg-surface':r.surface,'--tesseract-bg-surface-hover':r.raised,'--tesseract-fg-heading':r.text,'--tesseract-fg-primary':r.text,'--tesseract-fg-secondary':r.muted,'--tesseract-fg-tertiary':r.meta,'--tesseract-border-soft':r.subtle,'--tesseract-border-neutral':r.border,'--tesseract-border-strong':r.border,'--tesseract-font-heading':'Mont, system-ui, sans-serif','--tesseract-font-body':'Mont, system-ui, sans-serif','--tesseract-focus-primary':'0 0 0 3px rgba(223,130,84,.18)','--tesseract-shadow-md':'0 10px 32px rgba(57,49,45,.07)','--tesseract-shadow-xl':'0 24px 72px rgba(57,49,45,.16)'};
}
