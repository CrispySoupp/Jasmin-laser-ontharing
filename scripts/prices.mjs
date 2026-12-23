import { readFile } from 'node:fs/promises';

export const prices = JSON.parse(await readFile(new URL('../assets/prijzen.json', import.meta.url), 'utf8'));
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const list = new Intl.ListFormat('nl-BE', {type:'conjunction'});
const aliases = {baard:'volledige baard', nek:'hals/nek'};

export function savings(panel, combo) {
  const keys = new Set(combo.includes);
  if (keys.size < 2 || keys.size !== combo.includes.length ||
      (keys.has('baard') && keys.has('baardlijn'))) throw Error('Overlappende zones');
  let total = 0;
  for (const key of keys) {
    const item = panel[key];
    if (!item || item.includes || !Number.isInteger(item.eur)) throw Error('Geen los tarief: '+key);
    total += item.eur;
  }
  if (!Number.isInteger(combo.eur) || total <= combo.eur) throw Error('Ongeldige combinatie');
  return total - combo.eur;
}

function renderPanel(id) {
  const panel = prices[id];
  const html = [];
  let previous;
  for (const [key,item] of Object.entries(panel)) {
    const group = item.includes ? 'Combinaties' : item.group;
    if (group !== previous && !id.endsWith('-intiem')) {
      html.push('<h4 class="zone-heading">'+escape(group)+'</h4>');
    }
    previous = group;
    const amount = item.eur === null ? 'Op aanvraag' : '€'+item.eur;
    const row = '<div class="price-row" data-zone="'+id+'-'+key+'"><span>'+escape(item.label)+'</span><span class="price-tag">'+amount+'</span></div>';
    if (!item.includes) { html.push(row); continue; }
    const benefit = savings(panel,item);
    const names = item.includes.map(k => aliases[k] ?? panel[k].label.toLowerCase());
    const detail = 'Inclusief '+list.format(names)+'.'+(item.note ? ' '+item.note : '');
    html.push('<div class="zone-combo">'+row+'<p>'+escape(detail)+'</p><p>Je bespaart €'+benefit+' tegenover de losse zones.</p></div>');
  }
  return html.join('\n');
}

// Keep a static snapshot in the source page. Always regenerate it in dist.
export function renderPrices(source) {
  for (const id of Object.keys(prices)) {
    const start = '<!-- tarieven '+id+' -->';
    const end = '<!-- einde '+id+' -->';
    if (source.split(start).length !== 2 || source.split(end).length !== 2) throw Error('Ontbrekend prijsblok '+id);
    source = source.slice(0,source.indexOf(start)+start.length)+'\n'+renderPanel(id)+'\n'+source.slice(source.indexOf(end));
  }
  return source;
}
