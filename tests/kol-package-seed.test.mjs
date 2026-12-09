import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedKolPackages, kolPackageSeeds } from '../scripts/kol-package-seeds.mjs';
import { packageSchema } from '../src/lib/kol/packages/schema.ts';
test('seeder updates named packages, preserves unrelated entries and is idempotent', async () => {
 const rows = [{id:'existing',name:'a',menu:'Old'}, {id:'other',name:'Custom',menu:'Keep'}];
 const writes = [];
 const store = {
  listPackages: async () => rows,
  validate: (value) => packageSchema.parse(value),
  savePackage: async (value, id) => {
   writes.push(value.name);
   if (id) Object.assign(rows.find((item) => item.id === id),value);
   else rows.push({id:value.name,...value});
  },
 };
 await seedKolPackages({...store,dryRun:true}); assert.equal(writes.length,0);
 await seedKolPackages(store); assert.deepEqual(writes,['A','B','C','D']);
 assert.equal(rows[0].id,'existing'); assert.equal(rows[1].menu,'Keep');
 assert.deepEqual(rows.filter((row)=>row.name!=='Custom').map(({name,menu})=>({name,menu})),kolPackageSeeds);
 const second = await seedKolPackages(store);
 assert.ok(second.every((item)=>item.action==='unchanged')); assert.equal(writes.length,4);
});
test('duplicate existing names abort before any write', async () => {
 let writes = 0;
 await assert.rejects(seedKolPackages({listPackages:async()=>[{id:'1',name:'D'},{id:'2',name:'d'}],savePackage:async()=>{writes++},validate:(v)=>packageSchema.parse(v)}),/duplikat/);
 assert.equal(writes,0);
});
