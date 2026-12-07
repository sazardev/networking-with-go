(function () {
  var root = document.documentElement;
  var group = document.getElementById('prefs-theme');
  var MODES = ['auto', 'light', 'sepia', 'dark'];

  // "auto" means no data-theme attribute: follow the operating system.
  function selectedTheme() {
    return root.getAttribute('data-theme') || 'auto';
  }

  function render() {
    if (!group) return;
    var current = selectedTheme();
    Array.prototype.forEach.call(group.querySelectorAll('button[data-value]'), function (b) {
      var on = b.getAttribute('data-value') === current;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  var saved = localStorage.getItem('theme');
  if (saved && saved !== 'auto' && MODES.indexOf(saved) !== -1) {
    root.setAttribute('data-theme', saved);
  }
  render();

  if (!group) return;
  group.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-value]');
    if (!btn) return;
    var next = btn.getAttribute('data-value');
    root.classList.add('theme-anim');
    clearTimeout(root._themeAnim);
    root._themeAnim = setTimeout(function () { root.classList.remove('theme-anim'); }, 320);
    if (next === 'auto') {
      root.removeAttribute('data-theme');
      localStorage.removeItem('theme');
    } else {
      root.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
    }
    render();
  });
})();

(function () {
  var currentPart = document.body.getAttribute('data-current-part');
  if (currentPart) {
    var el = document.querySelector('.toc-part[data-part="' + currentPart + '"]');
    if (el) el.classList.add('current-part');
  }
  /* Mark the chapter being read so the TOC shows where you are. */
  var here = location.pathname.replace(/index\.html$/, '');
  document.querySelectorAll('.toc-part a[href]').forEach(function (a) {
    try {
      var target = new URL(a.getAttribute('href'), location.href).pathname.replace(/index\.html$/, '');
      if (target === here) a.setAttribute('aria-current', 'page');
    } catch (e) {}
  });
})();

(function () {
  var palette = document.getElementById('palette');
  var input = document.getElementById('palette-input');
  var results = document.getElementById('palette-results');
  var openBtn = document.getElementById('search-open');
  var index = null;
  var activeIndex = -1;
  var base = window.READER_BASE || '';

  function loadIndex() {
    if (index) return Promise.resolve(index);
    return fetch(base + 'search-index.json')
      .then(function (r) { return r.json(); })
      .then(function (data) { index = data; return index; })
      .catch(function (err) {
        console.warn('Could not load search index', err);
        index = [];
        return index;
      });
  }

  function open() {
    palette.hidden = false;
    input.value = '';
    results.innerHTML = '';
    activeIndex = -1;
    loadIndex().then(function () { input.focus(); });
  }

  function close() {
    palette.hidden = true;
  }

  function score(entry, terms) {
    var haystack = (entry.heading + ' ' + entry.chapter + ' ' + entry.excerpt).toLowerCase();
    var total = 0;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      if (!t) continue;
      if (haystack.indexOf(t) === -1) return -1;
      total += entry.heading.toLowerCase().indexOf(t) !== -1 ? 3 : 1;
      if (entry.level === 1) total += 1;
    }
    return total;
  }

  function renderResults(query) {
    var terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) {
      results.innerHTML = '<div class="palette-empty">Type to search chapters and headings...</div>';
      return;
    }
    var scored = [];
    for (var i = 0; i < index.length; i++) {
      var s = score(index[i], terms);
      if (s >= 0) scored.push({ entry: index[i], s: s });
    }
    scored.sort(function (a, b) { return b.s - a.s; });
    scored = scored.slice(0, 30);

    if (scored.length === 0) {
      results.innerHTML = '<div class="palette-empty">No matches.</div>';
      return;
    }

    activeIndex = 0;
    results.innerHTML = scored.map(function (item, i) {
      var e = item.entry;
      var label = e.level === 1 ? e.chapter : e.chapter + ' › ' + e.heading;
      return '<a class="palette-result' + (i === 0 ? ' active' : '') + '" data-href="' + base + e.page + '#' + e.id + '">' +
        '<div class="pr-title">' + escapeHTML(label) + '</div>' +
        '<div class="pr-meta">' + escapeHTML(e.part) + '</div>' +
        '<div class="pr-excerpt">' + escapeHTML(e.excerpt) + '</div>' +
        '</a>';
    }).join('');
  }

  function escapeHTML(s) {
    var div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function moveActive(delta) {
    var items = results.querySelectorAll('.palette-result');
    if (items.length === 0) return;
    items[activeIndex] && items[activeIndex].classList.remove('active');
    activeIndex = (activeIndex + delta + items.length) % items.length;
    items[activeIndex].classList.add('active');
    items[activeIndex].scrollIntoView({ block: 'nearest' });
  }

  function goToActive() {
    var items = results.querySelectorAll('.palette-result');
    if (items.length === 0 || activeIndex < 0) return;
    window.location.href = items[activeIndex].getAttribute('data-href');
  }

  input.addEventListener('input', function () { renderResults(input.value); });

  results.addEventListener('click', function (e) {
    var a = e.target.closest('.palette-result');
    if (a) window.location.href = a.getAttribute('data-href');
  });

  document.addEventListener('keydown', function (e) {
    var isMod = e.metaKey || e.ctrlKey;
    if (isMod && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      palette.hidden ? open() : close();
      return;
    }
    if (palette.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); return; }
    if (e.key === 'Enter') { e.preventDefault(); goToActive(); return; }
  });

  openBtn.addEventListener('click', open);
  palette.addEventListener('click', function (e) {
    if (e.target === palette) close();
  });

  /* Sitelinks search box: when Google (or anyone) lands on /read/?q=terms,
     pre-open the palette with that query so the results are immediately
     visible — wired to the WebSite SearchAction JSON-LD. */
  var q = new URLSearchParams(window.location.search).get('q');
  if (q) {
    open();
    loadIndex().then(function () {
      input.value = q;
      renderResults(q);
      activeIndex = 0;
      input.focus();
    });
  }

  renderResults('');
})();

(function () {
  var root = document.documentElement;
  var mqMobile = window.matchMedia('(max-width: 900px)');
  var sidebarToggle = document.getElementById('sidebar-toggle');
  var scrim = document.querySelector('.sidebar-scrim');

  function applyState() {
    if (mqMobile.matches) {
      root.classList.remove('sidebar-collapsed');
    } else {
      root.classList.remove('sidebar-open');
      root.classList.toggle('sidebar-collapsed', localStorage.getItem('sidebarCollapsed') === '1');
    }
  }

  applyState();
  mqMobile.addEventListener('change', applyState);

  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', function () {
      if (mqMobile.matches) {
        root.classList.toggle('sidebar-open');
      } else {
        var collapsed = !root.classList.contains('sidebar-collapsed');
        root.classList.toggle('sidebar-collapsed', collapsed);
        localStorage.setItem('sidebarCollapsed', collapsed ? '1' : '0');
      }
    });
  }

  if (scrim) {
    scrim.addEventListener('click', function () { root.classList.remove('sidebar-open'); });
  }
})();

/* Collapsible TOC: every section (part) can be collapsed/expanded from its
   title, and every topic (chapter row) can be hidden with its own toggle.
   Hidden topics are restored with the "+N" chip that appears in the part
   title. Both states persist per part/topic id in localStorage. */
(function () {
  var PARTS_KEY = 'tocPartsCollapsed';
  var CHAPTERS_KEY = 'tocChaptersCollapsed';

  function loadMap(key) {
    try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function saveMap(key, map) {
    try { localStorage.setItem(key, JSON.stringify(map)); } catch (e) {}
  }

  var partsMap = loadMap(PARTS_KEY);
  var chaptersMap = loadMap(CHAPTERS_KEY);
  var refreshers = [];

  document.querySelectorAll('.toc-part').forEach(function (part) {
    var title = part.querySelector(':scope > .toc-part-title');
    var list = part.querySelector(':scope > ul');
    if (!title || !list) return;
    var id = part.getAttribute('data-part') || '';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-part-toggle';
    btn.textContent = '\u25BE';
    btn.setAttribute('aria-label', 'Toggle section');
    title.appendChild(btn);

    var chip = null;

    function refresh() {
      var collapsed = part.classList.contains('collapsed');
      btn.textContent = collapsed ? '\u25B8' : '\u25BE';
      btn.setAttribute('aria-expanded', String(!collapsed));
      var hidden = list.querySelectorAll('li.collapsed').length;
      if (hidden > 0) {
        if (!chip) {
          chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'toc-hidden-chip';
          chip.title = 'Show hidden topics';
          title.appendChild(chip);
          chip.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            list.querySelectorAll('li.collapsed').forEach(function (li) {
              var a = li.querySelector('a');
              var cid = a && a.getAttribute('data-chapter-id');
              if (cid) delete chaptersMap[cid];
              li.classList.remove('collapsed');
            });
            saveMap(CHAPTERS_KEY, chaptersMap);
            refresh();
          });
        }
        chip.textContent = '+' + hidden;
      } else if (chip) {
        chip.remove();
        chip = null;
      }
    }

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      part.classList.toggle('collapsed');
      partsMap[id] = part.classList.contains('collapsed');
      saveMap(PARTS_KEY, partsMap);
      refresh();
    });

    /* Never start with the section you are reading collapsed. */
    if (part.querySelector('a[aria-current="page"]')) partsMap[id] = false;
    part.classList.toggle('collapsed', !!partsMap[id]);
    part._tocRefresh = refresh;
    refreshers.push(refresh);
  });

  document.querySelectorAll('.toc-part li').forEach(function (li) {
    var a = li.querySelector('a');
    if (!a) return;
    var id = a.getAttribute('data-chapter-id');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-item-toggle';
    btn.textContent = '\u2212';
    btn.setAttribute('aria-label', 'Toggle topic');
    btn.title = 'Collapse topic';
    li.appendChild(btn);

    if (id && chaptersMap[id]) li.classList.add('collapsed');

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var hidden = !li.classList.contains('collapsed');
      li.classList.toggle('collapsed', hidden);
      if (id) {
        if (hidden) chaptersMap[id] = true;
        else delete chaptersMap[id];
        saveMap(CHAPTERS_KEY, chaptersMap);
      }
      var part = li.closest('.toc-part');
      if (part && part._tocRefresh) part._tocRefresh();
    });
  });

  refreshers.forEach(function (fn) { fn(); });
})();

/* Sidebar tools: chapter filter, saved chapters and position memory. */
(function () {
  function escapeHTML(s) {
    var d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
  }

  // Filter the table of contents as you type.
  var filter = document.getElementById('toc-filter');
  if (filter) {
    filter.addEventListener('input', function () {
      var q = filter.value.trim().toLowerCase();
      document.querySelectorAll('.toc-part').forEach(function (part) {
        var shown = 0;
        part.querySelectorAll('li').forEach(function (li) {
          var a = li.querySelector('a');
          var ok = !q || (a && a.textContent.toLowerCase().indexOf(q) !== -1);
          li.style.display = ok ? '' : 'none';
          if (ok) shown++;
        });
        part.style.display = shown ? '' : 'none';
        if (q && shown) part.classList.remove('collapsed');
      });
    });
  }

  // Saved chapters, stored in localStorage and listed at the top of the TOC.
  var KEY = 'savedChapters';
  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveSaved(map) {
    try { localStorage.setItem(KEY, JSON.stringify(map)); } catch (e) {}
  }
  function renderSaved() {
    var box = document.getElementById('toc-bookmarks');
    if (!box) return;
    var map = loadSaved();
    var keys = Object.keys(map).sort(function (a, b) { return map[b].ts - map[a].ts; });
    if (!keys.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<div class="toc-part-title">Saved</div><ul>' + keys.map(function (k) {
      return '<li><a href="' + map[k].href + '">' + escapeHTML(map[k].title) + '</a></li>';
    }).join('') + '</ul>';
  }

  var chapterId = document.body.getAttribute('data-chapter-id');
  var toggle = document.getElementById('bookmark-toggle');
  if (toggle && chapterId) {
    function syncToggle() {
      var on = !!loadSaved()[chapterId];
      toggle.textContent = on ? 'Saved' : 'Save chapter';
      toggle.classList.toggle('active', on);
      toggle.setAttribute('aria-pressed', String(on));
    }
    toggle.addEventListener('click', function () {
      var map = loadSaved();
      if (map[chapterId]) {
        delete map[chapterId];
      } else {
        map[chapterId] = {
          title: toggle.getAttribute('data-title') || document.title,
          href: location.pathname,
          ts: Date.now()
        };
      }
      saveSaved(map);
      syncToggle();
      renderSaved();
    });
    syncToggle();
  }
  renderSaved();

  // Remember where you were inside a chapter for the life of the tab.
  (function () {
    var key = 'scroll:' + location.pathname;
    if (!location.hash && 'scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    if (!location.hash) {
      try {
        var saved = JSON.parse(sessionStorage.getItem(key) || 'null');
        if (saved && Date.now() - saved.at < 6 * 60 * 60 * 1000 && saved.y > 0) {
          var restore = function () {
            var root = document.documentElement;
            var prev = root.style.scrollBehavior;
            root.style.scrollBehavior = 'auto';
            window.scrollTo(0, saved.y);
            root.style.scrollBehavior = prev;
          };
          if (document.readyState === 'complete') restore();
          else window.addEventListener('load', restore);
        }
      } catch (e) {}
    }
    var timer;
    window.addEventListener('scroll', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        try {
          sessionStorage.setItem(key, JSON.stringify({ y: window.scrollY, at: Date.now() }));
        } catch (e) {}
      }, 250);
    }, { passive: true });
  })();
})();

(function () {
  var toggle = document.getElementById('focus-toggle');
  if (!toggle) return;
  var root = document.documentElement;

  function render() {
    var on = root.classList.contains('focus-mode');
    toggle.classList.toggle('active', on);
    toggle.textContent = on ? 'Exit Focus' : 'Focus';
  }

  if (localStorage.getItem('focusMode') === '1') root.classList.add('focus-mode');
  render();

  toggle.addEventListener('click', function () {
    var on = !root.classList.contains('focus-mode');
    root.classList.toggle('focus-mode', on);
    localStorage.setItem('focusMode', on ? '1' : '0');
    render();
  });
})();

(function () {
  var root = document.documentElement;
  var panel = document.getElementById('prefs-panel');
  var toggle = document.getElementById('prefs-toggle');
  if (!panel || !toggle) return;

  var DEFAULTS = { font: 'sans', size: 16, leading: 1.7, measure: 72, bold: false, justify: false, codeScale: 1, hyphen: false, letter: 1, para: 1, contrast: false, wide: false };
  var FONTS = {
    sans: 'var(--sans)',
    serif: '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, "Liberation Serif", serif',
    mono: 'var(--mono)'
  };
  // One-click bundles for common reading situations. They only set the
  // text controls; the theme is applied by clicking its own button.
  var PRESETS = {
    comfort: { font: 'sans', size: 17, leading: 1.8, measure: 70, bold: false, justify: false, codeScale: 1, hyphen: false, theme: 'light' },
    compact: { font: 'sans', size: 15, leading: 1.55, measure: 82, bold: false, justify: false, codeScale: 0.95, hyphen: false, theme: 'light' },
    large: { font: 'sans', size: 21, leading: 1.9, measure: 60, bold: false, justify: false, codeScale: 1.15, hyphen: false, theme: 'light' },
    night: { font: 'sans', size: 17, leading: 1.75, measure: 72, bold: false, justify: false, codeScale: 1, hyphen: false, theme: 'dark' }
  };

  var els = {
    font: document.getElementById('prefs-font'),
    size: document.getElementById('prefs-size'),
    sizeOut: document.getElementById('prefs-size-out'),
    leading: document.getElementById('prefs-leading'),
    leadingOut: document.getElementById('prefs-leading-out'),
    measure: document.getElementById('prefs-measure'),
    measureOut: document.getElementById('prefs-measure-out'),
    code: document.getElementById('prefs-code'),
    codeOut: document.getElementById('prefs-code-out'),
    letter: document.getElementById('prefs-letter'),
    letterOut: document.getElementById('prefs-letter-out'),
    para: document.getElementById('prefs-para'),
    paraOut: document.getElementById('prefs-para-out'),
    bold: document.getElementById('prefs-bold'),
    justify: document.getElementById('prefs-justify'),
    hyphen: document.getElementById('prefs-hyphen'),
    contrast: document.getElementById('prefs-contrast'),
    wide: document.getElementById('prefs-wide'),
    presets: document.getElementById('prefs-presets'),
    reset: document.getElementById('prefs-reset')
  };

  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  function load() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem('readerPrefs') || '{}') || {}; } catch (e) {}
    var p = Object.assign({}, DEFAULTS, saved);
    // One-time migration from the old A-/A+ scale and the Justify button.
    if (saved.size == null) {
      var legacyScale = parseFloat(localStorage.getItem('readerFontScale'));
      if (!isNaN(legacyScale)) p.size = Math.round(14 * legacyScale);
    }
    if (saved.justify == null && localStorage.getItem('justifyText') === '1') p.justify = true;
    p.size = clamp(p.size, 13, 30);
    p.leading = clamp(p.leading, 1.3, 2.2);
    p.measure = clamp(p.measure, 50, 95);
    p.codeScale = clamp(p.codeScale, 0.8, 1.3);
    p.letter = clamp(p.letter, 0, 2);
    p.para = clamp(p.para, 0, 2);
    return p;
  }

  var prefs = load();

  function save() {
    try { localStorage.setItem('readerPrefs', JSON.stringify(prefs)); } catch (e) {}
  }

  function apply() {
    root.style.setProperty('--reader-font', FONTS[prefs.font] || FONTS.sans);
    root.style.setProperty('--reader-font-size', prefs.size + 'px');
    root.style.setProperty('--reader-leading', String(prefs.leading));
    root.style.setProperty('--reader-measure', prefs.measure + 'ch');
    root.style.setProperty('--reader-weight', prefs.bold ? '600' : '400');
    root.style.setProperty('--reader-code-scale', String(prefs.codeScale));
    root.style.setProperty('--reader-letter', ['-0.01em', '0em', '0.03em'][prefs.letter] || '0em');
    root.style.setProperty('--reader-para', ['0.4', '1', '1.8'][prefs.para] || '1');
    root.classList.toggle('justify-text', !!prefs.justify);
    root.classList.toggle('hyphenate', !!prefs.hyphen);
    root.classList.toggle('high-contrast', !!prefs.contrast);
    root.classList.toggle('wide-mode', !!prefs.wide);
    sync();
  }

  function sync() {
    if (els.size) { els.size.value = prefs.size; els.sizeOut.textContent = prefs.size + ' px'; }
    if (els.leading) { els.leading.value = prefs.leading; els.leadingOut.textContent = Number(prefs.leading).toFixed(2); }
    if (els.measure) { els.measure.value = prefs.measure; els.measureOut.textContent = prefs.measure + ' ch'; }
    if (els.code) { els.code.value = prefs.codeScale; els.codeOut.textContent = Math.round(prefs.codeScale * 100) + '%'; }
    if (els.letter) { els.letter.value = prefs.letter; els.letterOut.textContent = ['Tight', 'Normal', 'Wide'][prefs.letter]; }
    if (els.para) { els.para.value = prefs.para; els.paraOut.textContent = ['Tight', 'Normal', 'Airy'][prefs.para]; }
    if (els.bold) els.bold.checked = !!prefs.bold;
    if (els.justify) els.justify.checked = !!prefs.justify;
    if (els.hyphen) els.hyphen.checked = !!prefs.hyphen;
    if (els.contrast) els.contrast.checked = !!prefs.contrast;
    if (els.wide) els.wide.checked = !!prefs.wide;
    if (els.font) Array.prototype.forEach.call(els.font.querySelectorAll('button[data-value]'), function (b) {
      var on = b.getAttribute('data-value') === prefs.font;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function changed() { apply(); save(); }
  apply();

  if (els.size) els.size.addEventListener('input', function () { prefs.size = parseInt(this.value, 10) || DEFAULTS.size; changed(); });
  if (els.leading) els.leading.addEventListener('input', function () { prefs.leading = parseFloat(this.value) || DEFAULTS.leading; changed(); });
  if (els.measure) els.measure.addEventListener('input', function () { prefs.measure = parseInt(this.value, 10) || DEFAULTS.measure; changed(); });
  if (els.code) els.code.addEventListener('input', function () { prefs.codeScale = parseFloat(this.value) || DEFAULTS.codeScale; changed(); });
  if (els.letter) els.letter.addEventListener('input', function () { prefs.letter = parseInt(this.value, 10); changed(); });
  if (els.para) els.para.addEventListener('input', function () { prefs.para = parseInt(this.value, 10); changed(); });
  if (els.contrast) els.contrast.addEventListener('change', function () { prefs.contrast = this.checked; changed(); });
  if (els.wide) els.wide.addEventListener('change', function () { prefs.wide = this.checked; changed(); });
  if (els.bold) els.bold.addEventListener('change', function () { prefs.bold = this.checked; changed(); });
  if (els.justify) els.justify.addEventListener('change', function () { prefs.justify = this.checked; changed(); });
  if (els.hyphen) els.hyphen.addEventListener('change', function () { prefs.hyphen = this.checked; changed(); });
  if (els.presets) els.presets.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-preset]');
    if (!btn) return;
    var preset = Object.assign({}, PRESETS[btn.getAttribute('data-preset')] || {});
    var theme = preset.theme;
    delete preset.theme;
    prefs = Object.assign({}, DEFAULTS, preset);
    var themeBtn = document.querySelector('#prefs-theme button[data-value="' + theme + '"]');
    if (themeBtn) themeBtn.click();
    changed();
  });
  if (els.font) els.font.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-value]');
    if (!btn) return;
    prefs.font = btn.getAttribute('data-value');
    changed();
  });
  if (els.reset) els.reset.addEventListener('click', function () {
    prefs = Object.assign({}, DEFAULTS);
    changed();
  });

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) panel.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', function (e) {
    e.stopPropagation();
    setOpen(panel.hidden);
  });
  var close = document.getElementById('prefs-close');
  if (close) close.addEventListener('click', function () { setOpen(false); toggle.focus(); });
  document.addEventListener('click', function (e) {
    if (panel.hidden) return;
    if (panel.contains(e.target) || toggle.contains(e.target)) return;
    setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { setOpen(false); toggle.focus(); }
  });
})();

(function () {
  var STORAGE_KEY = 'readChapters';
  var LAST_READ_KEY = 'lastRead';

  function escapeText(s) {
    var div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function getReadMap() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  function applyReadMarks() {
    var map = getReadMap();
    document.querySelectorAll('[data-chapter-id]').forEach(function (a) {
      a.classList.toggle('read', !!map[a.getAttribute('data-chapter-id')]);
    });
    var progress = document.getElementById('toc-progress');
    var total = document.querySelectorAll('.toc-part a[data-chapter-id]').length;
    if (progress && total) {
      progress.textContent = Object.keys(map).length + ' / ' + total + ' chapters read';
    }
  }

  function markRead(chapterId) {
    if (!chapterId) return;
    var map = getReadMap();
    if (map[chapterId]) return;
    map[chapterId] = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    applyReadMarks();
  }

  applyReadMarks();

  var pageType = document.body.getAttribute('data-page-type');
  var chapterId = document.body.getAttribute('data-chapter-id');

  if (pageType === 'chapter' && chapterId) {
    localStorage.setItem(LAST_READ_KEY, JSON.stringify({
      chapterId: chapterId,
      href: window.location.href,
      title: document.title.replace(' — Networking with Go, Made Easy', ''),
      ts: Date.now()
    }));

    var sentinel = document.querySelector('.read-sentinel');
    if (sentinel && 'IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            markRead(chapterId);
            observer.disconnect();
          }
        });
      }, { rootMargin: '0px 0px -10% 0px' });
      observer.observe(sentinel);
    }
  }

  if (pageType === 'index') {
    var last = null;
    try { last = JSON.parse(localStorage.getItem(LAST_READ_KEY) || 'null'); } catch (e) {}
    if (last && last.href) {
      var h1 = document.querySelector('.reader-content h1');
      if (h1) {
        var banner = document.createElement('div');
        banner.className = 'continue-reading';
        banner.innerHTML =
          '<div><span class="cr-label">Continue reading</span>' +
          '<span class="cr-title">' + escapeText(last.title || 'your last chapter') + '</span></div>' +
          '<a class="btn-continue" href="' + last.href + '">Resume &rarr;</a>';
        h1.insertAdjacentElement('afterend', banner);
      }
    }
  }
})();

(function () {
  var AUTHOR = 'Flores Salazar, O.';
  var YEAR = '2025';
  var BOOK_TITLE = 'Networking with Go, Made Easy';

  function esc(s) {
    var d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  function nearestHeadingElement() {
    var sel = window.getSelection();
    if (!sel.rangeCount) return null;
    var node = sel.anchorNode;
    var el = node && node.nodeType === 3 ? node.parentElement : node;
    if (!el) return null;
    if (el.matches && el.matches('h2, h3')) return el;
    var parentHeading = el.closest('h2, h3');
    if (parentHeading) return parentHeading;
    var section = el.closest('section[id^="section-"]');
    if (!section) return null;
    var headings = section.querySelectorAll('h2, h3');
    var nearest = null;
    for (var i = 0; i < headings.length; i++) {
      if (headings[i].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) {
        nearest = headings[i];
      }
    }
    return nearest;
  }

  document.addEventListener('copy', function (e) {
    var text = window.getSelection().toString().trim();
    if (!text) return;

    var node = window.getSelection().anchorNode;
    var el = node && node.nodeType === 3 ? node.parentElement : node;
    if (!el || !el.closest('.reader-content')) return;

    var h1 = document.querySelector('.reader-content section h1');
    if (!h1) return;
    var chapter = h1.textContent.trim();

    var headingEl = nearestHeadingElement();
    var heading = headingEl ? headingEl.textContent.trim() : '';
    var link = document.querySelector('link[rel="canonical"]');
    var url = link ? link.getAttribute('href') : '';
    if (url && headingEl && headingEl.id) {
      url += '#' + headingEl.id;
    }

    var source = AUTHOR + ' (' + YEAR + '). ' + chapter;
    if (heading) source += ' (' + heading + ')';
    source += '. In ' + BOOK_TITLE + '. ' + url;

    var plain = '\u201c' + text + '\u201d\n\n\u2014 ' + source;

    var eChapter = esc(chapter);
    var eHeading = esc(heading);
    var eURL = esc(url);
    var html = '<blockquote style="margin:0 0 6px 0;padding:8px 16px;border-left:3px solid #999;color:var(--pdf-muted,#666);font-family:system-ui,sans-serif;font-size:10.5pt;line-height:1.6;"><p style="margin:0;">' + esc(text) + '</p></blockquote><p style="margin:0;font-family:system-ui,sans-serif;font-size:10pt;line-height:1.5;color:var(--pdf-muted,#444);">\u2014 ' + eChapter + (eHeading ? ' <span style="color:#888;">(' + eHeading + ')</span>' : '') + '. In <em>' + BOOK_TITLE + '</em>. <a href="' + eURL + '">' + eURL + '</a></p>';

    e.clipboardData.setData('text/plain', plain);
    e.clipboardData.setData('text/html', html);
    e.preventDefault();

    var toast = document.getElementById('copy-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'copy-toast';
      toast.className = 'copy-toast';
      toast.textContent = 'Copied with APA citation';
      document.body.appendChild(toast);
    }
    toast.classList.add('visible');
    clearTimeout(toast._hide);
    toast._hide = setTimeout(function () { toast.classList.remove('visible'); }, 2000);
  });
})();

/* Fixed reading-progress bar along the top edge of the page. */
(function () {
  var bar = document.getElementById('reading-progress');
  if (!bar) return;
  function update() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* Keyboard navigation: [ previous chapter, ] next chapter. */
(function () {
  function isTyping(e) {
    var t = e.target;
    if (!t) return false;
    return /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
  }
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e)) return;
    var k = e.key;
    if (k === '[') {
      var prev = document.querySelector('.chapter-nav-prev');
      if (prev) { e.preventDefault(); prev.click(); }
    } else if (k === ']') {
      var next = document.querySelector('.chapter-nav-next');
      if (next) { e.preventDefault(); next.click(); }
    }
  });
})();

/* "Copy link to section" button appended to every h2/h3. */
(function () {
  var content = document.querySelector('.reader-content');
  if (!content) return;

  function toast(msg) {
    var t = document.getElementById('copy-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'copy-toast';
      t.className = 'copy-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('visible');
    clearTimeout(t._hide);
    t._hide = setTimeout(function () { t.classList.remove('visible'); }, 1600);
  }

  content.querySelectorAll('h2, h3').forEach(function (h) {
    if (!h.id) return;
    var a = document.createElement('a');
    a.className = 'heading-link';
    a.href = '#' + h.id;
    a.setAttribute('aria-label', 'Link to ' + h.textContent.trim());
    a.title = 'Copy link to section';
    a.textContent = '\u00B6';
    h.appendChild(a);
  });

  content.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('.heading-link') : null;
    if (!a) return;
    e.preventDefault();
    var url = window.location.href.split('#')[0] + a.getAttribute('href');
    function done() {
      toast('Section link copied');
      window.location.hash = a.getAttribute('href');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { done(); });
    } else {
      done();
    }
  });
})();

/* Copy button on every code block. */
(function () {
  var content = document.querySelector('.reader-content');
  if (!content || !navigator.clipboard) return;
  content.querySelectorAll('pre > code').forEach(function (code) {
    var pre = code.parentElement;
    if (code.classList.contains('language-mermaid')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-code';
    btn.textContent = 'Copy';
    btn.setAttribute('aria-label', 'Copy code');
    btn.addEventListener('click', function () {
      navigator.clipboard.writeText(code.textContent).then(function () {
        btn.textContent = 'Copied';
        setTimeout(function () { btn.textContent = 'Copy'; }, 1500);
      });
    });
    pre.appendChild(btn);
  });
})();

/* Estimated reading time for chapter pages (~200 wpm). */
(function () {
  var el = document.getElementById('reading-time');
  if (!el) return;
  var content = document.querySelector('.reader-content');
  if (!content) return;
  var clone = content.cloneNode(true);
  clone.querySelectorAll('pre, code, script, style, .breadcrumb, .share-bar, .chapter-nav, .continue-reading, .heading-link').forEach(function (n) {
    if (n.parentNode) n.parentNode.removeChild(n);
  });
  var words = (clone.textContent || '').trim().split(/\s+/).filter(Boolean).length;
  var suffix = document.documentElement.lang === 'es' ? ' min de lectura' : ' min read';
  el.textContent = '\u00b7 ' + Math.max(1, Math.round(words / 200)) + suffix;
})();

/* Per-page notes panel, autosaved to localStorage. */
(function () {
  var panel = document.getElementById('notes-panel');
  var scrim = document.getElementById('notes-scrim');
  var toggle = document.getElementById('notes-toggle');
  var closeBtn = document.getElementById('notes-close');
  var text = document.getElementById('notes-text');
  var status = document.getElementById('notes-status');
  if (!panel || !text) return;

  var pageKey = document.body.getAttribute('data-chapter-id') ||
                document.body.getAttribute('data-page-type') ||
                'page';
  var KEY = 'nwgNotes';

  function loadAll() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function save() {
    var all = loadAll();
    all[pageKey] = text.value;
    localStorage.setItem(KEY, JSON.stringify(all));
    if (status) {
      status.textContent = 'Saved';
      clearTimeout(save._t);
      save._t = setTimeout(function () { status.textContent = ''; }, 1500);
    }
  }

  text.value = loadAll()[pageKey] || '';
  text.addEventListener('input', save);

  function open() {
    panel.hidden = false;
    scrim.hidden = false;
    toggle.classList.add('active');
    text.focus();
  }
  function closePanel() {
    panel.hidden = true;
    scrim.hidden = true;
    toggle.classList.remove('active');
  }
  if (toggle) toggle.addEventListener('click', function () { panel.hidden ? open() : closePanel(); });
  if (closeBtn) closeBtn.addEventListener('click', closePanel);
  if (scrim) scrim.addEventListener('click', closePanel);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) closePanel();
  });
})();

/* PDF button: point at the actual release asset, not the releases page and
   not window.print(). Asset names are versioned (networking-with-go-v1.1.0.pdf),
   so the URL comes from the GitHub API; the static href is the releases page
   and stays usable if the API call fails or is rate-limited. Cached for six
   hours because every reader page asks for it. */
(function () {
  var btn = document.getElementById('print-pdf');
  if (!btn) return;
  var KEY = 'latestPdf';
  var TTL = 6 * 60 * 60 * 1000;

  function use(url, version) {
    if (!url) return;
    btn.href = url;
    if (version) btn.title = 'Download the book PDF (' + version + ')';
  }

  try {
    var cached = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (cached && cached.url && Date.now() - cached.at < TTL) {
      use(cached.url, cached.version);
      return;
    }
  } catch (e) {}

  fetch('https://api.github.com/repos/sazardev/networking-with-go/releases/latest')
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data || !data.assets) return;
      var asset = null;
      for (var i = 0; i < data.assets.length; i++) {
        if (/\.pdf$/i.test(data.assets[i].name)) { asset = data.assets[i]; break; }
      }
      if (!asset) return;
      use(asset.browser_download_url, data.tag_name);
      try {
        localStorage.setItem(KEY, JSON.stringify({
          url: asset.browser_download_url, version: data.tag_name, at: Date.now()
        }));
      } catch (e) {}
    })
    .catch(function () {});
})();

/* Copy canonical link from the chapter share bar. */
(function () {
  var btn = document.getElementById('share-copy');
  if (!btn) return;
  var canonical = document.querySelector('link[rel="canonical"]');
  var url = canonical ? canonical.getAttribute('href') : window.location.href;
  btn.addEventListener('click', function () {
    function done() {
      btn.textContent = 'Copied!';
      setTimeout(function () { btn.textContent = 'Copy link'; }, 1500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { done(); });
    } else {
      done();
    }
  });
})();

/* Speculative prefetch: warm a chapter page when its link is hovered or
   focused, and the next chapter once this one is idle. Same-origin only, and
   each URL is requested at most once. Browsers without prefetch support
   simply ignore the injected <link>. */
(function () {
  if (!window.fetch) return;
  var seen = {};
  function prefetch(href) {
    try {
      var u = new URL(href, location.href);
      if (u.origin !== location.origin || seen[u.href]) return;
      seen[u.href] = true;
      var l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = u.href;
      l.setAttribute('as', 'document');
      document.head.appendChild(l);
    } catch (e) {}
  }
  function fromEvent(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (a) prefetch(a.getAttribute('href'));
  }
  document.addEventListener('pointerover', fromEvent, { passive: true });
  document.addEventListener('focusin', fromEvent);
  var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 1200); };
  idle(function () {
    var next = document.querySelector('.chapter-nav-next');
    if (next) prefetch(next.getAttribute('href'));
  });
})();

/* Back-to-top control, shown after the reader has scrolled a screenful. */
(function () {
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'back-to-top';
  btn.setAttribute('aria-label', 'Back to top');
  btn.textContent = '\u2191';
  document.body.appendChild(btn);
  function update() {
    btn.classList.toggle('visible', window.scrollY > 600);
  }
  window.addEventListener('scroll', update, { passive: true });
  btn.addEventListener('click', function () {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });
  update();
})();

/* On-demand CDN assets: Mermaid only on pages with diagrams, Prism only on
   pages with code. Most chapters therefore ship far less JavaScript than when
   every page loaded both libraries up front. */
(function () {
  var CDN = 'https://cdn.jsdelivr.net/npm/';

  function load(src, done) {
    var s = document.createElement('script');
    s.src = src;
    s.onload = done;
    s.onerror = function () { console.warn('Failed to load', src); };
    document.head.appendChild(s);
  }

  function loadMermaid() {
    load(CDN + 'mermaid@11/dist/mermaid.min.js', function () {
      mermaid.initialize({ startOnLoad: false });
      document.querySelectorAll('code.language-mermaid').forEach(function (c) {
        var p = c.closest('pre');
        p.className = 'mermaid';
        p.textContent = c.textContent;
      });
      mermaid.run();
    });
  }

  function loadPrism() {
    load(CDN + 'prismjs@1.29.0/prism.min.js', function () {
      load(CDN + 'prismjs@1.29.0/components/prism-go.min.js', function () {
        // Richer Go tokens for a more visible grayscale: exported
        // identifiers become class-name, map/literal keys property, and the
        // package name gets its own token.
        if (window.Prism && Prism.languages.go) {
          var g = Prism.languages.go;
          g.exported = { pattern: /\b[A-Z][\w]*\b/, alias: 'class-name' };
          g.mapKey = { pattern: /\b[a-zA-Z_][\w]*(?=\s*:)/, alias: 'property' };
          Prism.languages.insertBefore(g, 'keyword', {
            packageStmt: {
              pattern: /\bpackage\s+[a-z_][\w]*/,
              inside: { keyword: /\bpackage\b/, 'class-name': /\b[a-z_][\w]*$/ }
            }
          });
        }
        load(CDN + 'prismjs@1.29.0/plugins/autoloader/prism-autoloader.min.js', function () {
          if (window.Prism && Prism.plugins.autoloader) {
            Prism.plugins.autoloader.languages_path = CDN + 'prismjs@1.29.0/components/';
          }
          Prism.highlightAll();
        });
      });
    });
  }

  if (document.querySelector('code.language-mermaid')) loadMermaid();
  if (document.querySelector('pre code[class*="language-"]:not(.language-mermaid)')) loadPrism();
})();

/* Service worker: register with this build's id, watch for a newer build, and
   offer a refresh plus a "what's new" list generated from recent commits. */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var build = window.READER_BUILD || 'dev';
  var base = window.READER_BASE || '';
  var root = window.READER_ROOT || (base + '../');
  var refreshing = false;

  function escapeHTML(s) {
    var d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
  }

  function loadWhatsNew(panel) {
    if (panel.getAttribute('data-loaded')) return;
    fetch(root + 'whats-new.json')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var entries = (data.entries || []).slice(0, 6);
        if (!entries.length) {
          panel.textContent = 'No recent changes recorded.';
          return;
        }
        panel.innerHTML = entries.map(function (e) {
          var date = (e.date || '').slice(0, 10);
          var chapters = (e.chapters || []).map(function (c) {
            return '<a href="' + root + c.url + '">' + escapeHTML(c.title) + '</a>';
          }).join(', ');
          return '<div class="ub-entry">' +
            '<div class="ub-entry-head"><span class="ub-date">' + date + '</span>' +
            '<span class="ub-subject">' + escapeHTML(e.subject) + '</span></div>' +
            '<div class="ub-chapters">' + chapters + '</div></div>';
        }).join('');
        panel.setAttribute('data-loaded', '1');
      })
      .catch(function () { panel.textContent = 'Could not load the change list.'; });
  }

  function isDismissed(newBuild) {
    try {
      if (newBuild && localStorage.getItem('dismissedBuild') === newBuild) return true;
      if (sessionStorage.getItem('updateDismissed') === '1') return true;
    } catch (e) {}
    return false;
  }
  function dismiss(newBuild) {
    try {
      if (newBuild) localStorage.setItem('dismissedBuild', newBuild);
      sessionStorage.setItem('updateDismissed', '1');
    } catch (e) {}
  }
  // A reload that drops the service worker and adds a query string, so the
  // browser has to hit the network instead of answering from a stale cache.
  function freshReload() {
    var u = new URL(location.href);
    u.searchParams.set('fresh', String(Date.now()));
    var go = function () { location.replace(u.toString()); };
    if (navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration()
        .then(function (r) { return r ? r.unregister() : null; })
        .then(go, go);
    } else {
      go();
    }
  }

  function showUpdate(reg, newBuild) {
    if (document.getElementById('update-banner') || isDismissed(newBuild)) return;
    var el = document.createElement('div');
    el.id = 'update-banner';
    el.className = 'update-banner';
    el.setAttribute('role', 'status');
    el.innerHTML =
      '<div class="ub-main"><strong>A new version of the book is available.</strong>' +
      '<div class="ub-actions">' +
      '<a class="ub-all" href="' + root + 'read/whats-new/index.html">All changes</a>' +
      '<button type="button" class="ub-whats">What&rsquo;s new</button>' +
      '<button type="button" class="ub-refresh">Refresh</button>' +
      '<button type="button" class="ub-close" aria-label="Dismiss">&times;</button>' +
      '</div></div><div class="ub-list" hidden></div>';
    document.body.appendChild(el);

    var panel = el.querySelector('.ub-list');
    el.querySelector('.ub-whats').addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) loadWhatsNew(panel);
    });
    el.querySelector('.ub-close').addEventListener('click', function () {
      dismiss(newBuild);
      el.remove();
    });
    el.querySelector('.ub-refresh').addEventListener('click', function () {
      dismiss(newBuild);
      refreshing = true;
      if (reg && reg.waiting) reg.waiting.postMessage('SKIP_WAITING');
      freshReload();
    });
  }

  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (refreshing) freshReload();
  });

  window.addEventListener('load', function () {
    navigator.serviceWorker.register(root + 'sw.js?v=' + encodeURIComponent(build))
      .then(function (reg) {
        function watch(worker) {
          if (!worker) return;
          worker.addEventListener('statechange', function () {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdate(reg);
            }
          });
        }
        if (reg.installing) watch(reg.installing);
        reg.addEventListener('updatefound', function () { watch(reg.installing); });
        if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg);

        // The registration URL carries this build's id, so a reload after a
        // deploy installs the new worker. To discover that deploy while the
        // page is open, poll the (tiny) change feed with a cache-busting
        // query and compare build ids.
        function checkVersion() {
          fetch(root + 'whats-new.json?ts=' + Date.now(), { cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (data) {
              if (data && data.build && data.build !== build &&
                  !isDismissed(data.build)) {
                showUpdate(reg, data.build);
              }
            })
            .catch(function () {});
        }
        checkVersion();
        setInterval(checkVersion, 15 * 60 * 1000);
        document.addEventListener('visibilitychange', function () {
          if (!document.hidden) checkVersion();
        });
      })
      .catch(function (e) { console.warn('SW registration failed', e); });
  });
})();

/* GitHub-backed discussion: comment and rating links open a prefilled
   issue, the star count comes from the public API (cached), and existing
   chapter threads are listed inline. */
(function () {
  var box = document.getElementById('gh-actions');
  if (!box) return;
  var REPO = 'sazardev/networking-with-go';
  var repoURL = 'https://github.com/' + REPO;
  var title = box.getAttribute('data-title') || document.title;
  var pageURL = box.getAttribute('data-url') || location.href;

  function issueURL(kind, rating) {
    var issueTitle = kind === 'rating'
      ? '[Rating ' + rating + '/5] ' + title
      : '[Chapter] ' + title;
    var body = 'Chapter: ' + title + '\n' + pageURL + '\n\n';
    body += kind === 'rating'
      ? 'My rating: ' + rating + '/5\n\nWhat I thought: '
      : 'What I thought: ';
    return repoURL + '/issues/new?title=' + encodeURIComponent(issueTitle) +
      '&body=' + encodeURIComponent(body);
  }

  var comment = document.getElementById('gh-comment');
  if (comment) comment.href = issueURL('chapter');

  box.querySelectorAll('[data-rate]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.open(issueURL('rating', btn.getAttribute('data-rate')),
        '_blank', 'noopener');
    });
  });

  // Star count: at most one API call every six hours, cached locally.
  var stars = document.getElementById('gh-stars');
  var KEY = 'ghRepoStars';
  var cachedStars = null;
  function showStars(n) {
    if (stars && typeof n === 'number') {
      stars.textContent = '\u00b7 ' + n.toLocaleString('en-US');
    }
  }
  try {
    cachedStars = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) { cachedStars = null; }
  if (cachedStars && Date.now() - cachedStars.at < 6 * 60 * 60 * 1000) {
    showStars(cachedStars.n);
  } else {
    fetch('https://api.github.com/repos/' + REPO)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return;
        showStars(data.stargazers_count);
        try {
          localStorage.setItem(KEY, JSON.stringify({
            n: data.stargazers_count, at: Date.now()
          }));
        } catch (e) {}
      })
      .catch(function () {});
  }

  // Existing threads for this chapter, read-only, cached per session.
  var list = document.getElementById('gh-issues');
  if (!list) return;
  var SKEY = 'ghIssues:' + title;
  function escapeHTML(s) {
    var d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }
  function render(items) {
    list.hidden = false;
    if (!items.length) {
      list.innerHTML = '<span class="gh-none">No threads yet. Start the first one above.</span>';
      return;
    }
    list.innerHTML = items.slice(0, 3).map(function (it) {
      return '<div class="gh-issue"><a href="' + it.html_url +
        '" target="_blank" rel="noopener">#' + it.number + ' ' +
        escapeHTML(it.title) + '</a><span class="meta">' + it.comments +
        (it.comments === 1 ? ' comment' : ' comments') + '</span></div>';
    }).join('');
  }
  var saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(SKEY) || 'null');
  } catch (e) { saved = null; }
  if (saved && Date.now() - saved.at < 10 * 60 * 1000) {
    render(saved.items);
  } else {
    var clean = title.replace(/"/g, '');
    var q = encodeURIComponent('repo:' + REPO + ' in:title "' + clean + '"');
    fetch('https://api.github.com/search/issues?q=' + q)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.items) return;
        var items = data.items.map(function (it) {
          return {
            number: it.number, title: it.title,
            comments: it.comments, html_url: it.html_url
          };
        });
        render(items);
        try {
          sessionStorage.setItem(SKEY, JSON.stringify({
            at: Date.now(), items: items
          }));
        } catch (e) {}
      })
      .catch(function () {});
  }
})();

/* Language picker in the reader header. */
(function () {
  var sel = document.getElementById('lang-select');
  if (!sel) return;
  sel.addEventListener('change', function () {
    if (sel.value) location.href = sel.value;
  });
})();

/* Selection tools: select text in a chapter to copy it, cite it, or export
   it as a styled PNG quote card or a printable PDF. */
(function () {
  var content = document.querySelector('.reader-content');
  if (!content) return;

  var bar = document.createElement('div');
  bar.className = 'sel-tools';
  bar.hidden = true;
  bar.innerHTML =
    '<button type="button" data-act="copy">Copy</button>' +
    '<button type="button" data-act="cite">Cite</button>' +
    '<button type="button" data-act="png">PNG</button>' +
    '<button type="button" data-act="pdf">PDF</button>';
  document.body.appendChild(bar);

  var current = '';

  function hide() {
    bar.hidden = true;
    current = '';
  }

  function chapterTitle() {
    var h1 = content.querySelector('section h1') || content.querySelector('h1');
    return h1 ? h1.textContent.trim() : document.title;
  }

  function pageURL() {
    var l = document.querySelector('link[rel="canonical"]');
    return l ? l.getAttribute('href') : location.href;
  }

  function escapeHTML(s) {
    var d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  function show(rect) {
    bar.hidden = false;
    var bw = bar.offsetWidth, bh = bar.offsetHeight;
    var left = Math.min(
      Math.max(8, rect.left + rect.width / 2 - bw / 2),
      window.innerWidth - bw - 8
    );
    var top = rect.top - bh - 8;
    if (top < 8) top = rect.bottom + 8;
    bar.style.left = left + 'px';
    bar.style.top = (top + window.scrollY) + 'px';
  }

  document.addEventListener('selectionchange', function () {
    var sel = window.getSelection();
    var text = sel ? sel.toString().trim() : '';
    if (!text || !sel.rangeCount) { hide(); return; }
    var node = sel.anchorNode;
    var el = node && node.nodeType === 3 ? node.parentElement : node;
    if (!el || !el.closest || !el.closest('.reader-content')) { hide(); return; }
    current = text;
    var rect = sel.getRangeAt(0).getBoundingClientRect();
    if (rect && (rect.width || rect.height)) show(rect);
  });

  document.addEventListener('click', function (e) {
    if (!bar.contains(e.target)) hide();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') hide();
  });
  window.addEventListener('scroll', hide, { passive: true });
  // Keep the selection alive while the toolbar handles a click.
  bar.addEventListener('mousedown', function (e) { e.preventDefault(); });

  function flash(btn, label) {
    var old = btn.textContent;
    btn.textContent = label;
    setTimeout(function () { btn.textContent = old; }, 1400);
  }

  function wrap(ctx, text, maxWidth) {
    var words = text.split(/\s+/), lines = [], line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  // drawCard paints a 900px-wide quote card on a canvas, in the reader's
  // current theme colors, and returns it once fonts are ready.
  function drawCard() {
    return (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
      var cs = getComputedStyle(document.documentElement);
      var bg = cs.getPropertyValue('--bg').trim() || '#ffffff';
      var fg = cs.getPropertyValue('--fg').trim() || '#0a0a0a';
      var W = 900, pad = 64, dpr = 2;
      var quote = current.replace(/\s+/g, ' ');
      var c = document.createElement('canvas');
      var ctx = c.getContext('2d');
      var bodyFont = '27px "Geist", sans-serif';
      var metaFont = '15px "Geist Mono", monospace';

      ctx.font = bodyFont;
      var lines = wrap(ctx, quote, W - pad * 2);
      var lineH = 40;
      var H = pad * 2 + 60 + lines.length * lineH + 96;

      c.width = W * dpr;
      c.height = H * dpr;
      ctx.scale(dpr, dpr);

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = fg;
      ctx.lineWidth = 1;
      ctx.strokeRect(20.5, 20.5, W - 41, H - 41);

      ctx.fillStyle = fg;
      ctx.font = metaFont;
      ctx.fillText('net/go.book', pad, pad + 6);

      ctx.font = '64px Georgia, serif';
      ctx.fillText('\u201c', pad - 4, pad + 62);

      ctx.font = bodyFont;
      var y = pad + 62 + 44;
      lines.forEach(function (l) {
        ctx.fillText(l, pad, y);
        y += lineH;
      });

      ctx.font = metaFont;
      ctx.globalAlpha = 0.7;
      ctx.fillText(chapterTitle().slice(0, 70), pad, H - pad - 26);
      ctx.fillText('Networking with Go, Made Easy \u00b7 Omar Flores Salazar',
        pad, H - pad - 2);
      return c;
    });
  }

  function exportPNG() {
    return drawCard().then(function (canvas) {
      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) {
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'quote-' + Date.now() + '.png';
          a.style.display = 'none';
          // The synthetic click must not bubble: the document handler would
          // read it as "clicked outside" and hide the toolbar.
          a.addEventListener('click', function (ev) { ev.stopPropagation(); });
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
          resolve(a.download);
        }, 'image/png');
      });
    });
  }

  function exportPDF() {
    var w = window.open('', '_blank');
    if (!w) return;
    var html = '<!doctype html><html><head><meta charset="utf-8"><title>Quote</title><style>' +
      '@page{margin:18mm}body{margin:0;font-family:Georgia,serif;color:#000}' +
      '.card{border:1px solid #000;padding:18mm 16mm;max-width:180mm}' +
      '.brand{font-family:monospace;font-size:10pt;letter-spacing:.08em}' +
      '.quote{font-size:15pt;line-height:1.6;margin:14mm 0 10mm}' +
      '.meta{font-family:monospace;font-size:8.5pt;color:#444}' +
      '</style></head><body><div class="card"><div class="brand">net/go.book</div>' +
      '<div class="quote">\u201c' + escapeHTML(current) + '\u201d</div>' +
      '<div class="meta">' + escapeHTML(chapterTitle()) + '<br>Networking with Go, Made Easy \u00b7 Omar Flores Salazar<br>' +
      escapeHTML(pageURL()) + '</div></div>' +
      '<script>window.onload=function(){window.print()}<\/script></body></html>';
    w.document.write(html);
    w.document.close();
  }

  bar.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn || !current) return;
    var act = btn.getAttribute('data-act');
    if (act === 'copy') {
      navigator.clipboard.writeText(current).then(function () { flash(btn, 'Copied'); });
    } else if (act === 'cite') {
      var apa = '\u201c' + current + '\u201d (' + chapterTitle() + '). ' +
        'Flores Salazar, O. Networking with Go, Made Easy. ' + pageURL();
      navigator.clipboard.writeText(apa).then(function () { flash(btn, 'Cited'); });
    } else if (act === 'png') {
      exportPNG().then(function () { flash(btn, 'Saved'); });
    } else if (act === 'pdf') {
      exportPDF();
    }
  });
})();

/* Newsletter signup (reader index). Endpoint is configured per-site via
   window.SUBSCRIBE_ENDPOINT; until then the form directs to the RSS feed. */
(function () {
  var form = document.getElementById('subscribe-form');
  var status = document.getElementById('subscribe-status');
  var ENDPOINT = window.SUBSCRIBE_ENDPOINT || '';
  if (!form || !status) return;

  function show(msg, ok) {
    status.textContent = msg;
    status.hidden = false;
    status.style.color = ok ? '' : '#c0392b';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = document.getElementById('subscribe-email').value.trim();
    if (!email) { show('Please enter your email.', false); return; }
    if (!ENDPOINT) {
      show('Newsletter coming soon — subscribe to the RSS feed for updates.', false);
      return;
    }
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = '...';
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email })
    }).then(function (res) {
      if (!res.ok) throw new Error('bad status');
      show('You are subscribed! Check your inbox to confirm.', true);
      form.reset();
    }).catch(function () {
      show('Could not subscribe right now — please try again or use the RSS feed.', false);
    }).then(function () {
      btn.disabled = false;
      btn.textContent = 'Subscribe';
    });
  });
})();
