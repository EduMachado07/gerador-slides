/* core/fonts.ts — Catálogo de fontes (negrito e script).
   Código da v51 (index.html, commit ea122ef), separado em módulos e convertido para TypeScript na Etapa 1. */

export interface FontDef { key: string; label: string; css: string; weight: string }

/* =========================================================================
   FONT CATALOG (bold/display fonts + script/cursive fonts)
   ========================================================================= */
export var BOLD_FONTS: FontDef[] = [
  {key:'anton', label:'Anton', css:'"Anton", "Arial Black", sans-serif', weight:'400'},
  {key:'bebas', label:'Bebas Neue', css:'"Bebas Neue", sans-serif', weight:'400'},
  {key:'archivo', label:'Archivo Black', css:'"Archivo Black", sans-serif', weight:'900'},
  {key:'oswald', label:'Oswald', css:'"Oswald", sans-serif', weight:'700'},
  {key:'alfaslab', label:'Alfa Slab One', css:'"Alfa Slab One", cursive', weight:'400'},
  {key:'passion', label:'Passion One', css:'"Passion One", cursive', weight:'900'},
  {key:'leaguegothic', label:'League Gothic', css:'"League Gothic", "Arial Narrow", sans-serif', weight:'400'},
  {key:'fjalla', label:'Fjalla One', css:'"Fjalla One", "Arial Narrow", sans-serif', weight:'400'},
  {key:'teko', label:'Teko', css:'"Teko", "Arial Narrow", sans-serif', weight:'700'},
  {key:'barlowc', label:'Barlow Condensed', css:'"Barlow Condensed", "Arial Narrow", sans-serif', weight:'800'},
  {key:'montserrat', label:'Montserrat Black', css:'"Montserrat", sans-serif', weight:'900'},
  {key:'poppins', label:'Poppins ExtraBold', css:'"Poppins", sans-serif', weight:'800'},
  {key:'robotoc', label:'Roboto Condensed', css:'"Roboto Condensed", "Arial Narrow", sans-serif', weight:'700'},
  {key:'staatliches', label:'Staatliches', css:'"Staatliches", sans-serif', weight:'400'},
  {key:'lilita', label:'Lilita One', css:'"Lilita One", cursive', weight:'400'},
  {key:'cinzel', label:'Cinzel Black (clássica)', css:'"Cinzel", serif', weight:'900'},
  {key:'playfair', label:'Playfair Display Black', css:'"Playfair Display", serif', weight:'900'},
  {key:'abril', label:'Abril Fatface', css:'"Abril Fatface", serif', weight:'400'},
  {key:'bungee', label:'Bungee', css:'"Bungee", sans-serif', weight:'400'},
  {key:'bigshoulders', label:'Big Shoulders Display', css:'"Big Shoulders Display", "Arial Narrow", sans-serif', weight:'900'}
];
export var SCRIPT_FONTS: FontDef[] = [
  {key:'alexbrush', label:'Alex Brush', css:'"Alex Brush", cursive', weight:'400'},
  {key:'dancing', label:'Dancing Script', css:'"Dancing Script", cursive', weight:'400'},
  {key:'yellowtail', label:'Yellowtail', css:'"Yellowtail", cursive', weight:'400'},
  {key:'sacramento', label:'Sacramento', css:'"Sacramento", cursive', weight:'400'},
  {key:'greatvibes', label:'Great Vibes', css:'"Great Vibes", cursive', weight:'400'},
  {key:'pacifico', label:'Pacifico', css:'"Pacifico", cursive', weight:'400'},
  {key:'lobster', label:'Lobster', css:'"Lobster", cursive', weight:'400'},
  {key:'satisfy', label:'Satisfy', css:'"Satisfy", cursive', weight:'400'},
  {key:'caveat', label:'Caveat', css:'"Caveat", cursive', weight:'700'},
  {key:'kaushan', label:'Kaushan Script', css:'"Kaushan Script", cursive', weight:'400'},
  {key:'parisienne', label:'Parisienne', css:'"Parisienne", cursive', weight:'400'},
  {key:'allura', label:'Allura', css:'"Allura", cursive', weight:'400'}
];
export function findFontDef(list: FontDef[], key: string): FontDef {
  for(var i=0;i<list.length;i++){ if(list[i].key === key) return list[i]; }
  return list[0];
}
export function boldFontDef(key?: string | null): FontDef { return findFontDef(BOLD_FONTS, key || 'anton'); }
export function scriptFontDef(key?: string | null): FontDef { return findFontDef(SCRIPT_FONTS, key || 'alexbrush'); }
