/* ui/bgControl.js — Componente de escolha do fundo.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { esc } from '../core/util.js';
import { fileToDataUrl, toast } from './dom.js';
import { SCENES } from '../core/scenes.js';
import { sceneThumb } from './sceneThumbs.js';
import { SceneGL } from '../render/sceneGL.js';
import { fundosRenderPicker } from './fundosUi.js';
import { hashStr } from '../core/layout.js';
import { hslCss, paletteForGroup } from '../render/colorflow.js';
import { TEXTURE_PRESETS, drawTexture } from '../render/background.js';

/* =========================================================================
   BACKGROUND CONTROL COMPONENT
   ========================================================================= */
export function renderBgControl(container, bg, onChange){
  bg = bg || {type:'color', value:'#0B0C10'};
  container.innerHTML = '';
  var types = [['scene','Cena animada'],['color','Cor'],['image','Imagem'],['video','Vídeo'],['pasta','Vídeos da pasta'],['texture','Textura'],['colorflow','Fluxo de cor'],['none','Nenhum (preto)']];
  var segWrap = document.createElement('div');
  segWrap.className = 'row wrap';
  types.forEach(function(t){
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'segBtn' + (bg.type === t[0] ? ' active' : '');
    b.textContent = t[1];
    b.addEventListener('click', function(){
      var newBg;
      if(t[0] === 'scene') newBg = {type:'scene', value:(bg.type==='scene'&&bg.value)?bg.value:SCENES[2].key};
      else if(t[0] === 'color') newBg = {type:'color', value:(bg.type==='color'&&bg.value)?bg.value:'#0B0C10'};
      else if(t[0] === 'none') newBg = {type:'none', value:null};
      else if(t[0] === 'texture') newBg = {type:'texture', value:(bg.type==='texture'&&bg.value)?bg.value:'paper'};
      else if(t[0] === 'colorflow') newBg = {type:'colorflow', value:(bg.type==='colorflow'&&bg.value)?bg.value:4};
      else newBg = {type:t[0], value:(bg.type===t[0])?bg.value:null};
      onChange(newBg);
    });
    segWrap.appendChild(b);
  });
  container.appendChild(segWrap);

  if(bg.type === 'scene'){
    if(!SceneGL.available()){
      var warn = document.createElement('span');
      warn.className = 'statusLine'; warn.style.margin = '0';
      warn.textContent = 'Este navegador/computador não liberou WebGL2: as cenas sairiam como degradê escuro. Use outro tipo de fundo.';
      container.appendChild(warn);
    }
    var grid = document.createElement('div');
    grid.className = 'sceneGrid';
    SCENES.forEach(function(sc){
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'sceneCard' + (bg.value === sc.key ? ' active' : '');
      card.innerHTML = '<img src="' + sceneThumb(sc.key) + '" alt=""><span>' + String(sc.num).padStart(2,'0') + ' · ' + esc(sc.label) + '</span>';
      card.addEventListener('click', function(){ onChange({type:'scene', value:sc.key}); });
      grid.appendChild(card);
    });
    container.appendChild(grid);
  } else if(bg.type === 'color'){
    var colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.value = bg.value || '#0B0C10';
    colorInput.addEventListener('input', function(){ onChange({type:'color', value:colorInput.value}); });
    container.appendChild(colorInput);
  } else if(bg.type === 'image' || bg.type === 'video'){
    var fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = bg.type === 'image' ? 'image/*' : 'video/*';
    fileInput.addEventListener('change', function(){
      var f = fileInput.files[0];
      if(!f) return;
      if(bg.type === 'video' && f.size > 20*1024*1024){
        toast('Vídeo grande (>20MB) — prefira clipes curtos e comprimidos.');
      }
      fileToDataUrl(f).then(function(dataUrl){ onChange({type:bg.type, value:dataUrl}); });
    });
    container.appendChild(fileInput);
    if(bg.value){
      var thumb;
      if(bg.type === 'image'){ thumb = document.createElement('img'); thumb.src = bg.value; }
      else { thumb = document.createElement('video'); thumb.src = bg.value; thumb.muted = true; }
      thumb.className = 'thumb';
      container.appendChild(thumb);
    }
  } else if(bg.type === 'pasta'){
    fundosRenderPicker(container, bg, onChange);
  } else if(bg.type === 'texture'){
    var texWrap = document.createElement('div');
    texWrap.className = 'row';
    TEXTURE_PRESETS.forEach(function(tp){
      var tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'segBtn' + (bg.value === tp.key ? ' active' : '');
      tb.textContent = tp.label;
      tb.addEventListener('click', function(){ onChange({type:'texture', value:tp.key}); });
      texWrap.appendChild(tb);
    });
    container.appendChild(texWrap);
    var texCanvas = document.createElement('canvas');
    texCanvas.width = 128; texCanvas.height = 72;
    texCanvas.className = 'thumb';
    texCanvas.style.width = '64px'; texCanvas.style.height = '38px';
    drawTexture(texCanvas.getContext('2d'), 128, 72, bg.value || 'paper', hashStr('preview'));
    container.appendChild(texCanvas);
  } else if(bg.type === 'colorflow'){
    var cfLabel = document.createElement('span');
    cfLabel.style.cssText = 'font-size:.8rem;color:var(--muted);';
    cfLabel.textContent = 'Mudar a cada';
    container.appendChild(cfLabel);
    var cfInput = document.createElement('input');
    cfInput.type = 'number'; cfInput.min = '1'; cfInput.max = '50';
    cfInput.value = bg.value || 4;
    cfInput.addEventListener('change', function(){
      var n = parseInt(cfInput.value,10) || 4;
      onChange({type:'colorflow', value: n});
    });
    container.appendChild(cfInput);
    var cfLabel2 = document.createElement('span');
    cfLabel2.style.cssText = 'font-size:.8rem;color:var(--muted);';
    cfLabel2.textContent = 'slide(s)';
    container.appendChild(cfLabel2);
    var cfCanvas = document.createElement('canvas');
    cfCanvas.width = 128; cfCanvas.height = 72;
    cfCanvas.className = 'thumb';
    cfCanvas.style.width = '64px'; cfCanvas.style.height = '38px';
    var cfCtx = cfCanvas.getContext('2d');
    var cfPal = paletteForGroup(0);
    var cfGrad = cfCtx.createLinearGradient(0,0,128,72);
    cfGrad.addColorStop(0, hslCss(cfPal.a));
    cfGrad.addColorStop(1, hslCss(cfPal.b));
    cfCtx.fillStyle = cfGrad; cfCtx.fillRect(0,0,128,72);
    container.appendChild(cfCanvas);
  }
}
