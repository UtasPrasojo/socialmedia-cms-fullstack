import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatMenu, packageSchema, packageValue } from '../src/lib/kol/packages/schema.ts';
test('menu accepts plain lines, bullets and numbering and is idempotent', () => {
 const result = '- Beef Charsiu\n- Roast Chicken\n- Es teh\n- Es teh tarik';
 assert.equal(formatMenu(' Beef Charsiu\r\n- Roast Chicken\n\n• Es teh\n4. Es teh tarik'), result);
 assert.equal(formatMenu(result), result);
 assert.equal(formatMenu('-\n•\n  '), '');
});
test('package validates name and at least one actual menu', () => {
 for (const data of [{name:'',menu:'Tea'},{name:'Lunch',menu:'-\n '},{name:'A\nB',menu:'Tea'}]) assert.equal(packageSchema.safeParse(data).success, false);
 assert.deepEqual(packageSchema.parse({name:' Lunch ',menu:'Tea\nRice'}), {name:'Lunch',menu:'- Tea\n- Rice'});
});
test('KOL package assignment preserves a readable snapshot', () => {
 const item = { name:'Lunch', menu:'Tea\nRice' };
 const snapshot = packageValue(item);
 item.name = 'Dinner'; item.menu = 'Noodles';
 assert.equal(snapshot, 'Lunch\n- Tea\n- Rice');
});

test('catalog storage creates lazily, writes RAW, checks duplicate names and resolves stable IDs', async (t) => {
 process.env.KOL_SHEET_ID = 'package-test';
 process.env.GOOGLE_SHEETS_CLIENT_EMAIL = 'test@example.invalid';
 process.env.GOOGLE_SHEETS_PRIVATE_KEY = 'test-only';
 const { getSheetsClient } = await import('../src/lib/google/sheets-client.ts');
 const { listPackages, savePackage, deletePackage } = await import('../src/lib/kol/packages/service.ts');
 const client = getSheetsClient(); let exists = false; let rows = [];
 t.mock.method(client.spreadsheets, 'get', async () => ({data:{sheets: exists ? [{properties:{sheetId:10,title:'Minduck Paket KOL'}}] : []}}));
 const creation = t.mock.method(client.spreadsheets, 'batchUpdate', async (args) => { assert.equal(args.requestBody.requests.length,2); exists = true; return {data:{}}; });
 t.mock.method(client.spreadsheets.values, 'get', async () => ({data:{values:rows}}));
 const append = t.mock.method(client.spreadsheets.values, 'append', async (args) => { assert.equal(args.valueInputOption,'RAW'); rows.push(args.requestBody.values[0]); return {data:{}}; });
 const update = t.mock.method(client.spreadsheets.values, 'update', async (args) => { assert.equal(args.valueInputOption,'RAW'); assert.match(args.range,/A2:C2$/); rows[0] = args.requestBody.values[0]; return {data:{}}; });
 const clear = t.mock.method(client.spreadsheets.values, 'clear', async (args) => { assert.match(args.range,/A2:C2$/); rows[0] = []; return {data:{}}; });
 assert.deepEqual(await listPackages(),[]); assert.equal(creation.mock.calls.length,0);
 const item = await savePackage({name:'Lunch',menu:'- Tea'});
 assert.equal(creation.mock.calls.length,1); assert.equal(append.mock.calls.length,1);
 assert.deepEqual(await listPackages(),[item]);
 await assert.rejects(savePackage({name:'lunch',menu:'- Rice'}),/sudah digunakan/);
 await savePackage({name:'Dinner',menu:'- Rice'},item.id); assert.equal(update.mock.calls.length,1);
 await assert.rejects(savePackage({name:'Missing',menu:'- Tea'},'missing'),/tidak ditemukan/);
 await deletePackage(item.id); assert.equal(clear.mock.calls.length,1); assert.deepEqual(await listPackages(),[]);
 await assert.rejects(deletePackage(item.id),/tidak ditemukan/);
});
