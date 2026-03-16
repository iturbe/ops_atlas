// Shared utilities used across frontend pages
// Keep these small, dependency-free, and browser-friendly.

// CSV parsing that supports quoted commas and newlines.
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

// Basic HTML escaping.
function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

// Highlight query matches within text.
function highlightMatch(text, query) {
  if (!query || !text) return escapeHtml(String(text));
  const q = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${q})`, 'gi');
  return escapeHtml(String(text)).replace(re, '<span class="highlight">$1</span>');
}

// Slug generator for stable element IDs.
function slug(s) {
  return (
    String(s || '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9\-_]/g, '') || 'x'
  );
}

