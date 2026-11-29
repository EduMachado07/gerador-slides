# Estudo de integração com o Holyrics

Objetivo: descobrir se o Holyrics importa uma música com o fundo ligado a cada slide. O estudo atende a função 9.3 da Etapa 5 (decisão D-066).

- **Leitor:** desenvolvedor do projeto e responsável pela mídia.
- **Uso:** roteiro do teste no PC do Holyrics e registro do resultado.
- **Situação:** o teste real não aconteceu. Todos os resultados estão como DESCONHECIDO.
- **Exemplo do documento:** a música de teste “Canção da Manhã (fictícia)”, da fixture `musica-6-slides.json`. A música tem 6 slides de 2 versos.

## Sumário

1. [Pergunta do estudo](#1-pergunta-do-estudo)
2. [Regras do estudo](#2-regras-do-estudo)
3. [Fluxo atual do grupo](#3-fluxo-atual-do-grupo)
4. [Hipóteses](#4-hipóteses)
5. [Preparação do teste](#5-preparação-do-teste)
6. [Roteiro do teste no PC do Holyrics](#6-roteiro-do-teste-no-pc-do-holyrics)
7. [Registro do resultado](#7-registro-do-resultado)
8. [Decisão](#8-decisão)
9. [Glossário](#9-glossário)

## 1. Pergunta do estudo

O Holyrics importa uma música com o fundo de cada slide já ligado ao MP4 do app?

- Se a resposta é “sim”, o app pode gerar o arquivo de importação junto com os MP4.
- Se a resposta é “não”, o voluntário continua a ligar cada MP4 ao slide à mão.

## 2. Regras do estudo

- Nenhuma função de integração entra no app antes do teste real no PC do Holyrics (critério da seção 9.3 do [`02`](02-etapas-e-criterios.md)).
- Este documento não afirma nenhum comportamento do Holyrics sem teste. Um item sem teste fica como DESCONHECIDO.
- O teste usa só a música de teste com letra fictícia. O repositório não guarda letras reais (regra 10 do `CLAUDE.md`).
- Os prints do teste ficam fora do repositório, porque a tela do Holyrics pode mostrar dados da igreja.

## 3. Fluxo atual do grupo

Este é o fluxo que o grupo da mídia usa hoje. Ele não descreve o comportamento interno do Holyrics.

1. O voluntário gera os MP4 da música na pasta “Slides prontos”.
2. O voluntário abre a música no Holyrics.
3. O voluntário escolhe o MP4 de cada slide como fundo, 1 por vez.

Para uma música de 6 slides, o voluntário escolhe 6 arquivos à mão. A integração tenta eliminar essa etapa.

## 4. Hipóteses

Cada hipótese tem 1 teste da seção 6.

| ID | Hipótese | Teste | Resultado |
| --- | --- | --- | --- |
| H1 | O Holyrics importa a letra de um arquivo de texto e divide os slides na linha vazia. | E1 | DESCONHECIDO |
| H2 | O Holyrics tem um formato de arquivo de música que guarda o fundo de cada slide. | E2, E3 | DESCONHECIDO |
| H3 | O fundo de cada slide aceita o caminho de um arquivo MP4 da pasta “Slides prontos”. | E3 | DESCONHECIDO |
| H4 | Uma música exportada pelo Holyrics com fundos volta igual numa nova importação. | E4 | DESCONHECIDO |
| H5 | Cada MP4 do app toca em loop no Holyrics, sem salto visível. | E5 (igual ao T3.08) | DESCONHECIDO |

## 5. Preparação do teste

Faça a preparação antes de ir ao PC do Holyrics.

1. Abra o app e importe a fixture `tests/fixtures/musica-6-slides.json`.
2. Gere os 6 MP4 da música na pasta “Slides prontos”.
3. Copie a pasta da música para um pendrive.
4. Crie o arquivo `cancao-da-manha.txt` com a letra da fixture. Separe os slides com 1 linha vazia.
5. Copie o arquivo de texto para o pendrive.

Resultado esperado: o pendrive tem 6 MP4 e 1 arquivo de texto.

## 6. Roteiro do teste no PC do Holyrics

AVISO: faça o teste com uma cópia da música de teste. Não altere as músicas da igreja.

1. Anote a versão do Holyrics e a versão do Windows.
2. Copie a pasta do pendrive para o disco do PC. Anote o caminho completo da pasta.
3. **E1 — importar o texto.** Importe o arquivo `cancao-da-manha.txt` como música nova.
   - Anote o número de slides que o Holyrics criou.
   - Resultado esperado de H1: 6 slides de 2 versos.
4. **E2 — formatos de importação.** Abra a lista de formatos de importação de música.
   - Anote o nome e a extensão de cada formato.
   - Para cada formato, anote se a documentação ou a tela do Holyrics cita “fundo” ou “background”.
5. **E3 — fundo por slide.** Na música do passo 3, escolha 1 MP4 diferente como fundo de cada slide.
   - Exporte a música num formato da lista do passo 4. Use um formato de texto, como XML ou JSON, se existir.
   - Abra o arquivo exportado num editor de texto. Procure o nome dos arquivos MP4.
   - Anote se o arquivo guarda o caminho completo, o nome do arquivo ou nenhum dos 2.
6. **E4 — importar de novo.** Apague a cópia da música. Importe o arquivo exportado no passo 5.
   - Anote se cada slide volta com o mesmo MP4 de fundo.
7. **E5 — loop.** Projete cada slide por 30 segundos. Anote se o vídeo dá um salto visível no fim do loop.
8. Guarde os prints de cada passo fora do repositório.
9. Apague a música de teste do Holyrics.

Resultado esperado: a tabela da seção 7 tem 1 resultado por teste.

## 7. Registro do resultado

Preencha a tabela depois do teste. Troque DESCONHECIDO por “Sim”, “Não” ou pela observação.

| Item | Resultado |
| --- | --- |
| Data do teste | DESCONHECIDO |
| Versão do Holyrics | DESCONHECIDO |
| Versão do Windows | DESCONHECIDO |
| E1 — slides criados pelo texto | DESCONHECIDO |
| E2 — formatos de importação | DESCONHECIDO |
| E3 — arquivo exportado guarda o fundo de cada slide | DESCONHECIDO |
| E3 — forma do caminho do MP4 (completo, nome ou nenhum) | DESCONHECIDO |
| E4 — fundos voltam iguais na importação | DESCONHECIDO |
| E5 — MP4 em loop sem salto | DESCONHECIDO |

## 8. Decisão

A decisão depende do resultado da seção 7. Registre a decisão em [`03-status-e-decisoes.md`](03-status-e-decisoes.md), seção 4, com o próximo ID livre.

| Resultado | Próximo passo |
| --- | --- |
| H2, H3 e H4 = “Sim” | Propor a função “Gerar arquivo do Holyrics”: o app grava o arquivo de importação na pasta da música, junto com os MP4. A função recebe um incremento próprio, com testes e um novo teste no PC do Holyrics. |
| H2 = “Sim”, H3 ou H4 = “Não” | Anotar o limite do formato. Propor só a importação da letra (H1), se ela poupar trabalho do voluntário. |
| H2 = “Não” | Manter o fluxo da seção 3. Nenhuma integração entra no app. |

Situação atual: decisão pendente até o teste (D-066).

## 9. Glossário

- **DESCONHECIDO** — resultado sem teste real. Nenhuma função usa um item DESCONHECIDO.
- **Fundo do slide** — vídeo ou imagem que o Holyrics mostra atrás do texto de 1 slide.
- **Formato de importação** — tipo de arquivo que o Holyrics lê para criar uma música.
- **PC do Holyrics** — computador da igreja que projeta os slides no telão.
