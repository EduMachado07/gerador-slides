/* export/avc.js — Escolha da configuração do encoder H.264 (WebCodecs).
   Código da v51 (index.html, commit ea122ef). Etapa 3: separado de record.js para rodar também no Web Worker. */
export function avcCodecCandidates(w, h){
  var mbs = Math.ceil(w/16) * Math.ceil(h/16);
  return mbs > 8192 ? ['avc1.640032', 'avc1.4d0032'] : ['avc1.640028', 'avc1.4d0028', 'avc1.640032'];
}
export async function pickAvcConfig(w, h, fps, bitrate){
  if(typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  var cands = avcCodecCandidates(w, h);
  for(var i = 0; i < cands.length; i++){
    var cfg = { codec: cands[i], width: w, height: h, bitrate: bitrate, framerate: fps, avc: {format:'avc'}, latencyMode: 'quality', bitrateMode: 'variable' };
    try{
      var sup = await VideoEncoder.isConfigSupported(cfg);
      if(sup && sup.supported) return cfg;
    }catch(e){ /* tenta o próximo */ }
  }
  return null;
}

/* Etapa 3, tarefas 5 e 6: o encoder pela placa de vídeo (prefer-hardware) e, como reserva, pelo processador (prefer-software).
   Cada opção tenta os perfis H.264 na ordem da v51. null: o navegador não grava H.264 com essa opção. */
async function pickWith(w, h, fps, bitrate, hw){
  var cands = avcCodecCandidates(w, h);
  for(var i = 0; i < cands.length; i++){
    var cfg = { codec: cands[i], width: w, height: h, bitrate: bitrate, framerate: fps, avc: {format:'avc'}, latencyMode: 'quality', bitrateMode: 'variable', hardwareAcceleration: hw };
    try{
      var sup = await VideoEncoder.isConfigSupported(cfg);
      if(sup && sup.supported) return cfg;
    }catch(e){ /* tenta o próximo */ }
  }
  return null;
}
export async function pickEncoderConfigs(w, h, fps, bitrate){
  if(typeof VideoEncoder === 'undefined') return { hardware: null, software: null };
  return {
    hardware: await pickWith(w, h, fps, bitrate, 'prefer-hardware'),
    software: await pickWith(w, h, fps, bitrate, 'prefer-software'),
  };
}
