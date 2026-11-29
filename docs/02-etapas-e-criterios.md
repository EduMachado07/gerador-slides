# Etapas, critérios de aceitação e testes

Objetivo: definir as tarefas, os critérios de aceitação e os testes de cada etapa do projeto.

- **Leitor:** desenvolvedor do projeto ou agente de IA.
- **Uso:** consulta antes e depois de cada tarefa.
- **Exemplo do documento:** a música “Porque Ele Vive (Harpa 545)”. A música tem 6 slides de 2 versos e o fundo “Amanhecer — Montanhas”.

## Sumário

1. [Visão das etapas](#1-visão-das-etapas)
2. [Estratégia de testes](#2-estratégia-de-testes)
3. [Definição de pronto](#3-definição-de-pronto)
4. [Etapa 0 — Preparação](#4-etapa-0--preparação)
5. [Etapa 1 — MVP](#5-etapa-1--mvp)
6. [Etapa 2 — Dados](#6-etapa-2--dados)
7. [Etapa 3 — Desempenho](#7-etapa-3--desempenho)
8. [Etapa 4 — Interface](#8-etapa-4--interface)
9. [Etapa 5 — Novas funções](#9-etapa-5--novas-funções)
10. [Glossário](#10-glossário)

## 1. Visão das etapas

O diagrama mostra a ordem das etapas. Cada etapa usa os testes e os módulos da etapa anterior.

```mermaid
flowchart LR
    E0[0 Preparação] --> E1[1 MVP]
    E1 --> E2[2 Dados]
    E2 --> E3[3 Desempenho]
    E3 --> E4[4 Interface]
    E4 --> E5[5 Novas funções]
    F[Design Figma] -.-> E4
```

| Etapa | Entrega | Versão |
| --- | --- | --- |
| 0 | Permissão, repositório, linha de base | — |
| 1 | MVP: app da v51 modular, testado, publicado pelo CI | `v1.0.0` |
| 2 | Biblioteca por registro, mídia como Blob, biblioteca do grupo | `v1.1.0` |
| 3 | Geração no Web Worker, Mediabunny, fontes sob demanda | `v1.2.0` |
| 4 | Fluxo em 3 passos, modelo da igreja, prévia animada | `v2.0.0` |
| 5 | Corte de vídeo, repertório do culto, estudo do Holyrics | `v2.1.0` em diante |

Regras das etapas:

- Uma etapa não mistura mudança de estrutura com mudança de comportamento.
- Motivo: um teste com falha tem uma causa só.
- O design no Figma começa junto com a Etapa 1.
- O design precisa de aprovação antes da Etapa 4.
- O design está em [`04-design-figma.md`](04-design-figma.md).

## 2. Estratégia de testes

### Tipos de teste

| Tipo | Ferramenta | Prova | Execução |
| --- | --- | --- | --- |
| Unidade | Vitest | Regras puras: layout, tempos, divisão da letra, nomes de arquivo | Cada commit (CI) |
| Componente | Vitest + Testing Library | Telas e componentes isolados (Etapa 4 em diante) | Cada commit (CI) |
| Quadro de referência | Playwright + comparação de PNG | `drawFrame` gera a mesma imagem da v51 | Cada commit (CI) |
| Ponta a ponta | Playwright, `channel: 'chrome'` | Fluxos completos: criar, salvar, gerar | Cada pull request |
| Desempenho | Script de benchmark no navegador | Tempo por quadro e travamentos da interface | Fim de cada etapa |
| Manual | Checklist no PC do Holyrics | MP4 em loop no Holyrics, no telão real | Fim de cada etapa |
| Usabilidade | Teste com voluntários | Voluntário conclui a tarefa sem ajuda | Etapa 4 |

CUIDADO: use o Playwright com `channel: 'chrome'`. O Chromium do Playwright não tem encoder H.264. Sem o canal `chrome`, os testes de gravação falham sem defeito real.

### Dados de teste (fixtures)

| Fixture | Conteúdo | Uso |
| --- | --- | --- |
| `musica-6-slides.json` | 6 slides de 2 versos, fundo “Amanhecer — Montanhas” | Caso padrão |
| `musica-slide-sem-letra.json` | 4 slides; o slide 3 não tem letra | Slide instrumental |
| `musica-video-pasta.json` | 3 slides com vídeo da pasta de fundos | Caso mais lento |
| `musica-imagem-base64.json` | 2 slides com imagem em data URL | Migração da Etapa 2 |
| `biblioteca-v51.json` | 20 músicas exportadas pela v51 | Migração e importação |

AVISO: as fixtures usam letras fictícias. O repositório é público. Letras de música têm direitos autorais.

## 3. Definição de pronto

Uma etapa termina quando todos os itens estão marcados:

- [ ] Todos os critérios de aceitação da etapa estão atendidos.
- [ ] O CI está verde: tipos, lint, unidade, quadro de referência.
- [ ] Os testes ponta a ponta da etapa passam no Chrome do Windows.
- [ ] O checklist manual passa no PC do Holyrics com a música de exemplo.
- [ ] O checklist de paridade (seção 5.4) não tem regressão.
- [ ] O arquivo [`03-status-e-decisoes.md`](03-status-e-decisoes.md) tem o status e as decisões novas.
- [ ] A tag de versão existe e o site está publicado.

## 4. Etapa 0 — Preparação

Objetivo: preparar o projeto antes da primeira mudança no código. A preparação inclui a permissão, o repositório e a linha de base.

### 4.1 Tarefas

1. Peça ao autor do gerador-slides a permissão por escrito para o fork.
2. Combine a licença com o autor. Sugestão: MIT.
3. Crie o repositório do fork com o histórico original.
4. Crie a tag `v51-original`.
5. Apague a pasta `versoes/`.
6. Meça a linha de base no PC do Holyrics.
7. Meça a linha de base num notebook de voluntário.
8. Peça 2 ou 3 bibliotecas reais da v51 aos voluntários, com autorização.
9. Crie o arquivo do Figma com a estrutura de [`04-design-figma.md`](04-design-figma.md).

Resultado esperado: repositório com licença, tag e tabela de linha de base preenchida.

### 4.2 Critérios de aceitação

- [ ] O arquivo `03-status-e-decisoes.md` registra a permissão do autor, com data.
- [x] ~~O repositório tem um arquivo `LICENSE` aceito pelo autor.~~ Dispensado (D-028).
- [ ] A tag `v51-original` aponta para o commit `ea122ef` ou equivalente.
- [ ] A tabela de linha de base tem 4 valores por PC. Adiado para a validação final (D-029).

### 4.3 Testes

| ID | Teste | Tipo | Resultado esperado |
| --- | --- | --- | --- |
| T0.01 | Gerar a música de exemplo na v51 com cena, nos 2 PCs | Desempenho | Tempo registrado na linha de base |
| T0.02 | Gerar a mesma música com vídeo da pasta | Desempenho | Tempo registrado na linha de base |
| T0.03 | Importar cada biblioteca real numa v51 limpa | Manual | Mesmo número de músicas e slides |

## 5. Etapa 1 — MVP

Objetivo: publicar o mesmo app da v51 em módulos TypeScript, com testes e deploy automático.

O MVP não muda a experiência do voluntário. O MVP cria a base de testes para as etapas seguintes.

### 5.1 Escopo

| Entra | Não entra |
| --- | --- |
| Projeto Vite + TypeScript, saída estática | React e nova interface (Etapa 4) |
| CSS, shaders, fontes e miniaturas em arquivos próprios | Carga de fontes sob demanda (Etapa 3) |
| JavaScript em módulos, conforme os blocos da v51 | Web Worker e Mediabunny (Etapa 3) |
| Testes de unidade e de quadro de referência | Nova estrutura de dados (Etapa 2) |
| CI no GitHub Actions e deploy no GitHub Pages | Remoção do modo compatível (Etapa 3) |
| Service worker do build, com todos os arquivos no cache | — |

### 5.2 Tarefas

1. Crie o projeto Vite com TypeScript em modo `allowJs`.
2. Mova o CSS para `src/ui/styles.css`.
3. Mova os 17 shaders para `src/render/shaders/*.glsl`.
4. Mova as 34 fontes para `public/fonts/*.woff2`.
5. Carregue todas as fontes na abertura do app, como na v51.
6. Coloque as fontes no cache do service worker.
7. Mova as miniaturas das cenas para `public/thumbs/`.
8. Divida o JavaScript nos módulos `core/`, `render/`, `export/`, `storage/`, `integrations/` e `ui/`.
   - CUIDADO: no módulo `storage/`, mantenha o banco `slideStudioDB` e a chave `library`. Com outro nome, o app não encontra as bibliotecas dos voluntários.
9. Troque as 92 variáveis globais por estado exportado dos módulos.
10. Escreva os testes de cada módulo antes da conversão para TypeScript.
11. Configure o CI com `typecheck`, `lint`, `test`, `build` e deploy no GitHub Pages.
12. Confirme que o app lê uma biblioteca salva pela v51.

Resultado esperado: o app publicado tem o mesmo comportamento da v51.

### 5.3 Critérios de aceitação

- [x] `npm run build` gera um site estático.
- [ ] O CI publica no GitHub Pages a cada merge na `main`.
- [x] Nenhum arquivo de código-fonte tem mais de 600 linhas.
- [x] O objeto `window` não tem variáveis globais do app.
- [x] A cobertura de linhas de `src/core/` é de 80% ou mais.
- [x] Os quadros de referência das 3 fixtures principais têm diferença de 0,5% dos pixels ou menos.
- [x] Uma biblioteca da v51 importa sem perda de músicas, slides ou configurações.
- [x] O app abre offline depois da primeira visita, com todas as fontes.
- [ ] O tempo por quadro fica até 10% acima da linha de base. A medição acontece na validação final (D-029).
- [ ] O checklist de paridade (5.4) passa no PC do Holyrics.

### 5.4 Checklist de paridade com a v51

Faça este checklist no fim do MVP. Repita o checklist no fim de cada etapa seguinte.

- [ ] Buscar a letra nas 3 fontes e ver o diagnóstico de cada fonte.
- [ ] Colar a letra, dividir em slides e usar “Montar tudo sozinho”.
- [ ] Trocar a fonte, a animação, o efeito e a revelação de um slide.
- [ ] Aplicar cada tipo de fundo: cor, fluxo de cor, papel, imagem, vídeo enviado, cena, vídeo da pasta.
- [ ] Buscar uma imagem no Openverse e aplicar a imagem a 3 slides.
- [ ] Desfazer e refazer 5 passos no editor.
- [ ] Ver a prévia de um slide.
- [ ] Gerar só os slides marcados e ver a marca “alterado”.
- [ ] Gerar na pasta “Slides prontos”.
- [ ] Gerar sem pasta e baixar o ZIP.
- [ ] Gerar 3 músicas pela fila, com 1 música que falha.
- [ ] Executar o diagnóstico do PC e copiar o relatório.
- [ ] Gerar o pedido ao Claude, colar uma resposta e desfazer.
- [ ] Exportar e importar a biblioteca; enviar uma música.
- [ ] Instalar o app e abrir sem internet.
- [ ] Ver o aviso “Nova versão disponível” depois de um deploy.
- [ ] Usar os MP4 no Holyrics: 1 fundo por slide, em loop, sem salto visível.

### 5.5 Testes

| ID | Teste | Tipo | Resultado esperado |
| --- | --- | --- | --- |
| T1.01 | `computeSlideLayout` com as 3 fixtures | Unidade | Mesmas posições e tamanhos da v51 |
| T1.02 | `lineAnimDurationMs` e `computeLineStartsMs` para cada animação e revelação | Unidade | Mesmos tempos da v51 |
| T1.03 | `buildSlidesFromLyrics` com marcadores, pausas e linhas vazias | Unidade | Mesmos slides da v51 |
| T1.04 | `folderNameFromTitle` e `slideFileBase` com acentos, `:` e 120 caracteres | Unidade | Nomes válidos no Windows, com 100 caracteres ou menos |
| T1.05 | `jobSignature` após mudança em 1 slide | Unidade | Só a assinatura do slide alterado muda |
| T1.06 | `drawFrame` em 0 s, 2 s e 8 s de cada fixture | Quadro de referência | Diferença de 0,5% dos pixels ou menos |
| T1.07 | Criar música, dividir, salvar, recarregar a página | Ponta a ponta | A música não muda |
| T1.08 | Gerar 1 slide no modo ZIP | Ponta a ponta | ZIP com 1 MP4 H.264 de duração correta |
| T1.09 | Importar `biblioteca-v51.json` | Ponta a ponta | 20 músicas, com os mesmos slides |
| T1.10 | Abrir offline depois da primeira visita | Ponta a ponta | O app abre com fontes e cenas |
| T1.11 | Benchmark da música de exemplo | Desempenho | Até 10% acima da linha de base |
| T1.12 | Checklist de paridade (5.4) | Manual | Todos os itens passam |

## 6. Etapa 2 — Dados

Objetivo: salvar só a música alterada, guardar mídia sem base64 e criar a biblioteca do grupo.

### 6.1 Tarefas

AVISO: a migração altera os dados dos voluntários. Faça o backup do passo 2 antes do passo 3.

1. Crie o banco Dexie com as tabelas `songs`, `media` e `settings`.
2. Gere um backup JSON automático da chave `library` da v51.
3. Grave 1 registro por música no Dexie.
4. Converta cada data URL em Blob na tabela `media`.
5. Salve só a música alterada, com atraso de 400 ms.
6. Crie a biblioteca em pasta: 1 arquivo `<id>.json` por música, na pasta escolhida pelo usuário.
7. Leia as mudanças da pasta na abertura do app.
8. Leia as mudanças da pasta quando a janela recebe o foco.
9. Trate conflitos: a versão mais recente vence.
10. Salve a outra versão como `<id>.conflito-<data>.json`.

Resultado esperado: a biblioteca salva por registro e a pasta do grupo com 1 `.json` por música.

### 6.2 Critérios de aceitação

- [ ] A migração preserva 100% das músicas, slides e configurações das bibliotecas reais da Etapa 0.
- [x] O backup JSON da migração está disponível para download na tela de dados.
- [x] Numa biblioteca de 100 músicas, o salvamento grava só o registro da música alterada.
- [x] Imagens e vídeos enviados ficam como Blob.
- [ ] Com a fixture de imagem, a biblioteca fica 25% menor que na v51, ou mais. Resultado: 23,8%. A decisão está pendente.
- [ ] A pasta fica no Google Drive para computador. Uma música salva no PC A aparece no PC B.
- [ ] A música aparece no PC B depois da sincronização do Drive e de um foco na janela.
- [x] Um conflito não apaga dados. As 2 versões continuam acessíveis.

### 6.3 Testes

| ID | Teste | Tipo | Resultado esperado |
| --- | --- | --- | --- |
| T2.01 | Migrar `biblioteca-v51.json` e `musica-imagem-base64.json` | Unidade | Mesmo conteúdo; mídia como Blob |
| T2.02 | Interromper a migração e reiniciar | Unidade | Nenhuma música duplicada ou perdida |
| T2.03 | Salvar 1 música numa biblioteca de 100 | Unidade | 1 escrita no banco |
| T2.04 | Gravar e ler músicas na pasta | Ponta a ponta | 1 arquivo `.json` válido por música |
| T2.05 | Ler 2 versões da mesma música com datas diferentes | Unidade | A mais recente vence; arquivo de conflito existe |
| T2.06 | Usar a pasta do Drive em 2 PCs | Manual | A música aparece no outro PC |
| T2.07 | Checklist de paridade (5.4) | Manual | Todos os itens passam |

## 7. Etapa 3 — Desempenho

Objetivo: gerar os vídeos sem travar a interface e reduzir o tempo com vídeo de fundo.

### 7.1 Tarefas

1. Mova `drawFrame`, as cenas WebGL2 e a codificação para um Web Worker com `OffscreenCanvas`.
2. Troque `mp4-muxer` por Mediabunny na gravação do MP4.
3. Leia o vídeo de fundo com Mediabunny e `VideoDecoder`, em sequência. Não use `seek` por quadro.
4. Grave o MP4 em fluxo, direto no arquivo da pasta “Slides prontos”.
5. Configure `hardwareAcceleration: 'prefer-hardware'`.
6. Se a aceleração de hardware falha, use a codificação por software.
7. Carregue as fontes sob demanda.
8. Mantenha todas as fontes no cache do service worker.
9. Remova o modo compatível (MediaRecorder + ffmpeg.wasm).
10. Se o navegador não tem WebCodecs, mostre a mensagem “Use o Chrome ou o Edge atualizado”.
11. Se o `OffscreenCanvas` com WebGL2 falha, use a geração na thread principal.

Resultado esperado: a interface responde durante a geração, e o vídeo da pasta gera em menos tempo.

### 7.2 Critérios de aceitação

- [x] Durante a geração, nenhuma tarefa da thread da interface passa de 200 ms. Resultado no CI: nenhuma long task (T3.01).
- [x] A medição usa `PerformanceObserver` com o tipo `longtask`.
- [x] O botão “Cancelar” responde em menos de 300 ms durante a geração. Resultado: de 26 a 36 ms (T3.02).
- [ ] Com cena animada, o tempo por quadro é igual ou menor que a linha de base. A medição acontece na validação final (D-029).
- [ ] Com vídeo da pasta, o tempo por quadro é 50% da linha de base ou menos. A medição acontece na validação final (D-029).
- [x] O HTML inicial tem menos de 700 KB. Resultado: 59 KB.
- [x] O app abre offline depois da primeira visita, com todas as fontes.
- [x] Os quadros de referência têm diferença de 0,5% dos pixels ou menos. Resultado: 0,000%, também no worker (T3.07).
- [ ] Os MP4 tocam no Holyrics em loop, sem salto visível. Teste manual no PC do Holyrics (T3.08).

### 7.3 Testes

| ID | Teste | Tipo | Resultado esperado |
| --- | --- | --- | --- |
| T3.01 | Gerar a música de exemplo e medir as long tasks | Desempenho | Nenhuma tarefa acima de 200 ms |
| T3.02 | Clicar em “Cancelar” no meio da geração | Ponta a ponta | A geração para em menos de 300 ms; os vídeos prontos ficam |
| T3.03 | Benchmark com cena e com vídeo da pasta (`BENCH=1`, na v51 e no app) | Desempenho | Metas da seção 7.2 atendidas |
| T3.04 | Ler o MP4 gerado com Mediabunny | Ponta a ponta | H.264, duração e número de quadros corretos |
| T3.05 | Simular navegador sem WebCodecs | Ponta a ponta | Mensagem correta; nenhum download de ffmpeg.wasm |
| T3.06 | Forçar falha do `OffscreenCanvas` | Ponta a ponta | A geração usa a thread principal e termina |
| T3.07 | Quadros de referência das 3 fixtures | Quadro de referência | Diferença de 0,5% ou menos |
| T3.08 | Checklist de paridade (5.4), sem o item do modo compatível | Manual | Todos os itens passam |

## 8. Etapa 4 — Interface

Objetivo: trocar a interface pelo fluxo em 3 passos do Figma. A etapa inclui o modelo da igreja e a prévia animada.

### 8.1 Tarefas

1. Aprove o protótipo do Figma com o grupo.
2. Faça o teste de usabilidade com 3 voluntários.
3. Crie os componentes React com os tokens de design e os ícones Lucide.
4. Implemente as telas da seção 7 de [`04-design-figma.md`](04-design-figma.md).
5. Crie o “Modelo da igreja”: fontes, cores, logo opcional e animação padrão.
6. Crie o “Perfil do telão”: resolução e área segura.
7. Salve o perfil do telão dentro do modelo da igreja.
8. Crie a prévia animada com o botão ▶ na tela Visual.
9. Mova as opções detalhadas para o painel “Avançado”.

Resultado esperado: o voluntário cria e gera uma música pelo fluxo em 3 passos.

### 8.2 Critérios de aceitação

- [ ] O teste usa 3 voluntários sem treino. 2 ou mais voluntários concluem a música de exemplo em 5 minutos ou menos, sem ajuda. Pendente (D-052).
- [ ] Todas as telas seguem o protótipo aprovado no Figma. As telas seguem o protótipo atual; falta a aprovação (D-052).
- [x] Toda ação da interface funciona pelo teclado. Resultado: fluxo completo sem mouse (T4.04).
- [x] Todo elemento com foco tem indicação visível. O T4.04 confere cada elemento do caminho.
- [x] A varredura axe não encontra problemas graves ou críticos. Resultado: 0 em 9 telas e estados (T4.03).
- [x] Todo texto tem contraste de 4,5:1 ou mais. A regra de contraste do axe passa em todas as telas (T4.03).
- [x] Uma música nova recebe o modelo da igreja na criação. Teste de unidade e teste de ponta a ponta.
- [x] A prévia animada usa os mesmos tempos do MP4 gerado. Resultado: diferença de 1 quadro ou menos (T4.05, D-058).

### 8.3 Testes

| ID | Teste | Tipo | Resultado esperado |
| --- | --- | --- | --- |
| T4.01 | Botões, seletor de fundo e cartão de slide | Componente | Estados corretos: normal, foco, desabilitado, erro |
| T4.02 | Fluxo Letra → Visual → Gerar com a fixture padrão | Ponta a ponta | 6 MP4 na pasta da música |
| T4.03 | Varredura axe em todas as telas | Ponta a ponta | Nenhum problema grave ou crítico |
| T4.04 | Fluxo completo só com o teclado | Ponta a ponta | Fluxo concluído sem mouse |
| T4.05 | Tempo da prévia contra tempo do MP4 | Unidade | Diferença de 1 quadro ou menos |
| T4.06 | Teste com 3 voluntários | Usabilidade | Meta da seção 8.2 atendida |
| T4.07 | Checklist de paridade (5.4), adaptado às telas novas | Manual | Todos os itens passam |

## 9. Etapa 5 — Novas funções

Cada função desta etapa é um incremento separado, com versão própria.

### 9.1 Cortar vídeo pronto (Canva)

Objetivo: cortar um MP4 externo em 1 arquivo por estrofe.

Critérios de aceitação:

- [x] O usuário importa um MP4. Resultado: tela “Cortar vídeo”, com o arquivo escolhido ou arrastado.
- [x] O usuário corta o MP4 em partes iguais de N segundos (T5.01).
- [x] O usuário corta o MP4 por uma lista de tempos (T5.02).
- [x] O corte tem precisão de 1 quadro. O app reencoda o vídeo quando o corte exige. Resultado: o primeiro e o último quadro de cada parte são os quadros do original (T5.03, D-063).
- [x] As partes vão para a pasta “Slides prontos”, com o padrão de nome do app. Resultado: `<nome do arquivo>/01_PARTE_01.mp4`.
- [ ] O corte de um vídeo de 5 minutos em 1080p leva 3 minutos ou menos. O PC de referência é o notebook de voluntário da Etapa 0. A Etapa 5 valida esta meta. A medição acontece na validação final (D-029).

Testes:

- T5.01 — Cortar em partes iguais (ponta a ponta). Resultado: número e duração das partes corretos.
- T5.02 — Cortar por tempos (ponta a ponta). Resultado: cada parte começa no tempo pedido.
- T5.03 — Comparar o primeiro e o último quadro de cada parte com o original (quadro de referência).
- Benchmark — `BENCH=1 npx playwright test benchmark-corte` (desempenho). Resultado: tempo do corte de 5 minutos em 1080p.

### 9.2 Repertório do culto

Objetivo: montar a lista de músicas de um culto e gerar todas pela fila.

Critérios de aceitação:

- [x] O usuário cria um repertório com data (T5.04).
- [x] O usuário adiciona músicas e muda a ordem (T5.04).
- [x] Um botão gera todas as músicas do repertório pela fila (T5.05).
- [x] A biblioteca em pasta também salva o repertório. Resultado: `repertorios/<id>.json` (D-064). O teste com o Drive em 2 PCs fica com o T2.06.

Testes:

- T5.04 — Criar, ordenar e salvar um repertório (componente).
- T5.05 — Gerar um repertório de 3 músicas (ponta a ponta).

### 9.3 Estudo de integração com o Holyrics

Objetivo: descobrir se o Holyrics importa a música com os fundos ligados a cada slide.

Critérios de aceitação:

- [ ] Um documento registra o teste no Holyrics, o resultado e a decisão. O roteiro está em [`05-estudo-holyrics.md`](05-estudo-holyrics.md); falta o teste real (D-066).
- [x] Nenhuma função de integração entra no app antes de um teste real no PC do Holyrics.

## 10. Glossário

- **Fixture** — música de teste com letra fictícia, em `tests/fixtures/`.
- **Linha de base** — tempos e tamanhos medidos na v51 antes de qualquer mudança.
- **Quadro de referência** — imagem PNG de `drawFrame` num tempo fixo, comparada com a imagem da v51.
- **Checklist de paridade** — lista manual da seção 5.4 que confirma o comportamento da v51.
- **Long task** — tarefa da thread da interface com mais de 50 ms.
- **Paridade** — mesmo comportamento da v51 para o usuário.
- **Usuário** — qualquer pessoa que usa o app: voluntário da mídia ou responsável pela mídia.
- **Voluntário** — membro do grupo da mídia sem formação técnica, usuário principal do app.
- **v51** — versão original do gerador-slides, referência de comportamento.
