/* storage/fundos.js — Pasta de fundos em vídeo: leitura, etiquetas e miniaturas.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { toast } from '../ui/dom.js';
import { dbGet, dbSet } from './db.js';
import { confirmDialog } from '../ui/dialogs.js';
import { drawCover } from '../render/background.js';
import { FS_OK } from '../export/folder.js';

/* =========================================================================
   v49 — FUNDOS EM VÍDEO DA PASTA
   O usuário escolhe UMA vez a pasta com os vídeos (File System Access API); o app guarda só a REFERÊNCIA
   (handle da pasta + lista de nomes + miniaturas pequenas) — nunca os vídeos. O fundo da música/slide vira
   {type:'pasta', value:'<caminho relativo na pasta>'} e o vídeo é lido do disco na hora de desenhar/gerar.
   Escolha manual sempre disponível; o ⚡/🎨 só sugere (e dá pra desligar no cartão da aba Músicas).
   ========================================================================= */
var FUNDOS_TAGS_RAW = [
'EasterSunriseCalvaryDistantHD|cruz,pascoa|c','EasterSunriseCrossesHD|cruz,pascoa|c','EasterArtworkOpenTombNearHD|pascoa,ressurreicao|c','EasterArtworkTombClothHD|pascoa,ressurreicao|c',
'EasterArtworkTombCrossWorshipHD|cruz,pascoa,louvor|c','GoodFridayArtworkCrossCityHD|cruz,sexta-santa|c','GoodFridayArtworkPeterHD|sexta-santa,oracao|c','golden-hour-cross-hd|cruz,trigo|c',
'golden-hour-crosses-hd|cruz|c','golden-hour-jesus-hd|jesus,palavra,trigo|c','EasterArtworkJesusWitnessesHD|jesus,pascoa|c','Foggy Morning Cross - Medium - HD 1080|cruz,neblina|c',
'FogRaysBlueCrossHD|cruz,luz|m','WorshipCrowdHandsGoldFastHD|louvor,adoracao,maos|a','FogRaysGoldWorshipHD|louvor,adoracao,luz|m','FogRaysPrayerKneelingHD|oracao,luz|c',
'FogRaysBlueFastHD|luz|a','FogRaysGoldFastHD|luz|a','FogRaysPinkPurpleHD|luz|m','golden-hour-close-hd|natureza,trigo|c',
'Foggy Morning Calm - Slow - HD 1080|natureza,neblina,montanha|c','Foggy Morning Flow - Slow - HD 1080|natureza,neblina,lago|c','Foggy Morning Fresh - Slow - HD 1080|natureza,montanha|c',
'Foggy Morning Hope - Slow - HD 1080|natureza,floresta,neblina|c','Foggy Morning Life - Slow - HD 1080|natureza,arvore,por-do-sol|c','Foggy Morning Spring - Slow - HD 1080|natureza,lago,montanha|c',
'Foggy Morning Summit - Subtle - HD 1080|montanha,neblina|c','DeepForestBouldersHD|floresta|c','DeepForestPathwayHD|floresta,caminho|c','DigitalAutumnBrightSkyHD|outono|c',
'EpicAutumnAerialGoldenPinesHD|outono,aereo|c','EpicAutumnAerialSunflowerSunsetHD|girassol,por-do-sol,aereo|c','FallColorsForestRaysHD|outono,floresta,luz|c','FallColorsWaterReflectionsHD|outono,lago|c',
'EpicSpringAerialMountainLakeHD|montanha,lago,aereo|c','EpicWinterAerialFogSunsetHD|inverno,montanha,aereo|c','EpicWinterAerialSunsetSlopesHD|inverno,montanha,aereo|c','DigitalMountainsCaveRaysHD|caverna,luz,3d|c',
'DigitalMountainsLakeFlightHD|montanha,lago,3d|m','DigitalMountainsMorningRocksHD|montanha,3d|c','DigitalMountainsSoaringSunHD|montanha,por-do-sol,3d|m','DigitalWavesCoolOceanHD|mar,3d|c',
'DigitalWavesOceanNightHD|mar,noite,3d|c','DigitalWavesSummerSunsetHD|mar,por-do-sol,3d|c','fireflies_field-HD 1080|noite,vagalumes|c','fireflies_tree_cover-HD 1080|noite,vagalumes,arvore|c',
'BethlehemNightChristmasStarHD|natal,estrela,noite|c','BethlehemNightMangerHD|natal,manjedoura,noite|c','EasterTombLightRaysHD|pascoa,ressurreicao,luz|c','GoodFridayCrossRedFabricHD|cruz,sexta-santa|c',
'GoodFridayTombLightningHD|sexta-santa,cruz|m','Coastal Dreams Calm - Slow - HD 1080|mar|c','Coastal Dreams Discover - Fast - HD 1080|mar,aereo|m','Coastal Dreams Edge - Medium - HD 1080|mar,aereo|c',
'CountrysideCommunionElementsHD|ceia,comunhao|c','CountrysideFoggyTreetopsHD|natureza,neblina|c','CountrysideLakeBenchHD|lago,por-do-sol|c','CrucifixionCrossNightCloudsHD|cruz,sexta-santa,noite|c',
'MajesticAerialRedOrangeHD|montanha,aereo|c','MajesticAerialReverseFlightHD|montanha,aereo|m','MistyPinesReverseFlightHD|floresta,neblina|c','MountainPinesCloseUpHD|floresta,montanha|c',
'MountainPinesDockHD|lago,montanha|c','MountainPinesFlowerFieldHD|flores,montanha|c','MountainPinesLakeSunsetHD|lago,por-do-sol,montanha|c','MountainPinesRollingForestHD|floresta,montanha|c',
'MountainPinesVibrantLakeHD|lago,montanha|c','PalmSundayJerusalemScrollingHD|domingo-de-ramos,jerusalem|c','PalmSundayJerusalemSunsetHD|domingo-de-ramos,jerusalem,por-do-sol|c','ethereal_forms_5-HD 1080|cruz,abstrato|c',
'PaintSwirlGreyCrossHD|cruz,abstrato|m','Peaks_02_HD|montanha,nuvens|c','Resurrection Scenes Center - Medium - HD 1080|pascoa,ressurreicao|c','Resurrection Scenes Communion - Slow - HD 1080|ceia,comunhao|c',
'Resurrection Scenes Darkness - Slow - HD 1080|sexta-santa,coroa-de-espinhos|c','Resurrection Scenes Death - Medium - HD 1080|sexta-santa,coroa-de-espinhos|c','ResurrectionCalvaryClothCloseupHD|cruz,pascoa|c','ResurrectionEmptyTombHD|pascoa,ressurreicao|c',
'ResurrectionMountainSunsetHD|pascoa,montanha,por-do-sol|c','ResurrectionStoneRollsAwayHD|pascoa,ressurreicao|c','AquiferCrimsonHD|abstrato|m','Bokeh Twist Flare - Fast - HD 1080|abstrato,bokeh|a',
'ChromaticHallwayPurpleSlowHD|abstrato,neon|m','colorful-cosmos-03-hd|abstrato,espaco|m','CosmicEarthStarsHD|espaco,estrelas|c','CrystallinePurpleCathedralHD|abstrato|a',
'CrystallineWarmBurstHD|abstrato|a','luminance_1-HD 1080|abstrato|c','MirrorBallColorfulReflectedHD|abstrato,festa|a','OverflowRisingFireHD|abstrato,fogo|m',
'PaintSwirlCoolSunsetHD|abstrato|m','Radial Beams Spin - Slow - HD 1080|abstrato,luz|a','Radial Beams Sunrise - Medium - HD 1080|abstrato,luz|m','RefractionCoolCrystalsHD|abstrato|m',
'AquiferCathedralHD|abstrato|m','bokeh_glow_1-HD 1080|abstrato,bokeh|m','Bokeh Twist Hope - Fast - HD 1080|abstrato,bokeh|a','Bokeh Twist Life - Medium - HD 1080|abstrato,bokeh|m',
'Bokeh Twist Rise - Medium - HD 1080|abstrato,bokeh|m','burst-outward-hd|abstrato,particulas|a','celebration-sky-01-hd|celebracao,fogos|a','celebration-sky-06-hd|celebracao,fogos|a',
'celebration-sky-13-hd|celebracao,fogos|a','EmberBlueOrangeReflectHD|abstrato,fogo|m','EmberBlueSpiralHD|abstrato,fogo|m','EmberGlowingRibbonHD|abstrato,fogo|m',
'EmberOrangeBlueSwirlHD|abstrato,fogo|m','EmberSpiritDoveHD|espirito-santo,pomba|m','GeoDepthsWarmBurstHD|abstrato|a','GeodesicPinkOrangeFastHD|abstrato,particulas|a',
'GeodesicRedYellowFastHD|abstrato,particulas|a','IllumineCrossHD|cruz,abstrato|c','LightwaveBluePinkHD|abstrato|m','Luminous Pathways Cross - Medium - HD 1080|cruz,abstrato,neon|m',
'FiberOpticAerialGoldHD|abstrato|a','FiberOpticPinkOrangeWavesHD|abstrato|a','fractal_glow_10-HD 1080|abstrato|m','LaserBlueCirclesLargeHD|abstrato,neon|m',
'discipleship-jesus-hd|jesus,palavra|m','bright-patches-words-hd|palavra,biblia|m'
];
function fundoKey(n){ return String(n == null ? '' : n).replace(/^.*[\\\/]/, '').replace(/\.[a-z0-9]{2,4}$/i, '').trim().toLowerCase(); }
/* Etapa 4: a interface escuta as mudanças da pasta (antes, o cartão da v51 era redesenhado aqui). */
var fundosListeners = [];
export function onFundosChange(fn){ fundosListeners.push(fn); }
function fundosChanged(){ fundosListeners.forEach(function(fn){ try{ fn(); }catch(e){} }); }
export var FUNDOS_TAGS = {};
export var FUNDOS_EXT = /\.(mp4|m4v|webm|mov)$/i;
/* files: só sem showDirectoryPicker (iPhone, D-068) — {caminho: File} desta sessão. handle vira {kind:'arquivos', name}. */
export var fundos = { handle:null, perm:'prompt', index:[], thumbs:{}, urls:{}, auto:true, busy:false, files:null };
export var fundosFilter = { q:'', tag:'', h:'' };
var fundosThumbQueue = [], fundosThumbRunning = false, fundosThumbDirty = false;
export function fundosLabel(e){ return e ? e.n.replace(FUNDOS_EXT, '') : ''; }
export function fundosEntryByPath(p){ for(var i = 0; i < fundos.index.length; i++){ if(fundos.index[i].p === p) return fundos.index[i]; } return null; }
export function fundosEntryByName(n){
  var raw = String(n || '').trim();
  for(var i = 0; i < fundos.index.length; i++){ if(fundos.index[i].p === raw) return fundos.index[i]; }
  var k = fundoKey(raw);
  for(var j = 0; j < fundos.index.length; j++){ if(fundos.index[j].k === k) return fundos.index[j]; }
  return null;
}
export function fundosTagsOf(e){ var d = e && FUNDOS_TAGS[e.k]; return d ? d.t : []; }
export function fundosEnergyOf(e){ var d = e && FUNDOS_TAGS[e.k]; return d ? d.h : ''; }
async function fundosScan(dir){
  var out = [];
  async function walk(d, prefix, depth){
    for await (var pair of d.entries()){
      var nm = pair[0], h = pair[1];
      if(nm.charAt(0) === '.') continue;
      if(h.kind === 'directory'){ if(depth < 3) await walk(h, prefix + nm + '/', depth + 1); }
      else if(FUNDOS_EXT.test(nm)){
        var size = 0;
        try{ size = (await h.getFile()).size; }catch(e){}
        out.push({p:prefix + nm, n:nm, k:fundoKey(nm), s:size});
      }
    }
  }
  await walk(dir, '', 0);
  out.sort(function(a, b){ return a.p.localeCompare(b.p, 'pt'); });
  return out;
}
async function fundosSave(){
  try{ await dbSet('fundosDirHandle', fundos.handle); await dbSet('fundosIndex', fundos.index); }
  catch(e){ toast('Pasta escolhida, mas não consegui lembrar dela pra próxima vez.'); }
}
export async function fundosInit(){
  try{ var a = await dbGet('fundosAuto'); if(a === false) fundos.auto = false; }catch(e){}
  if(typeof FS_OK !== 'undefined' && FS_OK){
    try{
      var h = await dbGet('fundosDirHandle');
      if(h && h.kind === 'directory'){
        fundos.handle = h;
        var ix = await dbGet('fundosIndex'); fundos.index = Array.isArray(ix) ? ix : [];
        var th = await dbGet('fundosThumbs'); fundos.thumbs = (th && typeof th === 'object') ? th : {};
        try{ fundos.perm = await h.queryPermission({mode:'read'}); }catch(e){ fundos.perm = 'prompt'; }
      }
    }catch(e){}
  }
  fundosChanged();
}
/* precisa ser chamada dentro de um clique (o Chrome só abre o pedido de permissão com um toque do usuário) */
export async function fundosEnsurePerm(){
  if(fundos.files) return true;
  if(!fundos.handle) return false;
  try{
    var pm = await fundos.handle.queryPermission({mode:'read'});
    if(pm !== 'granted') pm = await fundos.handle.requestPermission({mode:'read'});
    fundos.perm = pm;
  }catch(e){ fundos.perm = 'denied'; }
  fundosChanged();
  return fundos.perm === 'granted';
}
export async function fundosGetFile(path){      /* Etapa 3: o gravador lê o arquivo direto (Mediabunny) */
  if(fundos.files){
    var mf = fundos.files[path];
    if(!mf) throw new Error('O vídeo de fundo "' + path + '" não está entre os vídeos escolhidos. Escolha a pasta dos fundos de novo ou troque o fundo desta música.');
    return mf;
  }
  if(!fundos.handle) throw new Error('A pasta dos fundos em vídeo ainda não foi escolhida neste aparelho. Escolha em "🎬 Fundos em vídeo" na aba Músicas — ou troque o fundo desta música.');
  var pm = 'prompt';
  try{ pm = await fundos.handle.queryPermission({mode:'read'}); }catch(e){}
  if(pm !== 'granted'){ try{ pm = await fundos.handle.requestPermission({mode:'read'}); }catch(e){} }
  if(pm !== 'granted') throw new Error('Sem permissão para ler a pasta dos fundos. Toque em "Permitir" no cartão 🎬 Fundos em vídeo (aba Músicas) e tente de novo.');
  fundos.perm = 'granted';
  var parts = String(path).split('/'), dir = fundos.handle;
  try{
    for(var i = 0; i < parts.length - 1; i++) dir = await dir.getDirectoryHandle(parts[i]);
    var fh = await dir.getFileHandle(parts[parts.length - 1]);
    return await fh.getFile();
  }catch(e){
    throw new Error('O vídeo de fundo "' + path + '" não está mais na pasta dos fundos (foi movido ou renomeado?). Troque o fundo ou toque em "Reler pasta" no cartão 🎬 da aba Músicas.');
  }
}
export async function fundosUrl(path){
  var f = await fundosGetFile(path);
  var c = fundos.urls[path];
  if(c && c.size === f.size && c.mod === f.lastModified) return c.url;
  if(c){ try{ URL.revokeObjectURL(c.url); }catch(e){} }
  var url = URL.createObjectURL(f);
  fundos.urls[path] = {url:url, size:f.size, mod:f.lastModified};
  return url;
}
export async function fundosChooseFolder(){
  if(!FS_OK){      /* iPhone: o input precisa abrir ainda dentro do toque — nada de await antes dele */
    var picked = await fundosPickFiles();
    return picked ? fundosUseFiles(picked) : false;
  }
  var h;
  try{ h = await window.showDirectoryPicker({id:'fundosvideo', mode:'read', startIn:'videos'}); }
  catch(err){
    if(err && err.name === 'AbortError') return false;
    toast('Não consegui usar essa pasta: ' + (err && err.message ? err.message : err) + ' (o Chrome não deixa escolher Downloads, Documentos ou Área de Trabalho direto — escolha uma subpasta com os vídeos).');
    return false;
  }
  fundos.handle = h; fundos.perm = 'granted'; fundos.urls = {};
  return await fundosRescan();
}
export async function fundosRescan(){
  if(!fundos.handle) return false;
  if(fundos.files) return fundosChooseFolder();      /* sem pasta guardada: "Reler" é escolher de novo */
  if(!(await fundosEnsurePerm())){ toast('Sem permissão para ler a pasta dos fundos.'); return false; }
  fundos.busy = true; fundosChanged();
  try{ fundos.index = await fundosScan(fundos.handle); }
  catch(e){ fundos.busy = false; fundosChanged(); toast('Não consegui ler a pasta: ' + (e && e.message ? e.message : e)); return false; }
  fundos.busy = false;
  await fundosSave();
  fundosChanged();
  var n = fundos.index.length;
  toast(n ? (n + ' vídeo(s) na pasta "' + fundos.handle.name + '".') : 'Nenhum vídeo (.mp4, .mov, .webm) encontrado nessa pasta.');
  return n > 0;
}
export async function fundosForget(){
  var ok = await confirmDialog('Esquecer a pasta dos fundos?', 'O app para de usar a pasta (os vídeos NÃO são apagados do computador). Músicas que usam um fundo da pasta ficam sem vídeo até você escolher a pasta de novo.');
  if(!ok) return;
  Object.keys(fundos.urls).forEach(function(k){ try{ URL.revokeObjectURL(fundos.urls[k].url); }catch(e){} });
  fundos.handle = null; fundos.index = []; fundos.thumbs = {}; fundos.urls = {}; fundos.perm = 'prompt'; fundos.files = null;
  try{ await dbSet('fundosDirHandle', null); await dbSet('fundosIndex', []); await dbSet('fundosThumbs', {}); }catch(e){}
  fundosChanged();
  toast('Pasta dos fundos esquecida.');
}
/* ---- iPhone e navegadores sem showDirectoryPicker (D-068) ----
   O usuário escolhe a pasta (webkitdirectory) ou os vídeos (multiple) num <input type="file">. Os File ficam só na
   memória desta sessão: nada de handle nem de índice no banco. Na próxima vez, a pasta é escolhida de novo. */
export var FUNDOS_SESSION_NOTE = 'Neste aparelho, o app não lembra da pasta: escolha os vídeos de novo cada vez que abrir o app.';
/** Abre o seletor de arquivos. Devolve os File escolhidos, ou null se o usuário cancelou. */
export function fundosPickFiles(){
  return new Promise(function(resolve){
    var inp = document.createElement('input');
    inp.type = 'file'; inp.multiple = true; inp.accept = 'video/*';
    if('webkitdirectory' in inp) inp.webkitdirectory = true;
    inp.style.display = 'none';
    function done(v){ try{ inp.remove(); }catch(e){} resolve(v); }
    inp.addEventListener('change', function(){ var f = Array.prototype.slice.call(inp.files || []); done(f.length ? f : null); });
    inp.addEventListener('cancel', function(){ done(null); });
    document.body.appendChild(inp);
    inp.click();
  });
}
/** Índice como o de fundosScan: caminho relativo à pasta escolhida, até 3 subpastas, sem arquivos ocultos. */
export function fundosIndexFromFiles(list){
  var index = [], files = {}, folder = '';
  (list || []).forEach(function(f){
    var parts = String(f.webkitRelativePath || '').split('/').filter(Boolean);
    if(parts.length > 1){ if(!folder) folder = parts[0]; parts = parts.slice(1); } else parts = [f.name];
    if(parts.length > 4 || parts.some(function(x){ return x.charAt(0) === '.'; })) return;
    var nm = parts[parts.length - 1];
    if(!FUNDOS_EXT.test(nm)) return;
    var p = parts.join('/');
    if(files[p]) return;
    files[p] = f;
    index.push({p:p, n:nm, k:fundoKey(nm), s:f.size || 0});
  });
  index.sort(function(a, b){ return a.p.localeCompare(b.p, 'pt'); });
  return { index:index, files:files, name: folder || 'Vídeos escolhidos' };
}
export function fundosUseFiles(list){
  var r = fundosIndexFromFiles(list);
  Object.keys(fundos.urls).forEach(function(k){ try{ URL.revokeObjectURL(fundos.urls[k].url); }catch(e){} });
  fundos.urls = {};
  fundos.handle = { kind:'arquivos', name:r.name }; fundos.files = r.files; fundos.index = r.index; fundos.perm = 'granted';
  fundosChanged();
  var n = r.index.length;
  toast(n ? (n + ' vídeo(s) em "' + r.name + '". ' + FUNDOS_SESSION_NOTE) : 'Nenhum vídeo (.mp4, .mov, .webm) entre os arquivos escolhidos.');
  return n > 0;
}
/* ---- miniaturas (geradas uma vez, guardadas pequenas no navegador) ---- */
function fundosThumbFor(e){ return fundos.thumbs[e.p + '|' + e.s] || null; }
function fundosMakeThumb(e){
  return fundosUrl(e.p).then(function(url){
    return new Promise(function(res){
      var v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      var done = false, tm = null;
      function fin(d){ if(done) return; done = true; clearTimeout(tm); try{ v.removeAttribute('src'); v.load(); }catch(_){} res(d); }
      tm = setTimeout(function(){ fin(null); }, 9000);
      v.onerror = function(){ fin(null); };
      v.onloadedmetadata = function(){ try{ v.currentTime = Math.min(3, (v.duration || 6) * 0.15); }catch(_){ fin(null); } };
      v.onseeked = function(){
        try{
          var c = document.createElement('canvas'); c.width = 192; c.height = 120;
          var g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 192, 120);
          drawCover(g, v, 192, 120);
          fin(c.toDataURL('image/jpeg', 0.72));
        }catch(_){ fin(null); }
      };
      v.src = url;
    });
  }).catch(function(){ return null; });
}
export function fundosQueueThumb(e, alive, cb){
  var have = fundosThumbFor(e);
  if(have){ cb(have); return; }
  fundosThumbQueue = fundosThumbQueue.filter(function(j){ return j.e.p !== e.p; });
  fundosThumbQueue.push({e:e, alive:alive, cb:cb});
  fundosRunThumbs();
}
async function fundosRunThumbs(){
  if(fundosThumbRunning) return;
  fundosThumbRunning = true;
  try{
    while(fundosThumbQueue.length){
      var job = fundosThumbQueue.shift();
      if(job.alive && !job.alive()) continue;
      var d = fundosThumbFor(job.e);
      if(!d){
        d = await fundosMakeThumb(job.e);
        if(d){ fundos.thumbs[job.e.p + '|' + job.e.s] = d; fundosThumbDirty = true; }
      }
      try{ job.cb(d); }catch(_){}
      await new Promise(function(r){ setTimeout(r, 25); });
    }
  } finally {
    fundosThumbRunning = false;
    if(fundosThumbDirty){ fundosThumbDirty = false; try{ await dbSet('fundosThumbs', fundos.thumbs); }catch(e){} }
  }
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupFundos(){            /* chave (nome sem extensão, minúsculo) → {n, t:[temas], h:'calmo|medio|animado'} */
(function(){
  var HN = {c:'calmo', m:'medio', a:'animado'};
  FUNDOS_TAGS_RAW.forEach(function(s){
    var p = s.split('|');
    FUNDOS_TAGS[fundoKey(p[0])] = {n:p[0], t:p[1] ? p[1].split(',') : [], h:HN[p[2]] || 'medio'};
  });
})();
}
