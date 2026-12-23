import { readFile } from 'node:fs/promises';

export async function renderHome(source) {
  const prices = JSON.parse(await readFile(new URL('../assets/prijzen.json', import.meta.url), 'utf8'));
  const face = prices['v-gezicht'];
  const rows = [face.lip, face.kin, face['lip-kin'], prices['v-boven'].oksels];
  return source.replace('<!-- sample-prices -->', rows.map(zone =>
    `<div${zone.includes ? ' class="combined"' : ''}><dt>${zone.label}</dt><dd>€ ${zone.eur}</dd></div>`
  ).join('\n'));
}
