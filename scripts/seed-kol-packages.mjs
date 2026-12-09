import nextEnv from '@next/env';
import { kolPackageSeeds, seedKolPackages } from './kol-package-seeds.mjs';
import { listPackages, savePackage } from '../src/lib/kol/packages/service.ts';
import { packageSchema } from '../src/lib/kol/packages/schema.ts';

nextEnv.loadEnvConfig(process.cwd());
const args = process.argv.slice(2);
try {
  if (args.some((arg) => arg !== '--dry-run')) throw new Error('Gunakan npm run seed:kol-packages [-- --dry-run].');
  const dryRun = args.includes('--dry-run');
  const result = await seedKolPackages({ listPackages, savePackage, validate: (value) => packageSchema.parse(value), dryRun });
  for (const item of result) console.log(`${dryRun ? '[dry-run] ' : ''}Paket ${item.name}: ${item.action}`);
  if (!dryRun) {
    const saved = await listPackages();
    for (const seed of kolPackageSeeds) {
      const matches = saved.filter((item) => item.name === seed.name && item.menu === seed.menu);
      if (matches.length !== 1) throw new Error(`Verifikasi paket ${seed.name} gagal. Jalankan ulang seeder.`);
    }
    console.log('Paket A–D terverifikasi dan tersedia melalui API pilihan Paket KOL.');
  }
} catch (error) {
  // Do not print Google API request objects: they can include credentials.
  console.error('Seeder gagal:', error instanceof Error ? error.message : 'Kesalahan tidak diketahui.');
  process.exitCode = 1;
}
