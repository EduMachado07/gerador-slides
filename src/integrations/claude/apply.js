/* integrations/claude/apply.js — Aplicação da resposta do Claude.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { uid } from '../../core/util.js';
import { RES_OPTIONS } from '../../export/exportCfg.js';
import { BOLD_FONTS, SCRIPT_FONTS } from '../../core/fonts.js';
import { SCENES_BY_KEY } from '../../core/scenes.js';
import { bgLabelText } from '../../ui/theme.js';
import { fundosEntryByName } from '../../storage/fundos.js';
import { ANIM_OPTIONS, FX_LIST } from '../../ui/styleOptions.js';
import { LAYOUT_STYLE, overlayWordsFromLines, wordKey } from '../../core/straightLayout.js';
import { TEXTURE_PRESETS } from '../../render/background.js';
import { CLAUDE_FORMAT, CLAUDE_FORMAT_VER, SPEED_PT, claudeRequestId } from './request.js';

export function applyClaudeResponse(song, o){
  var rep = {ok: [], skip: [], fatal: null, notes: ''};
  if(!o || o.formato !== CLAUDE_FORMAT){ rep.fatal = 'Não achei um bloco no formato "' + CLAUDE_FORMAT + '".'; return rep; }
  if(typeof o.versao === 'number' && o.versao > CLAUDE_FORMAT_VER){ rep.fatal = 'Esta resposta usa o formato versão ' + o.versao + ', mais novo que este app (aceita até a ' + CLAUDE_FORMAT_VER + '). Atualize o app e tente de novo.'; return rep; }
  if(o.pedidoId && o.pedidoId !== claudeRequestId(song)){
    rep.fatal = 'Esta resposta é de outro pedido (a música ou os slides mudaram desde que o pedido foi gerado). Gere um pedido novo e peça de novo.';
    return rep;
  }
  function sceneOk(k){ return typeof k === 'string' && !!SCENES_BY_KEY[k]; }
  function fontOk(list, k){ return typeof k === 'string' && list.some(function(f){ return f.key === k; }); }
  function animOk(k){ return typeof k === 'string' && ANIM_OPTIONS.indexOf(k) >= 0; }
  function velOk(k){ return typeof k === 'string' && SPEED_PT[k]; }
  function bgSpec(f){   // v42: cena (texto) ou objeto {tipo:'cena|cor|textura|fluxo|preto', valor}
    if(typeof f === 'string'){
      var pm = /^pasta:\s*(.+)$/i.exec(f.trim());
      if(pm){ var pe = fundosEntryByName(pm[1]); return pe ? {type:'pasta', value:pe.p} : null; }      /* v49: vídeo da pasta do usuário */
      return sceneOk(f) ? {type:'scene', value:f} : null;
    }
    if(f && typeof f === 'object'){
      var tp = String(f.tipo || '').toLowerCase();
      if(tp === 'cena') return sceneOk(f.valor) ? {type:'scene', value:f.valor} : null;
      if(tp === 'cor') return (typeof f.valor === 'string' && /^#[0-9a-fA-F]{6}$/.test(f.valor)) ? {type:'color', value:f.valor} : null;
      if(tp === 'textura') return TEXTURE_PRESETS.some(function(x){ return x.key === f.valor; }) ? {type:'texture', value:f.valor} : null;
      if(tp === 'fluxo'){ var nf = parseInt(f.valor, 10); return {type:'colorflow', value:(nf >= 1 && nf <= 50) ? nf : 4}; }
      if(tp === 'preto') return {type:'none', value:null};
      if(tp === 'pasta'){ var pe2 = fundosEntryByName(f.valor); return pe2 ? {type:'pasta', value:pe2.p} : null; }      /* v49 */
    }
    return null;
  }
  var m = o.musica;
  if(m && typeof m === 'object'){
    if(m.fundo != null){
      var mbg = bgSpec(m.fundo);
      if(mbg){ song.defaultBg = mbg; song.bgAuto = false; song.bgNote = ''; rep.ok.push('Música: fundo → ' + bgLabelText(mbg)); }
      else rep.skip.push('Música: fundo ' + JSON.stringify(m.fundo) + ' inválido'); }
    if(m.layout != null){
      var lay = String(m.layout).toLowerCase();
      if(lay === 'reto' || lay === 'solto'){ song.layoutMode = lay; rep.ok.push('Música: desenho da letra → ' + lay); }
      else rep.skip.push('Música: layout "' + m.layout + '" inválido (use reto ou solto)'); }
    if(m.velocidade != null){
      if(velOk(m.velocidade)){ song.bgSpeed = SPEED_PT[m.velocidade]; rep.ok.push('Música: velocidade → ' + m.velocidade); }
      else rep.skip.push('Música: velocidade "' + m.velocidade + '" inválida'); }
    if(m.palavraFundo != null){
      if(typeof m.palavraFundo === 'string'){
        var pw = m.palavraFundo.trim().toUpperCase().slice(0, 24);
        song.ghostWord = pw; song.ghostAuto = false; song.ghostOn = !!pw;
        rep.ok.push('Música: palavra de fundo → ' + (pw || 'desligada'));
      } else rep.skip.push('Música: palavraFundo inválida'); }
    if(m.animacao != null){
      if(animOk(m.animacao)){ song.defaultAnim = m.animacao; rep.ok.push('Música: animação → ' + m.animacao); }
      else rep.skip.push('Música: animação "' + m.animacao + '" inválida'); }
    if(m.efeito != null){
      if(FX_LIST.some(function(f){ return f.key === m.efeito; })){ song.defaultFx = m.efeito === 'nenhum' ? null : m.efeito; rep.ok.push('Música: efeito da letra → ' + m.efeito); }
      else rep.skip.push('Música: efeito "' + m.efeito + '" inválido'); }
    if(m.aparecer != null){
      if(['automatico', 'palavra', 'linha', 'tudo'].indexOf(m.aparecer) >= 0){ song.defaultReveal = m.aparecer === 'automatico' ? null : m.aparecer; rep.ok.push('Música: como aparece → ' + m.aparecer); }
      else rep.skip.push('Música: aparecer "' + m.aparecer + '" inválido (palavra, linha, tudo ou automatico)'); }
    if(m.escala != null){
      var escM = parseFloat(m.escala);
      if(m.escala === 'normal' || escM === 1){ song.defaultScale = null; rep.ok.push('Música: tamanho da letra volta ao normal'); }
      else if(escM >= 0.6 && escM <= 2){ song.defaultScale = Math.round(escM * 100) / 100; rep.ok.push('Música: tamanho da letra → ' + Math.round(escM * 100) + '%'); }
      else rep.skip.push('Música: escala "' + m.escala + '" fora de 0,6 a 2'); }
    if(m.fonteNegrito != null){
      if(fontOk(BOLD_FONTS, m.fonteNegrito)){ song.defaultBoldFont = m.fonteNegrito; rep.ok.push('Música: fonte negrito → ' + m.fonteNegrito); }
      else rep.skip.push('Música: fonte negrito "' + m.fonteNegrito + '" não existe'); }
    if(m.fonteScript != null){
      if(fontOk(SCRIPT_FONTS, m.fonteScript)){ song.defaultScriptFont = m.fonteScript; rep.ok.push('Música: fonte script → ' + m.fonteScript); }
      else rep.skip.push('Música: fonte script "' + m.fonteScript + '" não existe'); }
    if(m.corTexto != null){
      if(typeof m.corTexto === 'string' && /^#[0-9a-fA-F]{6}$/.test(m.corTexto)){ song.defaultTextColor = m.corTexto; rep.ok.push('Música: cor do texto → ' + m.corTexto); }
      else rep.skip.push('Música: cor "' + m.corTexto + '" inválida'); }
  }
  var arr = Array.isArray(o.slides) ? o.slides : [];
  arr.forEach(function(s){
    var n = parseInt(s && s.n, 10);
    if(!(n >= 1 && n <= song.slides.length)){ rep.skip.push('Slide ' + (s && s.n) + ': número fora da música'); return; }
    var sl = song.slides[n - 1], tag = 'Slide ' + n + ': ';
    if(s.fundo != null){
      if(s.fundo === 'musica'){ sl.bg = null; rep.ok.push(tag + 'fundo volta ao da música'); }
      else if(bgSpec(s.fundo)){ sl.bg = bgSpec(s.fundo); rep.ok.push(tag + 'fundo → ' + bgLabelText(sl.bg)); }
      else rep.skip.push(tag + 'fundo ' + JSON.stringify(s.fundo) + ' inválido'); }
    if(s.velocidade != null){
      if(s.velocidade === 'musica'){ sl.vel = null; rep.ok.push(tag + 'velocidade volta à da música'); }
      else if(velOk(s.velocidade)){ sl.vel = SPEED_PT[s.velocidade]; rep.ok.push(tag + 'velocidade → ' + s.velocidade); }
      else rep.skip.push(tag + 'velocidade "' + s.velocidade + '" inválida'); }
    if(s.animacao != null && !sl.semLetra){
      if(s.animacao === 'musica'){ sl.anim = null; rep.ok.push(tag + 'animação volta à da música'); }
      else if(animOk(s.animacao)){ sl.anim = s.animacao; rep.ok.push(tag + 'animação → ' + s.animacao); }
      else rep.skip.push(tag + 'animação "' + s.animacao + '" inválida'); }
    if(s.efeito != null && !sl.semLetra){
      if(s.efeito === 'musica'){ sl.fx = null; rep.ok.push(tag + 'efeito da letra volta ao da música'); }
      else if(FX_LIST.some(function(f){ return f.key === s.efeito; })){ sl.fx = s.efeito; rep.ok.push(tag + 'efeito da letra → ' + s.efeito); }
      else rep.skip.push(tag + 'efeito "' + s.efeito + '" inválido'); }
    if(s.aparecer != null && !sl.semLetra){
      if(s.aparecer === 'musica'){ sl.reveal = null; rep.ok.push(tag + 'como aparece volta ao da música'); }
      else if(['palavra', 'linha', 'tudo'].indexOf(s.aparecer) >= 0){ sl.reveal = s.aparecer; rep.ok.push(tag + 'como aparece → ' + s.aparecer); }
      else rep.skip.push(tag + 'aparecer "' + s.aparecer + '" inválido (palavra, linha, tudo ou musica)'); }
    if(s.escala != null && !sl.semLetra){
      var escVal = parseFloat(s.escala);
      if(s.escala === 'musica' || escVal === 1){ sl.txtScale = null; rep.ok.push(tag + 'tamanho do texto volta ao normal'); }
      else if(escVal >= 0.6 && escVal <= 2){ sl.txtScale = Math.round(escVal * 100) / 100; rep.ok.push(tag + 'tamanho do texto → ' + Math.round(escVal * 100) + '%'); }
      else rep.skip.push(tag + 'escala "' + s.escala + '" fora de 0,6 a 2');
    }
    if(s.estilo != null && !sl.semLetra){
      var est = String(s.estilo).toLowerCase();
      if(est === 'calmo' || est === 'energia'){ sl.mood = est; rep.ok.push(tag + 'estilo da letra → ' + est); }
      else if(est === 'musica'){ sl.mood = null; rep.ok.push(tag + 'estilo da letra volta ao automático'); }
      else rep.skip.push(tag + 'estilo "' + s.estilo + '" inválido (use calmo, energia ou musica)');
    }
    if(s.subir != null && !sl.semLetra){
      var subVal = parseFloat(s.subir);
      if(s.subir === 'musica'){ sl.txtShift = null; rep.ok.push(tag + 'posição do texto volta ao automático'); }
      else if(subVal >= -0.1 && subVal <= 0.2){ sl.txtShift = Math.round(subVal * 1000) / 1000; rep.ok.push(tag + 'texto sobe ' + Math.round(subVal * 100) + '% da altura'); }
      else rep.skip.push(tag + '"subir" ' + s.subir + ' fora de -0,1 a 0,2');
    }
    (Array.isArray(s.tamanhos) ? s.tamanhos : []).forEach(function(d){
      var li = parseInt(d && d.linha, 10);
      var line = (sl.lines || [])[li - 1];
      if(!line || sl.semLetra){ rep.skip.push(tag + 'tamanhos: linha ' + (d && d.linha) + ' não existe'); return; }
      if(line.style === 'script'){ rep.skip.push(tag + 'linha ' + li + ' é script (cursiva): tamanhos não se aplicam'); return; }
      var toks = String(line.text || '').trim().split(/\s+/).filter(Boolean);
      var map = {}, cnt = {e:0, g:0, m:0, p:0}, bad = 0;
      [['pequeno', LAYOUT_STYLE.smallMult, 'p'], ['medio', LAYOUT_STYLE.midMult, 'm'], ['grande', LAYOUT_STYLE.bigMult, 'g'], ['enorme', LAYOUT_STYLE.hugeMult, 'e']].forEach(function(lv){
        (Array.isArray(d[lv[0]]) ? d[lv[0]] : []).forEach(function(x){
          var p = parseInt(x, 10), key = (p >= 1 && p <= toks.length) ? wordKey(toks[p - 1]) : '';
          if(!key){ bad++; return; }
          map[key] = lv[1]; cnt[lv[2]]++;
        });
      });
      if(!Object.keys(map).length){ rep.skip.push(tag + 'linha ' + li + ': tamanhos inválidos'); return; }
      line.sz = map;
      rep.ok.push(tag + 'linha ' + li + ': tamanhos por palavra (' + cnt.e + ' enorme, ' + cnt.g + ' grande, ' + cnt.m + ' média, ' + cnt.p + ' pequena)');
      if(bad) rep.skip.push(tag + 'linha ' + li + ': ' + bad + ' posição(ões) de palavra inválida(s)');
    });
    if(s.versoMaior != null && !sl.semLetra){
      if(s.versoMaior === 'musica'){ sl.lines.forEach(function(l){ delete l.vl; }); rep.ok.push(tag + 'versos voltam ao mesmo tamanho'); }
      else (Array.isArray(s.versoMaior) ? s.versoMaior : [s.versoMaior]).forEach(function(d){
        var li = parseInt(d && d.linha, 10), nv = parseInt(d && d.nivel, 10), line = (sl.lines || [])[li - 1];
        if(!line){ rep.skip.push(tag + 'versoMaior: linha ' + (d && d.linha) + ' não existe'); return; }
        if(sl.lines.length < 2){ rep.skip.push(tag + 'versoMaior só vale em slide com 2 ou mais versos'); return; }
        if(!(nv >= 0 && nv <= 3)){ rep.skip.push(tag + 'versoMaior: nível "' + (d && d.nivel) + '" fora de 0 a 3'); return; }
        if(nv) line.vl = nv; else delete line.vl;
        rep.ok.push(tag + 'verso ' + li + (nv ? ' fica maior (nível ' + nv + ')' : ' volta ao tamanho normal'));
      });
    }
    if(s.sobrepor != null && !sl.semLetra){
      var sp = s.sobrepor;
      if(sp === 'musica' || sp === false){ delete sl.sobrepor; rep.ok.push(tag + 'efeito palavra gigante desligado'); }
      else if(sp && typeof sp === 'object'){
        var wsx = overlayWordsFromLines(sl.lines);
        var pal = sp.palavra == null ? 'ultima' : sp.palavra, pn = parseInt(pal, 10);
        var ord = sp.ordem == null ? 'gigante-primeiro' : String(sp.ordem), pos = sp.posicao == null ? 'meio' : String(sp.posicao);
        var bse = sp.base == null ? 0.35 : parseFloat(sp.base), est = sp.estilo == null ? 'cheio' : String(sp.estilo);
        if(!wsx) rep.skip.push(tag + 'sobrepor precisa de 1 verso só, com 2+ palavras e sem asteriscos');
        else if(!(['ultima', 'primeira', 'longa'].indexOf(String(pal)) >= 0 || (pn >= 1 && pn <= wsx.length))) rep.skip.push(tag + 'sobrepor: palavra "' + pal + '" inválida (ultima, primeira, longa ou número de 1 a ' + wsx.length + ')');
        else if(['gigante-primeiro', 'gigante-por-ultimo'].indexOf(ord) < 0) rep.skip.push(tag + 'sobrepor: ordem "' + ord + '" inválida');
        else if(['acima', 'meio', 'abaixo'].indexOf(pos) < 0) rep.skip.push(tag + 'sobrepor: posicao "' + pos + '" inválida');
        else if(!(bse >= 0.2 && bse <= 0.9)) rep.skip.push(tag + 'sobrepor: base fora de 0,2 a 0,9');
        else if(['cheio', 'vazado'].indexOf(est) < 0) rep.skip.push(tag + 'sobrepor: estilo "' + est + '" inválido (cheio ou vazado)');
        else {
          sl.sobrepor = { palavra: (['ultima', 'primeira', 'longa'].indexOf(String(pal)) >= 0) ? String(pal) : pn, ordem: ord, posicao: pos, base: Math.round(bse * 100) / 100 };
          if(est === 'vazado') sl.sobrepor.estilo = 'vazado';
          rep.ok.push(tag + 'efeito palavra gigante (' + (typeof sl.sobrepor.palavra === 'number' ? 'palavra ' + pn : 'a ' + sl.sobrepor.palavra) + ', ' + ord.replace(/-/g, ' ') + ')');
        }
      } else rep.skip.push(tag + 'sobrepor inválido');
    }
    (Array.isArray(s.destacar) ? s.destacar : []).forEach(function(d){
      var li = parseInt(d && d.linha, 10);
      var line = (sl.lines || [])[li - 1];
      if(!line || sl.semLetra){ rep.skip.push(tag + 'linha ' + (d && d.linha) + ' não existe'); return; }
      if(String(line.text).indexOf('*') >= 0){ rep.skip.push(tag + 'linha ' + li + ' já tem destaque (*) — mantida'); return; }
      if(!String(line.text).trim()){ rep.skip.push(tag + 'linha ' + li + ' está vazia'); return; }
      var toks = String(line.text).trim().split(/(\s+)/);          // palavras nos índices pares
      var nw = Math.ceil(toks.length / 2);
      var idx = (Array.isArray(d.palavras) ? d.palavras : []).map(function(x){ return parseInt(x, 10); })
        .filter(function(x){ return x >= 1 && x <= nw; });
      idx = idx.filter(function(x, k){ return idx.indexOf(x) === k; }).sort(function(a, b){ return a - b; });
      if(!idx.length){ rep.skip.push(tag + 'linha ' + li + ': palavras inválidas'); return; }
      var out = '', i = 0;
      while(i < idx.length){
        var j = i; while(j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
        idx[i] = [idx[i], idx[j]]; i = j + 1;
      }
      var runs = idx.filter(function(x){ return Array.isArray(x); });
      var res = [];
      for(var w = 1; w <= nw; w++){
        var tokW = toks[(w - 1) * 2];
        var run = runs.filter(function(r){ return r[0] === w; })[0];
        if(run){
          var parts = [];
          for(var q = run[0]; q <= run[1]; q++) parts.push(toks[(q - 1) * 2]);
          var seps = [];
          for(var q2 = run[0]; q2 < run[1]; q2++) seps.push(toks[(q2 - 1) * 2 + 1]);
          var joined = parts[0]; for(var z = 1; z < parts.length; z++) joined += seps[z - 1] + parts[z];
          res.push('*' + joined + '*');
          w = run[1];
        } else res.push(tokW);
        if(w < nw) res.push(toks[(w - 1) * 2 + 1] || ' ');
      }
      line.text = res.join('');
      rep.ok.push(tag + 'linha ' + li + ': destaque em script (palavras ' + runs.map(function(r){ return r[0] === r[1] ? r[0] : r[0] + '–' + r[1]; }).join(', ') + ')');
    });
  });
  // slides sem letra por último, de trás pra frente (para não bagunçar a numeração do pedido)
  var after = (Array.isArray(o.semLetraDepoisDe) ? o.semLetraDepoisDe : []).map(function(x){ return parseInt(x, 10); });
  after = after.filter(function(x, k){ return x >= 1 && x <= song.slides.length && after.indexOf(x) === k; }).sort(function(a, b){ return b - a; });
  var rawAfter = Array.isArray(o.semLetraDepoisDe) ? o.semLetraDepoisDe.length : 0;
  if(rawAfter > after.length) rep.skip.push('Slide sem letra: ' + (rawAfter - after.length) + ' posição(ões) inválida(s) ou repetida(s)');
  after.forEach(function(n){
    var cur = song.slides[n - 1], nxt = song.slides[n];
    if(cur.semLetra || (nxt && nxt.semLetra)){ rep.skip.push('Slide sem letra depois do ' + n + ': já existe um ali'); return; }
    song.slides.splice(n, 0, { id: uid(), lines: [], semLetra: true, bg: null, vel: null });
    rep.ok.push('Entrou um slide sem letra depois do slide ' + n + ' (fica no fundo antigo)');
  });
  // v42: parâmetros de exportação (aba Exportar) — o Claude dita tudo, o app deixa pronto
  var ex = o.exportacao;
  if(ex && typeof ex === 'object'){
    var cfg = Object.assign({}, song.exportCfg || {}), got = [];
    var resOpts = RES_OPTIONS.slice();      /* Etapa 4: a lista do campo #exportRes da v51, sem ler a tela */
    function boolOf(v){ return (v === true || v === false) ? v : null; }
    if(ex.resolucao != null){
      var rv = String(ex.resolucao).toLowerCase().replace('×', 'x').replace(/\s/g, '');
      if(resOpts.indexOf(rv) >= 0){ cfg.res = rv; got.push('resolução ' + rv.replace('x', '×')); }
      else rep.skip.push('Exportação: resolução "' + ex.resolucao + '" não está na lista (' + resOpts.join(', ') + ')'); }
    if(ex.fps != null){
      var fv = parseInt(ex.fps, 10);
      if(fv === 24 || fv === 30){ cfg.fps = String(fv); got.push(fv + ' quadros/s'); } else rep.skip.push('Exportação: fps "' + ex.fps + '" inválido (24 ou 30)'); }
    if(ex.duracao != null){
      var dv = parseFloat(ex.duracao);
      if(dv >= 6 && dv <= 60){ cfg.hold = String(Math.round(dv)); got.push(Math.round(dv) + ' s por vídeo'); } else rep.skip.push('Exportação: duração "' + ex.duracao + '" fora de 6 a 60 s'); }
    if(ex.velocidadeAnimacao != null){
      var sv = {lenta:'1.5', suave:'1.3', normal:'1', rapida:'0.65', 'rápida':'0.65'}[String(ex.velocidadeAnimacao).toLowerCase()];
      if(sv){ cfg.speed = sv; got.push('animação ' + String(ex.velocidadeAnimacao).toLowerCase()); } else rep.skip.push('Exportação: velocidadeAnimacao "' + ex.velocidadeAnimacao + '" inválida'); }
    [['loop', 'loop', 'loop contínuo'], ['soFundo', 'bgOnly', 'só fundo'], ['slideSemLetraInicial', 'blankFirst', 'slide sem letra no início'], ['escurecerFundo', 'darken', 'escurecer o fundo']].forEach(function(b){
      if(ex[b[0]] == null) return;
      var bv = boolOf(ex[b[0]]);
      if(bv === null){ rep.skip.push('Exportação: ' + b[0] + ' deve ser true ou false'); return; }
      cfg[b[1]] = bv; got.push(b[2] + ': ' + (bv ? 'sim' : 'não'));
    });
    if(ex.duracaoLoop != null){
      var lv = parseFloat(ex.duracaoLoop);
      if(lv >= 4 && lv <= 20){ cfg.loopSec = String(Math.round(lv)); got.push('loop de ' + Math.round(lv) + ' s'); } else rep.skip.push('Exportação: duracaoLoop fora de 4 a 20 s'); }
    if(ex.velocidadeFundo != null){
      var vf = {auto:'auto', devagar:'slow', medio:'mid', 'médio':'mid', rapido:'fast', 'rápido':'fast'}[String(ex.velocidadeFundo).toLowerCase()];
      if(vf){ cfg.sceneSpeed = vf; got.push('velocidade do fundo ' + String(ex.velocidadeFundo).toLowerCase()); } else rep.skip.push('Exportação: velocidadeFundo inválida (auto, devagar, medio, rapido)'); }
    if(ex.qualidadeFundo != null){
      var qf = {total:'1', media:'0.75', 'média':'0.75', economica:'0.5', 'econômica':'0.5'}[String(ex.qualidadeFundo).toLowerCase()];
      if(qf){ cfg.sceneQuality = qf; got.push('qualidade do fundo ' + String(ex.qualidadeFundo).toLowerCase()); } else rep.skip.push('Exportação: qualidadeFundo inválida (total, media, economica)'); }
    if(got.length){ song.exportCfg = cfg; rep.ok.push('Exportação: ' + got.join(' · ') + ' (já fica preenchido na aba Exportar)'); }
  }
  if(typeof o.observacoes === 'string') rep.notes = o.observacoes.slice(0, 600);
  return rep;
}
