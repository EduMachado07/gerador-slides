# Design no Figma — UX e UI por tela

Objetivo: especificar o arquivo do Figma, os fundamentos, os componentes e cada tela da nova interface (Etapa 4).

- **Leitor:** pessoa que desenha no Figma e desenvolvedor das telas em React.
- **Uso:** guia de criação do Figma e de revisão do protótipo.
- **Regra:** o protótipo recebe aprovação e teste com voluntários antes do código da Etapa 4 (decisão D-016).
- **Exemplo do documento:** a música “Porque Ele Vive (Harpa 545)”. A música tem 6 slides e o fundo “Amanhecer — Montanhas”.

## Sumário

1. [Princípios de UX](#1-princípios-de-ux)
2. [Pessoas e contexto de uso](#2-pessoas-e-contexto-de-uso)
3. [Fluxo principal](#3-fluxo-principal)
4. [Estrutura do arquivo no Figma](#4-estrutura-do-arquivo-no-figma)
5. [Fundamentos de UI](#5-fundamentos-de-ui)
6. [Componentes](#6-componentes)
7. [Telas](#7-telas)
8. [Protótipo e teste com voluntários](#8-protótipo-e-teste-com-voluntários)
9. [Entrega para o desenvolvimento](#9-entrega-para-o-desenvolvimento)
10. [Glossário](#10-glossário)

## 1. Princípios de UX

1. **Uma ação principal por tela.** Só 1 botão por tela tem destaque.
2. **Padrão correto.** O modelo da igreja define fontes, cores e animação. O voluntário muda só o necessário.
3. **Prévia do telão.** Toda escolha visual aparece na prévia, com a moldura do telão.
4. **Nenhuma perda de trabalho.** O app salva sozinho. O botão “Desfazer” fica sempre visível no editor.
5. **Linguagem do grupo.** Use “fundo”, “estrofe” e “telão”. Não use “codec”, “bitrate” ou “IndexedDB” fora do diagnóstico.

## 2. Pessoas e contexto de uso

| Pessoa | Perfil | Necessidade | Frequência |
| --- | --- | --- | --- |
| Voluntário da mídia | Jovem ou adulto sem formação técnica; às vezes novo no grupo | Preparar as músicas do próximo culto em 5 minutos por música | Semanal |
| Responsável pela mídia | Líder do grupo; configura e treina | Definir o modelo da igreja e as pastas; resolver problemas | Mensal |

Contexto de uso:

- Computador com Windows.
- Navegador Chrome ou Edge.
- Tela de 1366×768 a 1920×1080.
- Sala da mídia com pouca luz. O tema escuro é o padrão.
- O operador usa o Holyrics no culto. O app não participa do culto.

## 3. Fluxo principal

O diagrama mostra a tarefa mais comum: preparar uma música nova.

```mermaid
flowchart LR
    M[T01 Músicas] -->|Nova música| L[T02 Letra]
    L -->|Continuar| V[T03 Visual]
    V -->|Continuar| G[T05 Gerar]
    G -->|Pronto| H[Holyrics]
    V -.->|Avançado| A[T04 Avançado]
    M -.-> C[T07 e T08]
```

Fluxo com a música de exemplo:

1. O voluntário digita “Porque Ele Vive”.
2. O voluntário aceita a letra encontrada.
3. O voluntário mantém o estilo do modelo.
4. O voluntário confere a prévia.
5. O voluntário clica em “Gerar 6 vídeos”.

Meta: o voluntário conclui o fluxo em 5 minutos ou menos, sem ajuda.

## 4. Estrutura do arquivo no Figma

### Limites do plano Starter

O arquivo nasceu no plano Starter do Figma (decisão D-027). O plano Starter tem 2 limites:

- **Páginas:** no máximo 3 por arquivo.
- **Chamadas do agente de IA:** um número limitado de chamadas pela conexão do Figma com o Claude.

Regras para trabalhar com os limites:

- Use seções do Figma no lugar de páginas extras.
- Mantenha os nomes das seções iguais aos nomes da estrutura original.
- Em trabalho com agente de IA, junte várias telas em 1 chamada.
- Peça a captura de tela dentro da mesma chamada que cria a tela.

Em 28/11/2026, o time passou para o plano de estudante do Figma. O plano de estudante não tem o limite de 3 páginas. A estrutura de 3 páginas continua. Motivo: o protótipo e os IDs das telas ficam estáveis.

### Páginas e seções

| Página | Seção | Conteúdo |
| --- | --- | --- |
| `01 Fundamentos e componentes` | `00 Capa` | Nome do projeto, versão do design, status, mapa das páginas |
| `01 Fundamentos e componentes` | `01 Fundamentos` | Variáveis de cor, tipografia, espaçamento, raios, ícones, grade |
| `01 Fundamentos e componentes` | `02 Componentes` | Componentes com variantes e estados (seção 6) |
| `02 Telas e protótipo` | `03 Fluxos` | Diagrama do fluxo principal e dos fluxos secundários |
| `02 Telas e protótipo` | `04 Telas` | 1 frame por tela e por estado (seção 7) |
| `02 Telas e protótipo` | — | Protótipo: fluxo clicável “Fluxo principal” entre os frames da seção `04 Telas` |
| `99 Arquivo` | — | Versões descartadas, para consulta |

O protótipo fica na mesma página das telas. Motivo: o Figma liga só frames da mesma página.

### Convenções

- **Frame base:** 1440×900 (desktop).
- **Frame de conferência:** 1366×768. 1366×768 é a resolução do menor monitor do grupo.
- **Nome do frame:** `T03 Visual / padrão`, `T03 Visual / slide selecionado`, `T03 Visual / erro de fundo`.
- **Nome do componente:** igual ao nome do componente React. Exemplos: `Button`, `SlideCard`, `ScreenPreview`.
- **Auto layout:** obrigatório em todos os componentes e telas. Motivo: textos longos não quebram o layout.
- **Variáveis do Figma:** obrigatórias para todas as cores, espaços e raios. As telas não têm valores soltos.

## 5. Fundamentos de UI

Os valores desta seção são a proposta inicial. Se o teste com voluntários pede uma mudança, mude o Figma. Registre a mudança em [`03-status-e-decisoes.md`](03-status-e-decisoes.md).

### Cores (tema escuro padrão)

| Variável | Valor | Uso |
| --- | --- | --- |
| `bg/base` | `#0B0C10` | Fundo da aplicação (mesma cor da v51) |
| `bg/surface` | `#15171E` | Painéis e cartões |
| `bg/elevated` | `#1E2129` | Menus, modais, campos |
| `border/default` | `#2C303A` | Bordas e divisões |
| `text/primary` | `#F2F3F5` | Texto principal |
| `text/secondary` | `#A6ABB8` | Texto de apoio |
| `accent/primary` | `#F5B83D` | Ação principal e item selecionado. Texto sobre a cor: `#0B0C10`. |
| `status/success` | `#3DD68C` | Vídeo pronto; dados salvos |
| `status/warning` | `#F5A524` | Slide alterado; atenção |
| `status/danger` | `#F2555A` | Erro; ação de apagar |
| `status/info` | `#5AA9F5` | Dicas e avisos neutros |

Contraste medido sobre `bg/base`, `bg/surface` e `bg/elevated`:

| Cor do texto | Contraste mínimo medido |
| --- | --- |
| `text/primary` | 14,5:1 |
| `text/secondary` | 7,0:1 |
| `accent/primary` | 9,0:1 |
| `status/danger` | 4,8:1 |
| `#0B0C10` sobre `accent/primary` | 11,0:1 |

Regra: todo texto tem contraste de 4,5:1 ou mais. Confira cada par novo com um plugin de contraste.

### Tipografia

A interface usa a fonte Inter. As 34 fontes dos slides aparecem só na prévia e nos seletores de fonte.

| Estilo | Tamanho / altura (px) | Peso | Uso |
| --- | --- | --- | --- |
| `display` | 28 / 36 | 600 | Título da tela |
| `h1` | 22 / 28 | 600 | Título de seção |
| `h2` | 18 / 24 | 600 | Título de cartão ou painel |
| `body` | 15 / 22 | 400 | Texto padrão |
| `body-strong` | 15 / 22 | 600 | Rótulos e botões |
| `small` | 13 / 18 | 400 | Ajuda e metadados |

### Espaço, raios e grade

| Item | Valores |
| --- | --- |
| Espaçamento (px) | 4, 8, 12, 16, 24, 32, 48 |
| Raio de campos e botões | 6 px |
| Raio de cartões | 10 px |
| Raio de modais | 16 px |
| Menu lateral | 240 px de largura |
| Área de conteúdo | Margem de 32 px; espaço de 24 px entre colunas |
| Ícones | Lucide, 20 px, traço de 1,75 px |

Regra: todo ícone de ação tem um rótulo de texto ou uma dica.

## 6. Componentes

| Componente | Variantes | Estados |
| --- | --- | --- |
| `Button` | primário, secundário, fantasma, perigo; tamanhos M e L | normal, hover, foco, pressionado, desabilitado, em carregamento |
| `TextField` / `TextArea` | com rótulo, com ajuda, com contador | normal, foco, erro, desabilitado |
| `Select` / `SegmentedControl` | — | normal, foco, aberto, desabilitado |
| `Stepper` | 3 passos: Letra, Visual, Gerar | passo atual, concluído, futuro |
| `SongCard` | lista, grade | normal, hover, selecionado, “vídeos desatualizados” |
| `SlideCard` | com letra, sem letra (instrumental) | normal, selecionado, alterado, em geração, pronto, erro |
| `StylePicker` | cartões de estilo pronto com miniatura | normal, selecionado |
| `BackgroundPicker` | abas: Cenas, Vídeos da pasta, Imagem, Cor | vazio, em carregamento, selecionado, pasta sem permissão |
| `ScreenPreview` | 16:9 e 16:10, com área segura | parado, em reprodução, em carregamento |
| `ProgressList` | 1 linha por slide, com miniatura | na fila, em geração (%), pronto, erro, cancelado |
| `Drawer` | painel lateral direito de 400 px | aberto, fechado |
| `Modal` | confirmação, aviso | — |
| `Toast` | sucesso, erro, info | com ação “Desfazer”, sem ação |
| `Banner` | offline, nova versão, permissão de pasta | — |
| `EmptyState` | ilustração simples + texto + ação | — |

## 7. Telas

Cada tela tem 2 partes:

- **UX:** objetivo, tarefas e decisões do usuário.
- **UI:** regiões da tela e componentes.

### Estrutura comum

Todas as telas usam a mesma moldura:

- **Menu lateral (240 px):** Músicas, Repertório, Cortar vídeo, Configurações, Ajuda. O item atual usa `accent/primary`.
- **Topo da área de conteúdo:** título da tela, estado de salvamento (“salvo ✓”) e ações da tela.
- **Banners globais:** offline, nova versão disponível, pasta sem permissão. Os banners ficam acima do conteúdo.

---

### T01 — Músicas (biblioteca)

**UX**

- Objetivo: achar uma música ou criar uma música nova.
- Tarefas:
  - buscar pelo título;
  - abrir uma música;
  - criar uma música nova;
  - marcar 2 ou mais músicas e gerar pela fila.
- Decisão do usuário: abrir uma música existente ou criar uma nova.
- Informação de apoio: data da última edição e estado dos vídeos.

**UI**

- Topo: título “Músicas”, campo de busca, botão primário “Nova música”.
- Conteúdo: lista de `SongCard`.
- Cada `SongCard` mostra o título, o número de slides e a miniatura do fundo.
- Se uma música mudou depois da última geração, o `SongCard` mostra o selo “vídeos desatualizados”.
- Seleção múltipla: barra fixa no rodapé com “Gerar marcadas (3)” e “Enviar”.

**Estados**

- Vazio (primeiro uso): `EmptyState` com o botão “Criar primeira música”.
- Com músicas.
- Busca sem resultado.
- Biblioteca do grupo em sincronização.

**Critério do design:** no teste, um voluntário novo encontra o botão “Nova música” em 5 segundos ou menos.

---

### T02 — Passo 1: Letra

**UX**

- Objetivo: obter a letra correta, dividida em slides.
- Tarefas:
  - digitar o título;
  - aceitar uma letra encontrada ou colar a letra;
  - revisar a divisão em slides;
  - marcar um slide sem letra.
- Decisões: escolher a letra correta; escolher o número de versos por slide.
- Erros comuns: letra de outra versão da música; estrofe partida no meio.

**UI**

- Topo: `Stepper` com “Letra” como passo atual.
- Coluna esquerda: campo “Título da música”, resultados da busca e botão “Colar letra”.
- Os resultados da busca aparecem 1 a 1, com a fonte e as primeiras linhas.
- Coluna direita: lista de `SlideCard` só com texto.
- Controle “versos por slide”: 1, 2, 3 ou 4.
- Ações em cada slide: juntar com o próximo, separar, marcar como instrumental.
- Rodapé: botão primário “Continuar para Visual”.

**Estados**

- Busca em andamento.
- Letra encontrada.
- Nenhuma letra encontrada: a tela sugere colar a letra.
- Sem internet: a busca fica desabilitada; o botão “Colar letra” continua disponível.

**Critério do design:** com a música de exemplo, a tela mostra 6 slides de 2 versos sem ação extra.

---

### T03 — Passo 2: Visual

**UX**

- Objetivo: aplicar o visual correto para o telão.
- Tarefas:
  - escolher um estilo pronto;
  - trocar o fundo da música ou de um slide;
  - ver a prévia animada de cada slide.
- Decisões: estilo da música; fundo; exceções por slide.
- O modelo da igreja aplica um estilo na criação da música. O voluntário avança sem mudanças, se o estilo serve.

**UI**

- Topo: `Stepper` com “Visual” como passo atual.
- Centro: `ScreenPreview` grande, na proporção do perfil do telão, com área segura e botão ▶.
- Faixa inferior: `SlideCard` com a miniatura de cada slide.
- O slide selecionado aparece na prévia.
- Painel direito: `StylePicker` (estilos prontos) e `BackgroundPicker` (fundo da música).
- Link “Avançado”: abre o T04 para o slide selecionado.
- Rodapé: “Desfazer”, “Refazer” e botão primário “Continuar para Gerar”.

**Estados**

- Padrão.
- Slide selecionado.
- Prévia em reprodução.
- Fundo da pasta sem permissão.
- Cena sem suporte no PC: aviso com link para o diagnóstico.

**Critério do design:** sem ajuda, o voluntário entende que a prévia mostra a imagem do telão.

---

### T04 — Avançado do slide (painel)

**UX**

- Objetivo: ajustar 1 slide sem mudar o fluxo principal.
- Usuário típico: responsável pela mídia ou voluntário experiente.
- Tarefas:
  - trocar a fonte de cada linha;
  - destacar 1 palavra em cursiva;
  - mudar a animação, o efeito, a revelação, a pausa e a velocidade;
  - gerar o pedido de ajuda ao Claude.

**UI**

- `Drawer` à direita, com o título “Slide 3 de 6”.
- Grupos recolhíveis: Texto, Animação, Fundo do slide, Tempo, Ajuda do Claude.
- Valor padrão de cada campo: “Igual à música”. Motivo: o usuário identifica as exceções.
- Fim do painel: botão “Voltar ao padrão da música”.

**Estados**

- Sem alterações.
- Com alterações: o `SlideCard` recebe o selo `status/warning`.

---

### T05 — Passo 3: Gerar

**UX**

- Objetivo: gerar os MP4 e mostrar o local dos arquivos.
- Tarefas:
  - conferir a pasta de destino;
  - gerar todos os slides ou só os alterados;
  - acompanhar o progresso;
  - cancelar a geração.
- Decisão: gerar tudo ou só os slides alterados.
- A partir da Etapa 3, o usuário usa o app durante a geração.

**UI**

- Topo: `Stepper` com “Gerar” como passo atual.
- Pasta de destino: “Slides prontos / Porque Ele Vive”, com o botão “Trocar pasta”.
- Resumo: “6 vídeos · cerca de 1 minuto neste PC”.
- Botão primário: “Gerar 6 vídeos”.
- Se há slides alterados, a tela mostra a opção “Gerar só os 2 alterados”.
- `ProgressList` com 1 linha por slide e botão “Cancelar”.
- Fim da geração: mensagem de sucesso, botão “Abrir pasta” e dica de importação no Holyrics.

**Estados**

- Pronto para gerar.
- Geração em andamento.
- Concluído.
- Concluído com erros: lista dos slides com erro e botão “Tentar de novo”.
- Sem pasta: o app gera um ZIP.

**Critério do design:** durante a geração, o usuário vê o progresso de cada slide e o tempo restante.

---

### T06 — Repertório do culto (Etapa 5)

**UX**

- Objetivo: preparar todas as músicas de um culto de uma vez.
- Tarefas: criar um repertório com data; adicionar e ordenar músicas; gerar tudo pela fila.

**UI**

- Lista de repertórios por data.
- Repertório aberto: lista ordenável de músicas, com o estado dos vídeos.
- Botão primário: “Gerar repertório”.
- Progresso por música.

**Estados:** vazio; com músicas; geração em andamento; concluído.

Desenhe esta tela depois da aprovação do fluxo principal.

---

### T07 — Configurações: Modelo da igreja e Perfil do telão

**UX**

- Objetivo: definir o visual padrão de toda música nova.
- Usuário: responsável pela mídia.
- Tarefas:
  - escolher fontes, cores, logo opcional, animação e fundo padrão;
  - escolher a resolução do telão e a área segura.

**UI**

- Coluna esquerda: formulário em grupos (Tipografia, Cores, Animação, Fundo padrão, Telão).
- Coluna direita: `ScreenPreview` com um slide de exemplo. A prévia muda a cada alteração do formulário.
- Perfil do telão: `SegmentedControl` com 1920×1080 (16:9), 1920×1200 (16:10) e 1280×720.
- Área segura: controle da margem em %.
- Botão primário: “Salvar modelo”.

**Estados:** padrão do app; modelo personalizado; alterações sem salvar.

---

### T08 — Configurações: Pastas e dados

**UX**

- Objetivo: ligar as pastas do computador e cuidar dos dados.
- Tarefas:
  - escolher a pasta de fundos;
  - escolher a pasta “Slides prontos”;
  - escolher a pasta da biblioteca do grupo;
  - fazer o backup;
  - ver o espaço usado.

**UI**

- 3 cartões de pasta.
- Cada cartão mostra o nome da pasta, o estado da permissão e os botões “Escolher”, “Permitir” e “Esquecer”.
- Cartão de dados: número de músicas, espaço usado, proteção contra limpeza do navegador.
- Ações do cartão de dados: “Exportar backup” e “Importar”.

**Estados**

- Pasta não escolhida.
- Permissão pendente: banner de aviso.
- Pasta ligada.
- Navegador sem suporte a pastas: a tela indica o Chrome ou o Edge.

---

### T09 — Cortar vídeo (Etapa 5)

**UX**

- Objetivo: transformar 1 MP4 do Canva em 1 vídeo por estrofe.
- Tarefas:
  - escolher o arquivo;
  - cortar em partes iguais ou por tempos;
  - conferir as partes;
  - gravar na pasta.

**UI**

- Área para arrastar o arquivo.
- Dados do vídeo: duração e resolução.
- `SegmentedControl`: “Partes iguais” (campo em segundos) ou “Por tempos” (lista editável).
- Linha do tempo com as marcas de corte.
- Miniatura do primeiro quadro de cada parte.
- Botão primário: “Cortar em N partes”.
- `ProgressList` com 1 linha por parte.

**Estados:** vazio; arquivo carregado; corte em andamento; concluído; arquivo sem suporte.

---

### T10 — Ajuda e diagnóstico

**UX**

- Objetivo: resolver dúvidas sem o responsável e gerar um relatório técnico.
- Tarefas: ler uma dica; executar o diagnóstico do PC; copiar o relatório.

**UI**

- Busca na ajuda.
- Lista de tópicos curtos: 1 parágrafo e 1 print por tópico.
- Cartão “Diagnóstico deste PC” com o botão “Executar diagnóstico”.
- Resultado por item: placa de vídeo, encoder H.264, cenas, gravação de teste.
- Cada item usa `status/success` ou `status/danger`.
- Botão “Copiar relatório”.

**Estados**

- Antes do diagnóstico.
- Diagnóstico em execução.
- Sem problemas.
- Com problemas: cada problema mostra a ação sugerida.

## 8. Protótipo e teste com voluntários

Faça o teste antes da Etapa 4. Use o fluxo “Fluxo principal” da página `02 Telas e protótipo`.

1. Ligue as telas T01 → T02 → T03 → T05 com os dados da música de exemplo.
2. Ligue o T03 ao T04.
3. Convide 3 voluntários do grupo que não participaram do design.
4. Dê 1 tarefa: “Prepare a música Porque Ele Vive para o culto de domingo”.
5. Observe sem ajudar.
6. Anote os pontos de dúvida, os erros e as perguntas.
7. Meça 3 valores por voluntário: conclusão (sim ou não), tempo e número de erros.
8. Corrija o protótipo.
9. Registre as mudanças em [`03-status-e-decisoes.md`](03-status-e-decisoes.md).

Meta: 2 ou mais voluntários concluem a tarefa em 5 minutos ou menos, sem ajuda.

## 9. Entrega para o desenvolvimento

O design está pronto para a Etapa 4 quando todos os itens estão marcados:

- [ ] Todas as cores, espaços e raios são variáveis do Figma, com os nomes da seção 5.
- [ ] Todos os componentes da seção 6 existem, com variantes e estados.
- [ ] As telas T01 a T05, T07, T08 e T10 têm 1 frame por estado listado.
- [ ] Os nomes dos componentes no Figma são iguais aos nomes dos componentes React.
- [ ] Os textos das telas estão finais, em português, sem “lorem ipsum”.
- [ ] O teste com 3 voluntários atingiu a meta da seção 8.
- [ ] Todos os pares de cor têm contraste de 4,5:1 ou mais.

## 10. Glossário

- **Área segura** — margem interna da tela que o projetor mostra sem corte.
- **Auto layout** — recurso do Figma que ajusta o tamanho e a posição dos elementos ao conteúdo.
- **Frame** — quadro do Figma que representa 1 tela em 1 estado.
- **Modelo da igreja** — conjunto de fontes, cores, animação e fundo padrão de toda música nova.
- **Perfil do telão** — resolução e área segura do projetor da igreja.
- **Prévia** — imagem animada do slide, igual ao MP4 final.
- **Token de design** — variável com nome fixo para 1 cor, 1 espaço ou 1 raio.
- **Usuário** — qualquer pessoa que usa o app: voluntário da mídia ou responsável pela mídia.
- **Voluntário** — membro do grupo da mídia sem formação técnica, usuário principal do fluxo em 3 passos.
