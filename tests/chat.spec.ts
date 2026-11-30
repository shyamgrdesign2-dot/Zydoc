import { test, expect } from '@playwright/test';
test('chat opens its own page and requires a document',async({page})=>{
 await page.goto('/documents');await page.getByRole('button',{name:'Chat',exact:true}).click();await expect(page).toHaveURL(/\/chat$/);await expect(page.getByRole('heading',{name:'Select a document to start a chat'})).toBeVisible();await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.getByLabel('Your question',{exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Parse',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Extract',exact:true})).toHaveCount(0);
});
test('deleted document links do not fall back to workspace-wide chat',async({page})=>{
 const requests:string[]=[];page.on('request',request=>{if(request.url().includes('/chat/sessions'))requests.push(request.url());});await page.goto('/chat?document=deleted-document');await expect(page.getByText('That document is no longer in this library. Select another document.')).toBeVisible();await expect(page.getByRole('button',{name:'Send question'})).toHaveCount(0);expect(requests).toEqual([]);
});
