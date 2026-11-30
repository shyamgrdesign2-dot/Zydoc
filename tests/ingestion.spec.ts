import { test, expect, type Page } from '@playwright/test';
const base = 'https://parse.example.test';
const document = { id: 'parsed-document', document_id: 'parsed-document', filename: 'sample.pdf', status: 'ready', page_count: 1, chunk_count: 2, outputs_available: true, created_at: '2026-11-23T10:00:00Z', updated_at: '2026-11-23T10:00:00Z' };
async function connect(page: Page) {
  await page.goto('/parse');
  await page.getByRole('button', { name: 'Connect service', exact: true }).click();
  await page.getByLabel('Parsing service URL', { exact: true }).fill(base);
  await page.getByLabel('Organisation slug', { exact: true }).fill('synthetic-org');
  await page.getByLabel('Username', { exact: true }).fill('reviewer');
  await page.getByLabel('Password', { exact: true }).fill('synthetic-test-password');
  await page.getByRole('button', { name: 'Connect workspace', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible();
}
test('parse connects, uploads only on explicit action and shows real service output', async ({ page }) => {
  let uploads = 0;
  let loginBody: unknown;
  await page.route(`${base}/**`, async route => {
    const path = new URL(route.request().url()).pathname;
    let body: unknown;
    if (path === '/auth/login') { loginBody = route.request().postDataJSON(); body = { access_token: 'synthetic-test-session', user: { id: 'u1', username: 'reviewer' }, org: { id: 'o1', name: 'Synthetic organisation', slug: 'synthetic-org' } }; }
    else if (path === '/documents') body = uploads ? [document] : [];
    else if (path === '/ingestions') body = [];
    else if (path === '/documents/upload') { uploads++; body = document; }
    else if (path.endsWith('/download/json')) body = { text: 'Service supplied output', pages: 1 };
    else { await route.abort(); return; }
    await route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } });
  });
  await connect(page);
  expect(loginBody).toEqual({ org_slug: 'synthetic-org', username: 'reviewer', password: 'synthetic-test-password' });
  await page.locator('input[type=file]').setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF synthetic fixture') });
  expect(uploads).toBe(0);
  await page.getByRole('button', { name: 'Upload and process', exact: true }).click();
  await expect(page.getByText('Ready', { exact: true })).toBeVisible();
  expect(uploads).toBe(1);
  await page.getByRole('button', { name: 'JSON', exact: true }).click();
  await expect(page.locator('pre')).toContainText('Service supplied output');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('synthetic-test-session');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('synthetic-test-password');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Connect service', exact: true })).toBeVisible();
  await expect(page.locator('pre')).toHaveCount(0);
});
test('spreadsheet field review sends the approved mapping to the existing endpoint', async ({ page }) => {
  const record = { id: 'sheet-1', filename: 'samples.csv', status: 'pending_review', created_at: '2026-11-23T10:00:00Z', parts: [{ source_id: 'samples', category: 'Inventory', kind: 'rows', sheet: 'Sheet 1', title: 'Samples', selected: true, key_fields: [], fields: [{ source: 'sample_id', name: 'sample_id', type: 'text', embed: false }] }], preview: [{ source_id: 'samples', row_count: 1, sample: [{ sample_id: 'TEST-001' }] }] };
  let approved: { parts: typeof record.parts } | null = null;
  await page.route(`${base}/**`, async route => {
    const path = new URL(route.request().url()).pathname;
    let body: unknown;
    if (path === '/auth/login') body = { access_token: 'synthetic-test-session', user: { id: 'u1', username: 'reviewer' }, org: { id: 'o1', name: 'Synthetic organisation', slug: 'synthetic-org' } };
    else if (path === '/documents') body = [];
    else if (path === '/ingestions') body = [record];
    else if (path === '/ingestions/sheet-1/approve') { approved = route.request().postDataJSON(); body = { status: 'ready', result: { rows: 1, vectors: 0 } }; }
    else { await route.abort(); return; }
    await route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } });
  });
  await connect(page);
  await page.getByRole('button', { name: 'Review fields', exact: true }).click();
  await page.getByLabel('Stored field for sample_id', { exact: true }).fill('sample_reference');
  await page.getByRole('checkbox', { name: 'Use sample_id as unique key', exact: true }).click();
  await page.getByRole('button', { name: 'Approve and ingest', exact: true }).click();
  await expect(page.getByRole('status').filter({hasText:'Ingested'})).toContainText('Ingested 1 records and 0 searchable passages.');
  expect(approved).toMatchObject({ parts: [{ fields: [{ name: 'sample_reference' }], key_fields: ['sample_reference'] }] });
});

test('bearer token connects through document endpoint and is never persisted', async ({ page }) => {
  const token = 'synthetic-token-only-session';
  const calls: string[] = [];
  await page.route(`${base}/**`, async route => {
    const path = new URL(route.request().url()).pathname;
    calls.push(path);
    expect(route.request().headers().authorization).toBe(`Bearer ${token}`);
    await route.fulfill({ json: path === '/documents' ? [document] : [] });
  });
  await page.goto('/parse');
  await page.getByRole('button', { name: 'Connect service', exact: true }).click();
  await page.getByRole('button', { name: 'Bearer token', exact: true }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveCount(0);
  await page.getByLabel('Parsing service URL', { exact: true }).fill(base);
  await page.getByLabel('Parsing bearer token', { exact: true }).fill(token);
  await page.getByRole('button', { name: 'Connect workspace', exact: true }).click();
  await expect(page.getByText('Bearer token connection', { exact: true })).toBeVisible();
  await expect(page.getByText('sample.pdf', { exact: true })).toBeVisible();
  expect(calls[0]).toBe('/documents');
  expect(calls).not.toContain('/auth/login');
  expect(await page.evaluate(() => JSON.stringify({ local: localStorage, session: sessionStorage }))).not.toContain(token);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Connect service', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toHaveCount(0);
});

test('invalid bearer token response does not establish a connection', async ({ page }) => {
  await page.route(`${base}/documents`, route => route.fulfill({ json: { unexpected: true } }));
  await page.goto('/parse');
  await page.getByRole('button', { name: 'Connect service', exact: true }).click();
  await page.getByRole('button', { name: 'Bearer token', exact: true }).click();
  await page.getByLabel('Parsing service URL', { exact: true }).fill(base);
  await page.getByLabel('Parsing bearer token', { exact: true }).fill('synthetic-invalid');
  await page.getByRole('button', { name: 'Connect workspace', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('expected parsing document list');
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toHaveCount(0);
});

test('a document can be selected before connecting and is not sent automatically',async({page})=>{
 let requests=0;
 await page.route(`${base}/**`,route=>{requests++;void route.abort();});
 await page.goto('/parse');
 await expect(page.getByRole('textbox',{name:'Parsing service URL',exact:true})).toHaveCount(0);
 await page.locator('input[type=file]').setInputFiles({name:'before-connection.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF synthetic')});
 await expect(page.getByRole('heading',{name:'before-connection.pdf',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Connect to process',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await expect(page.getByLabel('Parsing service URL',{exact:true})).toBeVisible();
 expect(requests).toBe(0);
 await page.keyboard.press('Escape');
 await expect(page.getByRole('heading',{name:'before-connection.pdf',exact:true})).toBeVisible();
});

test('saved documents can be chosen before authentication',async({page})=>{
 await page.goto('/documents');
 await page.getByRole('button',{name:'Upload document',exact:true}).first().click();
 await page.locator('input[type=file]').setInputFiles({name:'saved-parse-source.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF synthetic')});
 await expect(page.getByRole('dialog').getByRole('button',{name:'saved-parse-source.pdf',exact:true})).toBeVisible();
 await page.goto('/parse');
 await page.getByRole('button',{name:'Choose saved document',exact:true}).click();
 await page.getByRole('textbox',{name:'Search saved documents',exact:true}).fill('saved-parse');
 await page.getByRole('button',{name:'saved-parse-source.pdf Document library',exact:true}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'saved-parse-source.pdf',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Connect to process',exact:true})).toBeEnabled();
});
