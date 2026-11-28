/* export/generate.js — Geração dos vídeos de 1 música.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { toast } from '../ui/dom.js';
import { fundosEnsurePerm } from '../storage/fundos.js';
import { findSong, scheduleSave } from '../storage/library.js';
import { confirmDialog } from '../ui/dialogs.js';
import { collectExportJobs, exportRenderParams, exportSelActive, jobKey, jobSelected, lineEntryFromControls, lineEntryOfItem, selCounts } from './jobs.js';
import { exportFileName, folderNameFromTitle } from '../core/filenames.js';
import { jobSignature } from '../core/signature.js';
import { fsKnown } from '../ui/exportMarks.js';
import { jobVideoSeconds, timingRecord } from './estimate.js';
import { renderExportCueList } from '../ui/exportCues.js';
import { renderSlideToWebM, useDirectMp4 } from './record.js';
import { pickEncoderConfigs } from './avc.js';
import { benchScenes, engineLabel as engineName, pickEngine, renderSlideMp4 } from './engine.js';
import { transcodeToMp4 } from './compat.js';
import { FS_OK, fsDropVideo, fsFindStale, fsMarkWritten, fsOpenVideo, fsRender, fsRenderStale, fsSaveVideo, saveDir } from './folder.js';
import { clearExportResults, exportResults, renderExportResults, setExportProgress } from './results.js';
import { queueRun } from './queue.js';

store.genTok = 0;
export async function runGenerate(opts){
  opts = opts || {};
  var Q = !!opts.queue;      /* v51: dentro da fila não há diálogos nem toasts de "nada pra gerar"; quem controla botões e cancelar é a fila */
  var startCount = exportResults.length;
  if(store.program.length === 0){ if(!Q) toast('Carregue uma música primeiro.'); return {skip:'sem slides'}; }
  if(!document.getElementById('exportBgOnly').checked && selCounts().on === 0){ if(!Q) toast('Marque pelo menos um slide para gerar.'); return {skip:'nenhum slide marcado'}; }
  var resParts = document.getElementById('exportRes').value.split('x');
  var width = parseInt(resParts[0],10), height = parseInt(resParts[1],10);
  var fps = parseInt(document.getElementById('exportFps').value,10);
  var durationSec = parseFloat(document.getElementById('exportHold').value) || 16;
  var speedMult = parseFloat(document.getElementById('exportSpeed').value) || 1;
  var genBtn = document.getElementById('btnGenerate');
  var cancelBtn = document.getElementById('btnCancelExport');

  if(!Q){ clearExportResults(); }
  genBtn.disabled = true;
  if(!Q){ store.exportCancel = false; }
  cancelBtn.style.display = '';
  cancelBtn.disabled = false;
  /* v43: pasta Slides prontos — a permissão é pedida AGORA, ainda dentro do clique */
  var useFolder = false;
  store.fsRun = { dirs:{}, written:{} }; store.fsStale = []; fsRenderStale();
  if(FS_OK && saveDir.handle){
    try{
      var pm = await saveDir.handle.queryPermission({mode:'readwrite'});
      if(pm !== 'granted') pm = await saveDir.handle.requestPermission({mode:'readwrite'});
      saveDir.perm = pm; useFolder = (pm === 'granted');
    }catch(e){ useFolder = false; }
    if(!useFolder) toast('Sem permissão para gravar na pasta — os vídeos vão ficar na lista abaixo, pra baixar.');
    fsRender();
  }
  var CJ = collectExportJobs();
  var bgOnly = CJ.bgOnly, allJobs = CJ.jobs, numOffset = CJ.numOffset, sceneScale = CJ.sceneScale;
  var jobs = allJobs, skipped = [];
  if(exportSelActive()){      /* v45: só os slides marcados; os outros ficam como estão na pasta */
    jobs = allJobs.filter(function(j){ if(jobSelected(j)) return true; skipped.push(j); return false; });
  }
  skipped.forEach(function(j){      /* os não regerados continuam "atuais": não entram na lista de arquivos antigos */
    var fo = folderNameFromTitle(j.songTitle), w = (store.fsRun.written[fo] = store.fsRun.written[fo] || {});
    ['mp4', 'webm'].forEach(function(e){ w[exportFileName(j, e, numOffset)] = true; });
  });
  if(jobs.some(function(j){ return j.bg && j.bg.type === 'pasta'; })){      /* v49: fundos em vídeo da pasta precisam de permissão de leitura (pedida aqui, dentro do clique) */
    var okPasta = await fundosEnsurePerm();
    if(!okPasta){
      if(!Q){ toast('Sem permissão para ler a pasta dos fundos em vídeo — nada foi gerado. Toque em Permitir quando o Chrome perguntar (ou troque o fundo).'); setExportProgress(0,0,''); genBtn.disabled = false; cancelBtn.style.display = 'none'; store.exportCancel = false; }
      return {skip:'sem permissão para ler a pasta dos fundos em vídeo'};
    }
  }
  var rp = exportRenderParams(), leBase = lineEntryFromControls();
  function jobOpts(it){
    var l = lineEntryOfItem(it, leBase);
    return {width:width, height:height, fps:fps, durationSec:durationSec, speedMult:speedMult, lineSeq:l.seq, linePauseMs:Math.round(l.pauseSec * 1000)};
  }

  // motor de gravação: H.264 direto (WebCodecs) quando o navegador suporta; senão, modo compatível
  /* Etapa 3: a geração roda no Web Worker; sem OffscreenCanvas (ou sem WebGL2 no worker, com cena), na thread principal */
  var engine = await pickEngine(jobs.some(function(j){ return j.bg && j.bg.type === 'scene'; }));
  var directCfg = null, encCfgs = null;
  if(useDirectMp4){      /* Etapa 3: Mediabunny; o encoder pela placa de vídeo e, como reserva, pelo processador */
    encCfgs = await pickEncoderConfigs(width, height, fps, Math.round(width * height * fps * 0.09));
    directCfg = encCfgs.hardware || encCfgs.software;
  }

  // fundos animados: prepara a placa de vídeo e confere se o PC dá conta
  var sceneKeys = [];
  jobs.forEach(function(j){ if(j.bg && j.bg.type === 'scene' && sceneKeys.indexOf(j.bg.value) < 0) sceneKeys.push(j.bg.value); });
  if(sceneKeys.length){
    setExportProgress(0, 1, 'Preparando o fundo animado (na primeira vez pode levar alguns segundos)…');
    await new Promise(function(r){ setTimeout(r, 60); });
    var bm = await benchScenes(directCfg ? engine : 'principal', sceneKeys, width, height, sceneScale);
    var slowest = bm.slowest, broken = bm.broken;
    var budget = 1000 / fps;
    var perSlideSec = slowest * (durationSec * fps) / 1000;
    var warnMsg = null;
    if(broken){
      warnMsg = 'Este computador/navegador não conseguiu preparar o fundo animado (WebGL2). Os slides sairiam com um degradê escuro no lugar da cena. Continuar mesmo assim?';
    } else if(directCfg && perSlideSec > 90){
      warnMsg = 'Neste PC, cada slide com fundo animado deve levar cerca de ' + (Math.round(perSlideSec / 6) / 10) + ' min para gerar (o vídeo sai perfeito, só demora). Para acelerar: troque "Qualidade do fundo animado" para Média/Econômica ou use 1280×800. Continuar?';
    } else if(!directCfg && slowest > budget * 1.1){
      warnMsg = 'Desenhar o fundo animado está levando cerca de ' + Math.round(slowest) + ' ms por quadro (o ideal é abaixo de ' + Math.round(budget) + ' ms). No modo compatível o vídeo pode sair com travadas. Dica: use o Chrome/Edge (gravação direta), troque "Qualidade do fundo animado" para Média/Econômica ou use 1280×800. Continuar mesmo assim?';
    }
    if(warnMsg && Q){ opts.warn = warnMsg; }      /* v51: na fila ninguém está olhando pra responder — segue (o vigia cuida de travamento) */
    else if(warnMsg){
      var okGo = await confirmDialog('Este PC pode ter dificuldade', warnMsg);
      if(!okGo || store.exportCancel){ setExportProgress(0,0,''); genBtn.disabled = false; cancelBtn.style.display = 'none'; store.exportCancel = false; return {cancelled:true}; }
    }
  }
  var engineLabel = directCfg ? 'H.264 direto · ' + engineName(engine) : 'modo compatível';
  function folderFail(err){
    useFolder = false;
    toast('Não consegui gravar na pasta (' + (err && err.message ? err.message : err) + ') — este e os próximos vídeos ficam na lista, pra baixar.');
  }
  /* Etapa 3, tarefa 4: com a pasta "Slides prontos", o MP4 é gravado em fluxo direto no arquivo (sem ficar inteiro na memória).
     Resultado: { saved:true, size } ou { blob }. Erro de escrita no disco: o slide é gravado de novo na memória (como a v51). */
  async function renderDirect(item, folderName, name, onProg){
    var vf = null;
    if(useFolder){
      try{ vf = await fsOpenVideo(folderName, name); }catch(err){ folderFail(err); }
    }
    try{
      var r = await renderSlideMp4(engine, item, jobOpts(item), encCfgs, onProg, vf ? vf.handle : null);
      if(vf){ fsMarkWritten(vf); return { saved: true, size: r.size }; }
      return r;
    }catch(err){
      if(vf && err && err.settled) err.settled.then(function(){ fsDropVideo(vf); });      /* o worker ainda fecha o arquivo */
      else if(vf) await fsDropVideo(vf);
      if(!(vf && err && err.fsWrite)) throw err;
      folderFail(err);
      return await renderSlideMp4(engine, item, jobOpts(item), encCfgs, onProg, null);
    }
  }
  var myTok = ++store.genTok;
  for(var i=0; i<jobs.length; i++){
    if(store.exportCancel || myTok !== store.genTok) break;
    var item = jobs[i];
    var baseLabel = (opts.labelPrefix || '') + 'Renderizando ' + (i+1) + ' de ' + jobs.length + ' — ' + item.songTitle + (item.blankIntro ? ' (slide sem letra)' : '') + ' · ' + engineLabel;
    setExportProgress(i, jobs.length, baseLabel);
    var finalBlob = null, ext = 'mp4', done = null;
    var tJob0 = performance.now();
    var folderName = folderNameFromTitle(bgOnly ? ('Fundos - ' + (item.songTitle || '')) : item.songTitle);
    if(directCfg){
      try{
        done = await renderDirect(item, folderName, exportFileName(item, 'mp4', numOffset), function(frac){
          setExportProgress(i + frac, jobs.length, baseLabel + ' — ' + Math.round(frac * 100) + '%');
        });
        finalBlob = done.blob || null;
      }catch(err){
        if(err && err.cancelled) break;
        console.warn('Falha na gravação direta, usando o modo compatível:', err);
        toast('Slide ' + (i+1) + ': a gravação direta falhou (' + (err && err.message ? err.message : err) + ') — usando o modo compatível.');
        done = null; finalBlob = null;
      }
    }
    if(done && directCfg){
      timingRecord(rp.res, rp.fps, item.sceneScale || rp.scale, !!(item.bg && item.bg.type === 'scene'), (performance.now() - tJob0) / Math.max(1, jobVideoSeconds(item, rp, leBase) * rp.fps));
    }
    if(!done){
      var webmBlob;
      try{
        webmBlob = await renderSlideToWebM(item, jobOpts(item));
      }catch(err){
        if(err && err.cancelled) break;
        toast('Erro no slide ' + (i+1) + ': ' + err.message);
        continue;
      }
      finalBlob = webmBlob; ext = 'webm';
      setExportProgress(i, jobs.length, 'Convertendo para MP4 ' + (i+1) + ' de ' + jobs.length + '…');
      try{
        finalBlob = await transcodeToMp4(webmBlob, fps, !!(item.bg && item.bg.type === 'scene'));
        ext = 'mp4';
      }catch(err){
        console.warn('Falha ao converter para mp4, mantendo webm:', err);
        toast('Não foi possível converter o slide ' + (i+1) + ' para MP4 — salvo em WebM.');
      }
    }
    if(myTok !== store.genTok) break;
    if(store.exportCancel && !(done && done.saved)) break;      /* um vídeo já gravado na pasta fica na lista */
    var name = exportFileName(item, ext, numOffset);
    var entry = {name:name, songTitle:item.songTitle, folder:folderName, size:(done && done.saved) ? done.size : finalBlob.size};
    if(done && done.saved){ entry.saved = true; }
    else if(useFolder){
      try{ await fsSaveVideo(folderName, name, finalBlob); entry.saved = true; }
      catch(err){
        useFolder = false;
        toast('Não consegui gravar na pasta (' + (err && err.message ? err.message : err) + ') — este e os próximos vídeos ficam na lista, pra baixar.');
      }
    }
    if(!entry.saved){ entry.blob = finalBlob; entry.url = URL.createObjectURL(finalBlob); }
    finalBlob = null;
    exportResults.push(entry);
    renderExportResults();
    if(!bgOnly){
      try{
        var sgSong = findSong(item.songId);
        if(sgSong){
          sgSong.exportSig = sgSong.exportSig || {at: 0, slides: {}};
          var keep = {}; allJobs.forEach(function(j){ keep[jobKey(j)] = 1; });
          Object.keys(sgSong.exportSig.slides).forEach(function(k){ if(!keep[k]) delete sgSong.exportSig.slides[k]; });
          sgSong.exportSig.slides[jobKey(item)] = jobSignature(item, rp, lineEntryOfItem(item, leBase), exportFileName(item, 'mp4', numOffset));
          sgSong.exportSig.at = Date.now();
          scheduleSave();
        }
      }catch(e){ console.warn('exportSig:', e); }
    }
  }
  var wasCancelled = store.exportCancel;
  if(myTok !== store.genTok){ return {stalled:true, total:jobs.length}; }      /* v51: o vigia já desistiu desta geração: não mexe mais em nada */
  if(!Q){ store.exportCancel = false; cancelBtn.style.display = 'none'; genBtn.disabled = false; }
  setExportProgress(0,0,'');
  document.getElementById('exportPreviewCanvasWrap').innerHTML = '<span style="color:var(--muted);font-size:.85rem;">Aparece aqui durante a geração</span>';
  fsKnown.folder = null;                       /* v47: depois de gerar, a pasta mudou — relê */
  try{ renderExportCueList(); }catch(e){}      /* v45: atualiza as marcas ✓ gerado */
  if(Q) return {made: exportResults.length - startCount, total: jobs.length, cancelled: wasCancelled, warn: opts.warn || ''};
  if(!wasCancelled && exportResults.some(function(r){ return r.saved; })){
    try{ store.fsStale = await fsFindStale(); }catch(e){ store.fsStale = []; }
    fsRenderStale();
  }
  if(wasCancelled){
    document.getElementById('exportProgressText').textContent = exportResults.length ? ('Geração cancelada. ' + exportResults.length + ' vídeo(s) pronto(s) ' + (exportResults.some(function(r){ return r.saved; }) ? 'continuam salvos na pasta.' : 'continuam na lista abaixo.')) : 'Geração cancelada. Nenhum vídeo chegou a ficar pronto.';
    toast('Geração cancelada. Os vídeos já prontos ficaram ' + (exportResults.some(function(r){ return r.saved; }) ? 'na pasta.' : 'na lista.'));
  } else {
    var nSaved = exportResults.filter(function(r){ return r.saved; }).length;
    toast('Exportação concluída' + (nSaved ? ' — ' + nSaved + ' vídeo(s) salvos em "' + saveDir.handle.name + '".' : '.'));
  }
  return {made: exportResults.length - startCount, total: jobs.length, cancelled: wasCancelled};
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupGenerate(){      /* v51: cada geração tem um número; se o vigia desistir dela, ela não grava mais nada */
document.getElementById('btnGenerate').addEventListener('click', async function(){ await runGenerate({}); });
document.getElementById('btnCancelExport').addEventListener('click', function(){
  store.exportCancel = true;
  if(queueRun && queueRun.active) store.queueStop = true;      /* v51: cancelar durante a fila para a fila toda */
  this.disabled = true;
  document.getElementById('exportProgressText').textContent = 'Cancelando… termina o quadro atual e para.';
});
}
