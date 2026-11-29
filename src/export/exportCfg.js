/* export/exportCfg.js — Configuração da geração num objeto, sem ler a tela (Etapa 4, D-054).
   Antes, a geração lia os campos da aba Exportar da v51 (#exportRes, #exportHold...). Agora as 2 interfaces
   escrevem neste objeto, e a geração, a fila e as marcas "alterado" leem dele. Os valores ficam como texto,
   como nos campos da v51: o mesmo parseInt/parseFloat dá o mesmo resultado. */
import { SPEED_LEVELS } from '../core/scenes.js';
import { PROFILE_RES } from '../core/churchTemplate.js';

/* Resoluções do campo #exportRes da v51 (as mesmas do Perfil do telão). */
export var RES_OPTIONS = PROFILE_RES.slice();

/* v42 — padrões da aba Exportar (EXPORT_DEFAULTS da v51) + a entrada das linhas (campos #exportLineEntry e #exportLinePause). */
export var EXPORT_DEFAULTS = {res:'1920x1200', fps:'24', hold:'16', speed:'1.3', loop:false, loopSec:'8', bgOnly:false, blankFirst:true, darken:false, sceneSpeed:'auto', sceneQuality:'1', lineEntry:'junto', linePause:'0.8'};
/* Campos que o Claude pode ditar por música (song.exportCfg). A entrada das linhas fica fora, como na v51. */
export var EXPORT_CFG_KEYS = ['res', 'fps', 'hold', 'speed', 'loop', 'loopSec', 'bgOnly', 'blankFirst', 'darken', 'sceneSpeed', 'sceneQuality'];
export var LINE_PAUSE_DEFAULT = 0.8;

/** Configuração nova: padrões + `over`. `safeFrac` (área segura, D-057) e `logo` (D-055) ficam nulos sem perfil e sem logo. */
export function makeExportCfg(over){
  return Object.assign({}, EXPORT_DEFAULTS, { safeFrac: null, logo: null }, over || {});
}

/* Configuração atual (a das 2 interfaces). */
export var exportCfg = makeExportCfg();
var listeners = [];
/** Avisa a cada mudança da configuração (a interface redesenha os campos). */
export function onExportCfg(fn){ listeners.push(fn); return function(){ listeners = listeners.filter(function(f){ return f !== fn; }); }; }
export function setExportCfg(partial, origin){
  Object.assign(exportCfg, partial || {});
  listeners.forEach(function(fn){ try{ fn(exportCfg, origin); }catch(e){ console.warn(e); } });
}

/* exportRenderParams da v51 */
export function renderParams(cfg){
  var res = cfg.res, rp = String(res).split('x');
  return { res: res, width: parseInt(rp[0], 10), height: parseInt(rp[1], 10),
    fps: parseInt(cfg.fps, 10) || 24,
    durationSec: parseFloat(cfg.hold) || 16,
    speed: parseFloat(cfg.speed) || 1,
    scale: parseFloat(cfg.sceneQuality) || 1 };
}
/* lineEntryFromControls da v51 */
export function lineEntryBase(cfg){
  var seq = cfg.lineEntry === 'seq';
  var p = parseFloat(cfg.linePause);
  if(!(p >= 0)) p = LINE_PAUSE_DEFAULT;
  return { seq: seq, pauseSec: Math.min(10, p) };
}
/* lineEntryOfItem da v51: a entrada do slide, quando existe, vale mais que a da música */
export function lineEntryOfItem(item, base){
  var o = item && item.lineEntry;
  if(o && (o.mode === 'seq' || o.mode === 'junto')){
    var p = (typeof o.pauseSec === 'number' && o.pauseSec >= 0) ? o.pauseSec : base.pauseSec;
    return { seq: o.mode === 'seq', pauseSec: Math.min(10, p) };
  }
  return base;
}
/* jobOpts de runGenerate da v51: opções de gravação de 1 slide */
export function jobOptsFor(item, cfg){
  var resParts = String(cfg.res).split('x');
  var l = lineEntryOfItem(item, lineEntryBase(cfg));
  return { width: parseInt(resParts[0], 10), height: parseInt(resParts[1], 10), fps: parseInt(cfg.fps, 10),
    durationSec: parseFloat(cfg.hold) || 16, speedMult: parseFloat(cfg.speed) || 1,
    lineSeq: l.seq, linePauseMs: Math.round(l.pauseSec * 1000) };
}
/* collectExportJobs da v51: lista de vídeos a gerar (a mesma pra gerar, marcar alterados e estimar) */
export function collectJobs(program, cfg){
  var bgOnly = !!cfg.bgOnly;
  var loopOn = !!cfg.loop;
  var loopMs = (parseFloat(cfg.loopSec) || 8) * 1000;
  var jobs = program.map(function(it){ return Object.assign({}, it, {cycleBg:true}); });
  var seenBg = {};
  if(bgOnly){
    jobs = [];
    program.forEach(function(it){
      var key = JSON.stringify([it.bg, it.colorFlowGroupIndex||0]);
      if(seenBg[key]) return;
      seenBg[key] = true;
      jobs.push(Object.assign({}, it, {noText:true, instrumental:false, cycleBg:true, ghostWord:'', loopMs: loopOn ? loopMs : 0}));
    });
  }
  if(loopOn && !bgOnly){ jobs = program.map(function(it){ return Object.assign({}, it, {loopMs: loopMs}); }); }
  var blankFirst = !!cfg.blankFirst && !bgOnly;
  if(blankFirst){
    jobs.unshift(Object.assign({}, program[0], {noText:true, cycleBg:true, blankIntro:true, loopMs: loopOn ? loopMs : 0}));
  }
  var numOffset = blankFirst ? 1 : 0;
  var darkenOn = !!cfg.darken;
  var speedSel = cfg.sceneSpeed || 'auto';
  var sceneScale = parseFloat(cfg.sceneQuality) || 1;
  jobs.forEach(function(j){
    j.darken = darkenOn; j.sceneScale = sceneScale;
    if(speedSel !== 'auto' && SPEED_LEVELS[speedSel]) j.sceneLoops = SPEED_LEVELS[speedSel].loops;
    else j.sceneLoops = j.sceneLoops || 1;
    /* Etapa 4: área segura do perfil e logo do modelo — só quando existem (as assinaturas dos vídeos antigos não mudam) */
    if(cfg.safeFrac != null) j.safeFrac = cfg.safeFrac;
    if(cfg.logo && !bgOnly) j.logo = cfg.logo;
  });
  jobs.forEach(function(j, ix){ j.orderIdx = ix; });    /* posição na música inteira: a numeração dos arquivos não muda quando só alguns são gerados */
  return { jobs: jobs, bgOnly: bgOnly, numOffset: numOffset, sceneScale: sceneScale };
}

/* v42 — parâmetros ditados pelo Claude (song.exportCfg): o mesmo controle da v51 (applyExportCfgFromSong).
   Só reaplica quando muda a música ou o que o Claude ditou; ajustes à mão depois ficam. */
var songCfgActive = false, songCfgKey = '';
export function applySongExportCfg(song, origin){
  var has = !!(song && song.exportCfg && Object.keys(song.exportCfg).length);
  var key = song ? (song.id + '|' + JSON.stringify(song.exportCfg || null)) : '';
  if(key === songCfgKey) return has;
  songCfgKey = key;
  if(has){ setExportCfg(pickCfgKeys(Object.assign({}, EXPORT_DEFAULTS, song.exportCfg)), origin); songCfgActive = true; }
  else if(songCfgActive){ setExportCfg(pickCfgKeys(EXPORT_DEFAULTS), origin); songCfgActive = false; }
  return has;
}
/** Botão "Voltar aos padrões" da v51. */
export function resetSongExportCfg(origin){
  setExportCfg(pickCfgKeys(EXPORT_DEFAULTS), origin); songCfgActive = false; songCfgKey = '';
}
function pickCfgKeys(src){
  var out = {};
  EXPORT_CFG_KEYS.forEach(function(k){ if(src[k] !== undefined) out[k] = src[k]; });
  return out;
}
/* applyLineEntryToControls da v51: a entrada das linhas da música */
export function applySongLineEntry(song, origin){
  var le = song && song.lineEntry;
  setExportCfg({ lineEntry: (le && le.mode === 'seq') ? 'seq' : 'junto',
    linePause: String((le && typeof le.pauseSec === 'number') ? le.pauseSec : LINE_PAUSE_DEFAULT) }, origin);
}
/* v42 — resumo dos parâmetros ditados pelo Claude (antes em ui/exportView.js) */
export function exportCfgText(cfg){
  var c = Object.assign({}, EXPORT_DEFAULTS, cfg || {});
  var speedName = {'1.5':'lenta', '1.3':'suave', '1':'normal', '0.65':'rápida'}[String(c.speed)] || String(c.speed);
  var qName = {'1':'total', '0.75':'média', '0.5':'econômica'}[String(c.sceneQuality)] || String(c.sceneQuality);
  var sName = {auto:'a de cada música/slide', slow:'devagar', mid:'médio', fast:'rápido'}[c.sceneSpeed] || c.sceneSpeed;
  var parts = [String(c.res).replace('x', '×'), c.fps + ' quadros/s', c.hold + ' s por vídeo', 'animação ' + speedName,
    'fundo: qualidade ' + qName + ', velocidade ' + sName, c.blankFirst ? 'com slide sem letra no início' : 'sem slide sem letra no início'];
  if(c.loop) parts.push('loop contínuo de ' + c.loopSec + ' s');
  if(c.bgOnly) parts.push('só fundo');
  if(c.darken) parts.push('fundo escurecido');
  return parts.join(' · ');
}
