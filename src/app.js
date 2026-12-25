import { readingSections } from './reading.js';
import { checkSelection, highlight, trackSections, readProgress, saveProgress, matchIndex } from './reader-ui.js';
import { englishPaths, importCampaigns, installationPaths, selectInstallationFiles } from './import-campaigns.js';

const main = document.querySelector('main');
// Rasterize the vector map once at the resolution of the console display.
const radar = document.querySelector('.radar-screen canvas');
const mapImage = new Image();
mapImage.onload = () => {
  radar.getContext('2d')?.drawImage(mapImage, 0, 0, radar.width, radar.height);
};
mapImage.src = new URL('./radar.svg', import.meta.url);
const importPanel = document.querySelector('#import-panel');
const mixInput = document.querySelector('#local-mixes');
const iniInput = document.querySelector('#local-ini');
const englishInput = document.querySelector('#english-mixes');
const clearEnglish = document.querySelector('#clear-english');
const importButton = document.querySelector('#import-button');
const importStatus = document.querySelector('#import-status');
const missions = document.querySelector('#missions');
const missionFilter = document.querySelector('#mission-filter');
const lineFilter = document.querySelector('#line-filter');
const hideChinese = document.querySelector('#hide-zh');
const rawView = document.querySelector('#raw-view');
const sectionIndex = document.querySelector('#section-index');
const sectionLinks = document.querySelector('#section-links');
const sectionSelect = document.querySelector('#section-select');
const linesElement = document.querySelector('#lines');
const title = document.querySelector('#title');
const subtitle = document.querySelector('#subtitle');
const group = document.querySelector('#group');
const count = document.querySelector('#count');
const matchControls = document.querySelector('#match-controls');
let matches = [];
let matchPosition = -1;
const missionCode = document.querySelector('#mission-code');
const missionPosition = document.querySelector('#mission-position');
const factionButtons = document.querySelectorAll('[data-faction-filter]');
const catalogDrawer = document.querySelector('#catalog-drawer');
const catalogToggle = document.querySelector('#catalog-toggle');
const compactLayout = window.matchMedia('(max-width: 760px)');
let catalog = [];
let missionData = new Map();
let current = null;
let factionFilter = '';
const openGroups = new Map();
const sectionTargets = [];
const refreshStage = trackSections(sectionIndex, sectionSelect, linesElement);
const prev = document.querySelector('#prev');
const next = document.querySelector('#next');

function setNeighbor(button, link) {
  button.disabled = !link;
  button.title = link?.firstChild.textContent ?? '';
  button.onclick = link ? () => link.click() : null;
}

function showCatalog(visible) {
  catalogDrawer.hidden = !visible;
  catalogToggle.setAttribute('aria-expanded', String(visible));
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function renderCatalog() {
  const query = missionFilter.value.trim().toLowerCase();
  missions.replaceChildren();
  let panel;
  let previous;
  for (const mission of catalog) {
    if (factionFilter && mission.group.split(' · ')[0] !== factionFilter) continue;
    if (![mission.title, mission.enTitle, mission.group, mission.id].join(' ').toLowerCase().includes(query)) continue;
    if (mission.group !== previous) {
      previous = mission.group;
      panel = element('details', 'mission-group');
      panel.open = Boolean(query || factionFilter) || current?.group === mission.group || openGroups.get(mission.group) === true;
      const heading = element('summary', 'group-heading', mission.group);
      const groupPanel = panel;
      heading.addEventListener('click', () => {
        if (!query) openGroups.set(mission.group, !groupPanel.open);
      });
      panel.append(heading);
      missions.append(panel);
    }
    const link = element('a', 'mission-link', mission.title);
    link.href = '#' + mission.id;
    link.addEventListener('click', event => {
      if (compactLayout.matches && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        showCatalog(false);
      }
    });
    if (current?.id === mission.id) link.setAttribute('aria-current', 'page');
    link.append(element('small', '', mission.enTitle));
    panel.append(link);
  }
  if (!panel) missions.append(element('p', 'empty', '没有找到匹配的关卡。'));
  const links = [...missions.querySelectorAll('.mission-link')];
  const pos = links.findIndex(link => link.hasAttribute('aria-current'));
  setNeighbor(prev, links[pos - 1]);
  setNeighbor(next, pos >= 0 ? links[pos + 1] : null);
  if (pos >= 0 && !query) requestAnimationFrame(() => {
    const link = links[pos];
    if (!link.offsetHeight || getComputedStyle(missions).overflowY === 'visible') return;
    const delta = link.getBoundingClientRect().top - missions.getBoundingClientRect().top;
    if (delta < 0 || delta + link.offsetHeight > missions.clientHeight) {
      missions.scrollTop += delta - (missions.clientHeight - link.offsetHeight) / 2;
    }
  });
}

function renderLines() {
  if (!current) return;
  const query = lineFilter.value.trim().toLowerCase();
  const showRaw = rawView.checked;
  lineFilter.placeholder = showRaw ? '中文、英文、文本键或触发器名称' : '中文、英文或文本键';
  const sections = showRaw
    ? [{ name: '地图提取顺序', lines: current.lines.map(line => ({ ...line, refs: [line] })) }]
    : readingSections(current.lines, current.id);
  const results = sections.map((section, index) => ({
    ...section,
    number: String(index + 1).padStart(2, '0'),
    lines: section.lines.filter(line => [
      line.en, line.zh, ...line.refs.flatMap(ref => showRaw ? [ref.key, ref.trigger] : [ref.key]),
    ].join(' ').toLowerCase().includes(query)),
  })).filter(section => section.lines.length);
  const visibleCount = results.filter(section => section.rank !== 300 || query)
    .reduce((sum, section) => sum + section.lines.length, 0);
  count.textContent = visibleCount + ' 条';
  sectionLinks.replaceChildren();
  sectionSelect.replaceChildren(element('option', '', '选择阶段'));
  sectionTargets.length = 0;
  sectionIndex.hidden = results.length < 2;
  linesElement.replaceChildren();
  for (const section of results) {
    const fold = section.rank === 300;
    const block = element(fold ? 'details' : 'section', 'line-section');
    const sectionHeading = element(fold ? 'summary' : 'h3', 'section-heading');
    sectionHeading.append(
      element('span', 'section-number', '[' + section.number + ']'),
      section.name,
      element('small', '', section.lines.length + ' 条'),
    );
    sectionHeading.tabIndex = -1;
    block.append(sectionHeading);
    if (fold && query) block.open = true;
    block.append(...section.lines.map(line => renderLine(line, showRaw, query)));
    linesElement.append(block);
    if (!sectionIndex.hidden) {
      const jump = element('button', 'section-jump', section.name);
      jump.type = 'button';
      const jumpToSection = () => {
        if (fold) block.open = true;
        const bar = query ? lineFilter.closest('.search') : sectionIndex;
        block.style.scrollMarginTop = bar.offsetHeight + 10 + 'px';
        sectionHeading.focus({ preventScroll: true });
        block.scrollIntoView({ block: 'start' });
      };
      jump.addEventListener('click', jumpToSection);
      sectionTargets.push(jumpToSection);
      sectionSelect.append(element('option', '', section.name));
      const item = element('li');
      item.append(jump);
      sectionLinks.append(item);
    }
  }
  if (!results.length) linesElement.append(element('p', 'empty', '没有找到匹配的文本。'));
  matches = query ? linesElement.querySelectorAll('.line') : [];
  matchPosition = -1;
  matchControls.hidden = !matches.length;
  main.classList.toggle('searching', Boolean(query));
  refreshStage();
}

function jumpMatch(step) {
  if (!matches.length) return;
  matches[matchPosition]?.classList.remove('current-match');
  matchPosition = matchIndex(matchPosition, step, matches.length);
  const entry = matches[matchPosition];
  entry.classList.add('current-match');
  const folded = entry.closest('details');
  if (folded) folded.open = true;
  if (entry.querySelector('.details mark')) entry.querySelector('.details').open = true;
  count.textContent = (matchPosition + 1) + ' / ' + matches.length;
  entry.scrollIntoView({ block: 'center' });
}

function renderLine(line, showRaw, query) {
  const entry = element('article', 'line');
  const text = element('div', 'line-text');
  const english = element('p', 'english', line.en ?? '英文原文待核对');
  english.lang = 'en';
  const chinese = element('p', 'chinese', line.zh ?? '中文译文待核对');
  chinese.hidden = hideChinese.checked;
  highlight(english, query);
  highlight(chinese, query);
  text.append(english, chinese);
  const detail = element('details', 'details');
  const summary = element('summary', '', '[来源]');
  summary.setAttribute('aria-label', showRaw ? '来源与触发信息' : '文本来源');
  detail.append(summary);
  const references = new Set(line.refs.map(ref => {
    const source = showRaw ? ref.source : ref.source.startsWith('Message.') ? '地图消息' : ref.source;
    return [ref.key, source, showRaw ? ref.trigger : ''].filter(Boolean).join(' · ');
  }));
  for (const reference of references) {
    const source = element('p', '', reference);
    highlight(source, query);
    detail.append(source);
  }
  entry.append(text, detail);
  return entry;
}

function missionFaction({ group, id }) {
  if (group !== '特殊行动') return group.split(' · ')[0];
  return { A: '盟军', S: '苏联', E: '厄普西隆', F: '焚风' }[id[0]] ?? '厄普西隆';
}

function openMission(fallbackId) {
  if (!catalog.length) return;
  const id = location.hash.slice(1).toUpperCase() || fallbackId;
  const position = Math.max(0, catalog.findIndex(mission => mission.id === id));
  current = missionData.get(catalog[position].id);
  title.textContent = current.title;
  subtitle.textContent = current.enTitle;
  group.textContent = current.group;
  document.documentElement.dataset.faction = missionFaction(current);
  missionCode.textContent = current.id;
  missionPosition.textContent = String(position + 1).padStart(2, '0') + ' / ' + catalog.length;
  lineFilter.value = '';
  renderCatalog();
  renderLines();
  document.title = current.title + ' · 战役文本对照';
}

function updateSelection() {
  const mixes = checkSelection(mixInput, document.querySelector('#mix-list'), installationPaths.filter(p => p.endsWith('.mix')).sort());
  const ini = checkSelection(iniInput, document.querySelector('#ini-list'), installationPaths.filter(p => p.endsWith('.ini')));
  const english = checkSelection(englishInput, document.querySelector('#english-list'), englishPaths);
  const selected = importPanel.querySelectorAll('#mix-list [data-state="ready"], #ini-list [data-state="ready"]');
  document.querySelector('#file-count').textContent = '必选文件 ' + selected.length + ' / ' + installationPaths.length;
  clearEnglish.hidden = !englishInput.files.length;
  importButton.disabled = !mixes || !ini || (!clearEnglish.hidden && !english);
  importStatus.textContent = (mixInput.files.length && !mixes) || (iniInput.files.length && !ini) || (!clearEnglish.hidden && !english)
    ? '清单中有缺失或空文件，请重新选择该组的全部文件。' : '';
}

updateSelection();
mixInput.addEventListener('change', updateSelection);
iniInput.addEventListener('change', updateSelection);
englishInput.addEventListener('change', updateSelection);
clearEnglish.addEventListener('click', () => {
  englishInput.value = '';
  updateSelection();
  englishInput.focus();
});
importButton.addEventListener('click', async () => {
  importButton.disabled = mixInput.disabled = iniInput.disabled = englishInput.disabled = clearEnglish.disabled = true;
  importStatus.textContent = '正在读取战役目录和字符串表……';
  try {
    const files = selectInstallationFiles([...mixInput.files, ...iniInput.files], installationPaths);
    const englishFiles = englishInput.files.length
      ? selectInstallationFiles(englishInput.files, englishPaths) : undefined;
    const imported = await importCampaigns(files, {
      englishFiles,
      onProgress(done, total) {
        if (done % 10 === 0) importStatus.textContent = '已读取 ' + done + ' / ' + total + ' 个关卡……';
      },
    });
    catalog = imported.catalog;
    missionData = imported.missions;
    missionFilter.value = '';
    factionFilter = '';
    for (const button of factionButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.factionFilter === ''));
    }
    const saved = readProgress();
    rawView.checked = saved.raw === true;
    hideChinese.checked = saved.hideZh === true;
    openMission(saved.id);
    main.hidden = false;
    importStatus.textContent = '已读取 ' + catalog.length + ' 个关卡。';
    importPanel.open = false;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    if (saved.id === current.id && Number.isInteger(saved.row)) {
      const row = linesElement.querySelectorAll('.line')[saved.row];
      if (row) {
        const fold = row.closest('details');
        if (fold) fold.open = true;
        row.style.scrollMarginTop = sectionIndex.offsetHeight + 8 + 'px';
        row.scrollIntoView({ block: 'start' });
      }
    }
    scheduleSave();
  } catch (error) {
    importStatus.textContent = error.message || '无法读取所选文件。';
  } finally {
    importButton.disabled = mixInput.disabled = iniInput.disabled = englishInput.disabled = clearEnglish.disabled = false;
  }
});

missionFilter.addEventListener('input', renderCatalog);
showCatalog(!compactLayout.matches);
compactLayout.addEventListener('change', () => showCatalog(!compactLayout.matches));
catalogToggle.addEventListener('click', () => showCatalog(catalogDrawer.hidden));

for (const button of factionButtons) {
  button.addEventListener('click', () => {
    factionFilter = button.dataset.factionFilter;
    for (const option of factionButtons) {
      option.setAttribute('aria-pressed', String(option === button));
    }
    renderCatalog();
  });
}
lineFilter.addEventListener('input', () => {
  const bar = lineFilter.closest('.search');
  const pinned = bar.getBoundingClientRect().top <= 0;
  renderLines();
  if (pinned) bar.scrollIntoView({ block: 'start' });
});
document.querySelector('#match-prev').addEventListener('click', () => jumpMatch(-1));
document.querySelector('#match-next').addEventListener('click', () => jumpMatch(1));
lineFilter.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing) return;
  event.preventDefault();
  jumpMatch(event.shiftKey ? -1 : 1);
});
sectionSelect.addEventListener('change', () => {
  sectionTargets[sectionSelect.selectedIndex - 1]?.();
});
let saveTimer;
function rememberPosition() {
  if (!current || lineFilter.value.trim() || main.hidden) return;
  saveProgress(current.id, linesElement.querySelectorAll('.line'), sectionIndex.offsetHeight,
    rawView.checked, hideChinese.checked);
}
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(rememberPosition, 200);
}
window.addEventListener('scroll', scheduleSave, { passive: true });
window.addEventListener('pagehide', rememberPosition);
for (const option of [hideChinese, rawView]) {
  option.addEventListener('change', () => {
    renderLines();
    scheduleSave();
  });
}
window.addEventListener('hashchange', () => {
  openMission();
  if (current) title.closest('header').scrollIntoView({ block: 'start' });
  scheduleSave();
});
