/* render/sceneGL.js — Cenas animadas em WebGL2 (shaders em loop fechado).
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { pickRandom } from '../core/util.js';
import { SCENES } from '../core/scenes.js';
import { BLUE_DEFAULTS } from '../core/style.js';
import { makeCanvas } from './canvas.js';

/* Shaders das cenas (antes, blocos <script type="text/x-glsl"> no index.html): nome do arquivo -> código. */
var SHADERS = {};
var shaderFiles = import.meta.glob('./shaders/*.glsl', { query: '?raw', import: 'default', eager: true });
Object.keys(shaderFiles).forEach(function(f){ SHADERS[f.replace(/^.*\/|\.glsl$/g, '')] = shaderFiles[f]; });

export var SceneGL = (function(){
  var canvas = null, gl = null, progs = {}, bad = {}, curKey = null, ready = false, failed = false, lost = false;
  /* v42 — PC fraco travava o navegador: um desenho único e enorme demora tanto que o sistema desiste da placa de vídeo.
     Agora o app mede o custo da cena num quadro minúsculo e, se o quadro cheio for demorar, desenha em FAIXAS curtas,
     esperando cada uma terminar. O resultado é idêntico pixel a pixel; só muda o jeito de pedir o trabalho à placa. */
  var perPx = {}, forcedTiles = 0, px4 = new Uint8Array(4), TILE_MS = 90;
  function probe(key, P){
    var pw = 256, ph = 160;
    canvas.width = pw; canvas.height = ph;
    gl.viewport(0, 0, pw, ph);
    gl.useProgram(P.pr); curKey = key;
    gl.uniform2f(P.uRes, pw, ph); gl.uniform1f(P.uSeed, 1);
    gl.uniform1f(P.uT, 0.1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4);
    var t0 = performance.now();
    gl.uniform1f(P.uT, 0.3); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4);
    perPx[key] = Math.max(0.0000001, (performance.now() - t0) / (pw * ph));
  }
  function tilesFor(key, rw, rh){
    if(forcedTiles) return forcedTiles;
    return Math.max(1, Math.min(48, Math.ceil((perPx[key] || 0) * rw * rh / TILE_MS)));
  }
  var VS = '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }';
  function setup(){
    gl = canvas.getContext('webgl2', {preserveDrawingBuffer:true, antialias:false, alpha:false, powerPreference:'high-performance'});
    if(!gl) return false;
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    progs = {}; curKey = null;
    return true;
  }
  function init(){
    if(ready && !lost) return true;
    if(failed) return false;
    try{
      canvas = makeCanvas(64, 64);      /* Etapa 3: OffscreenCanvas no worker */
      canvas.addEventListener('webglcontextlost', function(e){ e.preventDefault(); lost = true; ready = false; });
      canvas.addEventListener('webglcontextrestored', function(){ lost = false; ready = setup(); });
      ready = setup();
      if(!ready) failed = true;
    }catch(e){ failed = true; ready = false; }
    return ready;
  }
  function program(key){
    if(progs[key]) return progs[key];
    if(bad[key]) return null;
    var libSrc = SHADERS.lib, scSrc = SHADERS[key];
    if(libSrc == null || scSrc == null){ bad[key] = true; return null; }
    var src = (libSrc + '\n' + scSrc).trim();
    try{
      var sh = function(type, code){
        var o = gl.createShader(type);
        gl.shaderSource(o, code); gl.compileShader(o);
        if(!gl.getShaderParameter(o, gl.COMPILE_STATUS)){ var m = gl.getShaderInfoLog(o); gl.deleteShader(o); throw new Error(m); }
        return o;
      };
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, src));
      gl.bindAttribLocation(pr, 0, 'p');
      gl.linkProgram(pr);
      if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      progs[key] = { pr:pr, uT:gl.getUniformLocation(pr,'uT'), uRes:gl.getUniformLocation(pr,'uRes'), uSeed:gl.getUniformLocation(pr,'uSeed') };
      return progs[key];
    }catch(e){ console.warn('Cena inválida:', key, e); bad[key] = true; return null; }
  }
  function render(key, t, w, h, scale){
    if(!init()) return null;
    var P = program(key);
    if(!P) return null;
    scale = scale || 1;
    if(perPx[key] == null) probe(key, P);
    var rw = Math.max(64, Math.round(w*scale)), rh = Math.max(64, Math.round(h*scale));
    if(canvas.width !== rw || canvas.height !== rh){ canvas.width = rw; canvas.height = rh; }
    gl.viewport(0, 0, rw, rh);
    if(curKey !== key){ gl.useProgram(P.pr); curKey = key; }
    gl.uniform2f(P.uRes, rw, rh);
    gl.uniform1f(P.uSeed, 1);
    gl.uniform1f(P.uT, t);
    var nt = tilesFor(key, rw, rh);
    if(nt <= 1){ gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else {
      var bh = Math.ceil(rh / nt);
      gl.enable(gl.SCISSOR_TEST);
      for(var ty = 0; ty < rh; ty += bh){
        gl.scissor(0, ty, rw, Math.min(bh, rh - ty));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.readPixels(0, ty, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4);   // espera esta faixa terminar antes de pedir a próxima
      }
      gl.disable(gl.SCISSOR_TEST);
    }
    return canvas;
  }
  // tempo médio (ms) por quadro; -1 se a cena não puder ser desenhada
  function bench(key, w, h, scale){
    if(!render(key, 0.1, w, h, scale)) return -1;
    var px = new Uint8Array(4), n = 4;
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
    var t0 = performance.now();
    for(var i=0;i<n;i++){
      render(key, 0.2 + i*0.1, w, h, scale);
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
    }
    return (performance.now() - t0) / n;
  }
  return { init:init, render:render, bench:bench, available:function(){ return init(); }, forceTiles:function(n){ forcedTiles = n|0; }, tilesFor:tilesFor, tilesInfo:function(key, w, h, sc){ return {perPx:perPx[key], tiles:tilesFor(key, Math.round(w*(sc||1)), Math.round(h*(sc||1)))}; } };
})();
function randomSceneBg(){
  if(SceneGL.available()) return {type:'scene', value: pickRandom(SCENES).key};
  return {type:'color', value:'#0B0C10'};
}
export function neutralBg(){
  if(SceneGL.available()) return {type:'scene', value: pickRandom(BLUE_DEFAULTS)};
  return {type:'colorflow', value:4};
}
