# Slides Animados para o Holyrics

App web que cria um vídeo MP4 animado por estrofe, pronto para usar como plano de fundo de cada slide no Holyrics. O projeto existe para o grupo da mídia da igreja produzir esses vídeos sem custo e sem conhecimento técnico.

> **App publicado:** [gerador-slides-dusky.vercel.app](https://gerador-slides-dusky.vercel.app/). Use o Chrome ou o Edge no computador para gerar os vídeos.
>
> **Status:** Etapa 5 de 5 em andamento. O código das etapas 1 a 4 está pronto e aguarda a validação nos computadores da igreja. Detalhes em [`docs/03-status-e-decisoes.md`](docs/03-status-e-decisoes.md).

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

A ideia continua útil para quem prefere o Canva. Por isso ela voltou na Etapa 5, na tela “Cortar vídeo”.

## 3. Base do projeto: gerador-slides

O [gerador-slides](https://github.com/duliriosystems/gerador-slides) resolve o problema inteiro: ele cria o slide e grava o MP4 no navegador, sem Canva e sem corte. Este projeto é a evolução desse app.

### O que o app original faz

1. Busca a letra (LRCLIB, lyrics.ovh, Vagalume opcional) ou recebe a letra colada.
2. Divide a letra em slides de N versos.
3. Aplica tipografia, animação de entrada e fundo (cor, imagem, 17 cenas WebGL2 ou vídeo de uma pasta).
4. Desenha cada quadro num canvas e codifica em H.264 com WebCodecs.
5. Grava um MP4 por slide numa subpasta por música.

### Como a versão v51 foi construída

A v51 é a versão original que serviu de base. Os testes ainda comparam o app novo com ela.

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

### Pontos fortes da v51

- A gravação quadro a quadro não depende da velocidade do PC.
- O app funciona offline como PWA.
- As cenas fecham o ciclo, por isso o loop no Holyrics não “pula”.
- O app mede o custo da cena e desenha em faixas em PC fraco.

### Limitações da v51

- O arquivo único dificulta ler, testar e revisar o código.
- A gravação trava a interface, porque roda na thread principal.
- Imagens e vídeos enviados ficam em base64 dentro da biblioteca.
- Cada navegador tem a sua biblioteca, então o grupo não compartilha as músicas.
- O autor descontinuou o `mp4-muxer` e indica o Mediabunny no lugar dele.

## 4. Solução

Este projeto é um fork do gerador-slides, feito com permissão verbal do autor. O app evolui em etapas pequenas, porque cada etapa precisa de testes antes da seguinte.

### O que mudou em relação à v51

| Item | v51 | Este projeto |
| --- | --- | --- |
| Código | Um `index.html` com 6.040 linhas de JavaScript | Módulos com 600 linhas ou menos por arquivo |
| Linguagem e interface | JavaScript, sem build | Vite e React, com `core/` e as telas em TypeScript |
| Testes | Ausentes no repositório | 279 testes de unidade e de componente, mais testes de ponta a ponta |
| Geração dos vídeos | Na thread da interface | Em um Web Worker, por isso a tela não trava |
| Biblioteca | Uma única chave no navegador | Um registro por música, com pasta compartilhada pelo grupo |
| Fontes | 34 em base64, dentro do HTML | 34 arquivos separados, carregados sob demanda |

### Funções novas

- **Fluxo em 3 passos:** Letra, Visual e Gerar.
- **Modelo da igreja:** define fontes, cores, fundo e logo para toda música nova.
- **Repertório:** reúne as músicas do culto por data e gera os vídeos em sequência.
- **Cortar vídeo:** divide um MP4 pronto em partes iguais ou por uma lista de tempos.
- **Altura do texto:** posiciona a letra em cima, no centro ou embaixo.
- **Layout para iPhone:** adapta as telas e troca a escolha de pasta, que não existe no Safari do iPhone.

### Etapas

| Etapa | Nome | Resultado para o grupo | Versão prevista | Situação |
| --- | --- | --- | --- | --- |
| 0 | Preparação | Permissão do autor e repositório | — | Concluída |
| 1 | **MVP** | O mesmo app da v51, agora modular e testado | `v1.0.0` | Em validação |
| 2 | Dados | Biblioteca leve e compartilhada pelo grupo | `v1.1.0` | Código pronto, falta validar |
| 3 | Desempenho | Geração sem travar a tela | `v1.2.0` | Código pronto, falta validar |
| 4 | Interface | Fluxo em 3 passos, modelo da igreja e prévia animada | `v2.0.0` | Em validação |
| 5 | Novas funções | Corte de vídeo, repertório e estudo do Holyrics | `v2.1.0` em diante | Em andamento |

### O que falta

- Medir o desempenho nos computadores reais do grupo.
- Testar os vídeos em loop no Holyrics.
- Testar a pasta compartilhada do Google Drive em 2 computadores.
- Fazer o teste de uso com 3 voluntários.
- Conferir as funções de pasta em um iPhone real.

Os critérios de aceitação e os testes de cada etapa estão em [`docs/02-etapas-e-criterios.md`](docs/02-etapas-e-criterios.md).

## 5. Arquitetura

O diagrama mostra a divisão entre a thread da interface e o Web Worker de geração.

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

A interface só envia a música e as opções ao worker. O worker desenha, codifica e grava cada MP4, por isso a tela continua responsiva durante a geração. Se o worker falha, a geração usa a thread principal como reserva.

### Estrutura de pastas

```text
src/
├── core/           # modelo de dados, layout e animação (sem DOM)
├── render/         # drawFrame, cenas WebGL2, carga de fontes
│   └── shaders/    # arquivos .glsl importados com ?raw
├── export/         # worker de geração, Mediabunny, fila
├── storage/        # Dexie, migração da v51, biblioteca em pasta
├── integrations/   # lyrics/, images/, claude/
├── app/            # telas, componentes e serviços em React
├── ui/             # funções de apoio da v51: tema, avisos e diagnóstico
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
| Dexie + Blob | Salvar só o que mudou, sem base64 |
| Biblioteca em pasta (`.json` por música) | O grupo compartilha músicas por uma pasta do Google Drive, sem servidor |
| React + Tailwind só na Etapa 4 | A interface mudou depois do MVP para não misturar duas mudanças grandes |

## 7. Como rodar

Para só usar o app, abra o [endereço publicado](https://gerador-slides-dusky.vercel.app/). Os passos abaixo servem para o desenvolvimento.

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
| `npm test` | Testes de unidade e de componente (Vitest). Parte deles compara `src/core` com a v51, por isso o clone precisa da tag `v51-original`. |
| `npm run test:coverage` | Testes de unidade com a cobertura de `src/core` (mínimo de 80%) |
| `npm run test:e2e` | Testes ponta a ponta, quadros de referência e telas, contra a v51 (Playwright, canal `chrome`) |
| `npm run typecheck` | Checagem de tipos do TypeScript |
| `npm run lint` | Análise estática do código |

### Variáveis de ambiente

Nenhuma. O app não usa chaves próprias. A chave da Vagalume é opcional e fica no navegador de cada usuário.

### Uso

1. Abra o app no Chrome ou no Edge.
2. Crie a música “Porque Ele Vive”.
3. No passo **Letra**, busque ou cole a letra e divida em slides.
4. No passo **Visual**, escolha o estilo e confira a prévia animada.
5. No passo **Gerar**, escolha a pasta “Slides prontos” e gere os vídeos.
6. No Holyrics, aplique cada MP4 como plano de fundo do slide correspondente.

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
| A permissão do autor é só verbal | O uso do código não tem prova escrita | Pedir o registro por escrito ao autor (D-025) |
| Migração quebra bibliotecas salvas | Voluntários perdem músicas | O app guarda um backup antes de migrar. Falta o teste com bibliotecas reais. |
| `OffscreenCanvas` com WebGL2 falha em PC antigo | Geração não funciona | A geração usa a thread principal como reserva |
| Chrome muda a File System Access API | Pastas deixam de funcionar | O app oferece o download em ZIP |
| Safari do iPhone não tem a escolha de pasta | As funções de pasta mudam no celular | O app usa “Salvar em Arquivos” no repertório (D-068). Falta o teste em um iPhone real. |
| App num endereço próprio, diferente do endereço do autor | O navegador guarda a biblioteca por endereço. No endereço novo, a lista começa vazia. | Na primeira vez, exportar a biblioteca na v51 e importar no app novo (D-037). |

## 10. Como contribuir

1. Leia a etapa atual em [`docs/03-status-e-decisoes.md`](docs/03-status-e-decisoes.md).
2. Crie uma branch com o nome `etapa-N/descricao-curta`, por exemplo `etapa-5/posicao-do-texto`.
3. Escreva ou atualize os testes antes de mudar uma regra de `core/`.
4. Abra um pull request que cite os critérios de aceitação atendidos.
5. Registre toda decisão nova em `docs/03-status-e-decisoes.md`.

Mensagens de commit seguem o padrão Conventional Commits, por exemplo `feat(export): grava MP4 em fluxo na pasta`.

## 11. Licença e créditos

O repositório não tem um arquivo `LICENSE` (decisão D-028). O autor do app original autorizou o fork verbalmente (D-025). Sem uma licença, os direitos do código original continuam com o autor, portanto fale com ele antes de reutilizar o código.

Créditos:

- App original: [gerador-slides](https://github.com/duliriosystems/gerador-slides), de Douglas Dulirio (duliriosystems).
- Evolução do fork: [Eduardo Machado](https://github.com/EduMachado07), com apoio do Claude na escrita do código. Os commits registram a coautoria.
- Fontes: projetos da SIL Open Font License 1.1.
- Gravação de vídeo: Mediabunny (MPL-2.0), de Vanilagy.

## 12. Glossário

- **Holyrics** — programa gratuito que exibe letras e versículos no telão da igreja.
- **Slide** — uma estrofe ou trecho da música, exibido de uma vez no telão.
- **WebCodecs** — API do navegador que codifica e decodifica vídeo quadro a quadro.
- **Muxer** — biblioteca que junta os pacotes de vídeo num arquivo MP4.
- **Web Worker** — script que roda em paralelo à página, sem travar a interface.
- **OffscreenCanvas** — canvas que pode ser usado dentro de um Web Worker.
- **Dexie** — biblioteca que simplifica o uso do IndexedDB, o banco de dados do navegador.
- **PWA** — site que pode ser instalado como app e abrir sem internet.

## 13. Fontes

- [gerador-slides no GitHub](https://github.com/duliriosystems/gerador-slides) — commit `ea122ef` (v51), analisado em 28/11/2026
- [Canva: baixar páginas como arquivos de vídeo separados](https://www.canva.com/help/download-video-as-separate-files/)
- [Holyrics: lista de recursos](https://holyrics.com.br/tips/features.html)
- [mp4-muxer: aviso de descontinuação](https://github.com/Vanilagy/mp4-muxer)
- [Mediabunny: introdução](https://mediabunny.dev/guide/introduction)
