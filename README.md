# Gerador de Slides Animados

App (um único arquivo HTML) que cria vídeos de letra de música animada — um MP4 por slide — para importar como mídia no **Holyrics**. Feito para o ministério de louvor.

**Abrir o app:** https://duliriosystems.github.io/gerador-slides/

- Funciona no Chrome/Edge do computador (WebGL2 + WebCodecs). Pode ser **instalado como app** e **abre sem internet** depois da primeira visita.
- Sem login: quem abre o endereço usa o app, mas **cada pessoa vê só as músicas salvas no próprio navegador**.
- Para levar músicas de um aparelho a outro: **📤 Enviar** (uma música) ou **⭳ Exportar biblioteca** (tudo) e, no outro aparelho, **⭱ Importar**.

## Pastas

| Caminho | O que é |
|---|---|
| `index.html` | O app (versão atual). É o endereço acima. |
| `sw.js` | Service worker: abre offline e avisa "Nova versão disponível". |
| `manifest.webmanifest`, `icons/` | Dados para instalar como app, e ícones originais. |
| `docs/` | Planejamento do fork: etapas, status, decisões e design. |
| `tests/` | Testes e ferramentas de medição. |

As versões anteriores ficam nas tags do Git (por exemplo, `v51-original`), não numa pasta (decisão D-013).

## Publicar uma versão nova

Veja o `CLAUDE.md`. Em resumo: colocar o novo como `index.html`, subir o número da versão também em `sw.js`, fazer o commit na `main` e criar a tag da versão — o GitHub Pages publica sozinho em ~1 minuto.

## Licenças

As fontes embutidas (Anton, Bebas Neue, Archivo Black, Oswald, Alfa Slab One, Passion One, Alex Brush, Dancing Script, Yellowtail, Sacramento, Great Vibes, Pacifico, Inter, JetBrains Mono) são livres, sob a SIL Open Font License 1.1. O `mp4-muxer` embutido é MIT (Vanilagy).
