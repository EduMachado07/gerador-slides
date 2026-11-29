/* storage/db.js — Configurações guardadas no navegador (pastas escolhidas, miniaturas, opções).
   Até a Etapa 1: banco slideStudioDB da v51, store kv. Na Etapa 2: tabela settings do banco novo (D-010).
   A migração copia as chaves da v51 antes da primeira leitura. A assinatura dbGet/dbSet não muda. */
import { appDb, storageReady } from './appStorage.js';

export function dbGet(key){
  return storageReady().then(function(){ return appDb.settings.get(key); });
}
export function dbSet(key,val){
  return storageReady().then(function(){ return appDb.settings.put(val, key); }).then(function(){ return true; });
}
