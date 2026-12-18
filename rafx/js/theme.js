// theme.js — Tema yönetimi

const THEME_KEY = 'rafx_theme';

/* ── Tema ── */
let _themeVtTimer = null;
function applyTheme(dark, animate = false) {
  const root = document.documentElement;
  const set  = () => { root.dataset.theme = dark ? 'dark' : 'light'; };
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (animate && !reduce && document.startViewTransition && document.visibilityState === 'visible') {
    // Sayfanın anlık görüntüsü GPU'da yeni temaya geçer: renkler tek sefer hesaplanır,
    // telefonda takılma olmaz. Önce anahtarın düğmesi kaysın (~220ms), sonra sayfa geçsin.
    clearTimeout(_themeVtTimer);
    _themeVtTimer = setTimeout(() => {
      root.classList.add('theme-vt');
      const vt = document.startViewTransition(set);
      vtQuiet(vt);
      vt.finished.finally(() => root.classList.remove('theme-vt'));
    }, 220);
  } else if (animate && !reduce) {
    // View Transitions desteklemeyen tarayıcılar: eski renk geçişi
    root.classList.add('theme-transitioning');
    // double-rAF: transition class'ı önce hesaplansın, sonra tema değişsin
    requestAnimationFrame(() => {
      requestAnimationFrame(set);
    });
    setTimeout(() => root.classList.remove('theme-transitioning'), 600);
  } else {
    set();
  }
  const toggle = document.getElementById('theme-toggle');
  if (toggle) toggle.checked = dark;
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const dark  = saved !== null ? saved === 'dark' : true;
  applyTheme(dark);
}

function onThemeToggle(e) {
  const dark = e.target.checked;
  localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  applyTheme(dark, true);
}

/* ── Başlatma ── */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  const toggle = document.getElementById('theme-toggle');
  if (toggle) toggle.addEventListener('change', onThemeToggle);
});

// bfcache'den geri dönüldüğünde temayı yeniden uygula (sayfa yenilenmez)
window.addEventListener('pageshow', initTheme);


/* ════════════════════════════════════════
   ASAL ATÖLYE — Renkli asallar tercihi + SVG ikon seti
════════════════════════════════════════ */
const PRIME_COLORS_KEY = 'rafx_prime_colors';

function getPrimeColors() {
  return localStorage.getItem(PRIME_COLORS_KEY) !== 'off';
}

function applyPrimeColors(on) {
  document.documentElement.dataset.primes = on ? 'on' : 'off';
}

function setPrimeColors(on) {
  localStorage.setItem(PRIME_COLORS_KEY, on ? 'on' : 'off');
  applyPrimeColors(on);
}

applyPrimeColors(getPrimeColors());

/* Tek renkli, currentColor kullanan çizgisel ikonlar (24×24) */
const RAFX_ICONS = {
  hint:   '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z"/><path d="M12 7v3l1.5 1.5"/></svg>',
  flag:   '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11l-2.5 4L16 12H5"/></svg>',
  map:    '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5 9 4l6 2.5L20 4v13.5L15 20l-6-2.5L4 20Z"/><path d="M9 4v13.5M15 6.5V20"/></svg>',
  calendar:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M9.5 14.5h5"/></svg>',
  timer:  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3h4M18.5 7 20 5.5"/></svg>',
  target: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/></svg>',
  streak: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5.5 1 1 1.5 2 1.5 3.5C12.5 9 12 6 12 3Z"/></svg>',
  crown:  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16M5 15 3.5 7l5 3.5L12 5l3.5 5.5 5-3.5L19 15Z"/></svg>',
  history:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 4v4.5H8M12 8v4.5l3 2"/></svg>',
  exit:   '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/></svg>',
  replay: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/></svg>',
  share:  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
  play:   '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L19 12Z"/></svg>',
  pause:  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
  shuffle:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/></svg>',
  infinity:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4Zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4Z"/></svg>',
  star:   '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z"/></svg>',
  medal:  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="14" r="6"/><path d="M8.5 9 6 3h4l2 4 2-4h4l-2.5 6"/><path d="M12 11.5v5"/></svg>',
};

function rafxIcon(name) { return RAFX_ICONS[name] || ''; }

RAFX_ICONS.moves  = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6"/></svg>';
RAFX_ICONS.block  = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="3"/><path d="M5 15h14"/></svg>';
RAFX_ICONS.blocks = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="12" width="8" height="8" rx="2"/><rect x="13" y="12" width="8" height="8" rx="2"/><rect x="8" y="3" width="8" height="8" rx="2"/></svg>';
RAFX_ICONS.flag   = RAFX_ICONS.flag;

/* Başarım ikonu: başarım kimliğinden kategoriye göre SVG seçer (stats.js verisine dokunmaz) */
function achIconName(id) {
  if (/^adv_boss/.test(id))   return 'crown';
  if (/^adv_stars/.test(id))  return 'star';
  if (/^adv_chapter/.test(id))return 'flag';
  if (/^adv_/.test(id))       return 'map';
  if (/stars|3stars/.test(id))return 'star';
  if (/^nohint/.test(id))     return 'hint';
  if (/^moves15/.test(id))    return 'target';
  if (/^moves/.test(id))      return 'moves';
  if (/^(fast|min|hour|timed)/.test(id)) return 'timer';
  if (/^daily/.test(id))      return 'calendar';
  if (/^streak/.test(id))     return 'streak';
  if (/^endless/.test(id))    return 'infinity';
  if (/^alldiff/.test(id))    return 'blocks';
  if (/^(easy|medium|hard)/.test(id)) return 'block';
  if (/^games/.test(id))      return 'play';
  return 'medal';
}
function achTone(id) {
  if (/^easy/.test(id))   return 'easy';
  if (/^medium/.test(id)) return 'medium';
  if (/^hard/.test(id))   return 'hard';
  return '';
}
function achIcon(a) {
  const id = (a && a.id) || '';
  return `<span class="ach-glyph ${achTone(id)}">${rafxIcon(achIconName(id))}</span>`;
}

/* ════ Sayfa geçişleri (View Transitions, belgeler arası) ════
   Tıklanan zorluk kartı / seviye önizlemesi 'board' adını alır;
   oyun sayfasındaki #game-area da 'board' olduğu için kart tahtaya dönüşür.
   Destekmeyen tarayıcılarda hiçbir şey olmaz (normal sayfa geçişi). */
function vtMarkBoard(el) {
  document.querySelectorAll('[data-vt-board]').forEach(x => {
    x.style.viewTransitionName = '';
    delete x.dataset.vtBoard;
  });
  if (el) {
    el.style.viewTransitionName = 'board';
    el.dataset.vtBoard = '1';
  }
}

document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest('a[href*="game.html"]');
  if (!a || a.target === '_blank') return;
  if (document.getElementById('game-area')) return;          // oyun içinden: tahta zaten 'board'
  vtMarkBoard(a.closest('.level-preview-card') || a);
}, true);

// Geri/ileri ile önbellekten dönünce isim kalmasın (çift isim geçişi iptal ettirir)
window.addEventListener('pageshow', e => { if (e.persisted) vtMarkBoard(null); });

function vtQuiet(vt) {
  // Atlanan geçişlerin promise'leri yakalanmamış hata olarak konsola düşmesin
  if (!vt) return;
  vt.ready.catch(() => {});
  vt.finished.catch(() => {});
  if (vt.updateCallbackDone) vt.updateCallbackDone.catch(() => {});
}
window.addEventListener('pageswap', e => vtQuiet(e.viewTransition));
window.addEventListener('pagereveal', e => vtQuiet(e.viewTransition));
