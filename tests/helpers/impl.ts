/**
 * Implementação testada contra a v51: os módulos de `src/core/`.
 * (Na Fase A da Etapa 1, este arquivo apontava para a própria v51.)
 */
import * as filenames from '../../src/core/filenames.js';
import * as layout from '../../src/core/straightLayout.js';
import * as lyrics from '../../src/core/lyrics.js';
import * as program from '../../src/core/program.js';
import * as signature from '../../src/core/signature.js';
import * as timing from '../../src/core/timing.js';
import * as util from '../../src/core/util.js';

export const impl: Record<string, any> = { ...util, ...lyrics, ...program, ...layout, ...timing, ...filenames, ...signature };
