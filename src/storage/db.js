/* storage/db.js — IndexedDB da v51: banco slideStudioDB, store kv.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */

/* =========================================================================
   PERSISTENCE (IndexedDB)
   ========================================================================= */
export var DB_NAME='slideStudioDB', DB_STORE='kv', DB_KEY='library';
function openDB(){
  return new Promise(function(resolve,reject){
    var req = indexedDB.open(DB_NAME,1);
    req.onupgradeneeded = function(){ req.result.createObjectStore(DB_STORE); };
    req.onsuccess = function(){ resolve(req.result); };
    req.onerror = function(){ reject(req.error); };
  });
}
export function dbGet(key){
  return openDB().then(function(db){
    return new Promise(function(resolve,reject){
      var tx = db.transaction(DB_STORE,'readonly');
      var r = tx.objectStore(DB_STORE).get(key);
      r.onsuccess = function(){ resolve(r.result); };
      r.onerror = function(){ reject(r.error); };
    });
  });
}
export function dbSet(key,val){
  return openDB().then(function(db){
    return new Promise(function(resolve,reject){
      var tx = db.transaction(DB_STORE,'readwrite');
      tx.objectStore(DB_STORE).put(val,key);
      tx.oncomplete = function(){ resolve(true); };
      tx.onerror = function(){ reject(tx.error); };
    });
  });
}
