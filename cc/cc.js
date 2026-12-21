(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  let choice;
  try {
    choice = localStorage.getItem('textbuddy-theme');
  } catch {}
  function setTheme() {
    const dark = choice ? choice === 'dark' : system.matches;
    root.dataset.theme = dark ? 'dark' : 'light';
    document.getElementById('theme')?.setAttribute('aria-pressed', String(dark));
  }
  setTheme();
  system.addEventListener('change', setTheme);
  document.addEventListener('DOMContentLoaded', () => {
    const theme = document.getElementById('theme');
    theme.hidden = false;
    setTheme();
    theme.addEventListener('click', () => {
      choice = root.dataset.theme === 'light' ? 'dark' : 'light';
      setTheme();
      try {
        localStorage.setItem('textbuddy-theme', choice);
      } catch {}
    });

    const menu = document.getElementById('menu');
    const bar = menu.closest('.bar');
    const pages = document.getElementById('pages');
    const wide = matchMedia('(min-width: 850px)');
    function setMenu(open) {
      bar.classList.toggle('expanded', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    }
    // Keep the tab order consistent with the visible controls at each width.
    function placePages() {
      setMenu(false);
      if (wide.matches) bar.insertBefore(pages, menu.parentElement);
      else bar.append(pages);
    }
    placePages();
    wide.addEventListener('change', placePages);
    menu.hidden = false;
    menu.addEventListener('click', () => setMenu(!bar.classList.contains('expanded')));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && bar.classList.contains('expanded')) {
        setMenu(false);
        menu.focus();
      }
    });
    document.addEventListener('click', event => {
      if (!bar.contains(event.target)) setMenu(false);
    });
    bar.addEventListener('focusout', event => {
      if (event.relatedTarget && !bar.contains(event.relatedTarget)) setMenu(false);
    });

    const replay = document.getElementById('replay');
    if (!replay) return;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const syncReplay = () => { replay.hidden = reducedMotion.matches; };
    syncReplay();
    reducedMotion.addEventListener('change', syncReplay);
    replay.addEventListener('click', () => {
      document.querySelectorAll('.thread').forEach((thread, i) => {
        thread.querySelectorAll('.message, .outcome').forEach((el, j) => {
          el.getAnimations().forEach(a => a.cancel());
          el.animate([
            { opacity: 0, transform: 'translateY(5px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ], { duration: 280, delay: 220 * i + [0, 720, 1100][j], fill: 'backwards', easing: 'ease-out' });
        });
      });
    });
  });
})();
