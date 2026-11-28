/** Leitor mínimo de MP4 (ISO BMFF): codec, duração e número de quadros do vídeo. */
interface Box { type: string; start: number; end: number; body: number }

function boxes(buf: Buffer, start: number, end: number): Box[] {
  const out: Box[] = [];
  let p = start;
  while (p + 8 <= end) {
    let size = buf.readUInt32BE(p);
    const type = buf.toString('latin1', p + 4, p + 8);
    let body = p + 8;
    if (size === 1) { size = Number(buf.readBigUInt64BE(p + 8)); body = p + 16; }
    else if (size === 0) size = end - p;
    if (size < 8) break;
    out.push({ type, start: p, end: p + size, body });
    p += size;
  }
  return out;
}
function find(buf: Buffer, parent: Box | null, path: string[]): Box | null {
  let list = parent ? boxes(buf, parent.body, parent.end) : boxes(buf, 0, buf.length);
  let cur: Box | null = null;
  for (const t of path) {
    cur = list.find((b) => b.type === t) || null;
    if (!cur) return null;
    list = boxes(buf, cur.body, cur.end);
  }
  return cur;
}

export interface Mp4Info { codec: string; durationSec: number; frames: number; width: number; height: number }

export function readMp4(buf: Buffer): Mp4Info {
  const moov = find(buf, null, ['moov']);
  if (!moov) throw new Error('MP4 sem moov');
  const traks = boxes(buf, moov.body, moov.end).filter((b) => b.type === 'trak');
  for (const trak of traks) {
    const hdlr = find(buf, trak, ['mdia', 'hdlr']);
    if (!hdlr || buf.toString('latin1', hdlr.body + 8, hdlr.body + 12) !== 'vide') continue;
    const mdhd = find(buf, trak, ['mdia', 'mdhd'])!;
    const v = buf[mdhd.body];
    const timescale = v === 1 ? buf.readUInt32BE(mdhd.body + 20) : buf.readUInt32BE(mdhd.body + 12);
    let duration = v === 1 ? Number(buf.readBigUInt64BE(mdhd.body + 24)) : buf.readUInt32BE(mdhd.body + 16);
    const stsd = find(buf, trak, ['mdia', 'minf', 'stbl', 'stsd'])!;
    const entry = boxes(buf, stsd.body + 8, stsd.end)[0];
    const width = buf.readUInt16BE(entry.body + 24), height = buf.readUInt16BE(entry.body + 26);
    const stsz = find(buf, trak, ['mdia', 'minf', 'stbl', 'stsz'])!;
    let frames = buf.readUInt32BE(stsz.body + 8);
    // MP4 fragmentado: quadros e duração ficam nos `moof/traf/trun`.
    if (frames === 0) {
      let total = 0;
      for (const moof of boxes(buf, 0, buf.length).filter((b) => b.type === 'moof')) {
        for (const traf of boxes(buf, moof.body, moof.end).filter((b) => b.type === 'traf')) {
          for (const trun of boxes(buf, traf.body, traf.end).filter((b) => b.type === 'trun')) total += buf.readUInt32BE(trun.body + 4);
        }
      }
      frames = total;
      const mehd = find(buf, moov, ['mvex', 'mehd']);
      if (mehd && !duration) duration = buf[mehd.body] === 1 ? Number(buf.readBigUInt64BE(mehd.body + 4)) : buf.readUInt32BE(mehd.body + 4);
    }
    return { codec: entry.type, durationSec: duration / timescale, frames, width, height };
  }
  throw new Error('MP4 sem trilha de vídeo');
}
