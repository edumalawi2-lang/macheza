"use client";

const DATABASE_NAME = "mudzi-device-media";
const STORE_NAME = "media";
const HANDLE_STORE_NAME = "handles";
const DATABASE_VERSION = 2;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
      if (!request.result.objectStoreNames.contains(HANDLE_STORE_NAME)) {
        request.result.createObjectStore(HANDLE_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveDeviceMedia(key, blob) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(blob, key);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function getDeviceMedia(key) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(key);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function listDeviceMedia() {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const keysRequest = store.getAllKeys();
    const valuesRequest = store.getAll();
    transaction.oncomplete = () => {
      resolve(keysRequest.result.map((key, index) => ({
        key,
        blob: valuesRequest.result[index]
      })));
    };
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function selectDeviceMediaFolder() {
  if (!("showDirectoryPicker" in window)) {
    throw new Error("This browser cannot create a visible media folder. Media remains safely stored in the device vault.");
  }
  const selectedFolder = await window.showDirectoryPicker({ mode: "readwrite" });
  const mudziFolder = await selectedFolder.getDirectoryHandle("MUDZI Media", { create: true });
  const database = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(HANDLE_STORE_NAME, "readwrite");
    transaction.objectStore(HANDLE_STORE_NAME).put(mudziFolder, "media-folder");
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  return mudziFolder.name;
}

async function getSavedMediaFolder() {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(HANDLE_STORE_NAME, "readonly");
    const request = transaction.objectStore(HANDLE_STORE_NAME).get("media-folder");
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

async function ensureWritePermission(folderHandle) {
  const options = { mode: "readwrite" };
  if ((await folderHandle.queryPermission(options)) === "granted") return true;
  return (await folderHandle.requestPermission(options)) === "granted";
}

export async function exportDeviceMediaToFolder() {
  const folderHandle = await getSavedMediaFolder();
  if (!folderHandle) throw new Error("Choose a MUDZI Media folder first.");
  if (!(await ensureWritePermission(folderHandle))) {
    throw new Error("Folder permission was not granted.");
  }
  const entries = await listDeviceMedia();
  for (const entry of entries) {
    let directory = folderHandle;
    const segments = String(entry.key).split("/").filter(Boolean);
    const fileName = segments.pop() || "media";
    for (const segment of segments) {
      directory = await directory.getDirectoryHandle(segment, { create: true });
    }
    const fileHandle = await directory.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(entry.blob);
    await writable.close();
  }
  return entries.length;
}

export async function requestPersistentDeviceStorage() {
  if (!("storage" in navigator) || !navigator.storage.persist) return false;
  return navigator.storage.persist();
}
