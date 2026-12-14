(() => {
 const storageTimeout = 15000;
 const storageError = () => Error('La sauvegarde locale est temporairement indisponible.');

 function openDraft(name) {
  return new Promise((resolve, reject) => {
   const request = indexedDB.open(name, 1);
   let failed = false;
   const fail = error => {
    failed = true;
    clearTimeout(timer);
    reject(error);
   };
   const timer = setTimeout(() => fail(storageError()), storageTimeout);
   request.onblocked = () => fail(storageError());
   request.onerror = () => fail(request.error);
   request.onupgradeneeded = () => {
    if (failed) request.transaction.abort();
    else request.result.createObjectStore('drafts');
   };
   request.onsuccess = () => {
    clearTimeout(timer);
    if (failed) request.result.close();
    else resolve(request.result);
   };
  });
 }

 function draftTransaction(db, mode, action) {
  return new Promise((resolve, reject) => {
   const transaction = db.transaction('drafts', mode);
   const request = action(transaction.objectStore('drafts'));
   transaction.oncomplete = () => { clearTimeout(timer); resolve(request.result); };
   transaction.onabort = () => { clearTimeout(timer); reject(transaction.error || storageError()); };
   const timer = setTimeout(() => {
    try { transaction.abort(); } catch {}
    reject(storageError());
   }, storageTimeout);
  });
 }

 function withDeadline(operation, milliseconds, message) {
  let timer;
  const deadline = new Promise((_, reject) => {
   timer = setTimeout(() => reject(Error(message)), milliseconds);
  });
  return Promise.race([operation, deadline]).finally(() => clearTimeout(timer));
 }

 function afterPaint() {
  return new Promise(resolve => {
   let frame;
   const finish = () => { clearTimeout(timer); cancelAnimationFrame(frame); resolve(); };
   const timer = setTimeout(finish, 150);
   frame = requestAnimationFrame(() => { frame = requestAnimationFrame(finish); });
  });
 }

 globalThis.ICEditorOperations = {
  openDraft,
  readDraft: (db, key) => draftTransaction(db, 'readonly', store => store.get(key)),
  writeDraft: (db, key, value) => draftTransaction(db, 'readwrite', store => store.put(value, key)),
  withDeadline,
  afterPaint,
 };
})();
