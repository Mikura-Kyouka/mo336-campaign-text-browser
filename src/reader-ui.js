import { selectInstallationFiles } from './import-campaigns.js';

const progressKey = 'mental-omega-reader-v1';

export function matchIndex(current, step, total) {
  if (!total) return -1;
  if (current < 0) return step > 0 ? 0 : total - 1;
  return (current + step + total) % total;
}

export function readProgress() {
  try {
    return JSON.parse(localStorage.getItem(progressKey)) ?? {};
  } catch {
    return {};
  }
}

export function saveProgress(id, lines, edge, raw, hideZh) {
  // Store an ordinal so changing screen width doesn't invalidate the bookmark.
  let row = -1;
  for (const [i, line] of lines.entries()) {
    if (!line.getClientRects().length) continue;
    const rect = line.getBoundingClientRect();
    if (rect.top > edge + 12) break;
    if (rect.bottom > edge) {
      row = i;
      break;
    }
    row = i;
  }
  try {
    localStorage.setItem(progressKey, JSON.stringify({ id, row, raw, hideZh }));
  } catch {
    // Reading still works with storage disabled.
  }
}

export function checkSelection(input, list, paths) {
  const files = selectInstallationFiles(input.files, paths);
  list.replaceChildren();
  let valid = true;
  for (const path of paths) {
    const file = files.get(path);
    const ready = Boolean(file?.size);
    const item = document.createElement('li');
    const status = document.createElement('span');
    item.dataset.state = ready ? 'ready' : input.files.length ? 'error' : 'idle';
    status.textContent = ready ? '已选' : file ? '空文件' : input.files.length ? '缺失' : '待选';
    item.append(path.endsWith('.ini') ? 'BattleClient.ini' : path, status);
    list.append(item);
    valid &&= ready;
  }
  return valid;
}

export function highlight(node, query) {
  if (!query) return;
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
  const text = node.textContent;
  let start = 0;
  for (const match of text.matchAll(pattern)) {
    if (!start) node.replaceChildren();
    const mark = document.createElement('mark');
    mark.textContent = match[0];
    node.append(text.slice(start, match.index), mark);
    start = match.index + match[0].length;
  }
  if (start) node.append(text.slice(start));
}

export function trackSections(index, select, lines) {
  let pending = false;
  function refresh() {
    pending = false;
    if (index.hidden || !index.offsetHeight) return;
    const edge = index.getBoundingClientRect().bottom + 16;
    let active = 0;
    for (const section of lines.children) {
      if (section.getBoundingClientRect().top > edge) break;
      active++;
    }
    const buttons = index.querySelectorAll('.section-jump');
    buttons.forEach((button, i) => {
      if (i === active - 1) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
    select.selectedIndex = active;
  }
  function schedule() {
    if (!pending) requestAnimationFrame(refresh);
    pending = true;
  }
  window.addEventListener('scroll', schedule, { passive: true });
  const observer = new ResizeObserver(schedule);
  observer.observe(index);
  observer.observe(lines);
  return schedule;
}
