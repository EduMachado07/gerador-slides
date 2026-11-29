/* export/engine.js — Motor de gravação dos slides (Etapa 3).
   - Escolhe onde a geração roda: Web Worker (a tela não trava) ou, como reserva, a thread principal (engineChoice.js).
   - Prepara a mídia de fundo do slide e o canvas da prévia.
   - Escolhe o encoder: placa de vídeo, com o processador como reserva. */
import { store } from '../core/store.js';
import { toast } from '../ui/dom.js';
import { genPreviewCanvas } from './genEvents.js';
import { fundosGetFile } from '../storage/fundos.js';
import { SceneGL } from '../render/sceneGL.js';
import { chooseEngine, engineFeatures } from './engineChoice.js';

/* ---------- Web Worker da geração (export/genWorker.js): 1 por sessão; guarda as cenas compiladas e as fontes ---------- */
var W = { worker: null, probe: undefined, failed: false, seq: 0, pending: {}, onProbe: null };
var PROBE_MS = 8000, HARD_CANCEL_MS = 4000;

function killWorker(message, cancelled){
  if(W.worker){ try{ W.worker.terminate(); }catch(e){} }
  W.worker = null; W.probe = undefined;
  Object.keys(W.pending).forEach(function(id){
    var p = W.pending[id]; delete W.pending[id];
    p.done({ type: 'error', message: message, cancelled: !!cancelled, crashed: !cancelled });
  });
}
function spawnWorker(){
  var w;
  try{ w = new Worker(new URL('./genWorker.js', import.meta.url), { type: 'module' }); }catch(e){ return null; }
  w.onmessage = function(e){
    var m = e.data || {};
    if(m.type === 'probe'){ if(W.onProbe) W.onProbe(m); return; }
    var p = W.pending[m.id];
    if(!p) return;
    if(m.type === 'progress'){ if(p.onProgress) p.onProgress(m.frac); return; }
    delete W.pending[m.id];
    p.done(m);
  };
  w.onerror = function(ev){ if(ev && ev.preventDefault) ev.preventDefault(); killWorker('o gerador em segundo plano parou' + (ev && ev.message ? ' (' + ev.message + ')' : '')); };
  return w;
}
async function probeWorker(){
  if(W.failed) return null;
  if(W.worker && W.probe) return W.probe;
  W.worker = spawnWorker();
  if(!W.worker){ W.failed = true; return null; }
  var probe = await new Promise(function(res){
    var t = setTimeout(function(){ res(null); }, PROBE_MS);
    W.onProbe = function(m){ clearTimeout(t); res(m); };
    try{ W.worker.postMessage({ type: 'probe' }); }catch(e){ clearTimeout(t); res(null); }
  });
  W.onProbe = null;
  if(!probe || !probe.ok){ killWorker('o gerador em segundo plano não abriu'); W.failed = true; return null; }
  W.probe = probe;
  return probe;
}
function callWorker(id, msg, transfer, onProgress){
  return new Promise(function(resolve){
    W.pending[id] = { done: resolve, onProgress: onProgress };
    msg.id = id;
    try{ W.worker.postMessage(msg, transfer || []); }
    catch(e){ delete W.pending[id]; resolve({ type: 'error', message: e && e.message ? e.message : String(e), crashed: true }); }
  });
}
function fontBase(){ return new URL('./fonts/', document.baseURI).href; }

/* 'worker' | 'principal' | 'sem-webcodecs'. needsWebgl: a geração tem slide com cena animada. */
export async function pickEngine(needsWebgl){
  var f = engineFeatures();
  if(!f.videoEncoder) return 'sem-webcodecs';
  var probe = (f.worker && f.offscreenCanvas && f.transferControl) ? await probeWorker() : null;
  return chooseEngine(f, probe, needsWebgl);
}
export function engineLabel(kind){ return kind === 'worker' ? 'em segundo plano' : 'thread principal'; }

/* Medida das cenas antes da geração (v42): no motor escolhido. */
export async function benchScenes(kind, keys, w, h, scale){
  if(kind === 'worker' && W.worker){
    var m = await callWorker(++W.seq, { type: 'bench', keys: keys, w: w, h: h, scale: scale });
    if(m.type === 'bench') return { broken: m.broken, slowest: m.slowest };
  }
  var slowest = 0, broken = !SceneGL.available();
  if(!broken){
    keys.forEach(function(k){
      var ms = SceneGL.bench(k, w, h, scale);
      if(ms < 0) broken = true; else slowest = Math.max(slowest, ms);
    });
  }
  return { broken: broken, slowest: slowest };
}

/* "Cancelar" (e o vigia da fila) ligam store.exportCancel. A interface não espera o worker: no começo do slide,
   o encoder pode ocupar o worker por mais de 200 ms. O slide conta como cancelado na hora; err.settled resolve
   quando o worker termina a limpeza (o arquivo da pasta só pode ser apagado depois disso). */
async function renderInWorker(item, opts, enc, media, onProgress, file){
  var off = previewCanvas(opts).transferControlToOffscreen();
  var id = ++W.seq, poll = null, hard = null;
  var reply = callWorker(id, { type: 'job', item: item, opts: opts, enc: enc, media: media, canvas: off, file: file || null, fontBase: fontBase() }, [off], onProgress);
  var cancelled = new Promise(function(res){
    poll = setInterval(function(){
      if(!store.exportCancel) return;
      clearInterval(poll); poll = null;
      if(W.pending[id]) W.pending[id].onProgress = null;      /* progresso atrasado não sobrescreve "Geração cancelada" */
      try{ W.worker.postMessage({ type: 'cancel', id: id }); }catch(e){}
      hard = setTimeout(function(){ killWorker('Geração cancelada', true); }, HARD_CANCEL_MS);
      reply.then(function(){ clearTimeout(hard); });
      res({ type: 'error', message: 'Geração cancelada', cancelled: true, early: true });
    }, 15);
  });
  try{
    var m = await Promise.race([reply, cancelled]);
    if(m.type === 'done') return m.buffer;
    var err = new Error(m.message || 'falha no gerador');
    err.cancelled = !!m.cancelled; err.crashed = !!m.crashed; err.fsWrite = !!m.fsWrite;
    if(m.early) err.settled = reply;
    throw err;
  }finally{
    if(poll) clearInterval(poll);
  }
}
async function renderOnMain(item, opts, enc, media, onProgress, file){
  var renderSlide = (await import('./renderSlide.js')).renderSlide;      /* só na reserva: o Mediabunny não pesa na abertura */
  var poll = null;
  var cancelSignal = new Promise(function(res){ poll = setInterval(function(){ if(store.exportCancel) res(); }, 15); });
  try{
    var r = await renderSlide({ item: item, opts: opts, enc: enc, media: media, canvas: previewCanvas(opts), file: file || null },
      { isCancelled: function(){ return !!store.exportCancel; }, onProgress: onProgress, cancelSignal: cancelSignal });
    return r.buffer;
  }finally{ clearInterval(poll); }
}

/* Mídia de fundo do slide como Blob: imagem ou vídeo enviado (data URL) ou vídeo da pasta dos fundos (arquivo do disco). */
export async function slideMedia(item){
  var bg = item.bg, out = {};
  if(item.logo){ try{ out.logo = await (await fetch(item.logo)).blob(); }catch(e){} }      /* Etapa 4: logo do modelo (D-055) */
  if(!bg || !bg.value) return out;
  try{
    if(bg.type === 'image') out.image = await (await fetch(bg.value)).blob();
    else if(bg.type === 'video') out.video = await (await fetch(bg.value)).blob();
  }catch(e){ throw new Error(bg.type === 'image' ? 'Não foi possível carregar a imagem de fundo.' : 'Não foi possível carregar o vídeo de fundo.'); }
  if(bg.type === 'pasta') out.video = await fundosGetFile(bg.value);
  return out;
}

/* Canvas do slide na área "Aparece aqui durante a geração" (como na v51). Etapa 4: a interface registra a área (export/genEvents.js). */
export function previewCanvas(opts){ return genPreviewCanvas(opts); }

/* Opções do encoder em ordem: placa de vídeo, depois processador (sem repetir). */
export function encoderTries(encs){
  var out = [];
  [encs.hardware, encs.software].forEach(function(c){ if(c && !out.some(function(o){ return o.codec === c.codec && o.hardwareAcceleration === c.hardwareAcceleration; })) out.push(c); });
  return out;
}

/* Grava 1 slide no motor `kind`.
   - file: arquivo na pasta "Slides prontos" (gravação em fluxo, tarefa 4). Resultado: { size } (gravado na pasta) ou { blob }.
   - Se o encoder da placa de vídeo falha, grava de novo pelo processador (tarefa 6).
   - Se o worker falha, grava de novo na thread principal (tarefa 11).
   - Erro de escrita no disco (err.fsWrite): quem chama decide (a v51 passa a guardar os vídeos na lista). */
export async function renderSlideMp4(kind, item, opts, encs, onProgress, file){
  var media = await slideMedia(item);
  var encList = encoderTries(encs);
  var tries = encList.map(function(e){ return { kind: kind, enc: e }; });
  if(kind === 'worker' && encList.length) tries.push({ kind: 'principal', enc: encList[encList.length - 1] });
  for(var i = 0; i < tries.length; i++){
    var t = tries[i];
    try{
      var buf = t.kind === 'worker' ? await renderInWorker(item, opts, t.enc, media, onProgress, file)
                                    : await renderOnMain(item, opts, t.enc, media, onProgress, file);
      if(file) return { size: (await file.getFile()).size };
      return { blob: new Blob([buf], { type: 'video/mp4' }) };
    }catch(err){
      if((err && (err.cancelled || err.fsWrite)) || i === tries.length - 1) throw err;
      var next = tries[i + 1];
      console.warn('Falha na gravação (' + t.kind + ', ' + t.enc.hardwareAcceleration + '):', err);
      toast(next.kind !== t.kind ? 'O gerador em segundo plano falhou neste slide — gravando na tela principal.'
        : 'A placa de vídeo não gravou este slide — gravando pelo processador (mais lento).');
    }
  }
  throw new Error('Este navegador não grava vídeo H.264.');
}
