/* global copy */
/* Medidor de desempenho da v51 (testes T0.01 e T0.02).
 *
 * O medidor NÃO altera o index.html. O código da v51 fica dentro de uma função fechada
 * ("use strict"), então o medidor não alcança renderSlideToMp4 nem drawFrame.
 * Em vez disso, o medidor envolve, só na aba aberta, a API global VideoEncoder:
 *   - cada slide gravado cria 1 VideoEncoder (renderSlideToMp4 da v51);
 *   - o medidor conta os quadros de encode() e mede o tempo da criação até o fim de flush().
 * O tempo por quadro inclui desenho, leitura do vídeo de fundo e codificação.
 * O tempo não inclui a preparação do slide (carga da imagem ou do vídeo de fundo).
 * Recarregue a página para remover o medidor.
 *
 * Configuração da medição: docs/03-status-e-decisoes.md, seção 3 (1920×1200, 24 quadros/s, 16 s por slide).
 *
 * Uso:
 *   1. Abra a v51 no Chrome. Abra o DevTools (F12) > Console.
 *   2. Cole este arquivo inteiro no Console e aperte Enter.
 *   3. Digite o rótulo da medição, por exemplo:  medidor.rotulo('cena')
 *   4. Gere a música de exemplo pelo botão normal do app.
 *   5. Digite:  medidor.relatorio()
 *      O relatório vai para a área de transferência.
 *   6. Para a medição com vídeo da pasta, digite  medidor.rotulo('video-pasta')  e gere de novo.
 *
 * CUIDADO: não execute o "Diagnóstico do PC" durante a medição. O diagnóstico também cria
 * VideoEncoder e entra no relatório.
 */
(function(){
  'use strict';
  if (window.medidor && window.medidor.instalado) { console.warn('Medidor já instalado. Use medidor.zerar() ou recarregue a página.'); return; }
  if (typeof window.VideoEncoder !== 'function') { console.error('Medidor: este navegador não tem WebCodecs (VideoEncoder). A v51 usa o modo compatível, e o medidor não mede esse modo.'); return; }

  var Orig = window.VideoEncoder;
  var sessions = [];      // 1 registro por VideoEncoder (= 1 slide)
  var label = 'sem-rotulo';

  function Medido(init){
    var rec = { rotulo: label, inicio: performance.now(), quadros: 0, largura: 0, altura: 0, fps: 0, totalMs: 0, ok: false };
    sessions.push(rec);
    var enc = new Orig(init);
    var encode = enc.encode, configure = enc.configure, flush = enc.flush;
    enc.configure = function(cfg){
      if (cfg) { rec.largura = cfg.width; rec.altura = cfg.height; rec.fps = cfg.framerate || 0; }
      return configure.apply(enc, arguments);
    };
    enc.encode = function(){ rec.quadros++; return encode.apply(enc, arguments); };
    enc.flush = function(){
      return flush.apply(enc, arguments).then(function(v){
        rec.totalMs = performance.now() - rec.inicio; rec.ok = rec.quadros > 0;
        console.log('Medidor [' + rec.rotulo + ']: slide ' + (sessions.indexOf(rec) + 1) + ' — ' + rec.quadros + ' quadros, ' + n1(rec.totalMs / Math.max(1, rec.quadros)) + ' ms/quadro');
        return v;
      });
    };
    return enc;
  }
  Medido.prototype = Orig.prototype;
  Medido.isConfigSupported = Orig.isConfigSupported.bind(Orig);
  window.VideoEncoder = Medido;

  function n1(x){ return (Math.round(x * 10) / 10).toString().replace('.', ','); }

  function hardware(){
    var gpu = 'desconhecida';
    try {
      var c = document.createElement('canvas');
      var gl = c.getContext('webgl2') || c.getContext('webgl');
      var ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) gpu = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    } catch (e) {}
    return { nucleos: navigator.hardwareConcurrency || '?', memoriaGB: navigator.deviceMemory || '?', gpu: gpu, navegador: navigator.userAgent };
  }

  function appTiming(){
    // Estimativa que a própria v51 aprende (média móvel por resolução, fps, escala e tipo de fundo).
    try { return JSON.parse(localStorage.getItem('gsa_timing_v1') || '{}'); } catch (e) { return {}; }
  }

  function relatorio(){
    var hw = hardware(), lines = [], groups = {};
    var done = sessions.filter(function(s){ return s.ok; });
    done.forEach(function(s){
      var g = groups[s.rotulo] || (groups[s.rotulo] = { slides: 0, quadros: 0, totalMs: 0 });
      g.slides++; g.quadros += s.quadros; g.totalMs += s.totalMs;
    });
    lines.push('MEDIDOR DE DESEMPENHO — v51 (T0.01 / T0.02)');
    lines.push('Data: ' + new Date().toLocaleString('pt-BR'));
    lines.push('Núcleos de CPU: ' + hw.nucleos + ' · Memória (aprox.): ' + hw.memoriaGB + ' GB');
    lines.push('GPU: ' + hw.gpu);
    lines.push('Navegador: ' + hw.navegador);
    lines.push('');
    lines.push('Por slide:');
    sessions.forEach(function(s, i){
      lines.push('  ' + (i + 1) + '. [' + s.rotulo + '] ' + s.largura + '×' + s.altura + ' ' + s.fps + ' qps · ' + s.quadros + ' quadros · ' +
        (s.ok ? n1(s.totalMs / 1000) + ' s · ' + n1(s.totalMs / s.quadros) + ' ms/quadro' : 'NÃO TERMINOU (falha ou cancelamento)'));
    });
    lines.push('');
    lines.push('Resumo por rótulo (valores para a linha de base):');
    Object.keys(groups).forEach(function(k){
      var g = groups[k];
      lines.push('  ' + k + ': ' + g.slides + ' slides · tempo por quadro ' + n1(g.totalMs / g.quadros) + ' ms · tempo total ' + n1(g.totalMs / 1000) + ' s');
    });
    lines.push('');
    lines.push('Estimativa aprendida pela v51 (gsa_timing_v1, ms por quadro): ' + JSON.stringify(appTiming()));
    var text = lines.join('\n');
    console.log(text);
    try { if (typeof copy === 'function') { copy(text); console.log('(Relatório copiado para a área de transferência.)'); } } catch (e) {}
    return { hardware: hw, slides: sessions.slice(), porRotulo: groups };
  }

  window.medidor = {
    instalado: true,
    rotulo: function(r){ label = String(r || 'sem-rotulo'); console.log('Medidor: rótulo = ' + label); },
    relatorio: relatorio,
    zerar: function(){ sessions.length = 0; console.log('Medidor: medições apagadas.'); },
    dados: function(){ return sessions.slice(); }
  };
  console.log('Medidor instalado. Digite medidor.rotulo(\'cena\'), gere a música e depois digite medidor.relatorio()');
})();
