/** T3.04 — lê um MP4 com o Mediabunny no Node: codec, duração, quadros e tamanho da trilha de vídeo. */
import { ALL_FORMATS, BufferSource, EncodedPacketSink, Input } from 'mediabunny';

export interface Mp4Leitura { codec: string | null; durationSec: number; frames: number; keyFrames: number; width: number; height: number }

export async function lerMp4(buf: Buffer): Promise<Mp4Leitura> {
  const input = new Input({ source: new BufferSource(new Uint8Array(buf)), formats: ALL_FORMATS });
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error('MP4 sem trilha de vídeo');
  const sink = new EncodedPacketSink(track);
  let frames = 0, keyFrames = 0;
  for await (const p of sink.packets()) { frames++; if (p.type === 'key') keyFrames++; }
  return {
    codec: track.codec,
    durationSec: await track.computeDuration(),
    frames, keyFrames,
    width: track.displayWidth, height: track.displayHeight,
  };
}
