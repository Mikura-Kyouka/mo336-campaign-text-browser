const byteText = new TextDecoder('windows-1252');
const utf16 = new TextDecoder('utf-16le', { ignoreBOM: true });

export function mixId(name) {
  const upper = name.toUpperCase();
  const remainder = upper.length % 4;
  const bytes = Array.from(upper, char => char.charCodeAt(0));
  if (remainder) {
    bytes.push(remainder, ...Array(3 - remainder).fill(bytes[upper.length - remainder]));
  }
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return (~crc) >>> 0;
}

async function readRange(file, start, length) {
  if (start + length > file.size) throw new Error(file.name + ' 中有不完整的记录。');
  const buffer = await file.slice(start, start + length).arrayBuffer();
  if (buffer.byteLength !== length) throw new Error('读取 ' + file.name + ' 失败。');
  return buffer;
}

export async function openMix(file) {
  const header = new DataView(await readRange(file, 0, 10));
  const indexStart = header.getUint16(0, true) === 0 ? 4 : 0;
  const flags = indexStart ? header.getUint32(0, true) : 0;
  if (flags !== 0 && flags !== 0x10000) {
    throw new Error(file.name + ' 的 MIX 索引格式不受支持。请确认是原版 3.3.6 安装。');
  }
  const count = header.getUint16(indexStart, true);
  const tableLength = count * 12;
  const table = new DataView(await readRange(file, indexStart + 6, tableLength));
  const dataStart = indexStart + 6 + tableLength;
  const entries = new Map();
  for (let offset = 0; offset < tableLength; offset += 12) {
    const id = table.getUint32(offset, true);
    const start = dataStart + table.getUint32(offset + 4, true);
    const length = table.getUint32(offset + 8, true);
    entries.set(id, { start, length });
  }
  return {
    name: file.name,
    has: id => entries.has(id),
    read: (id, maxLength) => {
      const entry = entries.get(id);
      if (!entry || entry.length > maxLength) {
        throw new Error(file.name + ' 缺少所需记录，或记录大小异常。');
      }
      return readRange(file, entry.start, entry.length);
    },
  };
}

export function decodeMap(buffer) {
  return byteText.decode(buffer);
}

export function readStringTable(buffer, archiveName) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const strings = new Map();
  let offset = 0;
  const invalid = () => new Error(archiveName + ' 中的 CSF 字符串表不完整。');
  const readBytes = length => {
    if (offset + length > bytes.length) throw invalid();
    const result = bytes.subarray(offset, offset + length);
    offset += length;
    return result;
  };
  const readNumber = () => {
    if (offset + 4 > bytes.length) throw invalid();
    const result = view.getUint32(offset, true);
    offset += 4;
    return result;
  };
  const readLabel = length => byteText.decode(readBytes(length));

  if (readLabel(4) !== ' FSC') throw invalid();
  readNumber(); // CSF version.
  const count = readNumber();
  readBytes(12);
  if (count > (bytes.length - offset) / 12) throw invalid();
  for (let index = 0; index < count; index++) {
    if (readLabel(4) !== ' LBL') throw invalid();
    const values = readNumber();
    const label = readLabel(readNumber()).toUpperCase();
    for (let value = 0; value < values; value++) {
      const type = readLabel(4);
      if (type !== ' RTS' && type !== 'WRTS') throw invalid();
      const encoded = readBytes(readNumber() * 2);
      const decoded = Uint8Array.from(encoded, byte => 255 - byte);
      strings.set(label, utf16.decode(decoded));
      if (type === 'WRTS') readBytes(readNumber());
    }
  }
  return strings;
}
