// Menu spelling and capitalization follow the supplied catalog.
export const kolPackageSeeds = [
  { name: 'A', menu: '- Roast chickn\n- Nasi Beef Charsiu\n- Spring Roll\n- Es kopi tarik\n- es teh' },
  { name: 'B', menu: '- Roast Duck\n- Nasi Breast beef belly\n- Shiumai\n- Es teh tarik\n- Es Teh' },
  { name: 'C', menu: '- Roast Duck Upsize\n- Nasi Beef Charsiu\n- Shiumai\n- Es teh tarik\n- Es teh' },
  { name: 'D', menu: '- Steam Chicken\n- Nasi Campur 3 rasa\n- Ceker ayam charsiu\n- Es milo legit\n- Es teh' },
];

export async function seedKolPackages({ listPackages, savePackage, validate, dryRun = false }) {
  const existing = await listPackages();
  const plans = kolPackageSeeds.map((seed) => {
    const values = validate(seed);
    const matches = existing.filter((item) => item.name.trim().toLowerCase() === values.name.toLowerCase());
    if (matches.length > 1) throw new Error(`Nama paket ${values.name} duplikat. Rapikan katalog sebelum menjalankan seeder.`);
    const current = matches[0];
    const action = !current ? 'create' : current.name === values.name && current.menu === values.menu ? 'unchanged' : 'update';
    return { values, current, action };
  });
  const result = [];
  for (const { values, current, action } of plans) {
    if (!dryRun && action !== 'unchanged') await savePackage(values, current?.id);
    result.push({ name: values.name, action });
  }
  return result;
}
