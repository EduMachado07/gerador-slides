/* integrations/claude/ui.js — Painel do pedido ao Claude.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../../core/store.js';
import { esc, sanitizeFileName } from '../../core/util.js';
import { toast } from '../../ui/dom.js';
import { scheduleSave } from '../../storage/library.js';
import { activeView } from '../../ui/nav.js';
import { refreshStyleSelects, renderSongBgControl } from '../../ui/songEditor.js';
import { renderSlidesEditor } from '../../ui/slidesEditor.js';
import { buildClaudeRequest, claudeRequestId, extractClaudeJson } from './request.js';
import { applyClaudeResponse } from './apply.js';

function renderClaudeReport(rep){
  var el = document.getElementById('claudeStatus');
  var h = '';
  if(rep.fatal){ h = '<b style="color:var(--danger,#ff8a8a);">Não apliquei nada.</b> ' + esc(rep.fatal); }
  else {
    h = '<b>Aplicado no editor (ainda não salvo):</b> ' + rep.ok.length + ' mudança(s).';
    if(rep.ok.length) h += '<ul style="margin:.3rem 0 .3rem 1.1rem;padding:0;">' + rep.ok.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
    if(rep.skip.length) h += '<b>Ignorado:</b><ul style="margin:.3rem 0 .3rem 1.1rem;padding:0;">' + rep.skip.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
    if(rep.notes) h += '<div><b>Observações do Claude:</b> ' + esc(rep.notes) + '</div>';
    h += '<div>Revise e toque em <b>Salvar música</b>. Se não gostou, use <b>↶ Desfazer</b>.</div>';
  }
  el.innerHTML = h;
}
function runClaudeApply(){
  var txt = document.getElementById('claudeReply').value;
  if(!txt.trim()){ toast('Cole a resposta do Claude primeiro.'); return; }
  var obj = extractClaudeJson(txt);
  if(!obj){ renderClaudeReport({fatal: 'Não achei o bloco JSON da resposta. Copie a resposta inteira do Claude (inclusive as chaves { }).', ok:[], skip:[]}); return; }
  var snap = JSON.stringify(store.editingSong);
  var rep = applyClaudeResponse(store.editingSong, obj);
  if(rep.fatal){ store.editingSong = JSON.parse(snap); renderClaudeReport(rep); return; }
  store.claudeUndoSnapshot = snap;
  document.getElementById('btnClaudeUndo').style.display = '';
  refreshStyleSelects();
  renderSongBgControl();
  renderSlidesEditor();
  renderClaudeReport(rep);
  toast('Resposta aplicada — revise e salve.');
}
function ensureSlidesForClaude(){
  if(store.editingSong.slides && store.editingSong.slides.length) return { ok: true };
  var raw = document.getElementById('rawLyrics').value;
  if(!raw.trim()) return { ok: false, msg: 'Falta a letra: busque a música ou cole a letra antes — o Claude precisa dela para decidir.' };
  document.getElementById('btnSplitLyrics').click();   /* mesma divisão em slides do botão "Dividir em slides" */
  if(!store.editingSong.slides || !store.editingSong.slides.length) return { ok: false, msg: 'Não consegui montar os slides com essa letra. Confira a letra e toque em Dividir em slides.' };
  return { ok: true, auto: store.editingSong.slides.length };
}
function currentClaudeRequest(){
  var ens = ensureSlidesForClaude();
  if(!ens.ok){
    document.getElementById('claudeStatus').innerHTML = '<b style="color:#ffb4a8;">' + esc(ens.msg) + '</b>';
    toast(ens.msg);
    return null;
  }
  store.editingSong.title = document.getElementById('songTitleInput').value.trim() || store.editingSong.title || '';
  return buildClaudeRequest(store.editingSong, document.getElementById('claudeNote').value);
}
var DEFAULT_CLAUDE_URL = 'https://claude.ai/project/01a20ab8-4595-7081-a0bb-320ce4db5430';
store.claudeWait = null;
store.claudeSeen = '';
function claudeUrlNow(){
  var u = String((store.state && store.state.claudeUrl) || '').trim();
  return /^https:\/\/(claude\.ai|claude\.com)\//i.test(u) ? u : DEFAULT_CLAUDE_URL;
}
function claudeCopyRequest(){
  var text = currentClaudeRequest();
  if(text == null) return false;
  var ta = document.getElementById('claudeRequestText');
  ta.value = text; ta.style.display = 'block';
  function fallback(){
    ta.focus(); ta.select();
    var ok = false;
    try{ ok = document.execCommand('copy'); }catch(e){}
    toast(ok ? 'Pedido copiado — cole no chat com o Claude.' : 'Selecione o texto abaixo e copie (Ctrl+C).');
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){ toast('Pedido copiado — cole no chat com o Claude.'); }, fallback);
  } else fallback();
  return true;
}
/* ao voltar pro app: se a área de transferência tem uma resposta válida do pedido que está aberto, oferece aplicar (nunca aplica sozinho) */
function claudeFoundShow(html){
  var f = document.getElementById('claudeFound');
  f.innerHTML = html; f.style.display = '';
  var box = document.getElementById('claudeBox'); if(box) box.open = true;
}
async function claudeCheckClipboard(){
  if(!store.claudeWait || !store.editingSong || activeView !== 'songEditor') return;
  if(Date.now() - store.claudeWait.at > 3 * 3600 * 1000){ store.claudeWait = null; return; }
  if(Date.now() - store.claudeWait.at < 1500) return;              /* acabou de sair do app */
  var t = '';
  try{ t = await navigator.clipboard.readText(); }
  catch(e){
    if(!store.claudeWait.manualShown){
      store.claudeWait.manualShown = true;
      claudeFoundShow('<span class="statusLine" style="margin:0;">Não consegui conferir a área de transferência sozinho (o navegador não deixou). Se já copiou a resposta do Claude, toque em <b>📋 Colar e aplicar</b>.</span>');
    }
    return;
  }
  if(!t || t === store.claudeSeen || t === document.getElementById('claudeRequestText').value) return;
  var obj = extractClaudeJson(t);
  if(!obj) return;
  store.claudeSeen = t;
  if(obj.pedidoId && obj.pedidoId !== claudeRequestId(store.editingSong)){
    claudeFoundShow('<span class="statusLine" style="margin:0;">A resposta copiada é de <b>outro pedido</b> (a música ou os slides mudaram depois que o pedido foi gerado). Gere um pedido novo e peça de novo.</span>');
    return;
  }
  claudeFoundShow('<b>✅ Achei a resposta do Claude na área de transferência.</b>' +
    '<div class="row wrap"><button class="btn btn-primary" id="btnFoundApply" type="button">Aplicar agora</button>' +
    '<button class="btn btn-ghost" id="btnFoundIgnore" type="button">Ignorar</button></div>' +
    '<span class="statusLine" style="margin:0;">Nada é salvo até você tocar em Salvar música; o ↶ Desfazer volta.</span>');
  document.getElementById('btnFoundApply').addEventListener('click', function(){
    document.getElementById('claudeReply').value = store.claudeSeen;
    document.getElementById('claudeFound').style.display = 'none';
    store.claudeWait = null;
    runClaudeApply();
  });
  document.getElementById('btnFoundIgnore').addEventListener('click', function(){ document.getElementById('claudeFound').style.display = 'none'; });
  toast('Achei a resposta do Claude — toque em Aplicar agora.');
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupClaudeUi(){
document.getElementById('btnClaudeApply').addEventListener('click', runClaudeApply);
document.getElementById('btnClaudePasteApply').addEventListener('click', async function(){
  try{
    var t = await navigator.clipboard.readText();
    if(!t || !t.trim()){ toast('A área de transferência está vazia — copie a resposta do Claude primeiro.'); return; }
    document.getElementById('claudeReply').value = t;
    runClaudeApply();
  }catch(e){
    toast('Não consegui ler a área de transferência — cole a resposta no campo e toque em Aplicar resposta.');
    document.getElementById('claudeReply').focus();
  }
});
document.getElementById('btnClaudeUndo').addEventListener('click', function(){
  if(!store.claudeUndoSnapshot) return;
  store.editingSong = JSON.parse(store.claudeUndoSnapshot);
  store.claudeUndoSnapshot = null;
  document.getElementById('btnClaudeUndo').style.display = 'none';
  refreshStyleSelects();
  renderSongBgControl();
  renderSlidesEditor();
  document.getElementById('claudeStatus').textContent = 'Desfeito: voltou ao que estava antes de aplicar a resposta.';
});
document.getElementById('claudeReplyFile').addEventListener('change', function(e){
  var f = e.target.files && e.target.files[0];
  if(!f) return;
  var fr = new FileReader();
  fr.onload = function(){ document.getElementById('claudeReply').value = String(fr.result || ''); runClaudeApply(); e.target.value = ''; };
  fr.readAsText(f);
});
document.getElementById('claudeUrlInput').addEventListener('change', function(e){
  var u = e.target.value.trim();
  if(u && !/^https:\/\/(claude\.ai|claude\.com)\//i.test(u)){ toast('O endereço precisa começar com https://claude.ai/'); e.target.value = String(store.state.claudeUrl || ''); return; }
  store.state.claudeUrl = u;      /* vazio = volta ao padrão */
  scheduleSave();
  toast(u ? 'Endereço do Claude guardado.' : 'Voltou ao endereço padrão.');
});
document.getElementById('btnClaudeCopy').addEventListener('click', claudeCopyRequest);
document.getElementById('btnClaudeOpen').addEventListener('click', function(){
  if(!claudeCopyRequest()) return;
  store.claudeWait = { at: Date.now(), id: claudeRequestId(store.editingSong), manualShown: false };
  store.claudeSeen = '';
  document.getElementById('claudeFound').style.display = 'none';
  document.getElementById('claudeStatus').innerHTML = 'Pedido copiado e Claude aberto em outra aba. Cole lá (Ctrl+V), responda às perguntas dele, <b>copie a resposta dele</b> e volte aqui: eu confiro sozinho se veio a resposta certa.';
  try{ window.open(claudeUrlNow(), '_blank', 'noopener'); }catch(e){}
});
window.addEventListener('focus', function(){ claudeCheckClipboard(); });
document.addEventListener('visibilitychange', function(){ if(!document.hidden) setTimeout(function(){ if(document.hasFocus()) claudeCheckClipboard(); }, 400); });
document.getElementById('btnClaudeDownload').addEventListener('click', function(){
  var text = currentClaudeRequest();
  if(text == null) return;
  var blob = new Blob([text], {type:'text/plain;charset=utf-8'});
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = sanitizeFileName('pedido-claude ' + (store.editingSong.title || 'musica')) + '.txt';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 2000);
  toast('Pedido baixado — anexe no chat com o Claude.');
});
}
