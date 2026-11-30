import { test, expect, type Page } from '@playwright/test';
const base='https://chat.example.test';
async function connect(page:Page){await page.goto('/parse');await page.getByRole('button',{name:'Connect service',exact:true}).click();await page.getByLabel('Parsing service URL',{exact:true}).fill(base);await page.getByRole('button',{name:'Bearer token',exact:true}).click();await page.getByLabel('Parsing bearer token',{exact:true}).fill('synthetic-chat-token');await page.getByRole('button',{name:'Connect workspace',exact:true}).click();await expect(page.getByRole('button',{name:'Sign out',exact:true})).toBeVisible();await page.getByRole('button',{name:'Chat',exact:true}).click();}
test('workspace chat uses the source contract, polls and opens returned evidence',async({page})=>{
 let sent:unknown;let completed=false;let pollCount=0;
 const entry={id:'log-1',sequence:1,status:'completed',req:{question:'What do the documents say?'},res:{answer:'The source reports 42. [evidence:e1]',blocks:[{kind:'chart',title:'Reported values',chart_type:'bar',categories:['Report'],series:[{label:'Value',values:[42]}],unit:'count',x_label:'Source',evidence_id:'e1'}],evidence:[{id:'e1',tool:'search_text',result:{source_id:'indexed-report',rows:[{text:'42'}]}}]},created_at:'2026-11-23T10:00:00Z'};
 await page.route(`${base}/**`,async route=>{
  expect(route.request().headers().authorization).toBe('Bearer synthetic-chat-token');
  const path=new URL(route.request().url()).pathname;let body:unknown=[];
  if(path==='/chat/sessions')body=route.request().method()==='POST'?{id:'s1',title:'Document question'}:[{id:'s1',title:'Document question'}];
  if(path==='/chat/suggestions')body={questions:['What do the documents say?'],data_revision:1};
  if(path==='/chat/sessions/s1')body={session:{id:'s1',title:'Document question'},messages:completed?[entry]:[]};
  if(path==='/chat/sessions/s1/messages'){sent=route.request().postDataJSON();body={log_id:'log-1',status:'processing'};}
  if(path==='/chat/logs/log-1'){pollCount++;completed=pollCount>1;body=completed?entry:{...entry,status:'processing',res:{}};}
  await route.fulfill({json:body});
 });
 await connect(page);await page.getByRole('button',{name:'What do the documents say?',exact:true}).click();await expect(page.getByText('The source reports 42.',{exact:false})).toBeVisible();await page.getByRole('button',{name:'Table',exact:true}).click();await expect(page.getByRole('table')).toContainText('42');expect(sent).toEqual({question:'What do the documents say?'});expect(pollCount).toBeGreaterThan(1);await page.getByRole('button',{name:'Open source 1',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await expect(page.locator('pre')).toContainText('indexed-report');
});
test('chat rejects failed sends without losing the question or claiming document scoping',async({page})=>{
 await page.route(`${base}/**`,async route=>{const path=new URL(route.request().url()).pathname;if(path.endsWith('/messages')){await route.fulfill({status:403,json:{detail:'Rejected'}});return;}const body=path==='/chat/sessions'?(route.request().method()==='POST'?{id:'s2',title:'New chat'}:[]):path==='/chat/suggestions'?{questions:[],data_revision:1}:path==='/chat/sessions/s2'?{session:{id:'s2',title:'New chat'},messages:[]}:[];await route.fulfill({json:body});});
 await connect(page);await page.getByLabel('Your question',{exact:true}).fill('Keep this question');await page.getByRole('button',{name:'Send question'}).click();await expect(page.getByRole('alert')).toContainText('rejected');await expect(page.getByLabel('Your question',{exact:true})).toHaveValue('Keep this question');await page.getByText('Which documents?',{exact:true}).click();await expect(page.getByText('The current service does not support restricting a chat to selected documents.',{exact:false})).toBeVisible();
});
