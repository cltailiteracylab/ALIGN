const DB_NAME = "align-material-files";
const STORE_NAME = "materials";

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("IndexedDB is unavailable"));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open file storage"));
  });
}

export async function saveResourceFile(id, file) {
  if (!id || !(file instanceof Blob)) return;
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(file, id);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error("Could not save the uploaded file"));
    tx.onabort = () => reject(tx.error || new Error("File save was interrupted"));
  });
  db.close();
}

export async function getResourceFile(id) {
  const db = await openDatabase();
  const file = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("Could not retrieve the uploaded file"));
  });
  db.close();
  return file;
}
