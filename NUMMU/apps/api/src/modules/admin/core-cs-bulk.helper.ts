import { inflateRawSync, inflateSync } from 'zlib';

const META_MARKER = '\n<!--NUMU_CORE_META:';
const META_END = '-->';

export interface BackendTopicMetadata {
  description?: string;
  estimatedDuration?: string;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'MIXED';
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  tags?: string[];
  prerequisites?: string[];
  learningOutcomes?: string[];
  customFields?: any[];
}

export interface BackendSubjectMetaEnvelope {
  subtitle?: string;
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  tags?: string[];
  customFields?: any[];
  topicMeta?: Record<string, BackendTopicMetadata>;
}

export function parseSubjectMeta(rawDesc?: string | null): {
  cleanDescription: string;
  meta: BackendSubjectMetaEnvelope;
} {
  if (!rawDesc) return { cleanDescription: '', meta: {} };
  const idx = rawDesc.indexOf(META_MARKER);
  if (idx === -1) return { cleanDescription: rawDesc, meta: {} };
  const cleanDescription = rawDesc.slice(0, idx).trim();
  const after = rawDesc.slice(idx + META_MARKER.length);
  const endIdx = after.lastIndexOf(META_END);
  const jsonStr = (endIdx >= 0 ? after.slice(0, endIdx) : after).trim();
  try {
    const parsed = JSON.parse(jsonStr);
    return {
      cleanDescription,
      meta: parsed && typeof parsed === 'object' ? (parsed as BackendSubjectMetaEnvelope) : {},
    };
  } catch {
    return { cleanDescription, meta: {} };
  }
}

export function serializeSubjectMeta(
  cleanDescription: string,
  meta?: BackendSubjectMetaEnvelope,
): string {
  const base = (cleanDescription || '').trim();
  if (!meta) return base;
  const hasMeta =
    Boolean(meta.subtitle) ||
    (meta.status && meta.status !== 'PUBLISHED') ||
    (Array.isArray(meta.tags) && meta.tags.length > 0) ||
    (Array.isArray(meta.customFields) && meta.customFields.length > 0) ||
    (meta.topicMeta && Object.keys(meta.topicMeta).length > 0);
  if (!hasMeta) return base;
  return `${base}${META_MARKER}${JSON.stringify(meta)}${META_END}`;
}

export function hydrateSubjectForResponse(
  subject: any,
  opts?: { publishedOnly?: boolean },
): any {
  const { cleanDescription, meta } = parseSubjectMeta(subject?.description);
  const topicMeta = meta.topicMeta || {};

  let topics = (subject?.topics || []).map((t: any) => {
    const tm: BackendTopicMetadata = {
      ...(topicMeta[t.slug] || {}),
      ...(topicMeta[t.id] || {}),
    };

    let questions = t.questions || [];
    if (opts?.publishedOnly) {
      questions = questions.filter((q: any) => {
        if (!q.explanation) return true;
        try {
          const p = JSON.parse(q.explanation);
          return !p.status || p.status === 'PUBLISHED';
        } catch {
          return true;
        }
      });
    }

    return {
      ...t,
      description: tm.description || '',
      estimatedDuration: tm.estimatedDuration || '30 min',
      difficulty: tm.difficulty || 'MIXED',
      status: tm.status || 'PUBLISHED',
      tags: tm.tags || [],
      prerequisites: tm.prerequisites || [],
      learningOutcomes: tm.learningOutcomes || [],
      customFields: tm.customFields || [],
      questions,
    };
  });

  if (opts?.publishedOnly) {
    topics = topics.filter((t: any) => !t.status || t.status === 'PUBLISHED');
  }

  return {
    ...subject,
    description: cleanDescription,
    subtitle: meta.subtitle || '',
    status: meta.status || 'PUBLISHED',
    tags: meta.tags || [],
    customFields: meta.customFields || [],
    topics,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Native Node.js Document Extractors (.docx, .doc / .rtf, .pdf)
// ─────────────────────────────────────────────────────────────────────────────

function convertWordXmlToText(xmlText: string): string {
  const decodeEntities = (s: string) =>
    s
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));

  const lines: string[] = [];
  const blockRegex = /<w:(tbl|p)(?:\s[^>]*)?>[\s\S]*?<\/w:\1>/g;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(xmlText)) !== null) {
    const tag = match[1];
    const block = match[0];

    if (tag === 'tbl') {
      const rowMatches = block.match(/<w:tr(?:\s[^>]*)?>[\s\S]*?<\/w:tr>/g) || [];
      const tableRows: string[][] = [];
      for (const rowXml of rowMatches) {
        const cellMatches = rowXml.match(/<w:tc(?:\s[^>]*)?>[\s\S]*?<\/w:tc>/g) || [];
        const cells = cellMatches.map((cellXml: string) => {
          const texts = Array.from(cellXml.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)).map(
            (m: RegExpExecArray) => decodeEntities(m[1] || ''),
          );
          return texts.join(' ').replace(/\s+/g, ' ').trim();
        });
        if (cells.some(Boolean)) tableRows.push(cells);
      }
      if (tableRows.length >= 2) {
        const header = tableRows[0]!;
        lines.push('');
        lines.push(`| ${header.join(' | ')} |`);
        lines.push(`| ${header.map(() => '---').join(' | ')} |`);
        tableRows.slice(1).forEach((r) => {
          lines.push(`| ${header.map((_, i) => r[i] || '').join(' | ')} |`);
        });
        lines.push('');
      }
      continue;
    }

    const styleMatch = block.match(/<w:pStyle\s+w:val="([^"]+)"/i);
    const styleVal = (styleMatch?.[1] || '').toLowerCase();
    const isList = /<w:numPr[\s>]/.test(block);
    const isCode = /Consolas|Courier|Menlo|Monaco|Fira Code|JetBrains Mono/i.test(block);

    const withBreaks = block
      .replace(/<w:br(?:\s[^>]*)?\/?>/g, '\n')
      .replace(/<w:tab(?:\s[^>]*)?\/?>/g, '\t');

    const runs = Array.from(withBreaks.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)).map(
      (m: RegExpExecArray) => decodeEntities(m[1] || ''),
    );
    const text = runs.join('').trim();
    if (!text) continue;

    if (styleVal.includes('heading1') || styleVal === 'title') {
      lines.push(`\n# ${text}`);
    } else if (styleVal.includes('heading2') || styleVal === 'subtitle') {
      lines.push(`\n## ${text}`);
    } else if (styleVal.includes('heading3') || styleVal.includes('heading4')) {
      lines.push(`\n### ${text}`);
    } else if (isList && !/^[-*•]|\d+[.)]/.test(text)) {
      lines.push(`- ${text}`);
    } else if (isCode && !text.startsWith('```')) {
      lines.push(`    ${text}`);
    } else {
      lines.push(text);
    }
  }

  return lines.join('\n').trim();
}

export function extractDocxBufferServer(buf: Buffer): string {
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Invalid .docx ZIP archive');
  }

  const cdEntries = buf.readUInt16LE(eocdOffset + 10);
  let ptr = buf.readUInt32LE(eocdOffset + 16);

  for (let e = 0; e < cdEntries && ptr + 46 <= buf.length; e++) {
    if (buf.readUInt32LE(ptr) !== 0x02014b50) break;
    const method = buf.readUInt16LE(ptr + 10);
    const compSize = buf.readUInt32LE(ptr + 20);
    const nameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localOffset = buf.readUInt32LE(ptr + 42);
    const name = buf.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');

    if (name === 'word/document.xml') {
      const lfhNameLen = buf.readUInt16LE(localOffset + 26);
      const lfhExtraLen = buf.readUInt16LE(localOffset + 28);
      const start = localOffset + 30 + lfhNameLen + lfhExtraLen;
      const slice = buf.subarray(start, start + compSize);
      const xmlBuf = method === 0 ? slice : inflateRawSync(slice);
      return convertWordXmlToText(xmlBuf.toString('utf8'));
    }

    ptr += 46 + nameLen + extraLen + commentLen;
  }

  throw new Error('word/document.xml not found in .docx');
}

export function extractLegacyDocBufferServer(buf: Buffer): string {
  const head = buf.subarray(0, Math.min(64, buf.length)).toString('latin1');
  if (head.startsWith('{\\rtf')) {
    return buf
      .toString('latin1')
      .replace(/\\par[d]?/g, '\n')
      .replace(/\\line/g, '\n')
      .replace(/\\tab/g, '\t')
      .replace(/\\'([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/\\[a-z]+-?\d*\s?/gi, '')
      .replace(/[{}]/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  const isOle =
    buf.length > 8 &&
    buf[0] === 0xd0 &&
    buf[1] === 0xcf &&
    buf[2] === 0x11 &&
    buf[3] === 0xe0;
  if (!isOle) {
    return buf.toString('utf8').trim();
  }

  const chunks: string[] = [];
  let u16: string[] = [];
  for (let i = 0; i + 1 < buf.length; i += 2) {
    const c = buf[i]! | (buf[i + 1]! << 8);
    if (c === 0x0d || c === 0x0a || c === 0x09 || (c >= 0x20 && c <= 0x7e)) {
      u16.push(c === 0x0d ? '\n' : String.fromCharCode(c));
    } else {
      if (u16.length >= 24) chunks.push(u16.join(''));
      u16 = [];
    }
  }
  if (u16.length >= 24) chunks.push(u16.join(''));

  let ansi: string[] = [];
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i]!;
    if (b === 0x0d || b === 0x0a || b === 0x09 || (b >= 0x20 && b <= 0x7e)) {
      ansi.push(b === 0x0d ? '\n' : String.fromCharCode(b));
    } else {
      if (ansi.length >= 32) {
        const s = ansi.join('');
        if (!/Root Entry|WordDocument|CompObj|SummaryInformation|Microsoft Word/i.test(s)) {
          chunks.push(s);
        }
      }
      ansi = [];
    }
  }
  if (ansi.length >= 32) chunks.push(ansi.join(''));

  return chunks.join('\n').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function decodePdfTextBlocks(streamStr: string): string {
  const decodeLit = (raw: string): string => {
    let out = '';
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i]!;
      if (ch === '\\' && i + 1 < raw.length) {
        const nx = raw[++i]!;
        if (nx === 'n') out += '\n';
        else if (nx === 'r') out += '\r';
        else if (nx === 't') out += '\t';
        else if (nx >= '0' && nx <= '7') {
          let oct = nx;
          if (i + 1 < raw.length && raw[i + 1]! >= '0' && raw[i + 1]! <= '7') oct += raw[++i];
          if (i + 1 < raw.length && raw[i + 1]! >= '0' && raw[i + 1]! <= '7') oct += raw[++i];
          out += String.fromCharCode(parseInt(oct, 8));
        } else out += nx;
      } else out += ch;
    }
    return out;
  };

  const decodeHex = (hex: string): string => {
    const clean = hex.replace(/\s+/g, '');
    if (clean.length >= 4 && (clean.startsWith('FEFF') || clean.startsWith('00'))) {
      let s = '';
      for (let i = 0; i + 3 < clean.length; i += 4) {
        const code = parseInt(clean.slice(i, i + 4), 16);
        if (code !== 0xfeff && code >= 9) s += String.fromCharCode(code);
      }
      return s;
    }
    let s = '';
    for (let i = 0; i + 1 < clean.length; i += 2) {
      const code = parseInt(clean.slice(i, i + 2), 16);
      if (code >= 9) s += String.fromCharCode(code);
    }
    return s;
  };

  const lines: string[] = [];
  const btBlocks = streamStr.match(/BT[\s\S]*?ET/g) || [];
  for (const block of btBlocks) {
    let cur = '';
    const tokenRegex =
      /(\((?:\\.|[^\\)])*\))\s*Tj|<([0-9A-Fa-f\s]+)>\s*Tj|\[([\s\S]*?)\]\s*TJ|(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+T[dD]|T\*/g;
    let tok: RegExpExecArray | null;
    while ((tok = tokenRegex.exec(block)) !== null) {
      if (tok[1] !== undefined) cur += decodeLit(tok[1].slice(1, -1));
      else if (tok[2] !== undefined) cur += decodeHex(tok[2]);
      else if (tok[3] !== undefined) {
        const subRe = /\((?:\\.|[^\\)])*\)|<([0-9A-Fa-f\s]+)>|(-?\d+(?:\.\d+)?)/g;
        let sub: RegExpExecArray | null;
        while ((sub = subRe.exec(tok[3])) !== null) {
          if (sub[0].startsWith('(')) cur += decodeLit(sub[0].slice(1, -1));
          else if (sub[1] !== undefined) cur += decodeHex(sub[1]);
          else if (sub[2] !== undefined && parseFloat(sub[2]) < -180 && !cur.endsWith(' ')) {
            cur += ' ';
          }
        }
      } else if (tok[5] !== undefined) {
        const dy = parseFloat(tok[5]);
        if (Math.abs(dy) > 1.5 && cur.trim()) {
          lines.push(cur.trim());
          cur = '';
        } else if (!cur.endsWith(' ')) cur += ' ';
      } else if (tok[0] === 'T*' && cur.trim()) {
        lines.push(cur.trim());
        cur = '';
      }
    }
    if (cur.trim()) lines.push(cur.trim());
  }
  return lines.join('\n');
}

export function extractPdfBufferServer(buf: Buffer): string {
  const raw = buf.toString('latin1');
  const pages: string[] = [];
  let pos = 0;

  while (pos < raw.length) {
    const idx = raw.indexOf('stream', pos);
    if (idx === -1) break;
    if (idx >= 3 && raw.slice(idx - 3, idx) === 'end') {
      pos = idx + 6;
      continue;
    }
    let start = idx + 6;
    if (raw[start] === '\r' && raw[start + 1] === '\n') start += 2;
    else if (raw[start] === '\n' || raw[start] === '\r') start += 1;
    else {
      pos = idx + 6;
      continue;
    }
    const endIdx = raw.indexOf('endstream', start);
    if (endIdx === -1) break;
    let end = endIdx;
    while (end > start && (buf[end - 1] === 0x0a || buf[end - 1] === 0x0d)) end--;

    const dictHeader = raw.slice(Math.max(0, idx - 320), idx);
    const isFlate = /\/FlateDecode\b/.test(dictHeader);
    const slice = buf.subarray(start, end);

    let decoded = '';
    if (isFlate) {
      try {
        decoded = inflateSync(slice).toString('latin1');
      } catch {
        try {
          decoded = inflateRawSync(slice).toString('latin1');
        } catch {
          decoded = '';
        }
      }
    } else {
      decoded = raw.slice(start, end);
    }

    if (decoded && decoded.includes('BT')) {
      const txt = decodePdfTextBlocks(decoded);
      if (txt.trim()) pages.push(txt.trim());
    }
    pos = endIdx + 9;
  }

  return pages.join('\n\n').trim();
}
