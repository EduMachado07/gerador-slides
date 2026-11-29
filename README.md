# Slides Animados para o Holyrics

App web que cria um vídeo MP4 animado por estrofe, pronto para usar como plano de fundo de cada slide no Holyrics. O projeto existe para o grupo da mídia da igreja produzir esses vídeos sem custo e sem conhecimento técnico.

> **Status:** planejamento concluído. Etapa atual: 0 — Preparação. O fork do gerador-slides aguarda a permissão do autor. Detalhes em [`docs/03-status-e-decisoes.md`](docs/03-status-e-decisoes.md).

<!-- Demo: inserir aqui um GIF da geração da música de exemplo quando o MVP estiver publicado. -->

**Exemplo usado neste README:** a música “Porque Ele Vive (Harpa 545)”, com 6 slides de 2 versos e fundo animado “Amanhecer — Montanhas”.

## Sumário

1. [Problema](#1-problema)
2. [Primeira ideia: cortar o vídeo do Canva](#2-primeira-ideia-cortar-o-vídeo-do-canva)
3. [Base do projeto: gerador-slides](#3-base-do-projeto-gerador-slides)
4. [Solução](#4-solução)
5. [Arquitetura](#5-arquitetura)
6. [Decisões principais](#6-decisões-principais)
7. [Como rodar](#7-como-rodar)
8. [Documentação](#8-documentação)
9. [Riscos](#9-riscos)
10. [Como contribuir](#10-como-contribuir)
11. [Licença e créditos](#11-licença-e-créditos)
12. [Glossário](#12-glossário)
13. [Fontes](#13-fontes)

## 1. Problema

O grupo da mídia da igreja quer mostrar cada estrofe das músicas com fundo e frase animados. O Holyrics exibe a letra no telão e aceita um plano de fundo diferente em cada slide. O grupo não tem uma ferramenta simples para produzir um vídeo por estrofe.

Requisitos do grupo:

| Requisito | Motivo |
| --- | --- |
| Um MP4 por estrofe | O Holyrics usa um arquivo por slide |
| Custo zero | A igreja não tem orçamento para software |
| Uso por voluntários sem formação técnica | O grupo muda e treina pessoas novas |
| Funcionar no computador do Holyrics | O culto não pode depender da internet |
| Visual padronizado | Todo culto deve ter a identidade da igreja |

## 2. Primeira ideia: cortar o vídeo do Canva

A primeira ideia era criar no Canva um vídeo com todas as estrofes e cortar esse vídeo em partes iguais num sistema web.

Problemas encontrados:

- A opção do Canva “Baixar páginas como arquivos separados” aparece só nos planos pagos e no plano para organizações sem fins lucrativos.
- O corte em partes iguais exige que todas as páginas do Canva tenham a mesma duração.
- Com a frase gravada no vídeo, uma palavra errada obriga a exportar e cortar de novo.

A ideia continua útil para quem prefere o Canva. Por isso ela volta como funcionalidade na Etapa 5 (“Cortar vídeo pronto”).

## 3. Base do projeto: gerador-slides

O [gerador-slides](https://github.com/duliriosystems/gerador-slides) resolve o problema inteiro: ele cria o slide e grava o MP4 no navegador, sem Canva e sem corte. Este projeto é a evolução desse app.

### O que ele faz

1. Busca a letra (LRCLIB, lyrics.ovh, Vagalume opcional) ou recebe a letra colada.
2. Divide a letra em slides de N versos.
3. Aplica tipografia, animação de entrada e fundo (cor, imagem, 17 cenas WebGL2 ou vídeo de uma pasta).
4. Desenha cada quadro num canvas e codifica em H.264 com WebCodecs.
5. Grava um MP4 por slide numa subpasta por música.

### Como ele está construído (versão v51)

| Item | Situação |
| --- | --- |
| Formato | Um único `index.html` de 1,68 MB, sem build |
| Código | 6.040 linhas de JavaScript, 297 funções, 92 variáveis globais |
| Fontes | 34 fontes em base64, 1,05 MB (62% do arquivo) |
| Dados | IndexedDB do navegador, toda a biblioteca numa única chave |
| Gravação | WebCodecs + `mp4-muxer`, quadro a quadro, na thread da interface |
| Modo compatível | MediaRecorder + ffmpeg.wasm baixado do unpkg (cerca de 31 MB) |
| Testes | Citados no código, mas ausentes no repositório |
| Licença | Sem arquivo `LICENSE` |

### Pontos fortes

- A gravação quadro a quadro não depende da velocidade do PC.
- O app funciona offline como PWA.
- As cenas fecham o ciclo, por isso o loop no Holyrics não “pula”.
- O app mede o custo da cena e desenha em faixas em PC fraco.

### Limitações

- O arquivo único dificulta ler, testar e revisar o código.
- A gravação trava a interface, porque roda na thread principal.
- Imagens e vídeos enviados ficam em base64 dentro da biblioteca.
- Cada navegador tem a sua biblioteca, então o grupo não compartilha as músicas.
- O autor descontinuou o `mp4-muxer` e indica o Mediabunny no lugar dele.

## 4. Solução

Fazer um fork do gerador-slides, com permissão do autor, e evoluir o app em etapas pequenas. Cada etapa termina com o app publicado e funcionando.

| Etapa | Nome | Resultado para o grupo | Versão |
| --- | --- | --- | --- |
| 0 | Preparação | Permissão do autor, repositório e linha de base de desempenho | — |
| 1 | **MVP** | O mesmo app da v51, agora modular, testado e publicado pelo CI | `v1.0.0` |
| 2 | Dados | Biblioteca leve e compartilhada pelo grupo | `v1.1.0` |
| 3 | Desempenho | Geração sem travar a tela e mais rápida com vídeo de fundo | `v1.2.0` |
| 4 | Interface | Fluxo em 3 passos, modelo da igreja e prévia animada | `v2.0.0` |
| 5 | Novas funções | Cortar vídeo do Canva, repertório do culto, estudo do Holyrics | `v2.1.0`+ |

O MVP não muda o que o voluntário vê. O MVP cria a base que torna as outras etapas seguras, porque cada mudança passa a ter testes e um build reproduzível. Os critérios de aceitação e os testes de cada etapa estão em [`docs/02-etapas-e-criterios.md`](docs/02-etapas-e-criterios.md).

## 5. Arquitetura

O diagrama mostra a divisão entre a thread da interface e o Web Worker de geração no fim da Etapa 3.

```mermaid
flowchart LR
    UI[Interface React] --> ST[storage: Dexie]
    UI --> INT[integrations: letra e imagem]
    ST -- postMessage --> CORE[core: layout e animação]
    CORE --> REN[render: OffscreenCanvas + WebGL2]
    REN --> EXP[export: Mediabunny + VideoEncoder]
    EXP --> DISCO[(Pasta Slides prontos)]
    DISCO -. fundos .-> REN
```

A interface só envia a música e as opções ao worker. O worker desenha, codifica e grava cada MP4, por isso a tela continua responsiva durante a geração.

### Estrutura de pastas (alvo)

```text
src/
├── core/           # modelo de dados, layout e animação (sem DOM)
├── render/         # drawFrame, cenas WebGL2, carga de fontes
│   └── shaders/    # arquivos .glsl importados com ?raw
├── export/         # worker de geração, Mediabunny, fila
├── storage/        # Dexie, migração da v51, biblioteca em pasta
├── integrations/   # lyrics/, images/, claude/
├── ui/             # telas e componentes
└── pwa/            # service worker
public/fonts/       # WOFF2 separados
public/thumbs/      # miniaturas das cenas
tests/              # Vitest (unidade) e Playwright (ponta a ponta, quadros de referência)
docs/               # etapas, status, decisões e design
```

## 6. Decisões principais

A lista completa, com data e motivo, está em [`docs/03-status-e-decisoes.md`](docs/03-status-e-decisoes.md).

| Decisão | Motivo |
| --- | --- |
| App web no navegador, sem servidor | Custo zero, offline e sem envio de vídeo pela internet |
| Usar o gerador-slides como base | Ele já resolve criação e corte numa ferramenta só |
| Vite + TypeScript | Módulos, tipos e build; o resultado continua um site estático |
| `core/` sem DOM | A lógica fica testável e serve ao worker e à prévia |
| Web Worker + `OffscreenCanvas` | A geração não trava a interface |
| Mediabunny no lugar de `mp4-muxer` | O `mp4-muxer` foi descontinuado |
| Dexie + Blob ou OPFS | Salvar só o que mudou, sem base64 |
| Biblioteca em pasta (`.json` por música) | O grupo compartilha músicas por uma pasta do Google Drive, sem servidor |
| React + Tailwind na Etapa 4 | Stack conhecida pelo desenvolvedor; entra depois do MVP para não misturar mudanças |

## 7. Como rodar

Os comandos abaixo valem a partir do MVP (Etapa 1). Até lá, o app em uso é a v51 do repositório original.

### Pré-requisitos

| Item | Versão | Motivo |
| --- | --- | --- |
| Node.js | 20.11 ou mais nova (o CI usa a 22) | Build com Vite e testes |
| Google Chrome ou Microsoft Edge | Versão atual, no computador | WebCodecs e acesso a pastas. Os testes de ponta a ponta usam o Google Chrome. |
| Holyrics | Versão atual | Uso final dos vídeos |

### Instalação

1. Clone o repositório.
2. Rode `npm install` na pasta do projeto.
3. Rode `npm run dev` e abra o endereço que o Vite mostra no terminal.

### Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor local com recarga automática |
| `npm run build` | Gera o site estático em `dist/` |
| `npm run preview` | Serve o build para teste local |
| `npm test` | Testes de unidade: comparam `src/core` com a v51 da tag `v51-original` (Vitest) |
| `npm run test:coverage` | Testes de unidade com a cobertura de `src/core` (mínimo de 80%) |
| `npm run test:e2e` | Testes ponta a ponta, quadros de referência e telas, contra a v51 (Playwright, canal `chrome`) |
| `npm run typecheck` | Checagem de tipos do TypeScript |
| `npm run lint` | Análise estática do código |

### Variáveis de ambiente

Nenhuma. O app não usa chaves próprias. A chave da Vagalume é opcional e fica no navegador de cada usuário.

### Uso

1. Abra o app no Chrome ou no Edge.
2. Crie a música “Porque Ele Vive” e busque ou cole a letra.
3. Escolha o estilo e confira a prévia.
4. Escolha a pasta “Slides prontos” e gere os vídeos.
5. No Holyrics, aplique cada MP4 como plano de fundo do slide correspondente.

Resultado: 6 arquivos MP4 em `Slides prontos/Porque Ele Vive/`, um por slide.

## 8. Documentação

| Arquivo | Conteúdo |
| --- | --- |
| [`docs/02-etapas-e-criterios.md`](docs/02-etapas-e-criterios.md) | Etapas, critérios de aceitação e testes |
| [`docs/03-status-e-decisoes.md`](docs/03-status-e-decisoes.md) | Status do desenvolvimento e registro de decisões com data e motivo |
| [`docs/04-design-figma.md`](docs/04-design-figma.md) | Design no Figma: fundamentos, componentes e UX/UI por tela |
| [`docs/05-estudo-holyrics.md`](docs/05-estudo-holyrics.md) | Estudo de integração com o Holyrics: roteiro do teste e registro do resultado |
| [`CLAUDE.md`](CLAUDE.md) | Contexto e regras para agentes de IA que trabalham no código |

## 9. Riscos

| Risco | Efeito | Resposta |
| --- | --- | --- |
| Autor não autoriza o fork | Projeto não pode publicar o código | Propor contribuições no repositório original ou reescrever sem copiar código |
| Migração quebra bibliotecas salvas | Voluntários perdem músicas | Exportar backup automático antes de migrar; testar com bibliotecas reais |
| `OffscreenCanvas` com WebGL2 falha em PC antigo | Geração não funciona | Manter caminho na thread principal como reserva até validar os PCs do grupo |
| Chrome muda a File System Access API | Pastas deixam de funcionar | Fallback para download em ZIP, já existente |
| App num endereço próprio, diferente do endereço do autor | O navegador guarda a biblioteca por endereço. No endereço novo, a lista começa vazia. | Na primeira vez, exportar a biblioteca na v51 e importar no app novo (D-037). A publicação só acontece à mão (D-038). |

## 10. Como contribuir

1. Leia a etapa atual em [`docs/03-status-e-decisoes.md`](docs/03-status-e-decisoes.md).
2. Crie uma branch com o nome `etapa-N/descricao-curta`.
3. Escreva ou atualize os testes antes de mudar uma regra de `core/`.
4. Abra um pull request que cite os critérios de aceitação atendidos.
5. Registre toda decisão nova em `docs/03-status-e-decisoes.md`.

Mensagens de commit seguem o padrão Conventional Commits, por exemplo `feat(export): grava MP4 em fluxo na pasta`.

## 11. Licença e créditos

A licença deste projeto depende do acordo com o autor do gerador-slides (decisão D-004). O arquivo `LICENSE` entra no repositório na Etapa 0.

Créditos:

- App original: [gerador-slides](https://github.com/duliriosystems/gerador-slides), de duliriosystems.
- Fontes: projetos da SIL Open Font License 1.1.
- `mp4-muxer` (MIT) e Mediabunny (MPL-2.0), de Vanilagy.

## 12. Glossário

- **Holyrics** — programa gratuito que exibe letras e versículos no telão da igreja.
- **Slide** — uma estrofe ou trecho da música, exibido de uma vez no telão.
- **WebCodecs** — API do navegador que codifica e decodifica vídeo quadro a quadro.
- **Muxer** — biblioteca que junta os pacotes de vídeo num arquivo MP4.
- **Web Worker** — script que roda em paralelo à página, sem travar a interface.
- **OffscreenCanvas** — canvas que pode ser usado dentro de um Web Worker.
- **OPFS** — sistema de arquivos privado do site no navegador.
- **PWA** — site que pode ser instalado como app e abrir sem internet.

## 13. Fontes

- [gerador-slides no GitHub](https://github.com/duliriosystems/gerador-slides) — commit `ea122ef` (v51), analisado em 28/11/2026
- [Canva: baixar páginas como arquivos de vídeo separados](https://www.canva.com/help/download-video-as-separate-files/)
- [Holyrics: lista de recursos](https://holyrics.com.br/tips/features.html)
- [mp4-muxer: aviso de descontinuação](https://github.com/Vanilagy/mp4-muxer)
- [Mediabunny: introdução](https://mediabunny.dev/guide/introduction)
