/* integrations/lyrics/apply.js — Busca de letra: resultados, lyrics.ovh, Vagalume e aplicação.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { getJsonTO } from './sources.js';

export function cleanTitleForLyricsLookup(title){
  return String(title||'').replace(/\s*[\(\[][^)\]]*[\)\]]\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
}
export async function tryFetchLyrics(artist, title){
  var data = await getJsonTO('https://api.lyrics.ovh/v1/' + encodeURIComponent(artist) + '/' + encodeURIComponent(title), 12000, 'lyrics.ovh');
  return (data && data.lyrics) ? data.lyrics : null;
}
export async function tryFetchLyricsVagalume(artist, title, apiKey){
  var url = 'https://api.vagalume.com.br/search.php?art=' + encodeURIComponent(artist) +
    '&mus=' + encodeURIComponent(title) + '&apikey=' + encodeURIComponent(apiKey);
  var resp = await fetch(url);
  if(!resp.ok) return null;
  var data = await resp.json();
  if((data.type === 'exact' || data.type === 'aprox') && data.mus && data.mus[0] && data.mus[0].text){
    return { text: data.mus[0].text, url: data.mus[0].url || '' };
  }
  return null;
}
