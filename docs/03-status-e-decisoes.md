# Status do desenvolvimento e registro de decisões

Objetivo: mostrar o estado do projeto e registrar cada decisão com data e motivo.

- **Leitor:** desenvolvedor do projeto, agente de IA e líderes do grupo da mídia.
- **Atualização:** no fim de cada etapa e a cada decisão nova.
- **Última atualização:** 28/11/2026.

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
| Fase | Etapa 2 em andamento: o código e os testes automáticos estão prontos. A Etapa 1 continua em validação (exceção D-039): faltam o checklist de paridade e a medição (D-029). O app fica sem publicação (D-038). |
| Etapa atual | Etapa 2 — Dados (Etapa 1 em validação, D-039) |
| Próxima entrega | MVP (`v1.0.0`), depois Dados (`v1.1.0`): 1 registro por música, mídia em Blob, pasta do grupo |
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

Próximas ações:

1. Etapa 2: executar o T2.06 (Drive em 2 PCs) e o checklist de paridade (T2.07). Decidir o critério de 25% (ver a tabela acima).
2. Validar a Etapa 1: abrir o pull request de `etapa-1/mvp`, conferir o CI, fazer o checklist de paridade (seção 5.4 do `02`) no PC do Holyrics e criar a tag `v1.0.0`. A publicação fica para quando o desenvolvedor pedir (D-038). Para os itens do checklist que dependem do site publicado, use `npm run build` e `npm run preview`.
3. Pedir ao autor o registro da permissão por escrito.
4. Fazer o teste do protótipo com 3 voluntários, conforme a seção 8 de [`04-design-figma.md`](04-design-figma.md).
5. Na validação final: medir a linha de base na v51 (tag `v51-original`) e executar o T0.03 com bibliotecas reais (D-029).

## 2. Status por etapa

| Etapa | Status | Início | Fim | Versão | Observação |
| --- | --- | --- | --- | --- | --- |
| 0 — Preparação | Concluída | 28/11/2026 | 28/11/2026 | — | Licença dispensada (D-028). Linha de base e bibliotecas reais adiadas (D-029). |
| 1 — MVP | Em validação | 28/11/2026 | — | `v1.0.0` | Código e testes prontos (D-030 a D-037). Faltam o checklist 5.4 e o T1.11 (D-029). Sem publicação (D-038). |
| 2 — Dados | Em andamento | 28/11/2026 | — | `v1.1.0` | Começou com a Etapa 1 em validação (D-039). Código e testes automáticos prontos (D-040 a D-043). Faltam o T2.06, o T2.07 e a decisão do critério de 25%. |
| 3 — Desempenho | Não iniciada | — | — | `v1.2.0` | — |
| 4 — Interface | Não iniciada | — | — | `v2.0.0` | O design no Figma começa antes |
| 5 — Novas funções | Não iniciada | — | — | `v2.1.0` em diante | — |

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
| 28/11/2026 | Etapa 1: código e testes | 64 módulos em `src/` (D-033), `src/core` em TypeScript, CSS, shaders, fontes e miniaturas em arquivos próprios, HTML em partes (D-034), service worker do build (D-035), `mp4-muxer` do npm (D-036), CI no GitHub Actions. 58 testes de unidade (cobertura de 95,8% em `src/core`) e 16 testes de ponta a ponta. Diferença de 0,000% nos quadros de referência e nas telas. Etapa em validação. |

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
