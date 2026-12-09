import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getKolChanges, kolPatchSchema } from '../src/lib/kol/schema.ts';

const original = {username:'@nadia',keputusanSebelumNego:'Lanjut',action:'Nego',schedule:'20 Agu 2026',payment:'DP',paket:'2 reels',finalPrice:'1000000',scheduleUp:'25 Agu 2026',outputIg:'https://instagram.com/test',outputTiktok:''};
test('partial save does not clear other cells via default values',()=>{
  assert.deepEqual(kolPatchSchema.parse({action:'Deal'}),{action:'Deal'});
  assert.deepEqual(kolPatchSchema.parse({payment:''}),{payment:''});
});
test('only changed and trimmed fields are submitted',()=>{
  assert.deepEqual(getKolChanges(original,{...original,paket:' 3 reels ',username:' @nadia '}),{paket:'3 reels'});
  assert.deepEqual(getKolChanges(original,{...original}),{});
});
test('invalid username, price and links are rejected',()=>{
  for (const input of [{username:' '},{finalPrice:'-10'},{finalPrice:'1.5'},{finalPrice:'Rp 10'},{outputIg:'https://'},{outputTiktok:'javascript:alert(1)'}]) assert.equal(kolPatchSchema.safeParse(input).success,false);
  assert.equal(kolPatchSchema.safeParse({username:'@nadia',finalPrice:'2500000',outputIg:'https://instagram.com/example',outputTiktok:''}).success,true);
});
