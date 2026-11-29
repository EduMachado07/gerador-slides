/* ui/suggestions.js — Músicas sugeridas da v51 (GOSPEL_2026).
   Etapa 4 (D-060): a lista não aparece na interface nova. Os dados ficam porque uma música criada pela sugestão
   guarda o `presetId`, e o "Montar tudo sozinho" usa o fundo do refrão do preset. */
import { store } from '../core/store.js';

/* =========================================================================
   SUGESTÕES — gospel mais tocadas de 2026
   Fonte: ranking "mais tocadas de gospel" do Letras.mus.br (2026) nas 15 primeiras
   posições, mais 4 faixas dos charts gospel da Billboard Brasil / Deezer.
   Não há letras aqui: elas são buscadas na hora (ou coladas por você).
   Fundo/fonte/animação são sugestões pelo tema geral — tudo pode ser trocado.
   ========================================================================= */
export var GOSPEL_2026 = [
  {id:'ah-jesus',      title:'Ah, Jesus / Coração Igual ao Teu', artist:'Julliany Souza',   tema:'intimidade e entrega',        scene:'amanhecer_a3', sceneB:'amanhecer_b3', anim:'fade',    bold:'oswald',  script:'sacramento', color:'#fff6e5'},
  {id:'porque-ele-vive', title:'Porque Ele Vive (Harpa 545)',    artist:'Harpa Cristã',     tema:'esperança na ressurreição',   scene:'amanhecer_a3', sceneB:'amanhecer_b3', anim:'fade',    bold:'alfaslab',script:'greatvibes', color:'#fff6e5'},
  {id:'alma-abatida',  title:'A Alma Abatida (Harpa 193)',       artist:'Harpa Cristã',     tema:'consolo e esperança',         scene:'agua_lago',    sceneB:'amanhecer_a3', anim:'fade',    bold:'alfaslab',script:'alexbrush',  color:'#fff6e5'},
  {id:'o-escudo',      title:'O Escudo',                         artist:'Voz da Verdade',   tema:'proteção e refúgio',          scene:'estrelas_b3',  sceneB:'estrelas_a3',  anim:'word',    bold:'archivo', script:'yellowtail', color:'#f4f8ff'},
  {id:'gratidao',      title:'Gratidão',                         artist:'FHOP Music',       tema:'gratidão',                    scene:'amanhecer_b3', sceneB:'amanhecer_a3', anim:'fade',    bold:'bebas',   script:'dancing',    color:'#fff6e5'},
  {id:'com-muito-louvor', title:'Com Muito Louvor',              artist:'Cassiane',         tema:'louvor e celebração',         scene:'fogo_a3',      sceneB:'fogo_b3',      anim:'word',    bold:'anton',   script:'pacifico',   color:'#fff1d6'},
  {id:'deserto',       title:'Deserto',                          artist:'Arianne',          tema:'prova e perseverança',        scene:'fogo_b3',      sceneB:'amanhecer_a3', anim:'slideup', bold:'passion', script:'sacramento', color:'#ffe9c9'},
  {id:'se-eu-nao-te-ouvir', title:'Se Eu Não Te Ouvir',          artist:'Sarah Farias',     tema:'dependência de Deus',         scene:'agua_lago',    sceneB:'agua_fundo',   anim:'fade',    bold:'oswald',  script:'alexbrush',  color:'#ffffff'},
  {id:'fidelidade',    title:'Fidelidade',                       artist:'Danielle Cristina',tema:'fidelidade de Deus',          scene:'estrelas_b3',  sceneB:'estrelas_a3',  anim:'fade',    bold:'bebas',   script:'dancing',    color:'#f4f8ff'},
  {id:'palavras',      title:'Palavras',                         artist:'Lauriete',         tema:'sugestão genérica',           scene:'amanhecer_b3', sceneB:'amanhecer_a3', anim:'fade',    bold:'oswald',  script:'greatvibes', color:'#fff6e5'},
  {id:'eu-so-quero-adorar', title:'Eu Só Quero Adorar',          artist:'Gerson Rufino',    tema:'adoração',                    scene:'agua_fundo',   sceneB:'estrelas_a3',  anim:'fade',    bold:'bebas',   script:'greatvibes', color:'#ffffff'},
  {id:'bondade-de-deus', title:'Bondade de Deus',                artist:'Isaias Saad',      tema:'gratidão pela bondade de Deus', scene:'agua_lago',  sceneB:'amanhecer_a3', anim:'fade',    bold:'bebas',   script:'alexbrush',  color:'#fffaf0'},
  {id:'consagracao',   title:'Consagração',                      artist:'Aline Barros',     tema:'entrega e consagração',       scene:'fogo_b3',      sceneB:'fogo_a3',      anim:'fade',    bold:'oswald',  script:'greatvibes', color:'#ffe9c9'},
  {id:'sublime',       title:'Sublime',                          artist:'FHOP Music',       tema:'majestade',                   scene:'estrelas_a3',  sceneB:'amanhecer_b3', anim:'slideup', bold:'archivo', script:'alexbrush',  color:'#f4f8ff'},
  {id:'santo-pra-sempre', title:'Santo pra Sempre',              artist:'Gabriel Guedes',   tema:'santidade e eternidade',      scene:'estrelas_a3',  sceneB:'estrelas_b3',  anim:'slideup', bold:'archivo', script:'alexbrush',  color:'#f4f8ff'},
  {id:'tu-es-aguas',   title:'Tu És / Águas Purificadoras',      artist:'FHOP Music',       tema:'adoração e purificação',      scene:'agua_fundo', sceneB:'agua_lago',   anim:'slideup', bold:'oswald',  script:'greatvibes', color:'#ffffff'},
  {id:'e-ele',         title:'É Ele',                            artist:'Drops Ina',        tema:'sugestão genérica',           scene:'amanhecer_a3', sceneB:'fogo_a3',      anim:'word',    bold:'archivo', script:'yellowtail', color:'#fff6e5'},
  {id:'quem-e-esse',   title:'Quem é Esse?',                     artist:'Julliany Souza',   tema:'adoração a Jesus',            scene:'agua_mar',     sceneB:'agua_fundo',   anim:'word',    bold:'archivo', script:'yellowtail', color:'#ffffff'},
  {id:'unico',         title:'Único',                            artist:'Fernandinho',      tema:'adoração',                    scene:'amanhecer_b3', sceneB:'estrelas_a3',  anim:'fade',    bold:'bebas',   script:'alexbrush',  color:'#fff6e5'}
];
/* Preset da música aberta (antes em ui/lyricsSplit.js). */
export function currentPreset(){
  if(!store.editingSong || !store.editingSong.presetId) return null;
  return GOSPEL_2026.filter(function(p){ return p.id === store.editingSong.presetId; })[0] || null;
}
