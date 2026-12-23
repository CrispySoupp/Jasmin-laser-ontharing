const tablists = [...document.querySelectorAll('[role="tablist"]')];
function activate(tab, focus = false) {
  const list = tab.closest('[role="tablist"]');
  if (!list) return;
  for (const sibling of list.querySelectorAll('[role="tab"]')) {
    const selected = sibling === tab;
    sibling.classList.toggle('active', selected);
    sibling.setAttribute('aria-selected', String(selected));
    sibling.tabIndex = selected ? 0 : -1;
    document.getElementById(sibling.getAttribute('aria-controls'))?.classList.toggle('active', selected);
  }
  if (focus) tab.focus();
}
for (const list of tablists) {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  for (const tab of tabs) {
    tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      let i = tabs.indexOf(tab);
      if (event.key === 'ArrowRight') i = (i + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') i = (i + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') i = 0;
      else if (event.key === 'End') i = tabs.length - 1;
      else return;
      event.preventDefault(); activate(tabs[i], true);
    });
  }
}
function revealHash() {
  const legacy = { 'gezicht':'v-gezicht', 'bovenlichaam':'v-boven', 'benen':'v-onder' };
  const raw = location.hash.slice(1);
  const id = legacy[raw] || raw;
  const match = /^([vm])-(gezicht|boven|onder)$/.exec(id);
  if (!match) return;
  const [, prefix, zone] = match;
  const gender = document.getElementById(prefix === 'm' ? 'btn-mannen' : 'btn-vrouwen');
  const tab = document.getElementById(`${prefix}-tab-${zone}`);
  if (gender && tab) { activate(gender); activate(tab); requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({block:'start'})); }
}
revealHash(); window.addEventListener('hashchange', revealHash);

document.querySelector('.picker')?.classList.add('tabs-ready');
