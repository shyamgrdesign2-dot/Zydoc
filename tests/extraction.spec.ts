import { test, expect } from '@playwright/test';

test('extractor keeps source templates and sends the existing service contract', async ({page})=>{
  let payload:Record<string,unknown>|undefined;
  await page.route('**/api/upload',async route=>{
    expect(route.request().method()).toBe('POST');
    expect(route.request().postData()).toContain('file');
    await route.fulfill({json:{success:true,url:'https://example.invalid/uploaded-document.png'}});
  });
  await page.route('**/api/extract',async route=>{
    payload=route.request().postDataJSON();
    expect(route.request().headers().authorization).toBe('Bearer test-key-not-a-secret');
    await route.fulfill({json:{success:true,data:{documents:[{data:{patient_info:{patient_name:'Synthetic test person'},medical_info:{medicines:[{medicine_name:'Synthetic item',medicine_dosage:'Example only'}]}}}]}}});
  });
  await page.goto('/extract');
  await expect(page.getByRole('heading',{name:'Structured extraction'})).toBeVisible();
  await page.getByRole('button',{name:'Connect API key'}).click();
  await page.getByRole('textbox',{name:'Extraction API key',exact:true}).fill('test-key-not-a-secret');
  await page.locator('input[type=file][accept=".pdf,.jpg,.jpeg,.png"]').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64')});
  await page.getByRole('button',{name:'Run extraction',exact:true}).click();
  await expect(page.getByText('Synthetic test person',{exact:true})).toBeVisible();
  expect(payload?.document_type).toBe('prescription');
  expect(payload?.options).toEqual({confidence_threshold:0.7});
  expect(payload?.files).toEqual([{url:'https://example.invalid/uploaded-document.png'}]);
  const fields=payload?.fields as Record<string,unknown>;
  expect(JSON.stringify(fields)).toContain('medicine_name');
  expect(JSON.stringify(fields)).toContain('"items"');
  const stored=await page.evaluate(()=>JSON.stringify({...localStorage}));
  expect(stored).not.toContain('test-key-not-a-secret');
  await page.getByRole('tab',{name:'JSON',exact:true}).last().click();
  await expect(page.locator('pre')).toContainText('Synthetic test person');
  await page.screenshot({path:'test-results/extraction-workspace.png',fullPage:true});
});

test('invalid schema blocks extraction',async({page})=>{
  await page.goto('/extract');
  await page.getByRole('tab',{name:'JSON',exact:true}).first().click();
  await page.getByRole('textbox',{name:'Schema JSON',exact:true}).fill('{');
  await expect(page.getByRole('alert')).toContainText('not a valid JSON object');
  await expect(page.getByRole('button',{name:'Run extraction',exact:true})).toBeDisabled();
});

test('rejected key preserves the local source and reports the service error',async({page})=>{
  await page.route('**/api/upload',route=>route.fulfill({json:{success:true,url:'https://example.invalid/synthetic.png'}}));
  await page.route('**/api/extract',route=>route.fulfill({status:401,json:{detail:'Unauthorized'}}));
  await page.goto('/extract');
  await page.getByRole('button',{name:'Connect API key'}).click();
  await page.getByRole('textbox',{name:'Extraction API key',exact:true}).fill('rejected-test-key');
  await page.locator('input[type=file][accept=".pdf,.jpg,.jpeg,.png"]').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64')});
  await page.getByRole('button',{name:'Run extraction',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('The extraction key was rejected');
  await expect(page.getByRole('img',{name:'Original synthetic.png',exact:true})).toBeVisible();
});
