/* app/options.ts — Opções dos campos (os mesmos valores e textos da v51). */
import { BOLD_FONTS, SCRIPT_FONTS } from '../core/fonts';
import { ANIM_KEYS } from '../core/churchTemplate';
import type { Option } from './components/Fields';

const ANIM_LABELS: Record<string, string> = {
  fade: 'Fade (surgir suave)', slideup: 'Deslizar de baixo', typewriter: 'Máquina de escrever', word: 'Palavra por palavra',
  zoom: 'Zoom (cresce e aparece)', foco: 'Foco (do borrado ao nítido)', impacto: 'Impacto (chega grande e bate)', esquerda: 'Deslizar da esquerda', letras: 'Letra por letra (surgindo)',
};
export const ANIM_OPTS: Option[] = ANIM_KEYS.map((k) => ({ value: k, label: ANIM_LABELS[k] }));
export const FX_OPTS: Option[] = [
  { value: 'nenhum', label: 'Normal (sem efeito)' },
  { value: 'contorno', label: 'Contorno escuro (lê bem em qualquer fundo)' },
  { value: 'neon', label: 'Neon (brilho na cor do texto)' },
  { value: 'dourado', label: 'Dourado metálico' },
  { value: 'relevo', label: 'Relevo 3D (sombra projetada)' },
  { value: 'vazado', label: 'Vazado (só o contorno)' },
];
export const REVEAL_OPTS: Option[] = [
  { value: '', label: 'Padrão da animação' },
  { value: 'palavra', label: 'Uma palavra de cada vez' },
  { value: 'linha', label: 'Uma linha de cada vez' },
  { value: 'tudo', label: 'Tudo de uma vez' },
];
export const BOLD_OPTS: Option[] = BOLD_FONTS.map((f) => ({ value: f.key, label: f.label, style: { fontFamily: f.css } }));
export const SCRIPT_OPTS: Option[] = SCRIPT_FONTS.map((f) => ({ value: f.key, label: f.label, style: { fontFamily: f.css } }));
export const LAYOUT_OPTS: Option[] = [{ value: 'reto', label: 'Reto (estilo Meia Noite)' }, { value: 'solto', label: 'Solto (palavras com leve giro)' }];
export const SPEED_OPTS: Option[] = [{ value: 'slow', label: 'Devagar (1 volta)' }, { value: 'mid', label: 'Médio (2 voltas)' }, { value: 'fast', label: 'Rápido (3 voltas)' }];
export const SCALE_OPTS: Option[] = [
  { value: '', label: 'Normal (100%)' }, { value: '0.7', label: '70% (texto longo)' }, { value: '0.85', label: '85%' }, { value: '1.15', label: '115%' },
  { value: '1.3', label: '130%' }, { value: '1.5', label: '150% (texto curto)' }, { value: '1.75', label: '175%' },
];
export const SHIFT_OPTS: Option[] = [
  { value: '', label: 'Automática' }, { value: '0', label: 'Centralizado' }, { value: '0.06', label: 'Acima (fundo com chama/luz embaixo)' },
  { value: '0.09', label: 'Bem acima' }, { value: '-0.04', label: 'Um pouco abaixo' },
];
export const MOOD_OPTS: Option[] = [{ value: '', label: 'Automático (refrão = Energia)' }, { value: 'calmo', label: 'Calmo (reto)' }, { value: 'energia', label: 'Energia (inclinado e entrada rápida)' }];
export const RES_OPTS: Option[] = [
  { value: '1920x1200', label: '1920×1200 (telão 16:10)' }, { value: '1728x1080', label: '1728×1080 (16:10, PC antigo)' },
  { value: '1280x800', label: '1280×800 (16:10, mais rápido)' }, { value: '1920x1080', label: '1920×1080 (16:9)' }, { value: '1280x720', label: '1280×720 (16:9, mais rápido)' },
];
/** "Igual à música" no começo da lista (campos do slide). */
export function inherit(opts: Option[], label = 'Igual à música'): Option[] {
  return [{ value: '', label }, ...opts.filter((o) => o.value !== '' && o.value !== 'nenhum')];
}
/** Valor que não está na lista (definido pelo Claude) entra como opção extra, como na v51. */
export function withCurrent(opts: Option[], value: string, label: (v: string) => string): Option[] {
  if (!value || opts.some((o) => o.value === value)) return opts;
  return [...opts, { value, label: label(value) }];
}
