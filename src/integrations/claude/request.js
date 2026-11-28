/* integrations/claude/request.js — Pedido ao Claude (copiar e colar).
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../../core/store.js';
import { BOLD_FONTS, SCRIPT_FONTS } from '../../core/fonts.js';
import { SCENES } from '../../core/scenes.js';
import { isBlueDefaultBg } from '../../core/style.js';
import { fundos, fundosEnergyOf, fundosLabel, fundosTagsOf } from '../../storage/fundos.js';
import { ANIM_OPTIONS, FX_LIST } from '../../ui/songEditor.js';
import { exportCfgText } from '../../ui/exportView.js';
import { expandAllLines } from '../../core/program.js';
import { hashStr } from '../../core/layout.js';
import { slideIsEnergy } from '../../core/straightLayout.js';

/* =========================================================================
   PEDIDO / RESPOSTA DO CLAUDE (sem custo: tudo por copiar-e-colar ou arquivo)
   Formato "slides-holyrics-estilo" v1. O pedido explica o formato sozinho,
   então qualquer conversa nova com o Claude entende.
   ========================================================================= */
export var CLAUDE_FORMAT = 'slides-holyrics-estilo';
export var CLAUDE_FORMAT_VER = 3;
export var SPEED_PT = {devagar:'slow', medio:'mid', rapido:'fast'};
var SPEED_PT_OF = {slow:'devagar', mid:'medio', fast:'rapido'};
store.claudeUndoSnapshot = null;
export function claudeRequestId(song){
  var txt = song.slides.map(function(sl){
    return (sl.semLetra ? '#' : '') + (sl.lines || []).map(function(l){ return l.text; }).join('|');
  }).join('||');
  return 'p' + song.slides.length + '-' + (Math.abs(hashStr(txt)) % 1679616).toString(36);
}
function claudeBgLabel(bg){
  if(!bg) return 'nenhum';
  if(bg.type === 'scene') return bg.value;
  return bg.type;
}
export function buildClaudeRequest(song, userNote){
  var L = [];
  var id = claudeRequestId(song);
  L.push('=== PEDIDO DO GERADOR DE SLIDES (app v52) ===');
  L.push('Claude, este pedido vem do app "Gerador de Slides Animados" (vídeos de letra animada para importar no Holyrics; projeto do Dulirio, ministério de louvor). Responda sempre em português do Brasil.');
  L.push('');
  L.push('O QUE FAZER (padrão: o usuário NÃO precisa escrever nada)');
  L.push('Leia a letra (slides abaixo) e deixe a música PRONTA no app, de acordo com o sentido dela: fundo (cena animada), velocidade do fundo, animação/fontes/cor (o padrão do app já é o estilo Meia Noite: mantenha, salvo motivo claro) e, por slide, escala, estilo calmo/energia, posição, palavras em script e slides sem letra; tamanhos por palavra SÓ em slide de refrão (nos versos tudo do mesmo tamanho); em slide de 2+ versos, um verso inteiro maior que o outro, se fizer sentido (versoMaior).');
  L.push('FLUXO RÁPIDO: (1) se algo que muda o resultado NÃO der para saber pela letra, faça UMA única rodada de perguntas de múltipla escolha ao usuário: use a ferramenta de perguntas com opções, se o seu ambiente tiver; senão escreva as perguntas numeradas, cada uma com alternativas curtas A/B/C, para ele responder só com as letras. (2) Com as respostas, devolva UM bloco JSON no formato descrito mais abaixo, dentro de um bloco de código ```json. O usuário cola esse bloco de volta no app. Texto curto antes ou depois do JSON é bem-vindo; no máximo 5 linhas.');
  L.push('PARÂMETROS: o Claude NÃO gera vídeo nenhum. Você só DITA os parâmetros (música, slides e exportação) e o usuário cola a resposta no app, que deixa tudo preenchido (inclusive a aba Exportar) e gera os vídeos. Decida TODOS os parâmetros possíveis, para o usuário não precisar mexer em nada.');
  L.push('PERGUNTAS PADRÃO (todas numa só rodada; pule as que a letra ou o texto do usuário abaixo já resolvem; inclua sempre a opção "Você decide"):');
  L.push('  1. Como é o ritmo da música? Lento/adoração = "devagar" · Médio = "medio" · Animado/celebração = "rapido" (define a velocidade do fundo).');
  L.push('  2. Tem instrumental (slide sem letra)? Não · Só no final · Depois de cada refrão · Outro (o usuário escreve onde) (define "semLetraDepoisDe").');
  L.push('  3. O refrão muda de fundo, como na Meia Noite (versos em noite, refrão em amanhecer)? Não, mesmo fundo · Sim, amanhecer · Sim, outra cena (você escolhe) (define "fundo" nos slides de refrão; o app só avisa "trecho repetido N×" — quem decide o que é refrão é você, e "estilo": "energia" marca o refrão).');
  L.push('Não pergunte o que dá para decidir pela letra (fundo da música, fontes, destaques, tamanhos das palavras, escala, posição): decida você. No máximo 1 pergunta extra, só se for realmente necessária. Se o usuário responder "Você decide", decida pelo sentido da letra e diga em "observacoes" que foi palpite.');
  L.push('');
  L.push('REGRAS');
  L.push('- NÃO escreva nem reproduza a letra. Refira-se a slides e linhas por número (n, linha) e a palavras pela posição (1, 2, 3...).');
  L.push('- Slides de ~2 versos (às vezes 1, raramente 3 ou mais). Não peça para juntar/separar slides: isso o usuário faz no app.');
  L.push('- Slide SEM LETRA (instrumental) mantém o fundo do slide anterior; a troca de fundo só acontece junto com a letra. Use "semLetraDepoisDe" só onde fizer sentido (ex.: depois do último verso antes de um instrumental).');
  L.push('- Fundo: o padrão é o MESMO fundo em todos os slides da música (só a letra muda). Na Meia Noite o refrão usou outra cena (versos em noite, refrão em amanhecer); se o usuário responder "Sim" à pergunta 3 (ou pedir isso na nota), ou se a letra claramente muda de clima, use "fundo" por slide nos slides de refrão (marcados no pedido) — senão não troque.');
  L.push('- Velocidade do fundo conforme a melodia: devagar = 1 volta, medio = 2 voltas, rapido = 3 voltas por slide de 16 s. Você NÃO ouve a melodia: use a resposta à pergunta 1 (ou o que o usuário escreveu abaixo); sem isso, decida pelo sentido da letra e deixe claro em "observacoes" que foi palpite.');
  L.push('- TAMANHO DAS PALAVRAS (estilo Meia Noite): o app deixa todas as palavras de uma linha em negrito do MESMO tamanho; VOCÊ escolhe, pelo sentido, o contraste, em "tamanhos". Níveis: "pequeno" (≈0,7×) para as palavrinhas de ligação (a, o, e, é, de, do, que, em, não, se, com, por, para, ao, os, nem, mas...); "medio" (≈1,45×) para palavras importantes; "grande" (≈1,9×) para a palavra-chave da frase; "enorme" (≈2,6×) só para a palavra de maior impacto do slide (no máximo 1 por slide, e só num slide curto). Costuma haver 1 a 3 palavras em destaque por linha; as demais ficam normais. O efeito vem do contraste, então não marque tudo. Linhas em script (cursiva) não usam tamanhos. A mesma palavra repetida numa linha recebe o mesmo tamanho. Pode combinar com "destacar" (script) no mesmo slide.');
  L.push('- "escala" (por slide, de 0,6 a 2): o app já escolhe o tamanho-base pela quantidade de linhas do slide (1 linha maior, 4 linhas menor); use "escala" só para afinar o NEGRITO: ≈1,5 em slide curtíssimo (2 linhas curtas), ≈0,85 em slide com linhas muito longas. 1 = normal. A cursiva (script) não muda com a escala, exceto em slide só de script.');
  L.push('- "estilo" (por slide): "calmo" (letra reta, entrada suave) ou "energia" (letra levemente inclinada em zigue-zague e entrada mais rápida). O app já marca como "energia" os refrões (estrofe repetida); use "estilo" para corrigir: "energia" também em clímax/ponto alto da música, "calmo" em refrão que seja suave. Valor "musica" volta ao automático.');
  L.push('- "subir" (por slide, de -0,1 a 0,2): quanto o bloco de texto sobe em relação ao centro, como fração da altura. Padrão automático: centralizado (0), e 0,06 quando o fundo é de fogo; use 0,06 a 0,09 também em outro fundo com luz forte embaixo; 0 = centralizado.');
  L.push('- CENAS NOVAS (10 a 17): fumaça/névoa/redemoinho em azul, fumaça vermelha, fumaça cinza, papel claro com tinta vermelha, papel claro com respingos laranja e vermelho com riscos e poeira. As marcadas [CLARA] são fundos brancos de papel: o app troca a letra creme por letra escura sozinho. Para música SEM tema na letra, escolha pelo clima: azul = adoração, paz, confiança; vermelho = cruz, sacrifício, batalha, exaltação; cinza = solene, reverência; papel claro = louvor festivo, alegria. O padrão do app sem tema é um azul.');
  L.push('- "palavraFundo" (em "musica"): palavra grande, desfocada e apagada atrás da letra (como o JESUS nos vídeos de referência). O app sugere pelo título; envie "palavraFundo": "JESUS" para trocar por outra palavra curta do tema, ou "" (vazio) para desligar. Escolha uma palavra forte e curta (máx. 24 letras), nunca um verso.');
  L.push('- "exportacao" (decida tudo; o app preenche a aba Exportar): resolucao (use sempre "1920x1200", a melhor, no telão 16:10; só mude se o usuário pedir); fps (24; só use 30 se o usuário pedir); duracao (segundos por vídeo, 6 a 60; padrão 16 — o Holyrics repete cada arquivo em loop, então menos que 16 s repete a animação de entrada várias vezes; não mude sem motivo); velocidadeAnimacao ("suave" = padrão Meia Noite, "lenta", "normal", "rapida"); slideSemLetraInicial (true = gera o 00 SEM LETRA; padrão true); soFundo (false); loop (false; true = sem animação de entrada, o fundo fecha sem emenda em duracaoLoop segundos, 4 a 20); escurecerFundo (false: o Holyrics já trata a letra); velocidadeFundo ("auto" = a de cada música/slide; só force se o usuário pedir); qualidadeFundo (sempre "total"; só mude se o usuário pedir). A qualidade nunca deve ser reduzida por sua conta: a igreja projeta no telão.');
  L.push('- "layout" (em "musica"): "reto" (padrão Meia Noite) ou "solto" (antigo, tamanho e giro sorteados). Mantenha "reto" salvo pedido do usuário.');
  L.push('- "fundo" também aceita objeto: {"tipo":"cor","valor":"#112233"}, {"tipo":"textura","valor":"paper|grain|gradient|ember"}, {"tipo":"fluxo","valor":4} (paleta muda a cada N slides) ou {"tipo":"preto"}. Prefira as cenas animadas.');
  if(fundos.handle && fundos.index.length){
    L.push('- VÍDEOS DA PASTA DO USUÁRIO (v49): além das cenas, o usuário tem vídeos reais/animados numa pasta (lista em OPÇÕES VÁLIDAS, "fundoVideo"). Para usar um, escreva "pasta:<nome exato>" em "musica.fundo" ou no "fundo" de um slide (ex.: "pasta:EasterSunriseCrossesHD"). Prefira um vídeo quando o tema da letra combinar com os temas dele (cruz, ressurreição, mar, montanha, luz, louvor...) e a cena animada quando o tema for fogo/água/estrelas/amanhecer genéricos ou quando nenhum vídeo combinar. A velocidade/voltas do fundo NÃO valem para vídeos (o app cuida do loop sem emenda); a energia (calmo/medio/animado) serve de guia para o ritmo da música. Copie o nome exatamente; nome fora da lista é ignorado.');
  }
  L.push('- Sem custos: nada de API paga. Só use as opções válidas listadas abaixo; valores fora da lista são ignorados pelo app.');
  L.push('- Se faltar informação para decidir (ex.: não há slides ainda), diga em "observacoes" o que falta em vez de inventar.');
  L.push('');
  L.push('TEXTO EXTRA DO USUÁRIO (opcional)');
  L.push((userNote && userNote.trim()) ? userNote.trim() : '(nada escrito: siga o padrão acima — perguntas padrão e depois o JSON)');
  var pend = [];
  if(!song.slides.length) pend.push('A música ainda não tem slides (sem letra). Peça ao usuário para colar a letra; não invente letra.');
  if(!(song.defaultBg && song.defaultBg.type === 'scene')) pend.push('O fundo atual não é uma cena animada (a velocidade só vale para cenas). Se quiser uma cena, escolha em "musica.fundo".');
  else if(song.bgAuto === true && isBlueDefaultBg(song.defaultBg)) pend.push('O app não reconheceu tema na letra e usou o fundo azul padrão. Se outro estilo combinar mais com o clima (vermelho, cinza, papel claro...), escolha em "musica.fundo"; se o azul serve, não envie "fundo".');
  song.slides.forEach(function(sl, i){
    var n = expandAllLines(sl.lines).length;
    if(!sl.semLetra && n > 3) pend.push('Slide ' + (i+1) + ' tem ' + n + ' linhas (muito texto para um slide).');
  });
  if(pend.length){
    L.push('');
    L.push('PENDÊNCIAS DETECTADAS PELO APP');
    pend.forEach(function(p){ L.push('- ' + p); });
  }
  L.push('');
  L.push('OPÇÕES VÁLIDAS');
  L.push('fundo (cena animada): ' + SCENES.map(function(sc){ return sc.key + ' = ' + sc.label + (sc.light ? ' [CLARA]' : ''); }).join('; '));
  if(fundos.handle && fundos.index.length){
    L.push('fundoVideo (vídeos da pasta do usuário; use "pasta:<nome>"; formato: nome [temas] energia): ' + fundos.index.slice(0, 250).map(function(e){
      var tg = fundosTagsOf(e), en = fundosEnergyOf(e);
      return fundosLabel(e) + (tg.length ? ' [' + tg.join(', ') + ']' : '') + (en ? ' ' + en : '');
    }).join('; '));
  }
  L.push('velocidade: devagar | medio | rapido');
  L.push('animacao: ' + ANIM_OPTIONS.join(' | '));
  L.push('efeito (da letra): ' + FX_LIST.map(function(f){ return f.key; }).join(' | '));
  L.push('aparecer (como as palavras entram nas animações fade, slideup, zoom, foco, impacto e esquerda): palavra | linha | tudo | automatico');
  L.push('fonteNegrito: ' + BOLD_FONTS.map(function(f){ return f.key; }).join(' | '));
  L.push('fonteScript: ' + SCRIPT_FONTS.map(function(f){ return f.key; }).join(' | '));
  L.push('corTexto: #RRGGBB');
  L.push('layout: reto | solto');
  L.push('exportacao.resolucao: ' + [].map.call(document.getElementById('exportRes').options, function(op){ return op.value; }).filter(function(v){ return /^\d+x\d+$/.test(v) && v !== '480x300'; }).join(' | '));
  L.push('exportacao.fps: 24 | 30');
  L.push('exportacao.duracao: 6 a 60 (segundos)');
  L.push('exportacao.velocidadeAnimacao: lenta | suave | normal | rapida');
  L.push('exportacao.velocidadeFundo: auto | devagar | medio | rapido');
  L.push('exportacao.qualidadeFundo: total | media | economica');
  L.push('exportacao.slideSemLetraInicial / soFundo / loop / escurecerFundo: true | false; exportacao.duracaoLoop: 4 a 20 (segundos)');
  L.push('');
  L.push('FORMATO DA RESPOSTA (todos os campos são opcionais; ausente ou null = não mudar)');
  L.push('```json');
  L.push('{');
  L.push('  "formato": "' + CLAUDE_FORMAT + '",');
  L.push('  "versao": ' + CLAUDE_FORMAT_VER + ',');
  L.push('  "pedidoId": "' + id + '",');
  L.push('  "musica": { "fundo": "amanhecer_a3", "velocidade": "devagar", "animacao": "fade", "fonteNegrito": "bebas", "fonteScript": "dancing", "corTexto": "#fff6e5", "palavraFundo": "JESUS", "layout": "reto" },');
  L.push('  "exportacao": { "resolucao": "1920x1200", "fps": 24, "duracao": 16, "velocidadeAnimacao": "suave", "slideSemLetraInicial": true, "soFundo": false, "loop": false, "duracaoLoop": 8, "escurecerFundo": false, "velocidadeFundo": "auto", "qualidadeFundo": "total" },');
  L.push('  "slides": [');
  L.push('    { "n": 1, "fundo": "amanhecer_b3", "velocidade": "rapido", "animacao": "word", "escala": 1.2, "subir": 0.06, "estilo": "energia",');
  L.push('      "destacar": [ { "linha": 2, "palavras": [3, 4] } ],');
  L.push('      "tamanhos": [ { "linha": 1, "enorme": [], "grande": [3], "medio": [], "pequeno": [1, 2] } ],');
  L.push('      "versoMaior": { "linha": 2, "nivel": 2 },');
  L.push('      "sobrepor": { "palavra": "ultima", "ordem": "gigante-primeiro", "posicao": "acima" } }');
  L.push('  ],');
  L.push('  "semLetraDepoisDe": [4],');
  L.push('  "observacoes": "o que foi palpite e o que veio do pedido do usuário"');
  L.push('}');
  L.push('```');
  L.push('Notas: "pedidoId" deve ser copiado exatamente. Em "slides", "fundo"/"velocidade"/"animacao" valem só para aquele slide; use "musica" (texto) para voltar ao padrão da música. "destacar" = palavras da linha (contadas da esquerda, a partir de 1) que devem sair em script (cursiva); o app marca com asteriscos. "tamanhos" = por linha em negrito, posições das palavras (da esquerda, a partir de 1) em "enorme", "grande", "medio" ou "pequeno"; o que você não listar fica normal, e cada resposta substitui os tamanhos anteriores daquela linha. "semLetraDepoisDe" = números de slides depois dos quais entra um slide sem letra (numeração deste pedido).');
  L.push('Novidades do formato 3 (use com critério, o padrão é NÃO usar): "tamanhos" por palavra só em slide de REFRÃO (nos versos, tudo do mesmo tamanho). "versoMaior" = um verso INTEIRO maior que o outro num slide de 2 ou mais versos (linha = qual verso; nivel 1 a 3; 0 volta ao normal). "sobrepor" = efeito de PALAVRA GIGANTE com o resto por cima, só em slide de 1 verso com 2+ palavras e frase marcante (ex.: "Fé na Terra": a gigante é TERRA e "FÉ NA" entra por cima, uma palavra de cada vez); palavra = "ultima", "primeira", "longa" ou o número da palavra no verso; ordem = "gigante-primeiro" ou "gigante-por-ultimo"; posicao = "acima", "meio" ou "abaixo"; base = 0.2 a 0.9 (transparência da gigante, opcional). Use no máximo 1 ou 2 vezes por música. "sobrepor": "musica" (texto) desliga.');
  L.push('Opcionais novos (o padrão é NÃO usar): "efeito" = efeito da letra (neon, dourado, contorno, relevo, vazado) e "aparecer" = palavra | linha | tudo, tanto em "musica" quanto por slide; "musica.escala" = tamanho da letra da música toda (0.6 a 2; 1 = normal) (por slide, "musica" volta ao da música). "sobrepor" aceita também "estilo": "cheio" ou "vazado" (só o contorno). Não troque efeito/animação por gosto: só quando o clima da letra pedir.');
  L.push('');
  L.push('MÚSICA');
  L.push('Título: ' + (song.title || '(sem título)'));
  L.push('Configuração atual: fundo ' + claudeBgLabel(song.defaultBg) + '; velocidade ' + SPEED_PT_OF[song.bgSpeed || 'slow'] + '; animação ' + (song.defaultAnim || 'fade') + '; efeito da letra ' + (song.defaultFx || 'nenhum') + '; aparecer ' + (song.defaultReveal || 'automatico') + '; negrito ' + (song.defaultBoldFont || 'anton') + '; script ' + (song.defaultScriptFont || 'alexbrush') + '; cor ' + (song.defaultTextColor || '#ffffff') + '; desenho da letra ' + (song.layoutMode === 'solto' ? 'solto (antigo)' : 'reto (Meia Noite)'));
  L.push('Exportação atual: ' + exportCfgText(song.exportCfg) + (song.exportCfg ? ' (já ditada antes)' : ' (padrões do app)'));
  L.push('Palavra de fundo desfocada: ' + (song.ghostOn ? (song.ghostWord ? song.ghostWord : '(ligada, sem palavra)') : 'desligada'));
  L.push('');
  L.push('SLIDES (n = número do slide; L1, L2... = linhas)');
  song.slides.forEach(function(sl, i){
    var head = 'Slide ' + (i+1);
    if(sl.semLetra) head += ' — SEM LETRA (instrumental; mantém o fundo do slide anterior)';
    if(sl.bg) head += ' — fundo próprio: ' + claudeBgLabel(sl.bg);
    if(sl.vel) head += ' — velocidade própria: ' + SPEED_PT_OF[sl.vel];
    if(!sl.semLetra) head += ' — estilo atual: ' + (slideIsEnergy(sl) ? 'energia' + (sl.mood ? '' : ' (refrão detectado: estrofe repetida)') : 'calmo' + (sl.rep > 1 ? ' (trecho repetido ' + sl.rep + '× na letra — pode ser refrão)' : ''));
    L.push(head);
    (sl.lines || []).forEach(function(line, li){ L.push('  L' + (li+1) + ': ' + line.text); });
  });
  return L.join('\n');
}
export function extractClaudeJson(text){
  function scan(src){
    var cands = [], m, re = /```(?:json)?\s*([\s\S]*?)```/gi;
    while((m = re.exec(src))) cands.push(m[1]);
    cands.push(src);
    for(var c = 0; c < cands.length; c++){
      var t = cands[c];
      for(var st = t.indexOf('{'); st >= 0; st = t.indexOf('{', st + 1)){
        var depth = 0, inStr = false, esc = false;
        for(var k = st; k < t.length; k++){
          var ch = t[k];
          if(inStr){ if(esc) esc = false; else if(ch === '\\') esc = true; else if(ch === '"') inStr = false; continue; }
          if(ch === '"') inStr = true;
          else if(ch === '{') depth++;
          else if(ch === '}'){
            depth--;
            if(depth === 0){
              try{ var o = JSON.parse(t.slice(st, k + 1)); if(o && o.formato === CLAUDE_FORMAT) return o; }catch(e){}
              break;
            }
          }
        }
      }
    }
    return null;
  }
  text = String(text || '');
  return scan(text) || scan(text.replace(/[“”]/g, '"'));
}
