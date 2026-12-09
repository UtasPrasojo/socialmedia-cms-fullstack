import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { extractSheetImages } from '../src/lib/google/xlsx-images.ts';
import { getSheetsClient } from '../src/lib/google/sheets-client.ts';
import { updateSheetRow } from '../src/lib/google/sheets-service.ts';
import { CONTENT_FIELDS, contentPatchSchema } from '../src/lib/content/schema.ts';

function fixture({ title = 'November', external = false } = {}) {
  const anchor = (type, row, offset, id, col = 0) => `<xdr:${type}><xdr:from><xdr:col>${col}</xdr:col><xdr:row>${row}</xdr:row><xdr:rowOff>${offset}</xdr:rowOff></xdr:from><xdr:pic><xdr:blipFill><a:blip r:embed="${id}"/></xdr:blipFill></xdr:pic></xdr:${type}>`;
  return zipSync(Object.fromEntries(Object.entries({
    'xl/workbook.xml': `<workbook><sheets><sheet name="Other" r:id="wrong"/><sheet name="${title}" r:id="selected"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="selected" Target="worksheets/sheet9.xml"/></Relationships>',
    'xl/worksheets/sheet9.xml': '<worksheet><sheetFormatPr defaultRowHeight="15.75"/><sheetData><row r="1"/><row r="2" ht="84"/><row r="3" ht="85.5"/></sheetData><drawing r:id="drawing"/></worksheet>',
    'xl/worksheets/_rels/sheet9.xml.rels': '<Relationships><Relationship Id="drawing" Target="../drawings/drawing9.xml"/></Relationships>',
    'xl/drawings/drawing9.xml': `<xdr:wsDr>${anchor('oneCellAnchor', 0, 200025, 'image')}${anchor('twoCellAnchor', 1, 1066800, 'image')}${anchor('oneCellAnchor', 3, 0, 'image', 2)}</xdr:wsDr>`,
    'xl/drawings/_rels/drawing9.xml.rels': `<Relationships><Relationship Id="image" Target="../media/photo.png" ${external ? 'TargetMode="External"' : ''}/></Relationships>`,
    'xl/media/photo.png': 'test image bytes',
  }).map(([key, value]) => [key, strToU8(value)])));
}

test('maps the selected tab via relationships and resolves oversized row offsets', () => {
  const images = extractSheetImages(fixture(), 'November');
  assert.deepEqual(images.sort((a,b) => a.row - b.row).map(({row, column}) => ({row, column})), [{row:2,column:0},{row:3,column:0},{row:4,column:2}]);
  assert.equal(images[0].contentType, 'image/png');
  assert.equal(Buffer.from(images[0].bytes).toString(), 'test image bytes');
});
test('does not fall back to a different tab or follow external image relationships', () => {
  assert.throws(() => extractSheetImages(fixture(), 'Missing'), /Tab tidak ditemukan/);
  assert.deepEqual(extractSheetImages(fixture({external:true}), 'November'), []);
});
test('editing a comment preserves embedded preview, blank reference and untouched formulas', async (t) => {
  process.env.GOOGLE_SHEETS_CLIENT_EMAIL = 'test@example.invalid';
  process.env.GOOGLE_SHEETS_PRIVATE_KEY = 'test-only';
  const client = getSheetsClient();
  t.mock.method(client.spreadsheets, 'get', async () => ({data:{sheets:[{properties:{sheetId:42,title:"Creator's sheet"}}]}}));
  const read = t.mock.method(client.spreadsheets.values, 'get', async () => ({data:{values:[['Preview','Referensi','Link File','Comment']]}}));
  const write = t.mock.method(client.spreadsheets.values, 'batchUpdate', async () => ({}));
  const changed = contentPatchSchema.parse({comment:'Updated note'});
  assert.deepEqual(changed, {comment:'Updated note'});
  await updateSheetRow('test-sheet',42,5,CONTENT_FIELDS,changed);
  assert.equal(read.mock.callCount(),1);
  assert.deepEqual(write.mock.calls[0].arguments[0].requestBody.data,[{range:"'Creator''s sheet'!D5",values:[['Updated note']]}]);
});

test('decodes XML entities in spreadsheet tab names', () => {
  assert.equal(extractSheetImages(fixture({title:'Food &amp; Drinks'}), 'Food & Drinks').length,3);
});

test('content listing includes image-only rows, preserves URL previews, and degrades on export failure', async (t) => {
  const { listContent } = await import('../src/lib/content/service.ts');
  const { getSheetsAuth } = await import('../src/lib/google/sheets-client.ts');
  const { invalidateSheetImages } = await import('../src/lib/google/sheet-images.ts');
  process.env.CONTENT_SHEET_ID = 'test-content-list';
  process.env.CONTENT_SHEET_GID = '99';
  const client = getSheetsClient();
  t.mock.method(client.spreadsheets.developerMetadata, 'search', async () => ({data:{}}));
  t.mock.method(client.spreadsheets, 'get', async () => ({data:{sheets:[{properties:{sheetId:99,title:'November'}}]}}));
  t.mock.method(client.spreadsheets.values, 'get', async () => ({data:{values:[['Preview','Referensi','Link File','Comment'],[],['https://example.com/existing.png','Existing URL','','']]}}));
  const request = t.mock.method(getSheetsAuth(), 'request', async () => ({data:fixture()}));
  const result = await listContent();
  assert.deepEqual(result.rows.map(row=>row.rowNumber),[2,3]);
  assert.match(result.rows[0].data.previewUrl,/^\/api\/content\/images\?gid=99&row=2&column=0&v=/);
  assert.equal(result.rows[0].data.preview,'');
  assert.equal(result.rows[1].data.preview,'https://example.com/existing.png');
  assert.equal(result.rows[1].data.previewUrl,undefined);
  assert.equal(result.imageWarning,undefined);
  invalidateSheetImages('test-content-list',99);
  request.mock.mockImplementation(async()=>{throw new Error('Export unavailable')});
  const fallback=await listContent();
  assert.equal(fallback.rows[0].data.preview,'https://example.com/existing.png');
  assert.match(fallback.imageWarning,/belum dapat dimuat/);
});
