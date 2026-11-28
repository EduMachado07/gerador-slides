/* integrations/images/openverse.js — Busca de imagem no Openverse para os slides marcados.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../../core/store.js';
import { esc } from '../../core/util.js';
import { toast } from '../../ui/dom.js';
import { renderSlidesEditor } from '../../ui/slidesEditor.js';
import { buildSuggestedQuery } from './query.js';

async function runImageSearch(query){
  query = (query || '').trim();
  var statusEl = document.getElementById('imgSearchStatus');
  var resultsEl = document.getElementById('imgSearchResults');
  if(!query){ statusEl.textContent = 'Digite algo para buscar.'; return; }
  statusEl.textContent = 'Buscando…';
  resultsEl.innerHTML = '';
  try{
    var baseUrl = 'https://api.openverse.org/v1/images/?q=' + encodeURIComponent(query) + '&page_size=12';
    var resp = await fetch(baseUrl + '&aspect_ratio=wide&category=photograph');
    if(!resp.ok) throw new Error('HTTP ' + resp.status);
    var data = await resp.json();
    var results = data.results || [];
    if(results.length === 0){
      // Fall back to a broader search without the aspect/category filters,
      // rather than reporting nothing when the strict filters were the cause.
      var resp2 = await fetch(baseUrl);
      if(resp2.ok){
        var data2 = await resp2.json();
        results = data2.results || [];
      }
    }
    if(results.length === 0){
      statusEl.textContent = 'Nenhuma imagem encontrada para "' + query + '". Tente outros termos.';
      return;
    }
    statusEl.textContent = results.length + ' resultado(s) — clique em uma imagem para aplicar.';
    renderImageResults(results);
  }catch(err){
    statusEl.textContent = 'Erro na busca (verifique sua conexão): ' + err.message;
  }
}
function renderImageResults(results){
  var resultsEl = document.getElementById('imgSearchResults');
  resultsEl.innerHTML = results.map(function(r, i){
    var thumb = r.thumbnail || r.url;
    var caption = (r.creator ? r.creator : 'desconhecido') + (r.license ? ' · ' + r.license : '');
    return '<div class="imgResultCard" data-idx="' + i + '">' +
      '<img src="' + esc(thumb) + '" loading="lazy" alt="">' +
      '<div class="imgMeta">' + esc(caption) + '</div>' +
    '</div>';
  }).join('');
  resultsEl.querySelectorAll('.imgResultCard').forEach(function(card){
    card.addEventListener('click', function(){
      var idx = parseInt(card.dataset.idx, 10);
      applyImageResult(results[idx]);
    });
  });
}
async function applyImageResult(result){
  var statusEl = document.getElementById('imgSearchStatus');
  statusEl.textContent = 'Baixando imagem escolhida…';
  try{
    var imgUrl = result.thumbnail || result.url;
    var resp = await fetch(imgUrl);
    if(!resp.ok) throw new Error('HTTP ' + resp.status);
    var blob = await resp.blob();
    var dataUrl = await new Promise(function(resolve, reject){
      var reader = new FileReader();
      reader.onload = function(){ resolve(reader.result); };
      reader.onerror = function(){ reject(reader.error); };
      reader.readAsDataURL(blob);
    });
    var bgValue = {
      type:'image', value: dataUrl,
      attribution: { creator: result.creator || '', license: result.license || '', source: result.foreign_landing_url || '' }
    };
    store.selectedSlideIndices.forEach(function(idx){
      if(store.editingSong.slides[idx]) store.editingSong.slides[idx].bg = bgValue;
    });
    var count = store.selectedSlideIndices.size;
    document.getElementById('imageSearchModal').classList.remove('show');
    renderSlidesEditor();
    toast('Imagem aplicada a ' + count + ' slide(s).');
  }catch(err){
    statusEl.textContent = 'Não foi possível usar esta imagem (' + err.message + '). Tente outra.';
  }
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupImagesOpenverse(){
document.getElementById('btnSearchImageForSelected').addEventListener('click', function(){
  if(store.selectedSlideIndices.size === 0){ toast('Selecione ao menos um slide (checkbox ao lado de "Q1", "Q2"...).'); return; }
  var indices = Array.from(store.selectedSlideIndices);
  document.getElementById('imgSearchSlideCount').textContent = indices.length;
  document.getElementById('imgSearchQuery').value = buildSuggestedQuery(indices);
  document.getElementById('imgSearchStatus').textContent = '';
  document.getElementById('imgSearchResults').innerHTML = '';
  document.getElementById('imageSearchModal').classList.add('show');
});
document.getElementById('btnCloseImageSearch').addEventListener('click', function(){
  document.getElementById('imageSearchModal').classList.remove('show');
});
document.getElementById('btnRunImageSearch').addEventListener('click', function(){
  runImageSearch(document.getElementById('imgSearchQuery').value);
});
document.getElementById('imgSearchQuery').addEventListener('keydown', function(e){
  if(e.key === 'Enter'){ e.preventDefault(); runImageSearch(e.target.value); }
});
}
