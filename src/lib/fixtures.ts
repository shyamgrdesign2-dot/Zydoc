import type { FileRecord, PageInfo, Value } from './contracts';
export const sampleFile: FileRecord = { id: 'sample-invoice', name: 'northstar-supply-invoice.pdf', subject: 'Northstar Research Supplies', pages: 1, processor: 'Invoice extraction', status: 'Ready for review', kind: 'Invoice', created: '20 Nov\'26' };
const fields = [
 ['supplier.name', 'Document details', 'Northstar Research Supplies', .99, .22],
 ['invoice.number', 'Document details', 'INV-2026-0142', .98, .29],
 ['invoice.date', 'Document details', '18 Nov 2026', .96, .34],
 ['buyer.name', 'Document details', 'Cedar Research Laboratory', .97, .39],
 ['items[0].description', 'Line items', 'Sample collection kits', .97, .52],
 ['items[0].quantity', 'Line items', '24', .78, .57],
 ['items[0].unitPrice', 'Line items', '450.00', .94, .62],
 ['totals.subtotal', 'Totals', '10,800.00', .99, .72],
 ['totals.tax', 'Totals', '1,944.00', .68, .77],
 ['totals.amount', 'Totals', '12,744.00', .98, .82],
] as const;
export const sampleValues: Value[] = fields.map(([field, group, value, confidence], i) => ({id: `v${i}`, field, group, value, asWritten: value, confidence, cite: {page: 1, region: `p1-r${i}`}, flags: confidence < .85 ? ['lowConfidence'] : [], review: {status: 'draft'}}));
export const samplePages: PageInfo[] = [{page: 1, width: 800, height: 1040, image: '/samples/invoice.svg', boxes: Object.fromEntries(fields.map((f, i) => [`p1-r${i}`, [.44, f[4] - .022, .48, .032]]))}];
export const fieldLabel = (field: string) => ({'supplier.name':'Supplier', 'invoice.number':'Invoice number', 'invoice.date':'Invoice date', 'buyer.name':'Bill to', 'items[0].description':'Description', 'items[0].quantity':'Quantity', 'items[0].unitPrice':'Unit price', 'totals.subtotal':'Subtotal', 'totals.tax':'Tax', 'totals.amount':'Total amount'}[field] || field);
