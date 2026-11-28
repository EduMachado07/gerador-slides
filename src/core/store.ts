/* core/store.ts — Estado compartilhado entre os módulos (antes, variáveis da IIFE da v51). */

/**
 * Cada campo é uma variável de topo da v51 que mais de 1 módulo reatribui.
 * Um módulo ES não pode reatribuir uma variável importada; por isso esses valores ficam neste objeto.
 * O módulo entre parênteses define o valor inicial.
 *   - state (storage/library)
 *   - packPick (ui/songsList)
 *   - editingSong (ui/songEditor)
 *   - selectedSlideIndices (ui/songEditor)
 *   - lyricsDiag (integrations/lyrics/sources)
 *   - titleAutoFilled (integrations/lyrics/search)
 *   - autoSavedIds (ui/autoBuild)
 *   - program (ui/exportView)
 *   - exportSel (export/jobs)
 *   - exportSelBlank (export/jobs)
 *   - exportSelSong (export/jobs)
 *   - exportCancel (export/record)
 *   - fsRun (export/folder)
 *   - fsStale (export/folder)
 *   - exportBeat (export/results)
 *   - genTok (export/generate)
 *   - queueStop (export/queue)
 *   - claudeUndoSnapshot (integrations/claude/request)
 *   - claudeWait (integrations/claude/ui)
 *   - claudeSeen (integrations/claude/ui)
 */
export const store: Record<string, any> = {};
