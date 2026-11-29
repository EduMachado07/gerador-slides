/* ui/styleOptions.js — Animações e efeitos da letra (listas da v51, antes em ui/songEditor.js).
   Usadas pelo pedido ao Claude (integrations/claude/). */
export var ANIM_OPTIONS = ['fade','slideup','typewriter','word','zoom','foco','impacto','esquerda','letras'];
/* v48 — efeitos de letra (opcionais; o padrão é nenhum, como sempre foi) */
export var FX_LIST = [
  {key:'nenhum', label:'Normal (sem efeito)'},
  {key:'contorno', label:'Contorno escuro (lê bem em qualquer fundo)'},
  {key:'neon', label:'Neon (brilho na cor do texto)'},
  {key:'dourado', label:'Dourado metálico'},
  {key:'relevo', label:'Relevo 3D (sombra projetada)'},
  {key:'vazado', label:'Vazado (só o contorno)'}
];
