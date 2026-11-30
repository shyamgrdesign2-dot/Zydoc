import {test,expect} from '@playwright/test';
test('manual schema-driven extraction, source review, and save',async({page})=>{
 await page.goto('/documents');
 const row=page.getByRole('row').filter({hasText:'Arjun Mehta'});
 await row.getByRole('button',{name:'Digitize',exact:true}).click();
 await expect(page.getByRole('button',{name:'Next: parse & extract'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Save review',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Next: parse & extract'}).click();
 await page.getByRole('button',{name:'Parse document',exact:true}).click();
 await expect(page.getByText('Parsing complete.',{exact:false})).toBeVisible();
 await expect(page.getByRole('button',{name:'Continue to review'})).toHaveCount(0);
 await page.getByRole('button',{name:'Extract fields',exact:true}).click();
 await expect(page.getByRole('table',{name:'Extracted output'})).toContainText('Arjun Mehta');
 await expect(page.getByRole('button',{name:'Extract fields',exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Parse document',exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Continue to review'})).toBeEnabled();
 await page.getByRole('button',{name:'Continue to review'}).click();
 await page.getByRole('button',{name:'Source for patient',exact:true}).click();
 await expect(page.getByTestId('citation-highlight')).toBeVisible();
 await page.getByRole('button',{name:'Next to review',exact:true}).click();
 await page.screenshot({path:'test-results/review-desktop.png',fullPage:true});
 await page.getByRole('button',{name:'Save review',exact:true}).click();
 await expect(page.getByRole('dialog').getByRole('button',{name:'View document',exact:true})).toBeVisible();
 await page.getByRole('dialog').getByRole('button',{name:'View document',exact:true}).click();
 await expect(page.getByRole('button',{name:'Structured record',exact:true})).toHaveAttribute('aria-expanded','true');
});
test('import specification previews only supplied fields',async({page})=>{
 await page.goto('/types');
 await page.locator('input[type=file]').setInputFiles({name:'Shipping.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({tracking_id:{type:'string',description:'Tracking identifier'},weight:{type:'number',description:'Weight in kilograms'}}))});
 await page.getByRole('button',{name:'Save document type',exact:true}).click();
 await expect(page.getByLabel('Preview tracking_id',{exact:true})).toBeVisible();
 await expect(page.getByLabel('Preview weight',{exact:true})).toBeVisible();
 await expect(page.getByLabel('Preview patient',{exact:true})).toHaveCount(0);
 await page.reload();
 await page.getByRole('button',{name:'Test with a document'}).click();
 await expect(page.getByRole('button',{name:'Next: parse & extract'})).toBeVisible();
});

test('unsaved corrections require a deliberate discard and keep the source reading',async({page})=>{
 await page.goto('/documents');await page.getByRole('row').filter({hasText:'Arjun Mehta'}).getByRole('button',{name:'Digitize',exact:true}).click();await page.getByRole('button',{name:'Next: parse & extract'}).click();await page.getByRole('button',{name:'Extract fields',exact:true}).click();await page.getByRole('button',{name:'Continue to review'}).click();await page.getByRole('button',{name:'Edit patient',exact:true}).click();await page.getByRole('textbox',{name:'New patient',exact:true}).fill('Corrected synthetic name');await page.getByRole('button',{name:'Save correction'}).click();await expect(page.getByText('Unsaved changes',{exact:true})).toBeVisible();page.once('dialog',dialog=>dialog.dismiss());await page.getByRole('button',{name:'Close',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await expect(page.getByTestId('row-requested-patient')).toContainText('Read as Arjun Mehta (M, 46y)');await page.getByRole('button',{name:'Save review',exact:true}).click();await page.getByRole('button',{name:'Close',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
});
