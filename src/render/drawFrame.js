/* render/drawFrame.js — Desenho de 1 quadro do slide.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { boldFontDef, scriptFontDef } from '../core/fonts.js';
import { logoRect } from '../core/churchTemplate.js';
import { drawGhostWord } from './ghost.js';
import { OV_DUR_MS } from '../core/straightLayout.js';
import { BLOCK_DUR, LETRAS_FADE_MS, LETRAS_MS, REVEAL_WORD_MS, revealMode } from '../core/timing.js';
import { drawColorFlowBackground } from './colorflow.js';
import { drawCover, drawSceneBg, fontStringFor } from './background.js';
import { fxText } from './textFx.js';

export function drawFrame(ctx, w, h, item, layout, elapsedMs, videoEl, imgEl, staggerMs, textureCanvas, totalMs, speedMult, logoImg){
  speedMult = speedMult || 1;
  var bg = item.bg;
  var cyc = item.loopMs || (item.cycleBg ? totalMs : 0);
  var boldDef = boldFontDef(item.boldFont);
  var scriptDef = scriptFontDef(item.scriptFont);
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle = '#000'; ctx.fillRect(0,0,w,h);
  if(bg && bg.type==='color'){ ctx.fillStyle = bg.value || '#000'; ctx.fillRect(0,0,w,h); }
  else if(bg && bg.type==='texture' && textureCanvas){ ctx.drawImage(textureCanvas, 0, 0); }
  else if(bg && bg.type==='colorflow'){
    drawColorFlowBackground(ctx, w, h, item.colorFlowGroupIndex||0, !!item.colorFlowIsFirstOfGroup, elapsedMs, totalMs, textureCanvas, cyc);
  }
  else if(bg && bg.type==='image' && imgEl){ drawCover(ctx, imgEl, w, h); }
  else if(bg && bg.type==='video' && videoEl){ drawCover(ctx, videoEl, w, h); }
  else if(bg && bg.type==='pasta' && videoEl){ drawCover(ctx, videoEl, w, h); }      /* v49: vídeo da pasta (videoEl pode ser o canvas da dissolução do loop) */
  else if(bg && bg.type==='scene'){ drawSceneBg(ctx, w, h, bg.value, elapsedMs, totalMs, item); }

  if(cyc && !(bg && (bg.type==='colorflow' || bg.type==='scene'))){
    var lp = elapsedMs/cyc*Math.PI*2;
    var lx = w*(0.5+0.28*Math.sin(lp)), ly = h*(0.45+0.18*Math.cos(lp));
    var lg = ctx.createRadialGradient(lx,ly,0,lx,ly,h*0.75);
    lg.addColorStop(0,'rgba(255,200,150,0.16)'); lg.addColorStop(1,'rgba(255,200,150,0)');
    ctx.fillStyle = lg; ctx.fillRect(0,0,w,h);
  }
  if(item.darken){
    var grad = ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'rgba(0,0,0,0.3)');
    grad.addColorStop(0.5,'rgba(0,0,0,0.4)');
    grad.addColorStop(1,'rgba(0,0,0,0.7)');
    ctx.fillStyle = grad; ctx.fillRect(0,0,w,h);
  }

  if(item.ghostWord) drawGhostWord(ctx, w, h, item, elapsedMs, totalMs);
  ctx.save();
  ctx.translate(w/2, h/2);
  ctx.rotate(layout.rotationDeg * Math.PI/180);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = item.textColor || '#fff';
  ctx.shadowColor = item.lightBg ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = Math.round(h*0.01);

  var LP = item.loopMs ? (elapsedMs/item.loopMs*Math.PI*2) : 0;
  (item.noText ? [] : layout.lines).forEach(function(lp, i){
    var lineElapsed = elapsedMs - (Array.isArray(staggerMs) ? (staggerMs[i] || 0) : i*staggerMs);   /* v45: staggerMs pode ser a lista de começos de cada linha */
    if(item.loopMs){
      var xL = lp.xOffsetFrac * w, yL = layout.yPositions[i];
      var fdL = lp.style==='script' ? scriptDef : boldDef;
      var wsL = lp.words || [{text:lp.text, fontSize:lp.fontSize, xOffset:0, yJitter:0, rotation:0}];
      wsL.forEach(function(word, wi){
        var ph = LP + i*1.7 + wi*0.9;
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.shadowBlur = Math.round(h*0.01*(1.4+Math.sin(ph)));
        ctx.translate(xL + word.xOffset + Math.cos(ph*1)*w*0.004, yL + word.yJitter + Math.sin(ph)*h*0.008);
        ctx.rotate((word.rotation + Math.sin(ph)*0.7) * Math.PI/180);
        var sc = 1 + 0.02*Math.sin(ph + 1.1);
        ctx.scale(sc, sc);
        ctx.font = fontStringFor(fdL, word.fontSize);
        fxText(ctx, word.text, 0, 0, word.fontSize, item, h);
        ctx.restore();
      });
      return;
    }
    if(lineElapsed < 0) return;
    var x = lp.xOffsetFrac * w;
    var y = layout.yPositions[i];
    var fontDef = lp.style==='script' ? scriptDef : boldDef;
    var words = lp.words || [{text:lp.text, fontSize:lp.fontSize, xOffset:0, yJitter:0, rotation:0}];

    if(lp.ov){                                     /* v48: palavra gigante (translúcida, atrás) / palavras da frente (contorno escuro, legíveis) */
      var tOv = Math.max(0, Math.min(1, lineElapsed / (OV_DUR_MS * speedMult)));
      var eOv = 1 - Math.pow(1 - tOv, 3), isBig = lp.ov.kind === 'gigante', w0 = words[0];
      ctx.save();
      ctx.font = fontStringFor(fontDef, w0.fontSize);
      var mtO = ctx.measureText('H'), vOff = ((mtO.actualBoundingBoxAscent || 0) - (mtO.actualBoundingBoxDescent || 0)) / 2;     /* centra as LETRAS (não a caixa da fonte) no ponto pedido */
      var scOv = isBig ? (1.1 - 0.1 * eOv) : (0.88 + 0.12 * eOv);
      ctx.translate(x, y + vOff * scOv + (isBig ? 0 : (1 - eOv) * h * 0.022));
      ctx.scale(scOv, scOv);
      if(isBig){
        ctx.shadowBlur = 0;
        if(item.overlay && item.overlay.estilo === 'vazado'){         /* v48: só o contorno (com um véu leve dentro) */
          ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = Math.max(3, w0.fontSize * 0.014);
          ctx.globalAlpha = eOv * Math.min(1, lp.ov.alpha * 2);
          ctx.strokeText(w0.text, 0, 0);
          ctx.globalAlpha = eOv * lp.ov.alpha * 0.3;
          ctx.fillText(w0.text, 0, 0);
        } else {
          ctx.globalAlpha = eOv * lp.ov.alpha;
          ctx.fillText(w0.text, 0, 0);
        }
      } else {
        ctx.globalAlpha = eOv;
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(3, w0.fontSize * 0.16);
        ctx.strokeStyle = item.lightBg ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.75)';
        ctx.shadowColor = item.lightBg ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = Math.round(h * 0.018);
        ctx.strokeText(w0.text, 0, 0);
        ctx.shadowBlur = 0;
        ctx.fillText(w0.text, 0, 0);
      }
      ctx.restore();
      return;
    }
    if(item.anim === 'typewriter'){
      ctx.font = fontStringFor(fontDef, lp.fontSize);
      var chars = Math.floor(lineElapsed/(32*speedMult));
      ctx.globalAlpha = 1;
      fxText(ctx, lp.text.slice(0, chars), x, y, lp.fontSize, item, h);
    } else if(item.anim === 'word'){
      words.forEach(function(word, wi){
        var local = lineElapsed - wi*110*speedMult;
        var t = Math.max(0, Math.min(1, local/(450*speedMult)));
        var eased = 1 - Math.pow(1-t, 2);
        var op = local > 0 ? eased : 0;
        var riseDy = local > 0 ? (1-eased)*14 : 14;
        var inv = local > 0 ? (1-eased) : 1;
        ctx.save();
        ctx.globalAlpha = op;
        if(inv > 0.03){ ctx.filter = 'blur(' + (inv*h*0.014).toFixed(1) + 'px)'; }
        ctx.translate(x + word.xOffset, y + word.yJitter + riseDy);
        ctx.rotate((word.rotation + inv*(wi%2 ? -7 : 7)) * Math.PI/180);
        var scW = 1 + inv*0.28;
        ctx.scale(scW, scW);
        ctx.font = fontStringFor(fontDef, word.fontSize);
        fxText(ctx, word.text, 0, 0, word.fontSize, item, h);
        ctx.restore();
      });
    } else if(item.anim === 'letras'){                  /* v48: letra por letra, cada uma surgindo de baixo */
      var chIdx = 0;
      words.forEach(function(word){
        ctx.save();
        ctx.translate(x + word.xOffset, y + word.yJitter);
        ctx.rotate(word.rotation * Math.PI/180);
        ctx.font = fontStringFor(fontDef, word.fontSize);
        ctx.textAlign = 'left';
        var wTot = ctx.measureText(word.text).width;
        for(var ci = 0; ci < word.text.length; ci++){
          var loc = lineElapsed - chIdx * LETRAS_MS * speedMult; chIdx++;
          var tc = Math.max(0, Math.min(1, loc / (LETRAS_FADE_MS * speedMult)));
          if(tc <= 0) continue;
          var ec = 1 - Math.pow(1 - tc, 2);
          ctx.save();
          ctx.globalAlpha = ec;
          ctx.translate(-wTot / 2 + ctx.measureText(word.text.slice(0, ci)).width, (1 - ec) * h * 0.02);
          fxText(ctx, word.text.charAt(ci), 0, 0, word.fontSize, item, h);
          ctx.restore();
        }
        ctx.restore();
      });
    } else {                                           /* fade, slideup e as novas (zoom, foco, impacto, esquerda) */
      var animK = item.anim, bdur = (BLOCK_DUR[animK] || 700) * speedMult;
      var rmK = revealMode(animK, item.reveal), wStepK = (rmK === 'palavra') ? REVEAL_WORD_MS * speedMult : 0;
      words.forEach(function(word, wi){
        var tw = Math.max(0, Math.min(1, (lineElapsed - wi * wStepK) / bdur));
        var ew = 1 - Math.pow(1 - tw, 3), invK = 1 - ew;
        var dxK = 0, dyK = (animK === 'slideup') ? invK * 38 : 0, scK = 1, alK = ew, blurK = 0;
        var pivotLine = (rmK !== 'palavra');            /* linha/tudo: a linha toda cresce junto (as palavras não se atropelam); palavra: cada uma cresce no próprio lugar */
        if(animK === 'zoom'){ scK = 0.55 + 0.45 * ew; }
        else if(animK === 'foco'){ blurK = invK * h * 0.03; scK = 1 + invK * 0.06; }
        else if(animK === 'impacto'){ var c1 = 1.70158, c3 = c1 + 1, eb = 1 + c3 * Math.pow(tw - 1, 3) + c1 * Math.pow(tw - 1, 2); scK = 1 + (pivotLine ? 0.4 : 0.35) * (1 - eb); alK = Math.min(1, tw * 4); }
        else if(animK === 'esquerda'){ dxK = -invK * w * (pivotLine ? 0.10 : 0.045); }
        ctx.save();
        ctx.globalAlpha = alK;
        if(blurK > 0.4) ctx.filter = 'blur(' + blurK.toFixed(1) + 'px)';
        if(pivotLine && scK !== 1){
          ctx.translate(x + dxK, y + dyK); ctx.scale(scK, scK); ctx.translate(word.xOffset, word.yJitter);
          ctx.rotate(word.rotation * Math.PI/180);
        } else {
          ctx.translate(x + word.xOffset + dxK, y + word.yJitter + dyK);
          ctx.rotate(word.rotation * Math.PI/180);
          if(scK !== 1) ctx.scale(scK, scK);
        }
        ctx.font = fontStringFor(fontDef, word.fontSize);
        fxText(ctx, word.text, 0, 0, word.fontSize, item, h);
        ctx.restore();
      });
      ctx.globalAlpha = 1;
    }
  });
  ctx.restore();
  if(logoImg && item.logo) drawLogo(ctx, w, h, item, logoImg);
}
/* Etapa 4 (D-055): logo do Modelo da igreja, por cima de tudo, no canto de baixo à direita da área segura. */
function drawLogo(ctx, w, h, item, img){
  var r = logoRect(w, h, img.width || img.naturalWidth || 1, img.height || img.naturalHeight || 1, typeof item.safeFrac === 'number' ? item.safeFrac : null);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.9;
  ctx.filter = 'none';
  ctx.drawImage(img, r.x, r.y, r.w, r.h);
  ctx.restore();
}

