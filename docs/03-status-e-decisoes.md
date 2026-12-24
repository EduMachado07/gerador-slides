# Status do desenvolvimento e registro de decisões

Objetivo: mostrar o estado do projeto e registrar cada decisão com data e motivo.

- **Leitor:** desenvolvedor do projeto, agente de IA e líderes do grupo da mídia.
- **Atualização:** no fim de cada etapa e a cada decisão nova.
- **Última atualização:** 29/11/2026.

## Sumário

1. [Status atual](#1-status-atual)
2. [Status por etapa](#2-status-por-etapa)
3. [Linha de base de desempenho](#3-linha-de-base-de-desempenho)
4. [Registro de decisões](#4-registro-de-decisões)
5. [Histórico](#5-histórico)
6. [Como atualizar este documento](#6-como-atualizar-este-documento)
7. [Glossário](#7-glossário)

## 1. Status atual

| Item | Situação |
| --- | --- |
| Fase | Etapa 5 em andamento: cortar vídeo, repertório do culto e estudo do Holyrics (D-062). A Etapa 4 continua em validação, as etapas 2 e 3 em andamento e a Etapa 1 em validação (D-039, D-044, D-052). Faltam a aprovação do protótipo, o teste com 3 voluntários (T4.06), o checklist de paridade (T4.07) e os testes nos PCs reais (D-029). O app fica sem publicação (D-038). |
| Etapa atual | Etapa 5 — Novas funções (Etapa 4 em validação, etapas 2 e 3 em andamento e Etapa 1 em validação, D-062) |
| Próxima entrega | MVP (`v1.0.0`), Dados (`v1.1.0`), Desempenho (`v1.2.0`) e Interface (`v2.0.0`): fluxo em 3 passos, modelo da igreja, prévia animada |
| Bloqueio | Nenhum. A permissão do autor é verbal (D-025). |

Tarefas da Etapa 0:

| Tarefa | Situação |
| --- | --- |
| 1. Permissão do autor | Verbal (D-025). Falta o registro por escrito. |
| 2. Licença | Dispensada: o projeto segue sem arquivo `LICENSE` (D-028). |
| 3. Repositório do fork com o histórico | Concluída: `EduMachado07/gerador-slides` |
| 4. Tag `v51-original` | Concluída: commit `ea122ef` (D-026) |
| 5. Apagar a pasta `versoes/` | Concluída |
| 6. Linha de base no PC do Holyrics | Adiada para a validação final (D-029) |
| 7. Linha de base no notebook de voluntário | Adiada para a validação final (D-029) |
| 8. Bibliotecas reais dos voluntários | Adiada para a validação final (D-029) |
| 9. Arquivo do Figma | Concluída: primeira versão com 38 frames e protótipo (D-027). O teste com voluntários fica para antes da Etapa 4. |

Ferramentas de teste da Etapa 0, na pasta `tests/etapa0/`:

- `verificar-etapa0.mjs`: confere os critérios da seção 4.2 de [`02-etapas-e-criterios.md`](02-etapas-e-criterios.md). Comando: `node tests/etapa0/verificar-etapa0.mjs --remoto`.
- `medidor-desempenho.js`: mede o tempo por quadro na v51 (T0.01, T0.02). Cole o arquivo no Console do Chrome. As instruções estão no início do arquivo.
- `contar-biblioteca.mjs`: conta as músicas e os slides de uma biblioteca exportada e compara 2 arquivos (T0.03).

Critérios da Etapa 2 (seção 6.2 do `02`):

| Critério | Situação |
| --- | --- |
| Migração sem perda das bibliotecas reais | Testada com fixtures (T2.01, T2.02). As bibliotecas reais ficam para a validação final (D-029). |
| Backup JSON da migração na tela de dados | Atendido: botão “⭳ Backup da migração” (teste e2e da migração) |
| Biblioteca de 100 músicas: 1 escrita por música alterada | Atendido (T2.03) |
| Imagens e vídeos enviados como Blob | Atendido (T2.01) |
| Biblioteca 25% menor com a fixture de imagem | **Não atendido: 23,8%.** O base64 ocupa 33% a mais que o arquivo. Sem ele, a parte de mídia fica 25% menor, mas o texto da música não muda de tamanho. Com a mesma imagem em 3 slides, a redução passa de 25%. Falta a decisão do desenvolvedor sobre o critério. |
| Pasta no Google Drive: música do PC A aparece no PC B | Lógica testada (T2.04 e testes de unidade). Falta o T2.06 em 2 PCs reais. |
| Leitura da pasta depois do foco na janela | Testada no e2e (T2.04). Falta o T2.06 com o Drive. |
| Conflito não apaga dados | Atendido (T2.05): a versão que perde vai para `<id>.conflito-<data>.json` |

Critérios da Etapa 3 (seção 7.2 do `02`):

| Critério | Situação |
| --- | --- |
| Nenhuma tarefa da thread da interface acima de 200 ms | Atendido no CI (T3.01): nenhuma long task durante a geração da cena. Falta a medição nos PCs reais. |
| Medição com `PerformanceObserver` do tipo `longtask` | Atendido (T3.01) |
| “Cancelar” responde em menos de 300 ms | Atendido (T3.02): de 26 a 36 ms (D-048) |
| Cena: tempo por quadro igual ou menor que a linha de base | Pendente: medição nos PCs reais (T3.03, D-029). Comando: seção 3. |
| Vídeo da pasta: tempo por quadro de 50% da linha de base ou menos | Pendente: medição nos PCs reais (T3.03, D-029). Comando: seção 3. Dado local, sem valor de linha de base: no PC de desenvolvimento (Linux, sem encoder pela placa, 1280×720), a v51 levou 96,0 ms por quadro e o app, 84,5 ms. Nos 2, o encoder por software leva cerca de 66 ms por quadro. A leitura e o desenho do vídeo caíram de cerca de 30 ms para 12,7 ms. Com encoder pela placa de vídeo, o ganho deve ser maior; só a medição real confirma a meta. |
| HTML inicial com menos de 700 KB | Atendido: 59 KB |
| App offline com todas as fontes | Atendido (T1.10 e teste de geração sem internet) |
| Quadros de referência com 0,5% de diferença ou menos | Atendido: 0,000% na thread principal (T1.06) e no worker (T3.07) |
| MP4 em loop no Holyrics, sem salto visível | DESCONHECIDO. Teste manual no PC do Holyrics (T3.08): gerar a música de exemplo na pasta e tocar cada MP4 em loop. |

Critérios da Etapa 4 (seção 8.2 do `02`):

| Critério | Situação |
| --- | --- |
| 3 voluntários: 2 ou mais concluem a música de exemplo em 5 minutos | Pendente: T4.06, antes da tag `v2.0.0` (D-052) |
| Telas seguem o protótipo aprovado no Figma | As telas seguem o protótipo atual (38 frames). Falta a aprovação do grupo (D-052). |
| Toda ação funciona pelo teclado | Atendido (T4.04): fluxo Letra → Visual → Avançado → Gerar sem mouse |
| Todo elemento com foco tem indicação visível | Atendido (T4.04): cada elemento do caminho tem contorno de foco |
| Varredura axe sem problemas graves ou críticos | Atendido (T4.03): 0 problemas em 9 telas e estados |
| Contraste de 4,5:1 ou mais | Atendido: regra de contraste do axe em todas as telas (T4.03); tokens da seção 5 do `04` |
| Música nova recebe o modelo da igreja | Atendido: teste de unidade e teste de ponta a ponta |
| Prévia com os mesmos tempos do MP4 | Atendido (T4.05): diferença de 1 quadro ou menos, em mais de 500 combinações por configuração (D-058) |

Critérios da Etapa 5 (seção 9 do `02`):

| Critério | Situação |
| --- | --- |
| 9.1 Importar um MP4 | Atendido: tela “Cortar vídeo” (T09), arquivo escolhido ou arrastado |
| 9.1 Partes iguais de N segundos | Atendido (T5.01) |
| 9.1 Partes por uma lista de tempos | Atendido (T5.02) |
| 9.1 Precisão de 1 quadro, com recodificação quando o corte exige | Atendido (T5.03): o primeiro e o último quadro de cada parte são os quadros do original, com cópia e com recodificação (D-063) |
| 9.1 Partes na pasta “Slides prontos”, com o padrão de nome do app | Atendido (T5.01, T5.02): `Slides prontos/<nome do arquivo>/01_PARTE_01.mp4`. Sem pasta: ZIP. |
| 9.1 Vídeo de 5 min em 1080p em 3 min ou menos | Pendente: medição no notebook de voluntário (D-029). Comando: `BENCH=1 npx playwright test benchmark-corte`. Dado local, sem valor de referência: no PC de desenvolvimento (Linux, encoder por software), o corte em 10 partes levou 99,7 s. |
| 9.2 Criar um repertório com data | Atendido (T5.04) |
| 9.2 Adicionar músicas e mudar a ordem | Atendido (T5.04): a ordem muda pelos botões Subir e Descer, também pelo teclado |
| 9.2 Gerar todas as músicas pela fila | Atendido (T5.05): 3 músicas, 2 MP4 em cada subpasta |
| 9.2 A biblioteca em pasta salva o repertório | Atendido nos testes de unidade (`repertorios/<id>.json`, D-064). Falta o teste com o Drive em 2 PCs, junto com o T2.06. |
| 9.3 Documento com o teste no Holyrics, o resultado e a decisão | Pendente: o roteiro está em [`05-estudo-holyrics.md`](05-estudo-holyrics.md). O teste real não aconteceu: resultados DESCONHECIDO (D-066). |
| 9.3 Nenhuma integração antes do teste real | Atendido: o app não tem função de integração com o Holyrics |

Próximas ações:

1. Etapa 3: medir o T3.03 nos 2 PCs reais (seção 3), fazer o checklist de paridade (T3.08) e testar os MP4 em loop no Holyrics.
2. Etapa 2: executar o T2.06 (Drive em 2 PCs) e o checklist de paridade (T2.07). Decidir o critério de 25% (ver a tabela acima).
3. Validar a Etapa 1: abrir o pull request de `etapa-1/mvp`, conferir o CI, fazer o checklist de paridade (seção 5.4 do `02`) no PC do Holyrics e criar a tag `v1.0.0`. A publicação fica para quando o desenvolvedor pedir (D-038). Para os itens do checklist que dependem do site publicado, use `npm run build` e `npm run preview`.
4. Pedir ao autor o registro da permissão por escrito.
5. Etapa 4: aprovar o protótipo com o grupo, fazer o teste com 3 voluntários no app novo (T4.06, seção 8 do `04`) e o checklist de paridade adaptado às telas novas (T4.07). Depois, criar a tag `v2.0.0`.
6. Na validação final: medir a linha de base na v51 (tag `v51-original`) e executar o T0.03 com bibliotecas reais (D-029).
7. Etapa 5: fazer o teste do Holyrics no PC da igreja (roteiro em [`05-estudo-holyrics.md`](05-estudo-holyrics.md)), medir o corte de 5 min no notebook de voluntário e testar o repertório com o Drive em 2 PCs. Depois, criar as tags da Etapa 5.
8. Layout no iPhone (D-067): abrir o app no Safari de um iPhone real e conferir o menu embaixo, as 3 etapas da música e a barra das músicas marcadas.
9. Pastas no iPhone (D-068): num iPhone real, escolher a pasta de fundos, gerar 1 música do repertório, tocar em "Salvar em Arquivos" e conferir os MP4 no app Arquivos. Conferir também se o seletor aceita uma pasta (`webkitdirectory`) ou só arquivos.

## 2. Status por etapa

| Etapa | Status | Início | Fim | Versão | Observação |
| --- | --- | --- | --- | --- | --- |
| 0 — Preparação | Concluída | 28/11/2026 | 28/11/2026 | — | Licença dispensada (D-028). Linha de base e bibliotecas reais adiadas (D-029). |
| 1 — MVP | Em validação | 28/11/2026 | — | `v1.0.0` | Código e testes prontos (D-030 a D-037). Faltam o checklist 5.4 e o T1.11 (D-029). Sem publicação (D-038). |
| 2 — Dados | Em andamento | 28/11/2026 | — | `v1.1.0` | Começou com a Etapa 1 em validação (D-039). Código e testes automáticos prontos (D-040 a D-043). Faltam o T2.06, o T2.07 e a decisão do critério de 25%. |
| 3 — Desempenho | Em andamento | 28/11/2026 | — | `v1.2.0` | Começou com a Etapa 2 em andamento (D-044). Código e testes automáticos prontos (D-045 a D-051). Faltam o T3.03 nos PCs reais, o T3.08 e o teste no Holyrics. |
| 4 — Interface | Em validação | 28/11/2026 | — | `v2.0.0` | Começou com as etapas 2 e 3 em andamento e sem a aprovação do protótipo (D-052). Código e testes automáticos prontos (D-053 a D-061). Faltam a aprovação do protótipo, o T4.06 e o T4.07. |
| 5 — Novas funções | Em andamento | 28/11/2026 | — | `v2.1.0` em diante | Começou com a Etapa 4 em validação (D-062). Corte de vídeo e repertório com código e testes automáticos prontos (D-063 a D-065). Faltam o teste do Holyrics (D-066), o benchmark do corte no notebook de voluntário e o repertório com o Drive em 2 PCs. |

Valores de status:

- Não iniciada
- Em andamento
- Bloqueada
- Em validação
- Concluída

## 3. Linha de base de desempenho

Preencha esta tabela na validação final (D-029). Use a v51 original (tag `v51-original`) e a música de exemplo. Use o medidor `tests/etapa0/medidor-desempenho.js`.

Configuração da medição:

- Música: “Porque Ele Vive”, 6 slides.
- Duração: 16 s por slide.
- Quadros: 24 por segundo.
- Resolução: 1920×1200.

| Medida | PC do Holyrics | Notebook de voluntário |
| --- | --- | --- |
| Modelo do PC (CPU, GPU, RAM) | — | — |
| Tempo por quadro com cena (ms) | — | — |
| Tempo por quadro com vídeo da pasta (ms) | — | — |
| Tempo total da música com cena (s) | — | — |
| Tamanho da biblioteca exportada (MB) | — | — |

As etapas 1 e 3 comparam os resultados com esta tabela.

Etapa 3 (T3.03): o benchmark mede a v51 e o app novo no mesmo PC, com a cena e com o vídeo da pasta (D-051).

1. Abra um terminal na pasta do projeto, no PC da medição.
2. Execute `BENCH=1 E2E_TARGET=v51 npx playwright test benchmark`. Resultado: os tempos da v51.
3. Execute `BENCH=1 npx playwright test benchmark`. Resultado: os tempos do app novo.
4. Compare as linhas `ms/quadro` dos 2 comandos com as metas da seção 7.2 do `02`.

As variáveis `BENCH_RES` (padrão `1920x1200`) e `BENCH_HOLD` (padrão `8` s) mudam a resolução e a duração.

## 4. Registro de decisões

Regras do registro:

- Cada decisão tem um ID fixo.
- Ninguém apaga uma decisão.
- Uma decisão alterada recebe o status “Substituída por D-0XX”.

| ID | Data | Decisão | Motivo | Alternativas descartadas | Status |
| --- | --- | --- | --- | --- | --- |
| D-001 | 26/11/2026 | Ferramenta web no navegador, sem servidor | Custo zero. Uso por link. O vídeo não sai do computador. | Servidor com FFmpeg; script local; app desktop | Aceita |
| D-002 | 26/11/2026 | Testar a exportação por página do Canva antes do cortador | A opção do Canva pode eliminar o corte | Construir o cortador direto | Substituída por D-003 |
| D-003 | 28/11/2026 | Usar o gerador-slides como base do projeto | O app cria o slide e grava o MP4 sem Canva e sem corte. O app funciona offline. | Cortador próprio de vídeos do Canva | Aceita |
| D-004 | 28/11/2026 | Pedir a permissão do autor antes do fork | O repositório não tem licença. Sem licença, o reuso não tem autorização. | Fork sem permissão | Aceita |
| D-005 | 28/11/2026 | MVP = app da v51 em módulos, com testes e CI | Uma base testada protege as mudanças seguintes | MVP com interface nova; MVP só com desempenho | Aceita |
| D-006 | 28/11/2026 | Vite + TypeScript, com saída estática no GitHub Pages | Módulos, tipos e build, com custo zero | Manter o arquivo único | Aceita |
| D-007 | 28/11/2026 | `core/` sem acesso ao DOM | A lógica fica testável. O worker e a prévia usam o mesmo código. | Lógica junto da interface | Aceita |
| D-008 | 28/11/2026 | Gerar os vídeos num Web Worker com `OffscreenCanvas` | A interface não trava durante a geração | Thread principal com pausas de 40 ms | Aceita |
| D-009 | 28/11/2026 | Mediabunny no lugar de `mp4-muxer` | O `mp4-muxer` está descontinuado. O Mediabunny também lê o vídeo de fundo. | `mp4-muxer`; ffmpeg.wasm | Aceita |
| D-010 | 28/11/2026 | Dexie com 1 registro por música e mídia como Blob ou OPFS | O app salva só a música alterada, sem base64 | 1 chave com a biblioteca inteira | Aceita |
| D-011 | 28/11/2026 | Biblioteca do grupo numa pasta, com 1 `.json` por música | O grupo compartilha as músicas pelo Google Drive, sem servidor | Backend (Supabase ou similar) | Aceita |
| D-012 | 28/11/2026 | Remover o modo compatível na Etapa 3 | O app exige Chrome ou Edge, e os 2 têm WebCodecs. O modo baixa cerca de 31 MB. | Manter como reserva | Aceita |
| D-013 | 28/11/2026 | Trocar a pasta `versoes/` por tags e Releases do Git | O Git guarda o histórico | Cópia de segurança no repositório | Aceita |
| D-014 | 28/11/2026 | Trocar as listas fixas de fundos e sugestões por etiquetas editáveis e repertório | As listas servem a 1 pacote comprado e ficam velhas a cada ano | Atualizar as listas a cada versão | Aceita |
| D-015 | 28/11/2026 | React + Tailwind na interface, só na Etapa 4 | O desenvolvedor conhece a stack. A troca depois do MVP separa estrutura de comportamento. | React no MVP; Svelte ou Preact | Aceita |
| D-016 | 28/11/2026 | Desenhar e testar o fluxo em 3 passos no Figma antes da Etapa 4 | Uma mudança no protótipo custa menos que uma mudança no código | Desenho direto no código | Aceita |
| D-017 | 28/11/2026 | Fontes em arquivos separados, com carga sob demanda e cache no service worker | O HTML inicial fica menor e o offline continua | Fontes em base64 no HTML | Aceita |
| D-018 | 28/11/2026 | Testes ponta a ponta com Playwright em `channel: 'chrome'` | O Chromium do Playwright não tem encoder H.264 | Chromium padrão do Playwright | Aceita |
| D-019 | 28/11/2026 | Fixtures de teste com letras fictícias | O repositório é público. Letras têm direitos autorais. | Letras reais nas fixtures | Aceita |
| D-020 | 28/11/2026 | Manter o pedido ao Claude por copiar e colar, no painel “Avançado” | O recurso não tem custo. O painel evita confusão para o voluntário. | Remover; integração por API paga | Aceita |
| D-021 | 28/11/2026 | O antigo documento `01` vira o `README.md` | O README é a porta de entrada do repositório | Manter o `01` separado | Aceita |
| D-022 | 28/11/2026 | Criar o `CLAUDE.md` em inglês, na norma STE-80 | Instruções em inglês usam menos tokens. A norma STE-80 evita ambiguidade. | Contexto em português | Aceita |
| D-023 | 28/11/2026 | Docs `02`, `03` e `04` na norma STE-80 (Prumo); README na norma STE-50 (Esquadro) | Os docs `02` a `04` são consulta de trabalho. O README explica o projeto. | Todos na STE-50 | Aceita |
| D-024 | 28/11/2026 | O agente de IA espera a aprovação do plano em tarefas que alteram mais de 3 arquivos | Tarefas grandes precisam de revisão antes da mudança. Tarefas pequenas seguem sem espera. | Aprovação em toda tarefa; nenhuma aprovação | Aceita |
| D-025 | 28/11/2026 | A permissão do autor para o fork é verbal e concedida. O trabalho no código começa. | O autor autorizou o fork em conversa. O registro por escrito fica pendente. | Esperar o registro por escrito | Aceita |
| D-026 | 28/11/2026 | O nome “v51” é a referência do projeto para o commit `ea122ef`. A tag `v51-original` aponta para esse commit. | Os docs analisaram o arquivo de `ea122ef`. O `index.html` desse commit tem o selo `v52` no título e no `sw.js`. A v51 do autor é o commit `66d7bf9`. | Tag `v52-original` com troca do nome nos docs; 2 tags | Aceita |
| D-027 | 28/11/2026 | O arquivo do Figma usa 3 páginas com seções no lugar de 7 páginas | O plano Starter do Figma permite 3 páginas. As seções mantêm os nomes da estrutura do `04`. No plano de estudante, a estrutura continua para manter o protótipo e os IDs das telas. | Plano pago do Figma; 7 páginas após a troca de plano | Aceita |
| D-028 | 28/11/2026 | O projeto segue sem arquivo `LICENSE` | Escolha do desenvolvedor. A permissão verbal do autor (D-025) autoriza o fork. Sem licença, o código continua com todos os direitos reservados ao autor. | Licença MIT combinada com o autor | Aceita |
| D-029 | 28/11/2026 | Adiar a linha de base (T0.01, T0.02) e as bibliotecas reais (T0.03) para a validação final | O desenvolvedor não tem acesso aos PCs e às bibliotecas agora. A tag `v51-original` preserva a v51, então a medição pode acontecer depois. Até lá, os testes de migração usam fixtures. | Parar o desenvolvimento até a medição | Aceita |
| D-030 | 28/11/2026 | Os quadros de referência (T1.06) comparam a v51 e o código novo ao vivo, no mesmo navegador. O teste serve a v51 da tag `v51-original` e põe um gancho de teste só na cópia servida. | A placa de vídeo, o sistema e as fontes mudam os pixels. No mesmo navegador, essas diferenças somem. As imagens não ficam no repositório. | PNGs da v51 gravados no repositório | Aceita |
| D-031 | 28/11/2026 | Os testes de unidade tiram as funções da v51 da tag `v51-original` com um parser (acorn) e comparam a saída com a do código novo | A v51 é a referência de comportamento. A comparação direta cobre mais casos que valores copiados à mão. | Valores esperados copiados à mão | Aceita |
| D-032 | 28/11/2026 | O T1.08 gera um slide com fundo de cor. A cena WebGL fica coberta pelo T1.06. | Sem placa de vídeo (CI), o Chrome desenha a cena por software (SwiftShader), e 1 slide leva mais de 5 minutos | Slide com cena no T1.08 | Aceita |
| D-033 | 28/11/2026 | Um conversor automático divide o script da v51 em módulos. O conversor usa análise de escopo (espree + eslint-scope). As variáveis que mais de 1 módulo reatribui ficam em `core/store.js`. As instruções de topo ficam em funções `setup*`, que o `main.js` chama na ordem original. | A divisão à mão de 6.040 linhas pode errar referências. O conversor resolve cada nome pelo escopo e gera os imports e os exports. | Divisão à mão; manter a IIFE em 1 arquivo | Aceita |
| D-034 | 28/11/2026 | O corpo do `index.html` fica em partes por tela (`src/ui/views/*.html`). Um plugin do Vite junta as partes no dev e no build. | Regra 12: 600 linhas por arquivo. O `dist/index.html` sai idêntico ao anterior. | Criar o HTML por JavaScript na abertura (muda a ordem de criação dos elementos) | Aceita |
| D-035 | 28/11/2026 | O build gera o service worker. A lista de cache tem todos os arquivos do site, e a versão é um hash do conteúdo. | Com arquivos separados, o cache em tempo de uso não guarda o bundle na primeira visita, e o app não abria offline. A versão por hash mantém o aviso “Nova versão disponível” a cada publicação. | vite-plugin-pwa ou Workbox (dependência nova e outro fluxo de atualização); lista fixa da v51 | Aceita |
| D-036 | 28/11/2026 | O `mp4-muxer` 5.2.2 vem do npm até a Etapa 3 (D-009) | É a mesma versão que a v51 embutia. O global `Mp4Muxer` sai do objeto `window`. | Manter a cópia embutida no HTML; trocar já pelo Mediabunny | Aceita |
| D-037 | 28/11/2026 | O app fica num endereço próprio, não no endereço do autor. No primeiro uso, o voluntário exporta a biblioteca na v51 e importa no app novo. | Escolha do desenvolvedor. O navegador guarda o IndexedDB por endereço: no endereço novo, a lista começa vazia. A importação preserva tudo (T1.09). | Publicar no endereço original do autor | Aceita |
| D-038 | 28/11/2026 | O app fica sem publicação por enquanto. O job `publicar` do CI só roda à mão (`workflow_dispatch`), na `main`. | Escolha do desenvolvedor. Um merge na `main` não publica nada sozinho (regra 2). | Publicação automática a cada merge na `main` | Aceita |
| D-039 | 28/11/2026 | Exceção à regra 3: a Etapa 2 começa com a Etapa 1 em validação. O checklist de paridade (5.4) e o T1.11 continuam pendentes. | Escolha do desenvolvedor. Os itens pendentes da Etapa 1 dependem dos PCs reais (D-029). Os testes automáticos da Etapa 1 continuam no CI e protegem a paridade. | Esperar o fim da validação da Etapa 1 | Aceita |
| D-040 | 28/11/2026 | Em memória, a música continua no formato da v51, com a mídia em data URL. No banco, cada data URL vira `{ "$media": id }` e a mídia fica num Blob. O id é o SHA-256 da data URL. | Só a camada de gravação muda: `render/`, `export/`, a exportação da biblioteca e o envio de música ficam iguais (paridade). O SHA-256 grava 1 vez a mesma imagem usada em vários slides. Uma data URL com base64 fora do padrão fica no texto, porque a volta precisa dar o mesmo texto. | URLs `blob:` em memória já na Etapa 2 (muda exportação e envio); id aleatório por mídia (sem deduplicação) | Aceita |
| D-041 | 28/11/2026 | Banco novo `slidesAnimadosDB` (Dexie), com as tabelas `songs`, `media` e `settings`. A migração roda 1 vez, numa transação só, com a marca `migracaoV51`. As chaves do `kv` da v51 vão para `settings`. O backup JSON da chave `library` fica em `settings`. O banco `slideStudioDB` não é apagado. | Uma migração interrompida não grava nada e recomeça na próxima abertura (T2.02). O banco antigo é uma segunda cópia de segurança. A gravação espera a leitura da biblioteca: uma lista vazia em memória não apaga músicas. | Mudar o banco `slideStudioDB` para a versão 2; apagar o banco antigo depois da migração | Aceita |
| D-042 | 28/11/2026 | Formato da pasta do grupo: `<id>.json` com `formato: "slides-holyrics-pasta-grupo"`, `versao: 1`, `updatedAt` e a música sem base64. As mídias ficam em `midia/<sha256>.<ext>`. Uma exclusão grava `excluida: true`. Cada PC guarda a data da última versão em comum. O conflito só existe quando os 2 lados mudaram; a versão mais recente vence. A outra vai para `<id>.conflito-AAAA-MM-DD-HHMMSS.json`, no formato de música da v51 (o botão “Importar” abre o arquivo). A música aberta no editor não muda pela pasta. | O Drive sincroniza arquivos pequenos mais rápido. Sem a marca de exclusão, uma música excluída volta pelo outro PC. Sem a data em comum, toda edição num PC só viraria conflito. O formato da v51 no arquivo de conflito usa uma tela que o voluntário já conhece. | 1 arquivo com a mídia em base64 dentro; conflito sempre que as datas diferem; apagar o arquivo na exclusão | Aceita |
| D-043 | 28/11/2026 | Dependências novas: `dexie` 4 (app) e `fake-indexeddb` 6 (testes). Os testes de unidade da pasta usam uma pasta falsa em memória. O e2e usa uma pasta do OPFS no lugar do seletor de pasta do Windows. | D-010 escolheu o Dexie. O seletor de pasta não abre no Playwright; o OPFS tem a mesma API de arquivos. Nenhuma requisição nova a outra origem (regra 8). | IndexedDB sem biblioteca; testes só manuais da pasta | Aceita |
| D-044 | 28/11/2026 | Exceção à regra 3: a Etapa 3 começa com a Etapa 2 em andamento e a Etapa 1 em validação. Ficam pendentes o T2.06, o T2.07, a decisão do critério de 25% e os itens da D-039. | Escolha do desenvolvedor. Os itens pendentes dependem dos PCs reais (D-029). Os testes automáticos das etapas 1 e 2 continuam no CI e protegem a paridade. | Esperar o fim das etapas 1 e 2 | Aceita |
| D-045 | 28/11/2026 | Mediabunny 1.66.5 no lugar do `mp4-muxer` (implementa D-009). A gravação usa o `CanvasSource`, com quadro-chave a cada 2 s, como na v51. Fast Start: `in-memory` na memória e `reserve` na pasta; o `moov` fica antes do `mdat`, como no MP4 da v51. O vídeo de fundo é lido com `VideoSampleSink.samplesAtTimestamps`, em sequência. Os tempos de cada quadro e do loop sem emenda ficam em `core/videoLoop.ts`. | O mesmo arranjo do arquivo da v51 evita mudar o que o Holyrics recebe (o comportamento do Holyrics com outro arranjo é DESCONHECIDO). A leitura em sequência evita 1 `seek` por quadro. | `mp4-muxer` com `seek` no `<video>`; Fast Start `false` (`moov` no fim do arquivo) | Aceita |
| D-046 | 28/11/2026 | Geração num Web Worker de módulo (`export/genWorker.js`), 1 por sessão. A thread principal monta os slides, as opções e a mídia (Blob ou File). O worker carrega as fontes, calcula o plano do slide, desenha (cenas WebGL2 num `OffscreenCanvas`) e grava. A prévia na tela recebe o canvas por `transferControlToOffscreen`. O mesmo código (`export/renderSlide.js`) roda no worker e na thread principal. Reserva na thread principal: sem `OffscreenCanvas`, sem `transferControlToOffscreen` ou sem Worker; sem resposta do worker em 8 s; sem WebGL2 no worker numa música com cena; falha do worker num slide. Na thread principal, o Mediabunny carrega só na reserva. | A interface responde durante a geração (T3.01). Um worker por sessão guarda as cenas compiladas e as fontes. A prévia continua igual à da v51. Um código só para os 2 lugares evita diferença entre eles. | Worker sem prévia na tela; 1 worker por slide; manter a thread principal com pausas a cada 40 ms | Aceita |
| D-047 | 28/11/2026 | Encoder H.264: primeiro pela placa de vídeo (`prefer-hardware`). Se a placa não tem o encoder, ou se ele falha num slide, o slide é gravado pelo processador (`prefer-software`). Os perfis H.264 seguem a ordem da v51. | A placa de vídeo grava mais rápido. A reserva pelo processador evita perder o slide (tarefa 6). | Só `no-preference`, como na v51; só `prefer-hardware`, sem reserva | Aceita |
| D-048 | 28/11/2026 | Gravação em fluxo na pasta “Slides prontos”: o Mediabunny grava direto no arquivo. O Chrome grava num arquivo temporário e só troca o arquivo no fim do slide. Num cancelamento ou erro, a escrita é descartada; o arquivo antigo fica como estava, e um arquivo novo (vazio) é apagado. Um erro de escrita no disco grava o slide de novo na memória (como a v51). “Cancelar”: a interface não espera o worker. O arquivo vazio sai depois da confirmação do worker. Um vídeo já gravado na pasta quando o cancelamento chega fica na lista. | O MP4 não fica inteiro na memória. No começo do slide, o encoder pode ocupar o worker por mais de 200 ms; sem esperar o worker, o “Cancelar” responde em menos de 40 ms. Na v51, um vídeo pronto no instante do cancelamento era descartado; na pasta, o arquivo já está gravado e completo. | Gravar o Blob inteiro no fim (v51); esperar a confirmação do worker; encerrar o worker no cancelamento | Aceita |
| D-049 | 28/11/2026 | Fontes sob demanda: a abertura do app não carrega fontes. A página usa `document.fonts.load` só com as fontes do slide. O worker lê as regras `@font-face` do `render/fonts.css` e cria cada `FontFace` com o endereço da pasta `fonts/` da página. O service worker continua com todas as fontes no cache. | Menos trabalho na abertura. Uma lista só de fontes para a página e para o worker. O pedido do worker passa pelo service worker, então a geração funciona sem internet. | Lista de fontes repetida em TypeScript; enviar os arquivos de fonte da página para o worker | Aceita |
| D-050 | 28/11/2026 | Remoção do modo compatível (implementa D-012). Sem WebCodecs ou sem encoder H.264, o app mostra “Este navegador não grava os vídeos. Use o Chrome ou o Edge atualizado.” e não gera nada. Um slide com erro é pulado com aviso, como no erro do modo compatível da v51. Saem o ffmpeg.wasm (unpkg), o MediaRecorder, o `prepareSlide` e o `pastaVideo`. O JSZip continua. A regra 8 do `CLAUDE.md` perde o ffmpeg.wasm. | O app exige Chrome ou Edge (D-012). Menos uma requisição a outra origem. | Manter o modo compatível como reserva | Aceita |
| D-051 | 28/11/2026 | Testes da Etapa 3. O T3.01 observa 8 s da geração da cena e cancela. O T3.03 é um spec do Playwright (`BENCH=1`) que mede a v51 (`E2E_TARGET=v51`) e o app no mesmo PC. O vídeo de fundo dos testes é criado pelo Mediabunny dentro da página. O T3.07 desenha num worker de teste (`tests/e2e/reference/ref-worker.js`), com o mesmo `render-ref.js` do T1.06. | No CI, a placa de vídeo é por software: 1 quadro da cena leva cerca de 1,6 s, e o slide inteiro levaria 4 min. O repositório não guarda vídeo. O mesmo PC e o mesmo comando dão uma comparação justa com a linha de base. | Gerar o slide inteiro com cena no CI; medidor colado no Console; vídeo de teste no repositório | Aceita |
| D-052 | 28/11/2026 | Exceção à regra 3 e à D-016: a Etapa 4 começa com as etapas 2 e 3 em andamento, a Etapa 1 em validação e o protótipo do Figma sem aprovação e sem teste com voluntários. Ficam pendentes as tarefas 1 e 2 da seção 8.1 do `02`, o T4.06 e o T4.07. Os 2 itens do protótipo acontecem antes da tag `v2.0.0`. | Escolha do desenvolvedor. O grupo testa o protótipo e o app novo no mesmo encontro. Os testes automáticos das etapas 1 a 3 continuam no CI e protegem a paridade. | Esperar a aprovação do protótipo e o teste com voluntários | Aceita |
| D-053 | 28/11/2026 | Dependências novas da Etapa 4 (implementa D-015): `react` e `react-dom` 19, `lucide-react` (ícones), `@fontsource-variable/inter` (fonte Inter em arquivo local), Tailwind CSS 4 com `@tailwindcss/vite`, `@vitejs/plugin-react` 4.7 (a última versão compatível com o Vite 6). Testes: `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` 6 e `@axe-core/playwright`. | Todos os arquivos vêm do npm e entram no build e no cache do service worker. Nenhuma requisição nova a outra origem (regra 8). O app continua offline (regra 9). | Fonte Inter do Google Fonts (requisição a outra origem); ícones em SVG copiados à mão; Vite 8 (troca de versão no meio da etapa) | Aceita |
| D-054 | 28/11/2026 | Transição da interface: a interface nova fica em `src/app/` e abre com `?ui=nova` durante a etapa. A interface da v51 (`src/ui/`) continua padrão até o último commit da etapa. Nesse commit, a interface nova vira padrão e a antiga sai. A geração, a fila e a pasta “Slides prontos” recebem a configuração e mandam os avisos por objetos (`export/exportCfg.js` e `export/genEvents.js`), sem ler a tela. As 2 interfaces usam o mesmo código de geração. | Os testes de paridade da v51 continuam válidos até a troca. Um código só de geração evita diferença entre as 2 interfaces. | Trocar a interface inteira de uma vez; manter as 2 interfaces depois da etapa | Aceita |
| D-055 | 28/11/2026 | Modelo da igreja e Perfil do telão: ficam no estado da biblioteca, no campo `modeloIgreja` (registro `meta` da tabela `settings`). O modelo tem fontes, cor da letra, animação, efeito, revelação, desenho da letra, fundo padrão, velocidade do fundo e logo opcional (imagem até 512 KB). O perfil tem a resolução e a área segura. Uma música nova recebe uma cópia do modelo na criação. O logo entra no MP4 só quando o modelo tem logo. | O registro `meta` já guarda as configurações da v51 e entra no backup. Sem modelo, a música nova nasce igual à da v51. | Tabela nova no Dexie (muda o esquema); modelo aplicado na geração (muda músicas antigas) | Aceita |
| D-056 | 28/11/2026 | Repertório e Cortar vídeo (Etapa 5) aparecem no menu lateral desabilitados, com o selo “Em breve”. | O menu segue o protótipo. O voluntário não abre uma tela vazia. | Esconder os 2 itens; telas vazias | Substituída por D-065 |
| D-057 | 28/11/2026 | Perfil do telão padrão: 1920×1200 e área segura “Padrão da v51”. Na v51, o texto ocupa até 86% da largura no desenho reto (7% de margem de cada lado) e 88% no desenho solto. Uma área segura escolhida (de 2% a 15% por lado) vale para os 2 desenhos. O protótipo mostra 1920×1080 com 5%. | O padrão da v51 não muda os vídeos nem as assinaturas dos slides já gerados. | 1920×1080 com 5% (muda todos os vídeos novos) | Aceita |
| D-058 | 28/11/2026 | A prévia animada usa o mesmo plano do MP4 (`render/slidePlan.js`), com a velocidade, a entrada das linhas e a duração da geração. Na v51, a prévia usava a velocidade 1 e o MP4 usava a velocidade da aba Exportar (padrão 1,3): a prévia ficava mais rápida que o vídeo. | Critério 8.2: a prévia usa os mesmos tempos do MP4 (T4.05). O desenho do quadro não muda. | Manter a prévia da v51 | Aceita |
| D-059 | 28/11/2026 | Testes da Etapa 4. O T4.02 gera os 6 MP4 numa pasta do OPFS, com fundo de cor, 1280×720 e 6 s por slide, o mínimo do campo (no CI, a cena levaria minutos, D-032). A fixture repete o refrão: os testes desmarcam “Repetições (refrão) entram só uma vez” para ter 6 slides. O T4.03 usa o axe com as regras WCAG 2.1 A e AA. O T4.04 percorre o fluxo só com o teclado. O T4.05 compara a linha do tempo da prévia com a do MP4. Os testes de tela da v51 (`telas.spec.ts`) saem na troca da interface. Os testes das etapas 1 a 3 usam um driver (`tests/e2e/helpers/ui.ts`) que faz a mesma ação na v51 e na interface nova. | Os testes provam os critérios da seção 8.2 sem PC com placa de vídeo. As telas novas não existem na v51. | Gerar com cena no CI; comparar as telas novas com PNG do Figma | Aceita |
| D-060 | 28/11/2026 | A lista fixa de músicas sugeridas da v51 (“gospel mais tocadas de 2026”) não entra na interface nova. Os dados ficam no código (`ui/suggestions.js`): uma música criada pela sugestão guarda o preset, e o “Montar tudo sozinho” usa o fundo do refrão do preset. | A D-014 troca as listas fixas por etiquetas editáveis e repertório. A lista envelhece a cada ano. | Levar a lista para a tela Músicas | Aceita |
| D-061 | 28/11/2026 | A interface nova salva sozinha a música aberta (princípio 4 do `04`), com o atraso de 400 ms da v51. Uma música sem título e sem slides não entra na lista. Desfazer e refazer usam o histórico da v51 (60 passos); a digitação seguida no mesmo campo vira 1 passo. Na v51, a música só entrava na biblioteca pelo botão “Salvar música”. | Nenhuma perda de trabalho. O voluntário não precisa lembrar de salvar. | Manter o botão “Salvar música” | Aceita |
| D-062 | 28/11/2026 | Exceção à regra 3: a Etapa 5 começa com a Etapa 4 em validação, as etapas 2 e 3 em andamento e a Etapa 1 em validação. A etapa tem 3 partes, cada uma com testes escritos antes do código: cortar vídeo (9.1), repertório do culto (9.2) e estudo do Holyrics (9.3). As validações pendentes das etapas 1 a 4 continuam na lista de próximas ações. | Escolha do desenvolvedor. As funções novas usam a geração, a fila e a pasta já testadas no CI. O estudo do Holyrics não tem código antes do teste real. | Esperar o fim da validação da Etapa 4 | Aceita |
| D-063 | 28/11/2026 | Cortar vídeo (9.1). O corte usa o `Conversion` do Mediabunny num Web Worker (`export/cutWorker.js`), com a thread principal como reserva. Cada corte vai para o tempo exato de um quadro do arquivo (`alignToFrames`): o fim de uma parte é o início da seguinte. O Mediabunny copia os pacotes quando a parte começa num quadro-chave e recodifica quando o corte exige. As partes saem em H.264, sem áudio, com o índice no começo do arquivo, em `Slides prontos/<nome do arquivo>/01_PARTE_01.mp4`. Sem pasta, as partes vêm num ZIP (JSZip, como na geração). Parte mínima de 1 s; um resto menor junta com a parte anterior; até 99 partes. | Precisão de 1 quadro sem recodificar o vídeo inteiro. Os MP4 do app também não têm áudio: o fundo do Holyrics não usa som. O número com 2 dígitos segue o padrão dos slides. | Recodificar sempre (mais lento); cortar só nos quadros-chave (sem precisão de 1 quadro); manter o áudio; ffmpeg.wasm (requisição a outra origem, D-050) | Aceita |
| D-064 | 28/11/2026 | Repertório do culto (9.2). Os repertórios ficam no campo `repertorios` do estado da biblioteca (registro `meta`, como o modelo da igreja, D-055): id, data `AAAA-MM-DD`, nome opcional, ids das músicas em ordem e `updatedAt`. A exclusão vira marca (`excluido`). Uma música entra 1 vez por repertório. Na pasta do grupo, cada repertório vira `repertorios/<id>.json`, com `formato: "slides-holyrics-repertorio"` e `versao: 1`. A regra de conflito é a das músicas (D-042), com o arquivo `repertorios/<id>.conflito-<data>.json`. A subpasta só existe quando um PC tem repertório. “Gerar repertório” usa a fila da v51, na ordem do culto. | O esquema do Dexie não muda. A raiz da pasta continua só com as músicas: os PCs com a versão anterior ignoram a subpasta. A fila já tem os testes e o vigia da v51. | Tabela nova no Dexie; repertório dentro do arquivo de cada música; fila nova para o repertório | Aceita |
| D-065 | 28/11/2026 | Os itens “Repertório” e “Cortar vídeo” do menu lateral ficam habilitados e abrem as telas T06 e T09. Um item sem tela continua desabilitado com o selo “Em breve”. | As 2 telas existem (Etapa 5). | Manter o selo até a tag da Etapa 5 | Aceita |
| D-066 | 28/11/2026 | Estudo do Holyrics (9.3): o roteiro do teste e o registro ficam em `docs/05-estudo-holyrics.md`. Todos os resultados estão como DESCONHECIDO. Nenhuma função de integração entra no app antes do teste no PC do Holyrics. A decisão sobre a integração fica pendente. | Regra 15 do `CLAUDE.md`: nenhum comportamento do Holyrics sem teste real. | Integrar com base na documentação pública do Holyrics, sem teste | Pendente |
| D-067 | 29/11/2026 | O layout da interface funciona na largura de um iPhone, no Safari. Abaixo de 768 px, o menu lateral vira uma barra de abas embaixo da tela. A altura usa `100dvh`, a viewport tem `viewport-fit=cover`, e os campos de texto usam fonte de 16 px. O ambiente-alvo da geração dos MP4 continua o Chrome ou o Edge no desktop: o Safari do iPhone não tem a escolha de pasta, e a geração no iPhone não tem teste. O teste em `tests/e2e/responsivo.spec.ts` usa o Chrome com o tamanho do iPhone 13 (regra 11). | Pedido do desenvolvedor: a equipe abre o app no iPhone. | Tela separada para o celular; menu lateral recolhível com botão | Aceita |
| D-068 | 29/11/2026 | No iPhone, as 3 funções de pasta funcionam sem `showDirectoryPicker`. Repertório: cada música tem os botões "Gerar" e "Salvar em Arquivos". O app gera 1 música por vez. O botão manda os MP4 dessa música com `navigator.share`. Depois do envio, o app solta os vídeos da memória. Se o navegador não compartilha arquivos, o app baixa o ZIP de antes. Fundos em vídeo: o app usa `<input type="file" webkitdirectory multiple>`. Sem `webkitdirectory`, o input usa só `multiple`. O índice sai dos arquivos escolhidos. Os arquivos ficam só na memória. O app não grava o handle nem o índice. O usuário escolhe a pasta de novo em cada sessão. Pasta do grupo: o app mostra que a sincronização só funciona no computador e indica "Exportar backup" e "Importar". O fluxo do Chrome e do Edge no desktop não muda. O comportamento no Safari real é DESCONHECIDO: o teste usa o jsdom e o Chrome (regra 11). | Pedido do desenvolvedor: a equipe usa o app no iPhone (D-067). | Gerar o repertório inteiro na memória (muitos vídeos enchem a memória do iPhone); compartilhar sozinho, logo no fim da geração (o iOS só abre o compartilhar logo depois de um toque); guardar os arquivos de fundo no IndexedDB (ocupa o espaço do aparelho com cópias dos vídeos) | Aceita |
| D-069 | 30/11/2026 | Cada slide tem o campo `vAlign`: "Em cima", "Centro" ou "Embaixo". O padrão é "Centro", igual à v51. Em cima, o topo do bloco de texto fica a 8% da altura da borda de cima. Embaixo, a base do bloco fica a 8% da altura da borda de baixo. O espaço entre as linhas, a rotação e as animações não mudam. O ajuste fino do slide (`txtShift`) vale depois do alinhamento. O item da geração recebe `vAlign` só fora do centro. Por isso, a assinatura dos slides antigos não muda. O painel Avançado do slide tem o controle e o botão "Aplicar essa altura a todos os slides". | Pedido do desenvolvedor: a equipe quer escolher a altura das frases como num editor de texto. | Aumentar só o alcance do `txtShift` (o usuário teria de adivinhar a porcentagem para encostar na borda); posição por arrastar na prévia (mais trabalho e difícil no celular) | Aceita |
| D-070 | 30/11/2026 | A música tem o campo `defaultVAlign`: "Centro", "Em cima" ou "Embaixo". O controle "Altura do texto da música" fica no estilo da música. No painel Avançado, o slide tem a opção "Igual à música" e as 3 alturas. Sem `vAlign`, o slide segue a música. Com `vAlign`, inclusive "Centro", o slide vence a música. O botão "Aplicar essa altura a todos os slides" (D-069) sai, porque a altura da música faz o mesmo trabalho. O item da geração continua com `vAlign` só fora do centro. | Pedido do desenvolvedor: escolher a altura uma vez para a música inteira. | Manter só o botão de aplicar a todos (grava a altura em cada slide, e um slide novo não segue a escolha); altura global para todas as músicas (cada música pede uma altura diferente) | Aceita |
| D-071 | 24/12/2026 | O fork integra o histórico do repositório original até a v60 (commit `96349b5`) com um merge. Os conflitos ficam com a versão do fork: `index.html`, `src/pwa/sw.js` e a pasta `versoes/`. As funções da v55 à v60 não entram no código agora: 9 fundos novos, tema YouTube Music, fila com a configuração da aba Exportar e efeitos 3D na Parede de texto. A referência de paridade continua a v51 (tag `v51-original`). | Pedido do desenvolvedor: o pull request no repositório original estava com conflitos. | Rebase do fork sobre a v60 (reescreve 131 commits e os PRs já mergeados); portar a v55 à v60 antes do PR (trabalho grande, sem testes da v60) | Aceita |

## 5. Histórico

| Data | Evento | Resultado |
| --- | --- | --- |
| 26/11/2026 | Plano inicial do cortador de vídeos do Canva | Requisitos, custos e riscos definidos. Teste do Canva recomendado. |
| 28/11/2026 | Análise do repositório gerador-slides (v51, commit `ea122ef`) | Funcionalidades, dependências e limitações mapeadas |
| 28/11/2026 | Aprovação das decisões D-003 a D-020 | O projeto passa a evoluir o gerador-slides em 6 etapas |
| 28/11/2026 | Criação da documentação | Problema, etapas, status e design registrados |
| 28/11/2026 | Reorganização da documentação | `01` vira `README.md`; criação do `CLAUDE.md`; docs `02` a `04` na STE-80 |
| 28/11/2026 | Revisão da Lupa nos 5 arquivos | 12 correções aplicadas; regra de permissão do `CLAUDE.md` reforçada |
| 28/11/2026 | Início da Etapa 0 | Permissão verbal registrada (D-025). Tag `v51-original` (D-026). Pasta `versoes/` apagada. Docs renomeados para `02`, `03` e `04`. Ferramentas de teste em `tests/etapa0/`. |
| 28/11/2026 | Início do design no Figma | Arquivo “Slides Animados para o Holyrics — Design” criado com 3 páginas (D-027). Fundamentos (22 variáveis, 6 estilos de texto, 25 ícones), 15 componentes e telas T01 a T04 criados. O limite de chamadas do plano Starter interrompeu o trabalho. |
| 28/11/2026 | Conclusão da primeira versão do design | Time no plano de estudante. Telas T05 a T10, diagrama de fluxos (seção `03 Fluxos`) e protótipo “Fluxo principal” criados. |
| 28/11/2026 | Estados das telas e navegação do protótipo | 38 frames: todos os estados da seção 7 do `04`. Itens do menu lateral ligados no protótipo em todas as telas. |
| 28/11/2026 | Fim da Etapa 0 | Licença dispensada (D-028). Linha de base e bibliotecas reais adiadas para a validação final (D-029). |
| 28/11/2026 | Início da Etapa 1 | Testes de paridade escritos antes da mudança no código (D-030, D-031, D-032) |
| 28/11/2026 | Início da Etapa 2 | Exceção: a Etapa 1 continua em validação (D-039). Testes escritos antes do código. |
| 28/11/2026 | Etapa 2: código e testes | Banco Dexie com 1 registro por música e mídia em Blob (D-040, D-041). Migração da v51 com backup. Pasta do grupo com conflitos (D-042). 102 testes de unidade (cobertura de 96,3% em `src/core`) e 17 testes de ponta a ponta. Diferença de 0,000% nos quadros de referência. Tela “songs”: 0,244%, só pelo número “KB ocupados” do cartão de dados. Critério de 25% não atendido com a fixture de imagem (23,8%). |
| 28/11/2026 | Início da Etapa 3 | Exceção: a Etapa 2 continua em andamento e a Etapa 1 em validação (D-044). Testes escritos antes do código. |
| 28/11/2026 | Etapa 3: código e testes | Geração no Web Worker com reserva na thread principal (D-046). Mediabunny na gravação e na leitura do vídeo de fundo (D-045). Encoder pela placa de vídeo, com o processador como reserva (D-047). Gravação em fluxo na pasta (D-048). Fontes sob demanda (D-049). Modo compatível removido (D-050). 144 testes de unidade e 31 testes de ponta a ponta. Diferença de 0,000% nos quadros de referência, também no worker. Nenhuma long task durante a geração. “Cancelar” em menos de 40 ms. HTML inicial: 59 KB. |
| 28/11/2026 | Início da Etapa 4 | Exceção: as etapas 2 e 3 continuam em andamento, e o protótipo ainda não tem aprovação (D-052). Testes escritos antes do código. |
| 28/11/2026 | Etapa 4: código e testes | Interface em 3 passos em React + Tailwind (D-053), com as telas T01, T02, T03, T04, T05, T07, T08 e T10. A geração, a fila e a pasta recebem a configuração e mandam avisos por objetos (D-054). Modelo da igreja, perfil do telão, área segura e logo (D-055, D-057). Prévia com os tempos do MP4 (D-058). Salvamento automático (D-061). A interface da v51 saiu. 197 testes de unidade e de componente (cobertura de 98,2% em `src/core`). Testes de ponta a ponta: T4.02 a T4.04 passam; os testes das etapas 1 a 3 usam o driver da interface (D-059). |
| 28/11/2026 | Etapa 1: código e testes | 64 módulos em `src/` (D-033), `src/core` em TypeScript, CSS, shaders, fontes e miniaturas em arquivos próprios, HTML em partes (D-034), service worker do build (D-035), `mp4-muxer` do npm (D-036), CI no GitHub Actions. 58 testes de unidade (cobertura de 95,8% em `src/core`) e 16 testes de ponta a ponta. Diferença de 0,000% nos quadros de referência e nas telas. Etapa em validação. |
| 28/11/2026 | Início da Etapa 5 | Exceção: a Etapa 4 continua em validação (D-062). Testes escritos antes do código. |
| 28/11/2026 | Etapa 5: código e testes | Cortar vídeo com precisão de 1 quadro, no Web Worker (D-063). Repertório do culto com a fila e a pasta do grupo (D-064). Itens do menu habilitados (D-065). Roteiro do estudo do Holyrics, sem teste real (D-066). 253 testes de unidade e de componente (cobertura de 98,6% em `src/core`). 38 testes de ponta a ponta passam, com o T5.01 a T5.05 e a varredura axe das 2 telas novas (0 problemas graves ou críticos). Diferença de 0,000% nos quadros de referência. |
| 29/11/2026 | Layout responsivo | Interface no iPhone com Safari (D-067). A lista de músicas não tem mais espaço vazio no fim: a barra das músicas marcadas fica presa no rodapé da área de conteúdo. Os rótulos invisíveis (`sr-only`) não esticam mais a página na tela da música. 46 testes de ponta a ponta passam, com os 8 testes do layout. |
| 29/11/2026 | Pastas no iPhone | Sem `showDirectoryPicker`: "Salvar em Arquivos" por música no repertório, fundos por `<input type="file">` só na sessão e aviso na pasta do grupo (D-068). 266 testes de unidade e de componente passam, com 13 testes novos. 46 testes de ponta a ponta passam. |
| 30/11/2026 | Altura do texto por slide | "Em cima", "Centro" ou "Embaixo" no painel Avançado do slide (D-069). 275 testes de unidade e de componente passam, com 9 testes novos. Testes de ponta a ponta não executados. |
| 30/11/2026 | Altura do texto da música | "Altura do texto da música" no estilo da música, e "Igual à música" no slide (D-070). 279 testes de unidade e de componente passam, com 4 testes novos. Testes de ponta a ponta não executados. |
| 24/12/2026 | Integração do repositório original | Merge da v55 à v60 sem mudar os arquivos do fork (D-071). O PR no repositório original fica sem conflito. |

## 6. Como atualizar este documento

1. No início de uma etapa, mude o status para “Em andamento”.
2. Preencha a data de início da etapa.
3. Para uma decisão nova, adicione 1 linha na seção 4 com o próximo ID livre.
4. Para uma decisão alterada, marque a decisão antiga como “Substituída por D-0XX”.
5. Crie a decisão nova com o motivo da mudança.
6. No fim de uma etapa, preencha a data de fim e a versão.
7. Adicione 1 linha no histórico.
8. Atualize a “Última atualização” no topo.

Resultado esperado: o status, as decisões e o histórico mostram o estado real do projeto.

## 7. Glossário

- **Bloqueio** — fato externo que impede o início ou o fim de uma etapa.
- **Decisão** — escolha técnica ou de produto com motivo e alternativas registrados.
- **Linha de base** — tempos e tamanhos medidos na v51 antes de qualquer mudança.
- **MVP** — primeira versão do fork: app da v51 em módulos, com testes e CI.
- **v51** — versão original do gerador-slides, referência de comportamento.
