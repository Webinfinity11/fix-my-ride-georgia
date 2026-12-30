// Preserve separate URLs even if a provider has posted two listings with
// identical public labels. Only the matching IDs go into the client bundle.
export function variantIds(services, translations) {
  const conflicts = new Set();
  for (const lang of ['ka', 'en', 'ru']) {
    const seen = new Map();
    for (const row of services) {
      const name = translations[row.id]?.['name_' + lang] || row.name;
      const key = JSON.stringify([row.mechanic_id, row.city, row.district, name].map(value =>
        String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase()));
      if (seen.has(key)) {
        conflicts.add(seen.get(key));
        conflicts.add(row.id);
      }
      seen.set(key, row.id);
    }
  }
  return [...conflicts].sort((a, b) => a - b);
}
