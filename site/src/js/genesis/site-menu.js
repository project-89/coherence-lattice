// Full-screen pages keep the project navigation separate from Explore,
// which changes experiments inside the running lab.
export function installSiteMenu(pause) {
  const button = document.querySelector('.site-corner .sidebar-toggle');
  const menu = document.getElementById('site-sidebar');
  button.setAttribute('aria-label', 'Open site navigation');
  button.addEventListener('click', () => {
    pause();
    menu.showModal();
    button.setAttribute('aria-expanded', 'true');
    menu.querySelector('[aria-current="page"]')?.scrollIntoView({block:'nearest'});
  });
  menu.querySelector('.menu-head button').addEventListener('click', () => menu.close());
  menu.addEventListener('click', e => {
    if (e.target.closest('a')) menu.close();
    if (e.target !== menu) return;
    const box = menu.getBoundingClientRect();
    if (e.clientX > box.right || e.clientY > box.bottom) menu.close();
  });
  menu.addEventListener('close', () => button.setAttribute('aria-expanded', 'false'));
}
