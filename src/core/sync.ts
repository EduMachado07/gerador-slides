/* core/sync.ts — Regras da biblioteca do grupo numa pasta (Etapa 2, D-011 e D-040).
   Cada música é 1 arquivo `<id>.json`. Cada lado guarda a data da última versão em comum (base). */

export interface SyncSide {
  /** Data da versão (ms). */
  updatedAt: number;
  /** Assinatura do conteúdo: o JSON gravado, ou '#excluida' para uma exclusão. */
  sig: string;
}

export interface SyncDecision {
  /** Versão que fica: a local, a da pasta, ou as 2 iguais. */
  winner: 'local' | 'remote' | 'same';
  /** Os 2 lados mudaram desde a base: a versão que perde vai para um arquivo de conflito. */
  conflict: boolean;
}

export const DELETED_SIG = '#excluida';

/**
 * Decide entre a versão local e a da pasta.
 * - Conteúdo igual: nada a fazer.
 * - Só 1 lado mudou desde a base: esse lado vence, sem conflito.
 * - Os 2 lados mudaram (ou não há base): a versão mais recente vence, com conflito.
 * - Empate de data: a maior assinatura vence. Assim os 2 PCs escolhem a mesma versão.
 */
export function resolveSync(local: SyncSide | null, remote: SyncSide | null, base: number | null): SyncDecision {
  if (!local && !remote) return { winner: 'same', conflict: false };
  if (!remote) return { winner: 'local', conflict: false };
  if (!local) return { winner: 'remote', conflict: false };
  if (local.sig === remote.sig) return { winner: 'same', conflict: false };
  if (base != null) {
    const localChanged = local.updatedAt > base;
    const remoteChanged = remote.updatedAt > base;
    if (!localChanged && remoteChanged) return { winner: 'remote', conflict: false };
    if (localChanged && !remoteChanged) return { winner: 'local', conflict: false };
  }
  if (local.updatedAt !== remote.updatedAt) return { winner: local.updatedAt > remote.updatedAt ? 'local' : 'remote', conflict: true };
  return { winner: local.sig > remote.sig ? 'local' : 'remote', conflict: true };
}

/** Parte do id que pode ir no nome de arquivo do Windows. */
function safeId(id: string): string {
  return String(id).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80) || 'musica';
}

export function songFileName(id: string): string {
  return safeId(id) + '.json';
}

/** Id da música a partir do nome do arquivo. Arquivos de conflito e outros arquivos devolvem null. */
export function songIdFromFileName(name: string): string | null {
  const m = /^([A-Za-z0-9_-]+)\.json$/.exec(name);
  return m ? m[1] : null;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** `<id>.conflito-AAAA-MM-DD-HHMMSS.json`, na hora local. */
export function conflictFileName(id: string, at: number): string {
  const d = new Date(at);
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `${safeId(id)}.conflito-${stamp}.json`;
}
