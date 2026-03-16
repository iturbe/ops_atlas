(function () {
  'use strict';

  const EXPECTED_HEADERS = ['Theme', 'Subtheme', 'Title', 'Definition', 'Details', 'Notes/Example/Extras'];

  let rawRows = [];
  let groupedData = [];
  let filteredData = [];
  let expandedCardIds = new Set();
  let activeTheme = null;
  let interviewMode = false;
  let currentQuery = '';

  const csvFileInput = document.getElementById('csvFileInput');
  const searchInput = document.getElementById('searchInput');
  const expandAllBtn = document.getElementById('expandAllBtn');
  const collapseAllBtn = document.getElementById('collapseAllBtn');
  const interviewModeToggle = document.getElementById('interviewModeToggle');
  const themeNav = document.getElementById('themeNav');
  const content = document.getElementById('content');
  const emptyState = document.getElementById('emptyState');
  const noMatchesState = document.getElementById('noMatchesState');
  const summaryBar = document.getElementById('summaryBar');
  const stats = document.getElementById('stats');
  const sidebar = document.querySelector('.sidebar');
  const sidebarToggle = document.getElementById('sidebarToggle');

  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', function () {
      sidebar.classList.toggle('open');
    });
  }

  function parseCSV(text) {
    const rows = [];
    let i = 0;
    while (i < text.length) {
      const row = [];
      let cell = '';
      let inQuotes = false;
      while (i < text.length) {
        const ch = text[i];
        if (inQuotes) {
          if (ch === '"') {
            if (text[i + 1] === '"') {
              cell += '"';
              i += 2;
              continue;
            }
            inQuotes = false;
            i++;
            continue;
          }
          cell += ch;
          i++;
          continue;
        }
        if (ch === '"') {
          inQuotes = true;
          i++;
          continue;
        }
        if (ch === ',' || ch === '\n' || ch === '\r') {
          row.push(cell);
          cell = '';
          if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && text[i + 1] === '\n') i++;
            i++;
            break;
          }
          i++;
          continue;
        }
        cell += ch;
        i++;
      }
      if (cell !== '' || row.length > 0) {
        row.push(cell);
        rows.push(row);
      }
    }
    return rows;
  }

  function normalizeRow(row, headers) {
    const obj = {};
    headers.forEach((h, i) => {
      const raw = row[i] != null ? String(row[i]).trim() : '';
      obj[h] = raw;
    });
    return obj;
  }

  function isEmptyRow(obj) {
    return Object.keys(obj).every((k) => !String(obj[k] || '').trim());
  }

  function groupRows(rows) {
    if (rows.length < 2) return [];
    const headerRow = rows[0];
    const headers = headerRow.map((h) => String(h).trim());
    const dataRows = rows.slice(1);
    const normalized = dataRows
      .map((row) => normalizeRow(row, headers))
      .filter((obj) => !isEmptyRow(obj));

    const byTheme = new Map();
    normalized.forEach((obj) => {
      const theme = obj.Theme || 'Uncategorized';
      if (!byTheme.has(theme)) {
        byTheme.set(theme, new Map());
      }
      const bySubtheme = byTheme.get(theme);
      const subtheme = obj.Subtheme || 'General';
      if (!bySubtheme.has(subtheme)) {
        bySubtheme.set(subtheme, []);
      }
      bySubtheme.get(subtheme).push(obj);
    });

    return Array.from(byTheme.entries()).map(([theme, subthemeMap]) => ({
      theme,
      subthemes: Array.from(subthemeMap.entries()).map(([subtheme, cards]) => ({
        subtheme,
        cards,
      })),
      cardCount: Array.from(subthemeMap.values()).reduce((sum, arr) => sum + arr.length, 0),
    }));
  }

  function getSearchableText(card) {
    return [
      card.Theme,
      card.Subtheme,
      card.Title,
      card.Definition,
      card.Details,
      card['Notes/Example/Extras'],
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
  }

  function filterGroupedData(data, query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return data;

    return data
      .map((themeGroup) => {
        const subthemes = themeGroup.subthemes
          .map((sg) => ({
            ...sg,
            cards: sg.cards.filter((c) => getSearchableText(c).includes(q)),
          }))
          .filter((sg) => sg.cards.length > 0);
        return {
          ...themeGroup,
          subthemes,
          cardCount: subthemes.reduce((sum, sg) => sum + sg.cards.length, 0),
        };
      })
      .filter((tg) => tg.cardCount > 0);
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function highlightMatch(text, query) {
    if (!query || !text) return escapeHtml(String(text));
    const q = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(${q})`, 'gi');
    return escapeHtml(String(text)).replace(re, '<span class="highlight">$1</span>');
  }

  function slug(s) {
    return String(s || '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9\-_]/g, '') || 'x';
  }

  function cardId(themeName, subthemeName, index) {
    return slug(themeName) + '__' + slug(subthemeName) + '__' + index;
  }

  function createCard(cardData, themeName, subthemeName, index) {
    const id = cardId(themeName, subthemeName, index);
    const isOpen = expandedCardIds.has(id);
    const q = currentQuery.trim();
    const preview = (cardData.Definition || '').slice(0, 120);
    const hasDefinition = (cardData.Definition || '').trim().length > 0;
    const hasDetails = (cardData.Details || '').trim().length > 0;
    const hasNotes = (cardData['Notes/Example/Extras'] || '').trim().length > 0;

    const card = document.createElement('article');
    card.className = 'atlas-card' + (isOpen ? ' open' : '');
    card.dataset.cardId = id;

    const header = document.createElement('button');
    header.type = 'button';
    header.className = 'atlas-card-header';
    header.setAttribute('aria-expanded', isOpen);
    header.setAttribute('aria-controls', id + '-body');
    header.id = id + '-header';

    const textWrap = document.createElement('div');
    textWrap.className = 'atlas-card-header-text';

    const titleEl = document.createElement('h4');
    titleEl.className = 'atlas-card-title';
    titleEl.innerHTML = highlightMatch(cardData.Title, q);

    const previewEl = document.createElement('p');
    previewEl.className = 'atlas-card-preview';
    previewEl.innerHTML = highlightMatch(preview + (preview.length >= 120 ? '…' : ''), q);

    const chevron = document.createElement('span');
    chevron.className = 'chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.innerHTML = '▼';

    textWrap.appendChild(titleEl);
    textWrap.appendChild(previewEl);
    header.appendChild(textWrap);
    header.appendChild(chevron);

    const body = document.createElement('div');
    body.className = 'atlas-card-body';
    body.id = id + '-body';
    body.setAttribute('role', 'region');
    body.setAttribute('aria-labelledby', id + '-header');

    const bodyInner = document.createElement('div');
    bodyInner.className = 'atlas-card-body-inner';

    if (hasDefinition) {
      const defSection = document.createElement('div');
      defSection.className = 'card-section';
      defSection.innerHTML =
        '<span class="card-section-label">Definition</span>' +
        '<div class="card-section-content">' +
        highlightMatch(cardData.Definition, q) +
        '</div>';
      bodyInner.appendChild(defSection);
    }
    if (hasDetails) {
      const detSection = document.createElement('div');
      detSection.className = 'card-section';
      detSection.innerHTML =
        '<span class="card-section-label">Details</span>' +
        '<div class="card-section-content">' +
        highlightMatch(cardData.Details, q) +
        '</div>';
      bodyInner.appendChild(detSection);
    }
    if (hasNotes) {
      const notesSection = document.createElement('div');
      notesSection.className = 'card-section';
      notesSection.innerHTML =
        '<span class="card-section-label">Notes / Example / Extras</span>' +
        '<div class="callout">' +
        highlightMatch(cardData['Notes/Example/Extras'], q) +
        '</div>';
      bodyInner.appendChild(notesSection);
    }

    body.appendChild(bodyInner);
    card.appendChild(header);
    card.appendChild(body);

    header.addEventListener('click', () => toggleCard(id));

    return card;
  }

  function createSubthemeGroup(subthemeGroup, themeName) {
    const wrap = document.createElement('div');
    wrap.className = 'subtheme-group';

    const header = document.createElement('h3');
    header.className = 'subtheme-header';
    const q = currentQuery.trim();
    header.innerHTML =
      highlightMatch(subthemeGroup.subtheme, q) +
      ' <span class="subtheme-count">(' + subthemeGroup.cards.length + ')</span>';

    const grid = document.createElement('div');
    grid.className = 'cards-grid';
    subthemeGroup.cards.forEach((card, i) => {
      grid.appendChild(createCard(card, themeName, subthemeGroup.subtheme, i));
    });

    wrap.appendChild(header);
    wrap.appendChild(grid);
    return wrap;
  }

  function createThemeSection(themeGroup) {
    const section = document.createElement('section');
    section.className = 'theme-section';
    section.id = 'theme-' + slug(themeGroup.theme);
    section.dataset.theme = themeGroup.theme;

    const header = document.createElement('header');
    header.className = 'theme-header';
    const q = currentQuery.trim();
    header.innerHTML =
      '<h2 class="theme-title">' +
      highlightMatch(themeGroup.theme, q) +
      '</h2>' +
      '<p class="theme-meta">' +
      themeGroup.subthemes.length +
      ' subthemes, ' +
      themeGroup.cardCount +
      ' concepts <span class="accent-pill">' +
      themeGroup.cardCount +
      '</span></p>';

    section.appendChild(header);
    themeGroup.subthemes.forEach((sg) => {
      section.appendChild(createSubthemeGroup(sg, themeGroup.theme));
    });

    return section;
  }

  function renderThemeNav(data) {
    themeNav.innerHTML = '';
    if (!data || data.length === 0) return;

    data.forEach((themeGroup) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-nav-item' + (activeTheme === themeGroup.theme ? ' active' : '');
      btn.dataset.theme = themeGroup.theme;
      btn.innerHTML =
        escapeHtml(themeGroup.theme) + ' <span class="theme-count">' + themeGroup.cardCount + '</span>';
      btn.addEventListener('click', () => scrollToTheme(themeGroup.theme));
      themeNav.appendChild(btn);
    });
  }

  function renderSummaryBar(data) {
    summaryBar.innerHTML = '';
    if (!data || data.length === 0) return;

    const totalCards = data.reduce((sum, tg) => sum + tg.cardCount, 0);
    const totalSubthemes = data.reduce((sum, tg) => sum + tg.subthemes.length, 0);

    summaryBar.innerHTML =
      '<span class="summary-pill"><strong>' +
      data.length +
      '</strong> Themes</span>' +
      '<span class="summary-pill"><strong>' +
      totalSubthemes +
      '</strong> Subthemes</span>' +
      '<span class="summary-pill"><strong>' +
      totalCards +
      '</strong> Concepts</span>';
  }

  function renderContent(data) {
    content.innerHTML = '';
    if (!data || data.length === 0) {
      content.classList.add('hidden');
      noMatchesState.classList.remove('hidden');
      emptyState.classList.add('hidden');
      return;
    }

    noMatchesState.classList.add('hidden');
    content.classList.remove('hidden');
    emptyState.classList.add('hidden');

    data.forEach((themeGroup) => {
      content.appendChild(createThemeSection(themeGroup));
    });
  }

  function renderApp(data) {
    renderThemeNav(data);
    renderSummaryBar(data);
    renderContent(data);
    updateStats(data);
    if (data && data.length > 0 && !activeTheme) {
      activeTheme = data[0].theme;
      renderThemeNav(data);
    }
    requestAnimationFrame(() => trackActiveThemeOnScroll());
  }

  function toggleCard(cardId) {
    if (expandedCardIds.has(cardId)) {
      expandedCardIds.delete(cardId);
    } else {
      expandedCardIds.add(cardId);
    }
    const card = content.querySelector('[data-card-id="' + cardId + '"]');
    if (card) {
      card.classList.toggle('open', expandedCardIds.has(cardId));
      card.querySelector('.atlas-card-header').setAttribute('aria-expanded', expandedCardIds.has(cardId));
    }
  }

  function expandAllVisibleCards() {
    content.querySelectorAll('.atlas-card').forEach((el) => {
      const id = el.dataset.cardId;
      if (id) expandedCardIds.add(id);
      el.classList.add('open');
      const h = el.querySelector('.atlas-card-header');
      if (h) h.setAttribute('aria-expanded', 'true');
    });
  }

  function collapseAllCards() {
    expandedCardIds.clear();
    content.querySelectorAll('.atlas-card').forEach((el) => {
      el.classList.remove('open');
      const h = el.querySelector('.atlas-card-header');
      if (h) h.setAttribute('aria-expanded', 'false');
    });
  }

  function applySearch(query) {
    currentQuery = query;
    filteredData = filterGroupedData(groupedData, query);
    renderApp(filteredData);
  }

  function scrollToTheme(themeName) {
    const section = document.getElementById('theme-' + slug(themeName));
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    activeTheme = themeName;
    renderThemeNav(filteredData);
    if (sidebar) sidebar.classList.remove('open');
  }

  function updateStats(data) {
    if (!data || data.length === 0) {
      stats.innerHTML = 'Upload a CSV to see stats.';
      return;
    }
    const totalCards = data.reduce((sum, tg) => sum + tg.cardCount, 0);
    const totalSubthemes = data.reduce((sum, tg) => sum + tg.subthemes.length, 0);
    stats.innerHTML =
      'Themes: ' + data.length + '<br>Subthemes: ' + totalSubthemes + '<br>Concepts: ' + totalCards;
  }

  function showEmptyState() {
    emptyState.classList.remove('hidden');
    content.classList.add('hidden');
    noMatchesState.classList.add('hidden');
    summaryBar.innerHTML = '';
    themeNav.innerHTML = '';
    stats.innerHTML = 'Upload a CSV to begin.';
  }

  function hideEmptyState() {
    emptyState.classList.add('hidden');
  }

  function trackActiveThemeOnScroll() {
    const sections = content.querySelectorAll('.theme-section');
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const theme = entry.target.dataset.theme;
          if (theme && theme !== activeTheme) {
            activeTheme = theme;
            renderThemeNav(filteredData);
          }
        });
      },
      { root: null, rootMargin: '-20% 0px -60% 0px', threshold: 0 }
    );

    sections.forEach((section) => observer.observe(section));
  }

  csvFileInput.addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    file.text().then((text) => {
      const rows = parseCSV(text);
      if (rows.length < 2) {
        showEmptyState();
        return;
      }
      rawRows = rows;
      groupedData = groupRows(rows);
      filteredData = currentQuery ? filterGroupedData(groupedData, currentQuery) : groupedData;
      expandedCardIds.clear();
      activeTheme = filteredData.length ? filteredData[0].theme : null;
      renderApp(filteredData);
    });
  });

  searchInput.addEventListener('input', function () {
    applySearch(this.value);
  });

  expandAllBtn.addEventListener('click', expandAllVisibleCards);
  collapseAllBtn.addEventListener('click', collapseAllCards);

  interviewModeToggle.addEventListener('change', function () {
    interviewMode = this.checked;
    document.body.classList.toggle('interview-mode', interviewMode);
  });

  showEmptyState();
})();
