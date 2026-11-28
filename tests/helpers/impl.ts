/**
 * Implementação testada contra a v51.
 *
 * Fase A da Etapa 1: a implementação ainda é a própria v51 (os testes provam o comportamento atual).
 * Fase B: este arquivo passa a importar os módulos de `src/core/`.
 */
import { loadV51 } from './v51';

export const impl = loadV51([
  'computeSlideLayout', 'lineAnimDurationMs', 'computeLineStartsMs', 'totalDurationMsV2',
  'buildSlidesFromLyrics', 'splitLineAtPause', 'folderNameFromTitle', 'slideFileBase', 'sanitizeFileName',
  'jobSignature', 'buildProgramFromSong', 'exportFileName',
]);
