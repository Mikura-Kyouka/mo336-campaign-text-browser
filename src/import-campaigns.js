import { decodeMap, mixId, openMix, readStringTable } from './game-files.js';

const campaignFile = 'ini/battleclient.ini';
export const englishPaths = ['expandmo97.mix', 'langmd.mix'];
export const installationPaths = [campaignFile, 'expandmo98.mix', 'expandmo99.mix', ...englishPaths];
const groupNames = new Map([
  ['Allied Act One', '盟军 · 第一幕'],
  ['Allied Act Two', '盟军 · 第二幕'],
  ['Soviet Act One', '苏联 · 第一幕'],
  ['Soviet Act Two', '苏联 · 第二幕'],
  ['Epsilon Act One', '厄普西隆 · 第一幕'],
  ['Epsilon Act Two', '厄普西隆 · 第二幕'],
  ['Foehn Origins', '焚风 · 起源'],
  ['Special Operations', '特殊行动'],
]);

// Entry IDs of the campaign and shared CSF tables in the 3.3.6 packs.
// Both installations use the English table in 97; only 98 adds the Chinese table.
const englishTables = [
  ['expandmo97.mix', 0x9ec3ca82],
  ['expandmo97.mix', 0xbd835079],
  ['expandmo97.mix', 0x5269ca1c],
  ['langmd.mix', 0xbd835079],
];
const chineseTables = [
  ['expandmo98.mix', 0x89b8dec1],
  ['expandmo98.mix', 0x4512de5f],
  ['expandmo98.mix', 0x4d26d137],
  ...englishTables,
];

export function selectInstallationFiles(files, requiredPaths) {
  const selected = new Map();
  for (const file of files) {
    const key = requiredPaths.find(path => path.split('/').at(-1) === file.name.toLowerCase());
    if (key) selected.set(key, file);
  }
  return selected;
}

function checkFiles(files, requiredPaths, label) {
  const missing = requiredPaths.filter(path => !files.has(path));
  if (missing.length) throw new Error(label + '缺少 ' + missing.join('、') + '。请检查所选文件。');
}

function iniSections(text) {
  const sections = new Map();
  let rows;
  for (const line of text.split(/\r?\n/)) {
    const heading = line.match(/^\[([^\]]+)\]/);
    if (heading) {
      rows = [];
      sections.set(heading[1].toLowerCase(), rows);
    } else if (rows) {
      rows.push(line);
    }
  }
  return sections;
}

function campaignCatalog(text) {
  const sections = iniSections(text);
  const catalog = [];
  let group = '';
  for (const line of sections.get('battles') ?? []) {
    const heading = line.match(/^;;(.+)$/)?.[1]?.trim();
    if (groupNames.has(heading)) group = groupNames.get(heading);
    const mission = line.match(/^\s*(?:\d+|CO\d+|C\d+)\s*=\s*([A-Z0-9]+)\s*;\s*(.+)/i);
    if (!mission) continue;
    const id = mission[1].toUpperCase();
    const settings = (sections.get(id.toLowerCase()) ?? []).join('\n');
    const scenario = settings.match(/^Scenario\s*=\s*([^\n;]+)/im)?.[1]?.trim().toUpperCase();
    const title = settings.match(/^Description\s*=\s*([^\n;]+)/im)?.[1]?.trim() || id;
    if (!scenario || !group) throw new Error('无法识别战役目录中的关卡 ' + id + '。');
    catalog.push({ id, title, enTitle: mission[2].trim(), group, scenario });
  }
  if (catalog.length !== 97 || new Set(catalog.map(mission => mission.id)).size !== 97) {
    throw new Error('战役目录与 3.3.6 的 97 个单人关卡不符。');
  }
  return catalog;
}

async function openArchives(files, paths) {
  return new Map(await Promise.all(paths.map(async path => [path, await openMix(files.get(path))])));
}

async function loadTables(archives, specifications, label) {
  const tables = [];
  for (const [path, id] of specifications) {
    const archive = archives.get(path);
    if (!archive.has(id)) {
      if (!tables.length) throw new Error(path + ' 中找不到' + label + '战役文本。');
      continue;
    }
    const buffer = await archive.read(id, 5_000_000);
    tables.push(readStringTable(buffer, path));
  }
  return tables;
}

function lookup(tables, key) {
  for (const table of tables) {
    if (table.has(key)) return table.get(key);
  }
  return null;
}

function extractLines(map, english, chinese) {
  const sections = iniSections(map);
  const triggers = new Map();
  for (const row of sections.get('triggers') ?? []) {
    const split = row.indexOf('=');
    if (split >= 0) triggers.set(row.slice(0, split), row.slice(split + 1).split(',')[2]);
  }
  const lines = [];
  const seen = new Set();
  function add(label, source, trigger = '') {
    const key = label.trim().toUpperCase();
    if (!key || key === '0' || key === 'NAME:EMPTY') return;
    const en = key.startsWith('NOSTR:') ? key.slice(6) : lookup(english, key);
    const zh = lookup(chinese, key);
    if (en === null && zh === null && !key.startsWith('MISSION:')) return;
    const identity = JSON.stringify([key, source, trigger]);
    if (seen.has(identity)) return;
    seen.add(identity);
    lines.push({ key, en, zh, source, trigger });
  }
  for (const row of sections.get('actions') ?? []) {
    const split = row.indexOf('=');
    if (split < 0) continue;
    const trigger = triggers.get(row.slice(0, split));
    const fields = row.slice(split + 1).split(',');
    for (let action = 1; action + 7 < fields.length; action += 8) {
      if (['11', '103'].includes(fields[action].trim())) add(fields[action + 2], '触发动作', trigger);
    }
  }
  const fields = /^(Message\.(?:Detected|Launch|Abort|CannotFire|Lost|Capture|Activate|Ready))\s*=\s*([^;\r\n]+)/gim;
  for (const message of map.matchAll(fields)) add(message[2], message[1]);
  return lines;
}

export async function importCampaigns(files, { englishFiles, onProgress } = {}) {
  checkFiles(files, installationPaths, '中文来源');
  if (englishFiles) checkFiles(englishFiles, englishPaths, '英文来源');
  const list = campaignCatalog(await files.get(campaignFile).text());
  const archives = await openArchives(files, installationPaths.filter(path => path.endsWith('.mix')));
  const englishArchives = englishFiles ? await openArchives(englishFiles, englishPaths) : archives;
  const [english, chinese] = await Promise.all([
    loadTables(englishArchives, englishTables, '英文'),
    loadTables(archives, chineseTables, '中文'),
  ]);
  const maps = [archives.get('expandmo99.mix'), archives.get('expandmo97.mix')];
  const missions = new Map();
  const catalog = [];
  for (const mission of list) {
    const id = mixId(mission.scenario);
    const archive = maps.find(candidate => candidate.has(id));
    if (!archive) throw new Error('找不到关卡地图 ' + mission.scenario + '。');
    const map = decodeMap(await archive.read(id, 20_000_000));
    const lines = extractLines(map, english, chinese);
    missions.set(mission.id, { ...mission, lines });
    const { scenario, ...entry } = mission;
    catalog.push({ ...entry, count: lines.length });
    onProgress?.(catalog.length, list.length);
  }
  return { catalog, missions };
}
