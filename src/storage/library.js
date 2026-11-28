/* storage/library.js — Biblioteca em memória e salvamento com atraso de 400 ms.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { uid } from '../core/util.js';
import { SCENE_ALIAS } from '../core/scenes.js';
import { DB_KEY, dbSet } from './db.js';
import { refreshDataCard } from '../ui/dataCard.js';

export function defaultSeed(){
  var slideA = { id: uid(), lines: [
    {text:'Este é um slide', style:'bold'},
    {text:'de exemplo', style:'script'}
  ], bg:null, anim:null };
  var slideB = { id: uid(), lines: [
    {text:'Apague esta música', style:'bold'},
    {text:'quando entender', style:'script'}
  ], bg:null, anim:null };
  return {
    songs: [
      { id: uid(), title: 'Exemplo — pode apagar', createdAt: Date.now(), defaultBg:{type:'color', value:'#0B0C10'}, defaultAnim:'fade', defaultBoldFont:'anton', defaultScriptFont:'alexbrush', slides:[slideA, slideB] }
    ]
  };
}
store.state = { songs: [] };
var saveTimer = null;
export function scheduleSave(){
  var el = document.getElementById('saveStatus');
  if(el) el.textContent = 'salvando…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(function(){
    dbSet(DB_KEY, store.state).then(function(){ if(el) el.textContent = 'salvo ✓'; try{ refreshDataCard(); }catch(e){} })
      .catch(function(){ if(el) el.textContent = 'erro ao salvar'; });
  }, 400);
}
export function findSong(id){ return store.state.songs.find(function(s){ return s.id === id; }); }
/* =========================================================================
   INIT
   ========================================================================= */
export function migrateState(){
  (store.state.songs || []).forEach(function(sg){
    if(sg.ghostOn === undefined){ sg.ghostOn = false; sg.ghostAuto = true; sg.ghostWord = ''; }   // músicas antigas ficam como estavam
    if(sg.defaultBg && sg.defaultBg.type === 'scene' && SCENE_ALIAS[sg.defaultBg.value]) sg.defaultBg.value = SCENE_ALIAS[sg.defaultBg.value];
    (sg.slides || []).forEach(function(sl){
      if(sl.bg && sl.bg.type === 'scene' && SCENE_ALIAS[sl.bg.value]) sl.bg.value = SCENE_ALIAS[sl.bg.value];
    });
  });
}
