function getStorageManager(): StorageManager | null {
  if (typeof navigator === "undefined" || !navigator.storage) {
    return null;
  }
  return navigator.storage;
}

/** Asks the browser to keep local data from being evicted. Resolves to null when unsupported. */
export async function requestPersistentStorage(): Promise<boolean | null> {
  const storage = getStorageManager();
  if (!storage || typeof storage.persist !== "function") {
    return null;
  }

  try {
    if (typeof storage.persisted === "function" && (await storage.persisted())) {
      return true;
    }
    return await storage.persist();
  } catch {
    return null;
  }
}

export async function isStoragePersisted(): Promise<boolean | null> {
  const storage = getStorageManager();
  if (!storage || typeof storage.persisted !== "function") {
    return null;
  }

  try {
    return await storage.persisted();
  } catch {
    return null;
  }
}
