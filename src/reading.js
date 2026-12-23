const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const generic = /^(?:MISSION:(?:DEASY|DMEDIUM|DHARD|OBJC|DEBUG)|TXT_NONE|NAME:DUMMYDUMMY)$/i;
const numberPrefix = /^(?!0(?:\.0+)+[a-z]?(?=[\s-]))\d+(?:\.\d+)+(?:[a-z])?(?=[\s-])/i;

function isSupplement(line) {
  return generic.test(line.key)
    || !(line.en?.trim() || line.zh?.trim())
    || /^(?:Input \d|Next digit:\s*\d)[.!]?$/i.test(line.en?.trim() ?? '')
    || /^\s*(?:__Debug\b|\[(?:debug|test)\])/i.test(line.trigger);
}

function classify(line, firstObjective, missionId, numberedStages) {
  const trigger = line.trigger ?? '';
  const tag = trigger.match(/\[([^\]]+)\]/)?.[1] ?? '';
  const objective = tag.match(/^obj?\s*(\d+)/i);
  const order = trigger.match(numberPrefix)?.[0] ?? '';
  const afterTag = trigger.slice(trigger.indexOf(']') + 1).trim();
  const stageOrder = afterTag.match(/^(?:\/\s*)?(\d+(?:\.\d+)*[a-z]?)(?=$|[.:\s/-])/i)?.[1] ?? '';
  if (isSupplement(line)) return { rank: 300, name: '通用播报与待核对项', order: '' };
  if (/^(?:lose|lost|fail)(?:$|\W)/i.test(tag) || /\bmission failed[.!]?$/i.test(line.en?.trim() ?? '')) {
    return { rank: 220, name: '失败与分支', order };
  }
  const mapped = stageFor(missionId, line);
  if (mapped) {
    return { rank: mapped.rank, name: mapped.name, order: mapped.order?.(line) || order || stageOrder };
  }
  if (/^(?:ending|outro|win|victory)(?:$|\W)/i.test(tag)) {
    return { rank: 210, name: '结局', order: order || stageOrder };
  }
  if (objective && !firstObjective) {
    const number = Number(objective[1]);
    const subphase = /intro/i.test(tag) ? 0 : /outro/i.test(tag) ? 2 : 1;
    return { rank: 10 + number, name: '任务目标 ' + number + ' 相关', order: stageOrder, subphase, tag };
  }
  if (/^(?:brief\d*|intro)(?:$|\W)/i.test(tag) && (!firstObjective || !order || natural.compare(order, firstObjective) < 0)
    || order && firstObjective && natural.compare(order, firstObjective) < 0 && /intro/i.test(trigger)) {
    const brief = tag.match(/^brief(\d*)$/i);
    return { rank: 0, name: '开场与简报', order: order || stageOrder, subphase: brief ? Number(brief[1] || 1) : 0 };
  }
  const numbered = numberedStages && trigger.match(/^\s*(\d+)-\s*(.*)$/);
  if (numbered) {
    const number = Number(numbered[1]);
    const label = number === 0 ? '开场与简报' : '阶段 ' + number;
    return {
      rank: number === 0 ? 0 : 20 + number,
      name: label,
      order: numbered[2].match(/^\d+(?:-\d+)*/)?.[0] ?? '',
      subphase: /^objective\b/i.test(numbered[2]) ? -1 : 0,
    };
  }
  if (line.source.startsWith('Message.') || /^\s*(?:HINT\s*[-–:]|提示\s*[-–:：])/i.test(line.en ?? line.zh ?? '')
    || /^(?:hint|egg)(?:$|\W)/i.test(tag)) {
    return { rank: 200, name: '提示与事件消息', order };
  }
  return { rank: 100, name: '关内对白与事件', order };
}

export function readingSections(lines, missionId) {
  const numberedStages = new Set(lines
    .map(line => line.trigger.match(/^\s*(\d+)-\s*Objective\b/i)?.[1])
    .filter(Boolean)).size > 1;
  const firstObjective = lines
    .filter(line => /^(?:Objective|任务目标)\s*[1一](?!\d)/i.test(line.en ?? line.zh ?? ''))
    .map(line => line.trigger.match(numberPrefix)?.[0])
    .filter(Boolean)
    .sort(natural.compare)[0];
  const index = new Map();
  for (const line of lines) {
    const signature = JSON.stringify([line.en?.trim(), line.zh?.trim(), !line.en && !line.zh ? line.key : null]);
    const placement = classify(line, firstObjective, missionId, numberedStages);
    const entry = index.get(signature);
    const source = { key: line.key, source: line.source, trigger: line.trigger };
    if (entry) {
      entry.refs.push(source);
      if (placement.rank < entry.rank || placement.rank === entry.rank && placement.order &&
        (!entry.order || natural.compare(placement.order, entry.order) < 0)) Object.assign(entry, placement);
    } else {
      index.set(signature, { ...line, ...placement, refs: [source] });
    }
  }
  const sections = new Map();
  for (const entry of index.values()) {
    if (!sections.has(entry.rank)) sections.set(entry.rank, { rank: entry.rank, name: entry.name, lines: [] });
    sections.get(entry.rank).lines.push(entry);
  }
  return [...sections.values()].sort((a, b) => a.rank - b.rank).map(section => {
    // Only compare explicit ordinals within the same section or phase.
    section.lines.sort((a, b) => (a.subphase ?? 0) - (b.subphase ?? 0)
      || natural.compare(a.tag ?? '', b.tag ?? '')
      || natural.compare(a.order || '\uffff', b.order || '\uffff'));
    return section;
  });
}
import { stageFor } from './mission-stages.js';

