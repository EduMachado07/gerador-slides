/* integrations/lyrics/sources.js — Busca de letra: LRCLIB e diagnóstico por fonte.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../../core/store.js';

/* ---- fontes de letra: tempo limite + diagnóstico por fonte (pra nunca "piscar" sem explicar) ---- */
store.lyricsDiag = {};
export function lyricsDiagSet(src, msg){ store.lyricsDiag[src] = msg; }
export async function getJsonTO(url, ms, src){
  var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, ms || 12000) : null;
  try{
    var resp = await fetch(url, ctrl ? {signal: ctrl.signal} : undefined);
    if(!resp.ok){
      lyricsDiagSet(src, resp.status === 404 ? 'não tem essa letra' : 'respondeu erro ' + resp.status);
      return null;
    }
    return await resp.json();
  }catch(e){
    var nm = e && e.name;
    lyricsDiagSet(src, nm === 'AbortError' ? 'demorou demais (tempo esgotado)' : (nm === 'SyntaxError' ? 'resposta inválida' : 'sem conexão com essa fonte'));
    return null;
  }finally{ if(timer) clearTimeout(timer); }
}
export async function lrclibSearch(params){
  var data = await getJsonTO('https://lrclib.net/api/search?' + params, 12000, 'LRCLIB');
  if(Array.isArray(data) && !data.length) lyricsDiagSet('LRCLIB', 'sem resultado');
  return Array.isArray(data) ? data : [];
}
export function lrclibPlain(rec){
  if(!rec || rec.instrumental) return '';
  var t = String(rec.plainLyrics || '').replace(/\r\n/g, '\n').trim();
  return t.split('\n').filter(function(l){ return l.trim(); }).length >= 3 ? t : '';
}
export async function tryFetchLyricsLrclib(artist, title){
  var arr = await lrclibSearch('track_name=' + encodeURIComponent(title) + (artist ? '&artist_name=' + encodeURIComponent(artist) : ''));
  if(!arr.length) arr = await lrclibSearch('q=' + encodeURIComponent((String(artist || '') + ' ' + title).trim()));
  for(var i = 0; i < arr.length; i++){ var t = lrclibPlain(arr[i]); if(t) return t; }
  return null;
}
