/* core/scenes.ts — Lista das cenas animadas e níveis de velocidade do fundo.
   Código da v51 (index.html, commit ea122ef), separado em módulos e convertido para TypeScript na Etapa 1. */

export interface SceneDef { key: string; num: number; label: string; cycleMs: number; light?: boolean }

/* =========================================================================
   CENAS ANIMADAS — 17 fundos realistas em WebGL2, embutidos no arquivo.
   Cada cena é um shader em loop fechado: o tempo t em [0,1) vem do quadro
   que está sendo gravado (nada é baixado da internet).
   ========================================================================= */
export var SCENES: SceneDef[] = [
  {key:'estrelas_a3',  num:1,  label:'Céu estrelado — Via Láctea',     cycleMs:12000},
  {key:'estrelas_b3',  num:2,  label:'Céu estrelado — Lua e lago',     cycleMs:12000},
  {key:'amanhecer_a3', num:3,  label:'Amanhecer — Montanhas',          cycleMs:12000},
  {key:'amanhecer_b3', num:4,  label:'Amanhecer — Acima das nuvens',   cycleMs:12000},
  {key:'fogo_a3',      num:5,  label:'Fogo — Fogueira',                cycleMs:12000},
  {key:'fogo_b3',      num:6,  label:'Fogo — Brasas',                  cycleMs:12000},
  {key:'agua_mar',     num:7,  label:'Água — Mar ao pôr do sol',       cycleMs:12625},
  {key:'agua_lago',    num:8,  label:'Água — Lago ao amanhecer',       cycleMs:12625},
  {key:'agua_fundo',   num:9,  label:'Água — Profundezas',             cycleMs:12625},
  {key:'fumaca_azul', num:10, label:'Fumaça — Azul profundo', cycleMs:12000},
  {key:'nevoa_azul', num:11, label:'Névoa — Azul gelo', cycleMs:12000},
  {key:'redemoinho_azul', num:12, label:'Redemoinho — Azul', cycleMs:12000},
  {key:'fumaca_vermelha', num:13, label:'Fumaça — Vermelho brasa', cycleMs:12000},
  {key:'fumaca_cinza', num:14, label:'Fumaça — Cinza', cycleMs:12000},
  {key:'papel_tinta', num:15, label:'Papel — Tinta vermelha', cycleMs:12000, light:true},
  {key:'papel_laranja', num:16, label:'Papel — Respingos laranja', cycleMs:12000, light:true},
  {key:'vermelho_riscos', num:17, label:'Vermelho — Riscos e poeira', cycleMs:12000}
];
export var SCENES_BY_KEY: Record<string, SceneDef> = {};
SCENES.forEach(function(sc){ SCENES_BY_KEY[sc.key] = sc; });
/* Velocidade do fundo: voltas COMPLETAS por slide (ciclo fechado = sem emenda quando o Holyrics repete o arquivo) */
export var SPEED_LEVELS: Record<string, { label: string; loops: number }> = {
  slow:{label:'Devagar', loops:1},
  mid: {label:'Médio',   loops:2},
  fast:{label:'Rápido',  loops:3}
};
export var SCENE_ALIAS: Record<string, string> = {rio_corrente:'agua_lago'};
