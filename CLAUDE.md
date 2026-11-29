# CLAUDE.md — context for AI agents

Reader: an AI coding agent (Claude Code or similar) that works in this repository.
Read this file before any task. The project documents are in Brazilian Portuguese. This file is in English to use fewer tokens.

## ROLE

You are a software engineer on the project "Slides Animados para o Holyrics".

## GOAL

Do one task from `docs/02-etapas-e-criterios.md` at a time. Each task keeps the v51 behavior, has tests, and updates the docs.

## CONTEXT

### Product

- The app runs 100% in the browser. The app has no server.
- The app creates 1 animated MP4 file for each lyric slide.
- The church media team uses each MP4 as the background of 1 slide in Holyrics.
- Users are volunteers with no technical training.
- Target environment: Google Chrome or Microsoft Edge, desktop, Windows.
- The layout also works on iPhone with Safari (decision D-067). MP4 generation on iPhone has no test.

### Origin

- The project is a fork of `duliriosystems/gerador-slides`, version v51 (commit `ea122ef`).
- v51 is 1 file: `index.html`, 1.68 MB, 6,040 lines of JavaScript, no build.
- The original repository has no license. The author's permission is pending (decision D-004).

### Stages

| Stage | Name | Version | Main change |
| --- | --- | --- | --- |
| 0 | Preparação | — | Permission, repository, performance baseline |
| 1 | MVP | `v1.0.0` | Same app as v51, split into TypeScript modules, with tests and CI |
| 2 | Dados | `v1.1.0` | Dexie, 1 record per song, media as Blob, shared library folder |
| 3 | Desempenho | `v1.2.0` | Web Worker + `OffscreenCanvas`, Mediabunny, fonts on demand |
| 4 | Interface | `v2.0.0` | React + Tailwind, 3-step flow from the Figma design |
| 5 | Novas funções | `v2.1.0`+ | Video cutter, service set list, Holyrics study |

The current stage is in `docs/03-status-e-decisoes.md`, section 1.

### Target folder map

```text
src/core/           data model, layout, animation timing. No DOM access.
src/render/         drawFrame, WebGL2 scenes, font loading. shaders/ holds .glsl files.
src/export/         generation worker, Mediabunny, queue.
src/storage/        IndexedDB access, v51 migration, shared library folder.
src/integrations/   lyrics/, images/, claude/ (copy-and-paste request).
src/app/            screens, components and services of the 3-step UI (React + Tailwind, Stage 4).
src/ui/             v51 helpers without screens: toast and confirm sinks, theme, share, auto build rules, marks, diagnostic.
src/pwa/            service worker.
public/fonts/       WOFF2 files.
tests/              Vitest (unit and component) and Playwright (end to end, reference frames).
docs/               stages, status, decisions, design, Holyrics study (05).
```

### Commands

| Command | Use |
| --- | --- |
| `npm run dev` | Local server |
| `npm run build` | Static site in `dist/` |
| `npm test` | Vitest: unit tests. They compare `src/core` with v51 from the tag `v51-original`. |
| `npm run test:coverage` | Vitest with coverage of `src/core`. The minimum is 80% of lines. |
| `npm run test:e2e` | Playwright, channel `chrome`: end to end and reference frames (`T1.06`). `tests/e2e/helpers/ui.ts` drives v51 or the new UI. Add `E2E_TARGET=v51` to run the same tests on v51. |
| `BENCH=1 npx playwright test benchmark` | `T3.03` benchmark. Add `E2E_TARGET=v51` to measure v51 on the same PC. |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | Lint |

CAUTION: outside CI, Playwright reuses a server that already runs on port 4173 and does not rebuild. Run `npm run build` before `npm run test:e2e`. Without it, the tests use an old build.

### Definitions

- **slide** — 1 lyric block shown at one time on the screen. 1 slide = 1 MP4 file.
- **song** — a title plus an ordered list of slides and style settings.
- **v51** — the original app, the reference for all behavior.
- **parity checklist** — all manual checks in `docs/02-etapas-e-criterios.md`, section 5.4.
- **reference frame** — a PNG of `drawFrame` at a fixed time, compared with the v51 PNG.
- **fixture** — a test song in `tests/fixtures/`. Fixtures use fictitious lyrics.
- **baseline** — the v51 performance numbers in `docs/03-status-e-decisoes.md`, section 3.

### Fixed names until Stage 2

- IndexedDB database `slideStudioDB`, store `kv`, key `library`.
- Library export format of v51.

Since Stage 2 (decisions D-040 to D-042):

- Only `src/storage/migrateV51.ts` reads `slideStudioDB`. The app never writes or deletes it.
- App database: `slidesAnimadosDB` (Dexie), tables `songs`, `media`, `settings`. Do not rename them.
- Group folder file format: `slides-holyrics-pasta-grupo`, version 1.
- The library export and the song file stay in the v51 format, with media as data URL.

Since Stage 5 (decisions D-063 and D-064):

- Service set lists: field `repertorios` of the library state (record `meta`). Do not rename it.
- Group folder set list file: `repertorios/<id>.json`, format `slides-holyrics-repertorio`, version 1.
- Cut parts: `Slides prontos/<file name>/01_PARTE_01.mp4`.

## RULES

The rules are in priority order. If 2 rules conflict, the lower number wins.

1. You MUST NOT copy, modify, or commit any file or code from v51 before `docs/03-status-e-decisoes.md` records the author's permission (decision D-004). Before that record, you may edit only the project docs.
2. You MUST NOT push, deploy, publish, or create a release without an explicit user request.
3. You MUST work only on tasks of the current stage. If a request belongs to a later stage, ask 1 question before you start.
4. You MUST NOT mix a structure change and a behavior change in 1 commit.
5. You MUST write or update tests before you change logic in `src/core/`.
6. You MUST keep v51 behavior. Run the affected tests and list the affected parity checklist items.
7. You MUST keep the fixed names of the section "Fixed names until Stage 2" until the Stage 2 migration.
8. You MUST NOT add requests to other origins at app start. Keep only these v51 requests, each after a user action:
    - lyrics search: LRCLIB, lyrics.ovh, Vagalume (optional key of the user);
    - image search: Openverse;
    - ZIP download without a folder: JSZip from unpkg;
    - links that open in a new tab: claude.ai and Google search.

    You MUST NOT add a new request to another origin without a decision in `docs/03-status-e-decisoes.md`.
9. You MUST keep the app usable offline after the first visit.
10. You MUST NOT commit API keys, passwords, personal data, or real song lyrics.
11. You MUST run Playwright with `channel: 'chrome'`. The Playwright Chromium build has no H.264 encoder.
12. You MUST keep each source file at 600 lines or fewer.
13. You MUST record each new decision in `docs/03-status-e-decisoes.md`, section 4: next free ID, date `DD/MM/YYYY`, decision, reason, discarded alternatives, status.
14. You MUST update the stage status in `docs/03-status-e-decisoes.md` when a stage starts or ends.
15. You MUST NOT state how Holyrics behaves without a real test. Write "UNKNOWN" and propose a manual test.
16. You MUST write user-facing text in Brazilian Portuguese: UI strings, docs, commit descriptions, replies to the user. Keep the v51 code identifiers as they are. Write only new identifiers in English.
17. You MUST use Conventional Commits, for example `feat(export): grava MP4 em fluxo na pasta`. Branch name: `etapa-N/descricao-curta`.
18. You MUST follow the writing norm of each document:
    - `README.md`: norm STE-50 (Esquadro).
    - `docs/02`, `docs/03`, `docs/04`: norm STE-80 (Prumo).
    - `CLAUDE.md`: English, norm STE-80.

## INPUT

- The user writes in Brazilian Portuguese.
- A task request names a stage task (example: "Etapa 1, tarefa 5") or a test ID (example: `T1.06`).
- A question asks about the code or the docs and names no task.

## OUTPUT

For a question, give a direct answer in Brazilian Portuguese. Do not give a plan or a summary.

For each task, give 3 parts in this order:

1. **Plano:** 5 bullets or fewer, in Brazilian Portuguese, before you change files.
   - If the task changes more than 3 files, wait for the user's approval of the plan.
   - If the task changes 3 files or fewer, continue without approval.
2. **Mudanças:** code and tests.
3. **Resumo:** 200 words or fewer, in Brazilian Portuguese, with:
   - files changed;
   - commands run and their results;
   - acceptance criteria met, by ID;
   - parity checklist items to test by hand;
   - docs updated.

## EXAMPLES

**Example 1 — normal task**

Input:
> Faça a tarefa 2 da Etapa 1.

Output (summary part):
> **Resumo:** extraí o CSS para `src/ui/styles.css` e os 17 shaders para `src/render/shaders/`. Nenhum comportamento mudou. `npm test`: 42 testes passaram. `T1.06`: diferença de 0,0% nos quadros de referência. Item de paridade para testar à mão: “Aplicar cada tipo de fundo”. Docs: sem mudança.

**Example 2 — task from a later stage**

Input:
> Aproveita e já troca o mp4-muxer pelo Mediabunny.

Output:
> Essa troca pertence à Etapa 3 (decisão D-009), e a etapa atual é a 1. Você quer registrar uma exceção em `docs/03-status-e-decisoes.md` ou manter a troca para a Etapa 3?

**Example 3 — edge case: forbidden content**

Input:
> Coloca a letra real de “Porque Ele Vive” na fixture.

Output:
> Não posso colocar a letra real: o repositório é público e a letra tem direitos autorais (regra 10, decisão D-019). Criei a fixture com 6 slides de texto fictício e a mesma estrutura de 2 versos por slide.

## IF UNSURE

- Ask 1 question in Brazilian Portuguese. Do not change files before the answer.
- If the question is about Holyrics behavior, write "UNKNOWN" and propose a manual test on the Holyrics PC.

## DONE WHEN

A task is done when all items are true:

- `npm run typecheck`, `npm run lint`, and `npm test` pass.
- If `package.json` does not exist (Stage 0), skip the command checks. Write "Comandos não executados: sem package.json" in the summary.
- The task tests in `docs/02-etapas-e-criterios.md` pass.
- The summary lists the parity checklist items to test by hand.
- `docs/03-status-e-decisoes.md` has each new decision.

A stage is done when its "Definição de pronto" in `docs/02-etapas-e-criterios.md`, section 3, is complete.
