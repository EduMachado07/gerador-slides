/* core/fontFaces.ts — Fontes sob demanda (Etapa 3, tarefa 7).
   O app carrega só as fontes dos slides que vai desenhar. O service worker continua com todas no cache (offline).
   As regras @font-face vêm do `render/fonts.css`: a página e o Web Worker usam a mesma lista. */
import { boldFontDef, scriptFontDef, type FontDef } from './fonts.js';

export interface FontFaceRule { family: string; style: string; weight: string; file: string }

function prop(body: string, name: string): string {
  var m = new RegExp(name + '\\s*:\\s*([^;]+)').exec(body);
  return m ? m[1].trim() : '';
}
function unquote(s: string): string { return s.replace(/^['"]|['"]$/g, ''); }

/** Lê as regras `@font-face` de um CSS. `file` é o nome do arquivo em `public/fonts/`. */
export function parseFontFaces(css: string): FontFaceRule[] {
  var out: FontFaceRule[] = [];
  var re = /@font-face\s*\{([^}]*)\}/g, m: RegExpExecArray | null;
  while((m = re.exec(css))){
    var body = m[1];
    var url = /url\(\s*['"]?([^'")]+)['"]?\s*\)/.exec(body);
    if(!url) continue;
    out.push({
      family: unquote(prop(body, 'font-family')),
      style: prop(body, 'font-style') || 'normal',
      weight: prop(body, 'font-weight') || '400',
      file: url[1].replace(/^.*\//, ''),
    });
  }
  return out;
}

/** Primeiro nome da lista CSS da fonte: '"Great Vibes", cursive' → 'Great Vibes'. */
export function familyOf(def: FontDef): string {
  return unquote(def.css.split(',')[0].trim());
}

/** Fontes (negrito e script) dos slides, sem repetição, na ordem em que aparecem. */
export function fontDefsOfItems(items: { boldFont?: string | null; scriptFont?: string | null }[]): FontDef[] {
  var seen: Record<string, boolean> = {}, out: FontDef[] = [];
  function add(d: FontDef){ var k = d.key + '|' + d.css; if(!seen[k]){ seen[k] = true; out.push(d); } }
  (items || []).forEach(function(it){ if(!it) return; add(boldFontDef(it.boldFont)); add(scriptFontDef(it.scriptFont)); });
  return out;
}

/** Regras @font-face das famílias pedidas. */
export function facesForDefs(defs: FontDef[], faces: FontFaceRule[]): FontFaceRule[] {
  var fams: Record<string, boolean> = {};
  defs.forEach(function(d){ fams[familyOf(d)] = true; });
  return faces.filter(function(f){ return fams[f.family]; });
}
