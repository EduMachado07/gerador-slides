/* storage/library.js — Biblioteca em memória e salvamento com atraso de 400 ms.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1.
   Etapa 2: o salvamento grava só as músicas alteradas (storage/libraryStore.ts). */
import { store } from '../core/store.js';
import { uid } from '../core/util.js';
import { SCENE_ALIAS } from '../core/scenes.js';
import { appLibrary, storageReady } from './appStorage.js';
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
/* A gravação só começa depois da leitura da biblioteca. Antes disso, a lista vazia em memória apagaria as músicas.
   Se a leitura falha, a gravação também falha ("erro ao salvar"): as músicas do banco ficam intactas. */
var opened = null;
var savedListeners = [];
/** Abre a biblioteca: migração da v51 (1 vez) e leitura. Devolve null quando não há biblioteca. */
export function openLibrary(){
  if(!opened) opened = storageReady().then(function(){ return appLibrary.load(); });
  return opened;
}
/** Avisa depois de cada gravação, com as músicas alteradas e excluídas (pasta do grupo). */
export function onLibrarySaved(fn){ savedListeners.push(fn); }
/* Etapa 4 (D-054): estado do salvamento ("salvando…", "salvo ✓", "erro ao salvar") para a interface nova. */
var statusListeners = [];
export function onSaveStatus(fn){ statusListeners.push(fn); return function(){ statusListeners = statusListeners.filter(function(f){ return f !== fn; }); }; }
function saveStatus(el, text){
  if(el) el.textContent = text;
  statusListeners.forEach(function(fn){ try{ fn(text); }catch(e){} });
}
export function scheduleSave(){
  var el = document.getElementById('saveStatus');
  saveStatus(el, 'salvando…');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(function(){
    openLibrary().then(function(){ return appLibrary.save(store.state); }).then(function(res){
      saveStatus(el, 'salvo ✓'); try{ refreshDataCard(); }catch(e){}
      savedListeners.forEach(function(fn){ try{ fn(res); }catch(e){} });
    })
      .catch(function(){ saveStatus(el, 'erro ao salvar'); });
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
