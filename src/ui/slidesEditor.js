/* ui/slidesEditor.js — Editor dos slides da música.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { esc, uid } from '../core/util.js';
import { toast } from './dom.js';
import { renderBgControl } from './bgControl.js';
import { removeSelectionIndex, slideAnimOptionsHtml, slideFxOptionsHtml, slideRevealOptionsHtml, swapSelection } from './songEditor.js';
import { prevAfterRender, prevBoxHtml, prevDraw, prevOpen, prevToggle } from './preview.js';
import { autoSizesForSlide } from './autoBuild.js';
import { splitLineAtPause } from '../core/lyrics.js';
import { undoCheckpoint } from './undo.js';
import { overlayWordsFromLines, slideIsEnergy } from '../core/straightLayout.js';

export function renderSlidesEditor(){
  undoCheckpoint();     /* v46: registra o passo anterior pro ↶ Desfazer */
  document.getElementById('slideCount').textContent = store.editingSong.slides.length;
  document.getElementById('selectedSlideCount').textContent = store.selectedSlideIndices.size;
  var wrap = document.getElementById('slidesEditorList');
  if(store.editingSong.slides.length === 0){
    wrap.innerHTML = '<div class="emptyState">Nenhum slide ainda. Cole a letra acima e clique em "Dividir em slides", ou adicione manualmente.</div>';
    return;
  }
  wrap.innerHTML = store.editingSong.slides.map(function(sl, i){
    var linesHtml = sl.semLetra ? '<div class="statusLine" style="margin:.2rem 0;">Slide sem letra — mantém o fundo (e a velocidade) do slide anterior, então a troca de fundo só vem junto com a próxima letra.</div>' : sl.lines.map(function(line, li){
      return '' +
        '<div class="lineRow" data-line-idx="'+li+'">' +
          '<input type="text" class="line-text" value="'+esc(line.text)+'" placeholder="Texto da linha">' +
          '<button class="btn styleToggle'+(line.style==='script'?' script-active':'')+'" data-line-idx="'+li+'">'+(line.style==='script'?'Script':'Negrito')+'</button>' +
          (line.sz && Object.keys(line.sz).length ? '<button class="btn line-sz" data-line-idx="'+li+'" title="Esta linha tem tamanhos por palavra (definidos pelo Claude). Toque para limpar e deixar tudo do mesmo tamanho.">⇕</button>' : '') +
          (sl.lines.length > 1 ? '<button class="btn line-vl' + (line.vl ? ' on' : '') + '" data-line-idx="'+li+'" title="Tamanho deste verso inteiro, comparado ao outro: toque pra passar de A (igual) a A+, A++ e A+++ (depois volta a A)">' + ['A', 'A+', 'A++', 'A+++'][line.vl | 0] + '</button>' : '') +
          (li > 0 ? '<button class="btn line-split" data-line-idx="'+li+'" title="Começar um novo slide a partir desta linha">✂</button>' : '') +
          '<button class="btn btn-danger line-del" data-line-idx="'+li+'">✕</button>' +
        '</div>';
    }).join('');
    return '' +
      '<div class="slideRow" data-idx="' + i + '">' +
        '<div class="slideHead">' +
          '<input type="checkbox" class="slideSelectChk" data-idx="'+i+'" '+(store.selectedSlideIndices.has(i)?'checked':'')+'>' +
          '<span class="cueNum">Q' + (i+1) + (sl.semLetra ? ' · sem letra' : '') + (!sl.semLetra && slideIsEnergy(sl) ? ' · ⚡ energia' : '') + '</span>' +
          '<div class="spacer"></div>' +
          '<div class="rowActions">' +
            '<button class="btn sl-prev' + (prevOpen.has(sl.id) ? ' on' : '') + '" title="Prévia: mostra o slide como vai sair. Mude, teste, desfaça e veja de novo.">👁</button>' +
            '<button class="btn sl-up" title="Mover para cima">↑</button>' +
            '<button class="btn sl-down" title="Mover para baixo">↓</button>' +
            (i < store.editingSong.slides.length - 1 && !sl.semLetra && !store.editingSong.slides[i+1].semLetra ? '<button class="btn sl-join" title="Juntar este slide com o próximo">⤓</button>' : '') +
            (sl.lines.length > 1 && !sl.semLetra ? '<button class="btn sl-merge" title="Juntar as linhas deste slide em uma só">🔗</button>' : '') +
            '<button class="btn sl-addblank" title="Inserir um slide sem letra depois deste (fica no fundo deste slide)">＋ sem letra</button>' +
            '<button class="btn sl-toggle-ov" title="Personalizar fundo deste slide">⚙</button>' +
            '<button class="btn btn-danger sl-del" title="Excluir slide">✕</button>' +
          '</div>' +
        '</div>' +
        (prevOpen.has(sl.id) ? prevBoxHtml() : '') +
        '<div class="linesEditor">' + linesHtml +
          '<button class="btn lineAddBtn line-add"' + (sl.semLetra ? ' style="display:none;"' : '') + '>+ linha</button>' +
        '</div>' +
        '<div class="overrideBox" style="display:none;">' +
          '<div class="row wrap">' +
            '<div class="field"><span style="font-size:.75rem;color:var(--muted);">Fundo próprio deste slide</span><div class="ov-bg"></div></div>' +
          '</div>' +
          '<div class="row wrap">' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Velocidade do fundo neste slide</span>' +
              '<select class="ov-vel">' +
                '<option value="">Igual à música</option>' +
                '<option value="slow">Devagar (1 volta)</option>' +
                '<option value="mid">Médio (2 voltas)</option>' +
                '<option value="fast">Rápido (3 voltas)</option>' +
              '</select></label>' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Tamanho do texto neste slide</span>' +
              '<select class="ov-scale">' +
                '<option value="">Normal (100%)</option>' +
                '<option value="0.7">70% (texto longo)</option>' +
                '<option value="0.85">85%</option>' +
                '<option value="1.15">115%</option>' +
                '<option value="1.3">130%</option>' +
                '<option value="1.5">150% (texto curto)</option>' +
                '<option value="1.75">175%</option>' +
              '</select></label>' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Estilo da letra neste slide</span>' +
              '<select class="ov-mood">' +
                '<option value="">Automático (refrão = Energia)</option>' +
                '<option value="calmo">Calmo (reto)</option>' +
                '<option value="energia">Energia (inclinado e entrada rápida)</option>' +
              '</select></label>' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Posição do texto neste slide (automática: sobe sozinho em fundo de fogo)</span>' +
              '<select class="ov-shift">' +
                '<option value="">Automática</option>' +
                '<option value="0">Centralizado</option>' +
                '<option value="0.06">Acima (fundo com chama/luz embaixo)</option>' +
                '<option value="0.09">Bem acima</option>' +
                '<option value="-0.04">Um pouco abaixo</option>' +
              '</select></label>' +
          '</div>' +
          '<div class="row wrap">' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Animação neste slide</span><select class="ov-anim">' + slideAnimOptionsHtml() + '</select></label>' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Efeito da letra neste slide</span><select class="ov-fx">' + slideFxOptionsHtml() + '</select></label>' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Como aparece neste slide</span><select class="ov-reveal">' + slideRevealOptionsHtml() + '</select></label>' +
          '</div>' +
          '<div class="row wrap">' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Palavra gigante com o resto por cima (efeito, 1 verso só)</span>' +
              '<select class="ov-sobrepor">' +
                '<option value="">Desligado</option>' +
                '<option value="ultima">Ligado — gigante: a última palavra</option>' +
                '<option value="primeira">Ligado — gigante: a primeira palavra</option>' +
                '<option value="longa">Ligado — gigante: a palavra mais longa</option>' +
              '</select></label>' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Ordem de entrada (uma palavra de cada vez)</span>' +
              '<select class="ov-sobrepor-ordem">' +
                '<option value="gigante-primeiro">Gigante primeiro, depois o resto</option>' +
                '<option value="gigante-por-ultimo">O resto primeiro, gigante por último</option>' +
              '</select></label>' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Onde fica o resto sobre a gigante</span>' +
              '<select class="ov-sobrepor-pos">' +
                '<option value="acima">Sobre a borda de cima</option>' +
                '<option value="meio">No meio</option>' +
                '<option value="abaixo">Sobre a borda de baixo</option>' +
              '</select></label>' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Quanto a gigante aparece (transparência)</span>' +
              '<select class="ov-sobrepor-base">' +
                '<option value="0.35">Suave (35%)</option>' +
                '<option value="0.5">Média (50%)</option>' +
                '<option value="0.7">Forte (70%)</option>' +
              '</select></label>' +
            '<label class="field"><span style="font-size:.75rem;color:var(--muted);">Desenho da palavra gigante</span>' +
              '<select class="ov-sobrepor-estilo">' +
                '<option value="cheio">Cheia (translúcida)</option>' +
                '<option value="vazado">Só o contorno</option>' +
              '</select></label>' +
          '</div>' +
          '<div class="row wrap">' +
            '<button class="btn ov-autosz" type="button" title="O app sugere palavras maiores (palavra-chave) e menores (conectivos) nas linhas deste slide">🔠 Palpite de tamanhos das palavras</button>' +
            '<button class="btn ov-clearsz" type="button" title="Tira os tamanhos por palavra de todas as linhas deste slide">Limpar tamanhos</button>' +
            '<span class="statusLine ov-sobrepor-hint" style="margin:0;"></span>' +
          '</div>' +
        '</div>' +
      '</div>';
  }).join('');

  wrap.querySelectorAll('.slideRow').forEach(function(row){
    var idx = parseInt(row.dataset.idx, 10);
    var sl = store.editingSong.slides[idx];

    row.querySelectorAll('.line-text').forEach(function(inp){
      inp.addEventListener('input', function(){
        var li = parseInt(inp.closest('.lineRow').dataset.lineIdx, 10);
        sl.lines[li].text = inp.value;
      });
      inp.addEventListener('keydown', function(e){
        if(e.key !== 'Enter') return;
        e.preventDefault();
        var li = parseInt(inp.closest('.lineRow').dataset.lineIdx, 10);
        var cursorPos = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
        var fullText = inp.value;
        var before = fullText.slice(0, cursorPos).trim();
        var after = fullText.slice(cursorPos).trim();
        var currentStyle = sl.lines[li].style;
        undoCheckpoint();     /* v46: o que foi digitado até aqui vira um passo; a divisão da linha, outro */
        sl.lines[li].text = before;
        var newLine = {text: after, style: currentStyle};
        if(sl.lines[li].sz) newLine.sz = Object.assign({}, sl.lines[li].sz);
        if(sl.lines[li].vl) newLine.vl = sl.lines[li].vl;
        sl.lines.splice(li+1, 0, newLine);
        renderSlidesEditor();
        requestAnimationFrame(function(){
          var newRow = document.querySelectorAll('.slideRow')[idx];
          if(!newRow) return;
          var newInputs = newRow.querySelectorAll('.line-text');
          var target = newInputs[li+1];
          if(target){ target.focus(); target.setSelectionRange(0,0); }
        });
      });
      inp.addEventListener('blur', function(){
        var li = parseInt(inp.closest('.lineRow').dataset.lineIdx, 10);
        var line = sl.lines[li];
        if(line && line.text && line.text.indexOf('*') > -1){
          var expanded = splitLineAtPause(line.text);
          if(line.sz) expanded.forEach(function(p){ p.sz = Object.assign({}, line.sz); });
          if(line.vl) expanded.forEach(function(p){ p.vl = line.vl; });
          if(expanded.length > 1 || expanded[0].text !== line.text || expanded[0].style !== line.style){
            sl.lines.splice.apply(sl.lines, [li, 1].concat(expanded));
            renderSlidesEditor();
          }
        }
      });
    });
    row.querySelectorAll('.styleToggle').forEach(function(btn){
      btn.addEventListener('click', function(){
        var li = parseInt(btn.dataset.lineIdx, 10);
        sl.lines[li].style = sl.lines[li].style === 'script' ? 'bold' : 'script';
        renderSlidesEditor();
      });
    });
    row.querySelectorAll('.line-sz').forEach(function(btn){
      btn.addEventListener('click', function(){
        var li = parseInt(btn.dataset.lineIdx, 10);
        delete sl.lines[li].sz;
        renderSlidesEditor();
        toast('Tamanhos por palavra desta linha limpos.');
      });
    });
    row.querySelectorAll('.line-vl').forEach(function(btn){
      btn.addEventListener('click', function(){
        var li = parseInt(btn.dataset.lineIdx, 10), nv = ((sl.lines[li].vl | 0) + 1) % 4;
        if(nv) sl.lines[li].vl = nv; else delete sl.lines[li].vl;
        renderSlidesEditor();
      });
    });
    row.querySelectorAll('.line-del').forEach(function(btn){
      btn.addEventListener('click', function(){
        var li = parseInt(btn.dataset.lineIdx, 10);
        sl.lines.splice(li, 1);
        renderSlidesEditor();
      });
    });
    row.querySelectorAll('.line-split').forEach(function(btn){
      btn.addEventListener('click', function(){
        var li = parseInt(btn.dataset.lineIdx, 10);
        var tail = sl.lines.splice(li);
        /* v46: o slide novo herda TUDO do original (estilo Energia/Calmo, tamanho, posição, velocidade, fundo,
           animação, entrada das linhas) — só o id e as linhas mudam. Antes só levava fundo e animação. */
        var novo = JSON.parse(JSON.stringify(sl));
        novo.id = uid(); novo.lines = tail;
        store.editingSong.slides.splice(idx + 1, 0, novo);
        store.selectedSlideIndices = new Set();
        renderSlidesEditor();
      });
    });
    var joinBtn = row.querySelector('.sl-join');
    if(joinBtn){
      joinBtn.addEventListener('click', function(){
        var nxt = store.editingSong.slides[idx + 1];
        if(!nxt) return;
        sl.lines = sl.lines.concat(nxt.lines);
        store.editingSong.slides.splice(idx + 1, 1);
        store.selectedSlideIndices = new Set();
        renderSlidesEditor();
      });
    }
    row.querySelector('.line-add').addEventListener('click', function(){
      sl.lines.push({text:'', style: sl.lines.length % 2 === 0 ? 'bold' : 'script'});
      renderSlidesEditor();
    });

    row.querySelector('.slideSelectChk').addEventListener('change', function(e){
      if(e.target.checked) store.selectedSlideIndices.add(idx); else store.selectedSlideIndices.delete(idx);
      document.getElementById('selectedSlideCount').textContent = store.selectedSlideIndices.size;
    });

    row.querySelector('.sl-up').addEventListener('click', function(){
      if(idx === 0) return;
      var tmp = store.editingSong.slides[idx-1];
      store.editingSong.slides[idx-1] = store.editingSong.slides[idx];
      store.editingSong.slides[idx] = tmp;
      swapSelection(idx-1, idx);
      renderSlidesEditor();
    });
    row.querySelector('.sl-down').addEventListener('click', function(){
      if(idx === store.editingSong.slides.length-1) return;
      var tmp = store.editingSong.slides[idx+1];
      store.editingSong.slides[idx+1] = store.editingSong.slides[idx];
      store.editingSong.slides[idx] = tmp;
      swapSelection(idx, idx+1);
      renderSlidesEditor();
    });
    row.querySelector('.sl-del').addEventListener('click', function(){
      store.editingSong.slides.splice(idx,1);
      removeSelectionIndex(idx);
      renderSlidesEditor();
    });
    var mergeBtn = row.querySelector('.sl-merge');
    if(mergeBtn){
      mergeBtn.addEventListener('click', function(){
        var combined = sl.lines.map(function(l){ return l.text; }).filter(Boolean).join(' ');
        var mergedSz = {}; sl.lines.forEach(function(l){ if(l.sz) Object.assign(mergedSz, l.sz); });
        sl.lines = [{text: combined, style:'bold'}];
        if(Object.keys(mergedSz).length) sl.lines[0].sz = mergedSz;
        renderSlidesEditor();
      });
    }
    var ovBox = row.querySelector('.overrideBox');
    row.querySelector('.sl-toggle-ov').addEventListener('click', function(){
      ovBox.style.display = ovBox.style.display === 'none' ? 'block' : 'none';
    });
    var ovBgEl = row.querySelector('.ov-bg');
    function paintOvBg(){
      renderBgControl(ovBgEl, sl.bg || {type:'none', value:null}, function(newBg){
        sl.bg = (newBg.type === 'none') ? null : newBg;
        paintOvBg();
      });
    }
    paintOvBg();
    var ovVel = row.querySelector('.ov-vel');
    ovVel.value = sl.vel || '';
    ovVel.addEventListener('change', function(){ sl.vel = ovVel.value || null; });
    var ovScale = row.querySelector('.ov-scale');
    var curScale = sl.txtScale ? String(sl.txtScale) : '';
    if(curScale && !Array.prototype.some.call(ovScale.options, function(o){ return o.value === curScale; })){
      var extra = document.createElement('option'); extra.value = curScale; extra.textContent = Math.round(sl.txtScale * 100) + '% (definido pelo Claude)'; ovScale.appendChild(extra);
    }
    ovScale.value = curScale;
    ovScale.addEventListener('change', function(){ sl.txtScale = ovScale.value ? parseFloat(ovScale.value) : null; });
    var ovMood = row.querySelector('.ov-mood');
    ovMood.value = sl.mood || '';
    ovMood.addEventListener('change', function(){ sl.mood = ovMood.value || null; });
    var ovShift = row.querySelector('.ov-shift');
    var curShift = (typeof sl.txtShift === 'number') ? String(sl.txtShift) : '';
    if(curShift !== '' && !Array.prototype.some.call(ovShift.options, function(o){ return o.value === curShift; })){
      var extraS = document.createElement('option'); extraS.value = curShift; extraS.textContent = 'Subir ' + Math.round(sl.txtShift * 100) + '% (definido pelo Claude)'; ovShift.appendChild(extraS);
    }
    ovShift.value = curShift;
    ovShift.addEventListener('change', function(){ sl.txtShift = ovShift.value === '' ? null : parseFloat(ovShift.value); });
    /* v48: animação, efeito e "como aparece" deste slide (vazio = igual à música) */
    var ovAnim = row.querySelector('.ov-anim'), ovFx = row.querySelector('.ov-fx'), ovRev = row.querySelector('.ov-reveal');
    ovAnim.value = sl.anim || ''; ovFx.value = sl.fx || ''; ovRev.value = sl.reveal || '';
    ovAnim.addEventListener('change', function(){ sl.anim = ovAnim.value || null; });
    ovFx.addEventListener('change', function(){ sl.fx = ovFx.value || null; });
    ovRev.addEventListener('change', function(){ sl.reveal = ovRev.value || null; });
    /* v48: palavra gigante + tamanhos por palavra deste slide */
    var ovSob = row.querySelector('.ov-sobrepor'), ovSobOrd = row.querySelector('.ov-sobrepor-ordem'), ovSobPos = row.querySelector('.ov-sobrepor-pos'),
        ovSobBase = row.querySelector('.ov-sobrepor-base'), ovSobEstilo = row.querySelector('.ov-sobrepor-estilo'), ovSobHint = row.querySelector('.ov-sobrepor-hint');
    var sob = sl.sobrepor || null;
    if(sob && typeof sob.palavra === 'number'){ var xo = document.createElement('option'); xo.value = String(sob.palavra); xo.textContent = 'Ligado — gigante: palavra ' + sob.palavra + ' (definida pelo Claude)'; ovSob.appendChild(xo); }
    ovSob.value = sob ? String(sob.palavra || 'ultima') : '';
    ovSobOrd.value = (sob && sob.ordem) || 'gigante-primeiro';
    ovSobPos.value = (sob && sob.posicao) || 'meio';
    ovSobEstilo.value = (sob && sob.estilo === 'vazado') ? 'vazado' : 'cheio';
    var bsel = sob && typeof sob.base === 'number' ? String(sob.base) : '0.35';
    if(!Array.prototype.some.call(ovSobBase.options, function(o){ return o.value === bsel; })){ var xb = document.createElement('option'); xb.value = bsel; xb.textContent = Math.round(parseFloat(bsel) * 100) + '% (definido pelo Claude)'; ovSobBase.appendChild(xb); }
    ovSobBase.value = bsel;
    function sobHint(){
      var okSob = !!overlayWordsFromLines(sl.lines);
      ovSobHint.textContent = (ovSob.value && !okSob) ? 'Este efeito precisa de 1 verso só, com 2 palavras ou mais e sem asteriscos (use 🔗 pra juntar as linhas). Enquanto isso, o slide sai normal.' : '';
    }
    function sobSave(){
      if(!ovSob.value){ delete sl.sobrepor; }
      else sl.sobrepor = { palavra: /^\d+$/.test(ovSob.value) ? parseInt(ovSob.value, 10) : ovSob.value, ordem: ovSobOrd.value, posicao: ovSobPos.value, base: parseFloat(ovSobBase.value) };
      if(sl.sobrepor && ovSobEstilo.value === 'vazado') sl.sobrepor.estilo = 'vazado';
      sobHint();
    }
    [ovSob, ovSobOrd, ovSobPos, ovSobBase, ovSobEstilo].forEach(function(el){ el.addEventListener('change', sobSave); });
    sobHint();
    row.querySelector('.ov-autosz').addEventListener('click', function(){
      var nz = autoSizesForSlide(sl);
      renderSlidesEditor();
      toast(nz ? 'Palpite aplicado em ' + nz + ' linha(s). O ⇕ da linha limpa; ↶ Desfazer volta.' : 'Nada a sugerir aqui (linhas com menos de 3 palavras, em script, ou que já têm tamanhos).');
    });
    row.querySelector('.ov-clearsz').addEventListener('click', function(){
      var had = 0; sl.lines.forEach(function(l){ if(l.sz){ delete l.sz; had++; } });
      renderSlidesEditor();
      toast(had ? 'Tamanhos por palavra limpos.' : 'Este slide não tem tamanhos por palavra.');
    });
    if(sl.bg || sl.vel || sl.txtScale || sl.mood || typeof sl.txtShift === 'number' || sl.sobrepor || sl.anim || sl.fx || sl.reveal) ovBox.style.display = 'block';
    row.querySelector('.sl-addblank').addEventListener('click', function(){
      store.editingSong.slides.splice(idx + 1, 0, { id: uid(), lines: [], semLetra: true, bg: null, vel: null });
      store.selectedSlideIndices = new Set();
      renderSlidesEditor();
    });
    row.querySelector('.sl-prev').addEventListener('click', function(){ prevToggle(row, idx); });
    var ppl = row.querySelector('.prev-play');
    if(ppl) ppl.addEventListener('click', function(){ prevDraw(row, idx, true); });
  });
  prevAfterRender();
}
