/* Логика сайта: фильтры, поиск, тема, случайная запись. */
(function () {
  'use strict';

  var QUOTES = [];
  var PAGE = 30; // сколько записей показывать за раз

  var state = { tag: null, query: '', shown: PAGE };

  var feed = document.getElementById('feed');
  var chips = document.getElementById('chips');
  var search = document.getElementById('search');
  var counter = document.getElementById('counter');
  var themeBtn = document.getElementById('theme-btn');
  var randomBtn = document.getElementById('random-btn');
  var overlay = document.getElementById('overlay');
  var overlayText = document.getElementById('overlay-text');
  var overlayAuthor = document.getElementById('overlay-author');
  var overlayNext = document.getElementById('overlay-next');
  var overlayClose = document.getElementById('overlay-close');

  /* ---------- утилиты ---------- */

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function plural(n, forms) {
    var mod10 = n % 10, mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
    return forms[2];
  }

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function authorLine(q) {
    var name = q.author || 'Неизвестный автор';
    if (q.source) return name + ' · ' + q.source;
    return name;
  }

  /* ---------- данные ---------- */

  function allTags() {
    var freq = {};
    QUOTES.forEach(function (q) {
      (q.tags || []).forEach(function (t) { freq[t] = (freq[t] || 0) + 1; });
    });
    return Object.keys(freq)
      .sort(function (a, b) { return freq[b] - freq[a] || a.localeCompare(b, 'ru'); })
      .map(function (t) { return { tag: t, n: freq[t] }; });
  }

  function getFiltered() {
    var q = state.query.trim().toLowerCase();
    return QUOTES.filter(function (item) {
      if (state.tag && (item.tags || []).indexOf(state.tag) === -1) return false;
      if (q) {
        var hay = (item.text + ' ' + (item.author || '') + ' ' + (item.source || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  /* ---------- рендер ---------- */

  function renderChips() {
    chips.textContent = '';
    var items = [{ tag: null, label: 'все', n: QUOTES.length }].concat(
      allTags().map(function (t) { return { tag: t.tag, label: t.tag, n: t.n }; })
    );

    items.forEach(function (item, i) {
      if (i > 0) chips.appendChild(el('span', 'sep', '·'));
      var btn = el('button', 'filter' + (state.tag === item.tag ? ' active' : ''), item.label);
      btn.appendChild(el('span', 'count', String(item.n)));
      btn.addEventListener('click', function () { setTag(item.tag); });
      chips.appendChild(btn);
    });
  }

  function renderCard(q, index) {
    var entry = el('article', 'entry');
    entry.id = 'q' + (index + 1);

    var no = el('a', 'entry-no', '№ ' + pad(index + 1));
    no.href = '#q' + (index + 1);
    no.title = 'Постоянная ссылка на запись';
    entry.appendChild(no);

    if (q.image) {
      var fig = el('figure', 'entry-image');
      var img = el('img');
      img.src = q.image;
      img.alt = q.caption || '';
      img.loading = 'lazy';
      fig.appendChild(img);
      if (q.caption) fig.appendChild(el('figcaption', null, q.caption));
      entry.appendChild(fig);
    }

    entry.appendChild(el('blockquote', 'quote-text', q.text));

    if (q.translation) {
      entry.appendChild(el('p', 'quote-translation', q.translation));
    }

    if (q.note) {
      entry.appendChild(el('p', 'quote-note', q.note));
    }

    var meta = el('div', 'entry-meta');
    meta.appendChild(el('p', 'quote-author', authorLine(q)));

    var side = el('div', 'entry-side');
    var tags = el('div', 'quote-tags');
    (q.tags || []).forEach(function (t) {
      var link = el('button', 'tag', t);
      link.addEventListener('click', function () { setTag(t); });
      tags.appendChild(link);
      tags.appendChild(el('span', 'sep', '·'));
    });
    if (tags.lastChild) tags.removeChild(tags.lastChild);
    side.appendChild(tags);

    meta.appendChild(side);
    entry.appendChild(meta);
    return entry;
  }

  function renderList() {
    feed.textContent = '';
    var list = getFiltered();
    counter.textContent = list.length === QUOTES.length
      ? QUOTES.length + ' ' + plural(QUOTES.length, ['запись', 'записи', 'записей'])
      : 'найдено ' + list.length + ' ' + plural(list.length, ['запись', 'записи', 'записей']) + ' из ' + QUOTES.length;

    if (!list.length) {
      feed.appendChild(el('p', 'empty', 'Ничего не нашлось. Попробуй другой запрос.'));
      return;
    }

    list.slice(0, state.shown).forEach(function (q, i) { feed.appendChild(renderCard(q, i)); });

    if (list.length > state.shown) {
      var wrap = el('div', 'more-wrap');
      var more = el('button', 'linklike', 'показать ещё ↓');
      more.addEventListener('click', function () {
        state.shown += PAGE;
        renderList();
      });
      wrap.appendChild(more);
      feed.appendChild(wrap);
    }
  }

  /* ---------- состояние ---------- */

  function setTag(tag) {
    state.tag = tag;
    state.shown = PAGE;
    location.hash = tag ? '#tag=' + encodeURIComponent(tag) : '';
    renderChips();
    renderList();
  }

  var debounce;
  search.addEventListener('input', function () {
    clearTimeout(debounce);
    debounce = setTimeout(function () {
      state.query = search.value;
      state.shown = PAGE;
      renderList();
    }, 150);
  });

  /* ---------- случайная запись ---------- */

  function openOverlay() {
    var list = getFiltered();
    var pool = list.length ? list : QUOTES;
    var q = pool[Math.floor(Math.random() * pool.length)];
    overlayText.textContent = q.text;
    overlayAuthor.textContent = authorLine(q);
    overlay.hidden = false;
    overlayNext.onclick = openOverlay;
    overlayClose.focus();
  }

  randomBtn.addEventListener('click', openOverlay);
  overlayClose.addEventListener('click', function () { overlay.hidden = true; });
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) overlay.hidden = true;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') overlay.hidden = true;
  });

  /* ---------- тема ---------- */

  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  var theme = saved || 'light';
  document.documentElement.setAttribute('data-theme', theme);

  function themeLabel() {
    themeBtn.textContent = theme === 'dark' ? 'светлая' : 'тёмная';
  }
  themeLabel();

  themeBtn.addEventListener('click', function () {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('theme', theme); } catch (e) {}
    themeLabel();
  });

  /* ---------- старт: грузим цитаты из quotes.json ---------- */

  feed.appendChild(el('p', 'empty', 'Загружаю записи…'));

  fetch('quotes.json')
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(function (data) {
      QUOTES = data;

      var m = location.hash.match(/^#tag=(.+)$/);
      if (m) state.tag = decodeURIComponent(m[1]);

      // прямая ссылка на запись (#qN): раскрываем ленту до неё
      var qm = location.hash.match(/^#q(\d+)$/);
      if (qm) state.shown = Math.max(state.shown, Math.ceil(+qm[1] / PAGE) * PAGE);

      renderChips();
      renderList();

      if (qm) {
        var target = document.getElementById('q' + +qm[1]);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          target.classList.add('entry--flash');
        }
      }
    })
    .catch(function () {
      feed.textContent = '';
      feed.appendChild(el('p', 'empty',
        'Не удалось загрузить quotes.json. Открывай сайт через локальный сервер, ' +
        'а не двойным кликом по файлу (см. README).'));
    });
})();
