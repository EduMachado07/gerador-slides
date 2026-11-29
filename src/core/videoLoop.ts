/* core/videoLoop.ts — Tempos do vídeo de fundo em cada quadro do MP4.
   Código da v51 (pastaMakeState, pastaFrameAt e renderSlideToMp4, index.html, commit ea122ef).
   Etapa 3: os tempos saem do desenho; o leitor do vídeo (Mediabunny) recebe a lista de tempos em sequência. */

export interface PastaLoop { L: number; X: number }
export interface PastaTimes { t1: number; t2: number | null; a: number }

/** Tempo de cada quadro do MP4, em ms: k * 1000 / fps (gravação quadro a quadro da v51). */
export function frameTimesMs(n: number, fps: number): number[] {
  var out: number[] = [];
  for(var k = 0; k < n; k++) out.push(k * 1000 / fps);
  return out;
}

/** Vídeo enviado: o vídeo repete (`seek` da v51 em (tempo / 1000) % duração). */
export function videoTime(tMs: number, D: number): number {
  return D > 0 ? (tMs / 1000) % D : 0;
}

/* ---- v49: loop sem emenda do vídeo da pasta. Nos primeiros X s do slide, dissolve com o trecho que viria DEPOIS do fim (V(L+t)) ----
   saída(t) = a·V(t) + (1−a)·V(L+t), a = smoothstep(t/X) para t<X; no fim (t→L) o quadro é V(L) = o primeiro quadro (a=0). */
export function pastaLoop(totalMs: number): PastaLoop {
  var L = Math.max(1, totalMs / 1000);
  return { L: L, X: Math.min(2, L / 4) };
}

/** t1: tempo do vídeo principal; t2: tempo do 2º leitor (null sem dissolução); a: opacidade do principal sobre o 2º. */
export function pastaTimes(tMs: number, D: number, loop: PastaLoop): PastaTimes {
  if(!(D > 0)) return { t1: 0, t2: null, a: 1 };
  var t = tMs / 1000;
  var t1 = t % D;
  if(t >= loop.X) return { t1: t1, t2: null, a: 1 };
  var u = t / loop.X, a = u * u * (3 - 2 * u);
  return { t1: t1, t2: (loop.L + t) % D, a: a };
}
