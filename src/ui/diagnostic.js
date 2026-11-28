/* ui/diagnostic.js — Diagnóstico do PC.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { toast } from './dom.js';
import { SCENES } from '../core/scenes.js';
import { SceneGL } from '../render/sceneGL.js';
import { avcCodecCandidates, pickAvcConfig } from '../export/avc.js';

/* v42 — DIAGNÓSTICO DO PC: números reais da placa de vídeo, do gravador H.264 e de cada cena, para acertar a geração sem baixar qualidade */
function diagLagWatch(){
  var last = performance.now(), max = 0;
  var iv = setInterval(function(){ var n = performance.now(); max = Math.max(max, n - last - 40); last = n; }, 40);
  return function(){ clearInterval(iv); return Math.max(0, Math.round(max)); };
}
export async function runDiagnostic(setStatus){
  var L = [], wait = function(ms){ return new Promise(function(r){ setTimeout(r, ms || 0); }); };
  function add(x){ L.push(x); }
  var W = 1920, H = 1200, FPS = 24, HOLD = 16;
  add('=== DIAGNÓSTICO DO PC — Gerador de Slides v52 ===');
  add('Data: ' + new Date().toLocaleString('pt-BR'));
  var mc = /Chrome\/([\d.]+)/.exec(navigator.userAgent);
  add('Navegador: ' + (mc ? 'Chrome ' + mc[1] : navigator.userAgent));
  var plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '?';
  add('Sistema: ' + plat + ' · UA: ' + navigator.userAgent.replace(/\s+/g, ' ').slice(0, 140));
  add('Processador: ' + (navigator.hardwareConcurrency || '?') + ' núcleos · Memória (aprox.): ' + (navigator.deviceMemory ? (navigator.deviceMemory >= 8 ? '8 GB ou mais (o Chrome não mostra acima de 8)' : navigator.deviceMemory + ' GB') : '?'));
  add('Tela: ' + screen.width + '×' + screen.height + ' (escala ' + (window.devicePixelRatio || 1) + ')');
  if(performance.memory) add('Memória desta aba: ' + Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB usados de ' + Math.round(performance.memory.jsHeapSizeLimit / 1048576) + ' MB (limite)');
  add('');

  // ---- placa de vídeo (WebGL2) ----
  setStatus('Conferindo a placa de vídeo…'); await wait(20);
  add('--- PLACA DE VÍDEO ---');
  var softGpu = false, hasGl = false;
  try{
    var c = document.createElement('canvas'), g = c.getContext('webgl2');
    if(g){
      hasGl = true;
      var ext = g.getExtension('WEBGL_debug_renderer_info');
      var rend = ext ? g.getParameter(ext.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
      var vend = ext ? g.getParameter(ext.UNMASKED_VENDOR_WEBGL) : g.getParameter(g.VENDOR);
      softGpu = /swiftshader|llvmpipe|software|basic render|softpipe/i.test(String(rend));
      add('Placa: ' + rend + ' (' + vend + ')' + (softGpu ? '  ⚠ DESENHO POR SOFTWARE (sem aceleração da placa)' : ''));
      add('Textura máxima: ' + g.getParameter(g.MAX_TEXTURE_SIZE) + ' · Buffer máx.: ' + g.getParameter(g.MAX_RENDERBUFFER_SIZE));
      var pf = g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT);
      add('Precisão alta (highp) nos shaders: ' + (pf && pf.precision > 0 ? 'sim' : 'NÃO'));
      var lose = g.getExtension('WEBGL_lose_context'); if(lose) lose.loseContext();
    } else add('WebGL2: INDISPONÍVEL (os fundos animados não funcionam neste Chrome/PC)');
    var c2 = document.createElement('canvas');
    var strict = c2.getContext('webgl2', {failIfMajorPerformanceCaveat:true});
    add('Chrome considera a aceleração gráfica boa: ' + (strict ? 'sim' : 'NÃO (cai para modo lento/software)'));
    if(strict){ var l2 = strict.getExtension('WEBGL_lose_context'); if(l2) l2.loseContext(); }
  }catch(e){ add('Erro ao consultar a placa: ' + e.message); }
  add('');

  // ---- gravador H.264 ----
  setStatus('Conferindo o gravador de vídeo…'); await wait(20);
  add('--- GRAVADOR DE VÍDEO (H.264) ---');
  var encCfg = null;
  if(typeof VideoEncoder === 'undefined'){ add('WebCodecs: INDISPONÍVEL — este navegador não grava os vídeos. Use o Chrome ou o Edge atualizado.'); }
  else{
    var cands = avcCodecCandidates(W, H), bitrate = Math.round(W * H * FPS * 0.09);
    for(var hi = 0; hi < 3; hi++){
      var hw = ['no-preference', 'prefer-hardware', 'prefer-software'][hi], okc = null;
      for(var ci = 0; ci < cands.length && !okc; ci++){
        try{
          var sup = await VideoEncoder.isConfigSupported({codec:cands[ci], width:W, height:H, bitrate:bitrate, framerate:FPS, avc:{format:'avc'}, latencyMode:'quality', bitrateMode:'variable', hardwareAcceleration:hw});
          if(sup && sup.supported) okc = cands[ci];
        }catch(e){}
      }
      add('1920×1200 · ' + {'no-preference':'automático', 'prefer-hardware':'pela placa (hardware)', 'prefer-software':'pelo processador (software)'}[hw] + ': ' + (okc ? 'ok (' + okc + ')' : 'não suportado'));
    }
    encCfg = await pickAvcConfig(W, H, FPS, bitrate);
  }
  add('');

  // ---- fundos animados ----
  var worst = null, worstMs = 0;
  if(hasGl && SceneGL.available()){
    add('--- FUNDOS ANIMADOS (tempo para 1 quadro em ' + W + '×' + H + ', estimado) ---');
    var stopLag = diagLagWatch();
    for(var i = 0; i < SCENES.length; i++){
      var sc = SCENES[i];
      setStatus('Medindo fundos animados ' + (i + 1) + ' de ' + SCENES.length + '… (' + sc.label + ')'); await wait(10);
      var tA = performance.now();
      var ms = SceneGL.bench(sc.key, 480, 300, 1);
      var tAll = performance.now() - tA;
      if(ms < 0){ add(String(sc.num).padStart(2, ' ') + ' ' + sc.label + ': não compilou neste PC'); continue; }
      var est = ms * (W * H) / (480 * 300), info = SceneGL.tilesInfo(sc.key, W, H, 1);
      if(est > worstMs){ worstMs = est; worst = sc; }
      add(String(sc.num).padStart(2, ' ') + ' ' + sc.label + ': ~' + Math.round(est) + ' ms/quadro · ' + info.tiles + ' faixa(s) · 1º uso ' + Math.round(tAll) + ' ms');
    }
    var lag1 = stopLag();
    add('Maior travada da tela durante as medidas: ' + lag1 + ' ms');
    add('');
    if(worst){
      add('--- QUADRO REAL NA CENA MAIS PESADA (' + worst.label + ', ' + W + '×' + H + ') ---');
      setStatus('Desenhando 3 quadros reais em tela cheia (' + worst.label + ')…'); await wait(30);
      var stopLag2 = diagLagWatch(), cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
      var cx = cv.getContext('2d'), times = [], ok = true;
      try{
        for(var f = 0; f < 3; f++){
          var t1 = performance.now(), out = SceneGL.render(worst.key, 0.4 + f * 0.7, W, H, 1);
          cx.drawImage(out, 0, 0, 64, 64); cx.getImageData(0, 0, 1, 1);
          times.push(Math.round(performance.now() - t1)); await wait(10);
        }
      }catch(e){ ok = false; add('Erro no quadro real: ' + e.message); }
      var lag2 = stopLag2();
      if(ok){
        var avg = times.reduce(function(a, b){ return a + b; }, 0) / times.length;
        add('3 quadros: ' + times.join(' · ') + ' ms (média ' + Math.round(avg) + ' ms) · faixas usadas: ' + SceneGL.tilesInfo(worst.key, W, H, 1).tiles + ' · maior travada: ' + lag2 + ' ms');
        worstMs = avg;
      }
      add('');
    }
  } else { add('--- FUNDOS ANIMADOS: sem WebGL2, não medido ---'); add(''); }

  // ---- gravação real de teste ----
  var encFps = 0;
  if(encCfg){
    add('--- GRAVAÇÃO DE TESTE (' + W + '×' + H + ', até 36 quadros, máx. 20 s) ---');
    setStatus('Gravando um vídeo de teste em ' + W + '×' + H + '…'); await wait(30);
    var stopLag3 = diagLagWatch(), done = 0, encErr = null, tE0 = performance.now();
    try{
      var cvE = document.createElement('canvas'); cvE.width = W; cvE.height = H;
      var cE = cvE.getContext('2d');
      var enc = new VideoEncoder({output: function(){}, error: function(e){ encErr = e; }});
      enc.configure(encCfg);
      for(var k = 0; k < 36 && performance.now() - tE0 < 20000 && !encErr; k++){
        var gr = cE.createLinearGradient(0, 0, W, H);
        gr.addColorStop(0, 'hsl(' + (k * 7) + ',55%,20%)'); gr.addColorStop(1, 'hsl(' + (k * 7 + 120) + ',60%,35%)');
        cE.fillStyle = gr; cE.fillRect(0, 0, W, H);
        cE.fillStyle = '#f6e6c4'; cE.font = '160px sans-serif'; cE.fillText('TESTE ' + k, 100 + k * 20, 600);
        var vf = new VideoFrame(cvE, {timestamp: Math.round(k * 1e6 / FPS), duration: Math.round(1e6 / FPS)});
        enc.encode(vf, {keyFrame: k % 48 === 0}); vf.close(); done++;
        var guard = 0;
        while(enc.encodeQueueSize > 6 && guard++ < 3000){ await wait(4); }
        await wait(0);
      }
      if(!encErr) await enc.flush();
      try{ enc.close(); }catch(e){}
    }catch(e){ encErr = e; }
    var tE = (performance.now() - tE0) / 1000, lag3 = stopLag3();
    if(encErr) add('Erro na gravação: ' + (encErr.message || encErr) + ' (após ' + done + ' quadros)');
    else{
      encFps = done / tE;
      add(done + ' quadros em ' + tE.toFixed(1) + ' s → ' + encFps.toFixed(1) + ' quadros/s só de desenhar texto simples + gravar · maior travada: ' + lag3 + ' ms');
    }
    add('');
  }

  // ---- resumo ----
  add('--- RESUMO ---');
  var frames = FPS * HOLD;
  if(worstMs > 0){
    var secScene = worstMs * frames / 1000, secEnc = encFps > 0 ? frames / encFps : 0;
    add('Estimativa para 1 vídeo de ' + HOLD + ' s (' + frames + ' quadros) com a cena mais pesada: ~' + Math.round(secScene + secEnc) + ' s (fundo ~' + Math.round(secScene) + ' s + gravação ~' + Math.round(secEnc) + ' s). É só estimativa.');
  }
  if(softGpu) add('⚠ A placa de vídeo não está sendo usada para desenhar (modo software). Vale conferir o driver da placa e em chrome://gpu se "Aceleração de hardware" está ligada.');
  add('Tempo total do diagnóstico: —');
  return L.join('\n');
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupDiagnostic(){
(function(){
  var btn = document.getElementById('btnDiag'), cp = document.getElementById('btnDiagCopy'),
      out = document.getElementById('diagOut'), st = document.getElementById('diagStatus'), busy = false;
  function setStatus(t){ st.textContent = t; }
  btn.addEventListener('click', async function(){
    if(busy) return;
    if(document.getElementById('btnCancelExport').style.display !== 'none'){ toast('Espere a geração terminar para rodar o diagnóstico.'); return; }
    busy = true; btn.disabled = true; cp.disabled = true; out.style.display = 'none';
    var t0 = performance.now();
    try{
      var rpt = await runDiagnostic(setStatus);
      rpt = rpt.replace(/Tempo total do diagnóstico:.*$/m, 'Tempo total do diagnóstico: ' + Math.round((performance.now() - t0) / 1000) + ' s');
      out.value = rpt; out.style.display = ''; cp.disabled = false;
      setStatus('Pronto. Toque em "Copiar relatório" e cole no chat com o Claude.');
    }catch(e){
      out.value = 'O diagnóstico parou com erro: ' + (e && e.message ? e.message : e); out.style.display = ''; cp.disabled = false;
      setStatus('O diagnóstico parou com erro (copie mesmo assim e mande ao Claude).');
    }
    btn.disabled = false; busy = false;
  });
  cp.addEventListener('click', async function(){
    var ok = false;
    try{ await navigator.clipboard.writeText(out.value); ok = true; }catch(e){}
    if(!ok){ out.style.display = ''; out.focus(); out.select(); try{ ok = document.execCommand('copy'); }catch(e){} }
    toast(ok ? 'Relatório copiado.' : 'Selecionei o texto: copie à mão.');
  });
})();
}
