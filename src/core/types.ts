/* core/types.ts — Tipos do modelo de dados da v51 (biblioteca, música, slide, programa de exportação e layout).
   Este é o formato em memória e o da exportação. Na Etapa 2, o banco grava 1 registro por música (storage/libraryStore.ts). */

/** Tipos de fundo da v51. */
export type BgType = 'color' | 'scene' | 'image' | 'video' | 'pasta' | 'texture' | 'colorflow' | 'none';

export interface Bg {
  type: BgType;
  /** Cor, chave da cena, data URL, caminho na pasta de fundos, variante de textura ou tamanho do grupo do fluxo de cor. */
  value?: any;
  attribution?: { creator: string; license: string; source: string };
}

export type LineStyle = 'bold' | 'script';

/** 1 linha de letra. `sz` = multiplicador por palavra; `vl` = nível do verso maior (1 a 3). */
export interface Line {
  text: string;
  style: LineStyle | string;
  sz?: Record<string, number>;
  vl?: number;
}

export interface LineEntry { mode: 'seq' | 'junto'; pauseSec?: number }

/** Palavra gigante com o resto por cima (v48). */
export interface Overlay {
  palavra?: number | 'primeira' | 'longa' | 'ultima';
  ordem?: string;
  posicao?: 'acima' | 'meio' | 'abaixo';
  pausa?: number;
  base?: number;
  estilo?: string;
}

/** Posição vertical do bloco de texto no slide (Etapa 5, D-069). */
export type VAlign = 'top' | 'center' | 'bottom';

export interface Slide {
  id: string;
  lines: Line[];
  bg?: Bg | null;
  anim?: string | null;
  fx?: string;
  reveal?: string;
  vel?: string;
  mood?: 'energia' | 'calmo';
  refrao?: boolean;
  rep?: number;
  semLetra?: boolean;
  sobrepor?: Overlay;
  txtScale?: number;
  txtShift?: number;
  vAlign?: VAlign;
  lineEntry?: LineEntry;
  [key: string]: unknown;
}

export interface Song {
  id: string;
  title: string;
  slides: Slide[];
  createdAt?: number;
  defaultBg?: Bg;
  defaultAnim?: string;
  defaultBoldFont?: string;
  defaultScriptFont?: string;
  defaultTextColor?: string;
  defaultFx?: string;
  defaultReveal?: string;
  defaultScale?: number;
  defaultVAlign?: VAlign;
  bgSpeed?: string;
  layoutMode?: string;
  ghostOn?: boolean;
  ghostAuto?: boolean;
  ghostWord?: string;
  lineEntry?: LineEntry;
  [key: string]: unknown;
}

/** 1 slide pronto para desenhar e gravar (buildProgramFromSong). */
export interface ProgramItem {
  slideId: string;
  songTitle: string;
  songId: string;
  lines: Line[];
  bg: Bg;
  anim: string;
  boldFont: string;
  scriptFont: string;
  textColor: string;
  lightBg: boolean;
  ghostWord: string;
  isFirstOfSong: boolean;
  sceneLoops: number;
  layoutMode: 'solto' | 'reto';
  txtScale: number;
  txtShift: number | null;
  vAlign?: VAlign;
  energy: boolean;
  lineEntry: LineEntry | null;
  fx?: string;
  reveal?: string;
  noText?: boolean;
  instrumental?: boolean;
  overlay?: Overlay;
  colorFlowGroupIndex?: number;
  colorFlowIsFirstOfGroup?: boolean;
  /** Etapa 4: largura útil do texto (área segura do Perfil do telão, D-057). Sem valor: a da v51. */
  safeFrac?: number | null;
  /** Etapa 4: logo do Modelo da igreja (data URL, D-055). */
  logo?: string;
  [key: string]: unknown;
}

/** Medida do texto: largura em px de `text` no estilo e no tamanho pedidos. */
export type MeasureAt = (text: string, style: string, size: number) => number;

export interface PlacedWord {
  text: string;
  fontSize: number;
  textWidth: number;
  xStart: number;
  xOffset?: number;
  yJitter: number;
  rotation: number;
}

export interface PlanLine {
  text: string;
  style: string;
  fontSize: number;
  lineHeight: number;
  xOffsetFrac: number;
  words: PlacedWord[];
  ov?: { kind: string; rank: number; stepMs: number; alpha: number };
  _k?: number;
}

export interface SlideLayout {
  rotationDeg: number;
  lines: PlanLine[];
  yPositions: number[];
  overlay?: boolean;
}

/** Linha com texto para os cálculos de tempo (PlanLine ou Line). */
export interface TimedLine { text: string; ov?: { rank?: number; stepMs?: number } }

export interface TimingOpts {
  speedMult?: number;
  msPerChar?: number;
  msPerWord?: number;
  fadeDurMs?: number;
  animDurMs?: number;
  reveal?: string | null;
  seq?: boolean;
  pauseMs?: number;
  staggerMs?: number;
  holdSec?: number;
}
