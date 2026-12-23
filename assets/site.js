const menu = document.querySelector('.site-nav-mobile');
if (menu) {
  const trigger = menu.querySelector('summary');
  const links = menu.querySelectorAll('a');
  links.forEach((link, index) => link.style.setProperty('--order', index));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      trigger.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
}
