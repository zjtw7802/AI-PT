/**
 * Lightweight IndexedDB key-value wrapper for project data persistence.
 * 
 * No external dependencies. Provides a simple get/set/delete API
 * that can be plugged into Zustand's persist middleware.
 */

const DB_NAME = 'ai-ppt-gen'
const DB_VERSION = 1
const STORE_NAME = 'kv'

let _dbPromise: Promise<IDBDatabase> | null = null

function openDB(): Promise<IDBDatabase> {
  if (_dbPromise) return _dbPromise

  _dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      _dbPromise = null
      reject(request.error)
    }
  })

  return _dbPromise
}

/** Get a value by key from IndexedDB */
export async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDB()
  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const request = store.get(key)
    request.onsuccess = () => resolve(request.result as T | undefined)
    request.onerror = () => reject(request.error)
  })
}

/** Set a value by key in IndexedDB */
export async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDB()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.put(value, key)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

/** Delete a key from IndexedDB */
export async function idbDel(key: string): Promise<void> {
  const db = await openDB()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.delete(key)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

/**
 * Zustand-compatible async storage adapter for IndexedDB.
 * 
 * Usage with Zustand persist middleware:
 * ```ts
 * persist(storeCreator, { name: 'my-store', storage: idbStorage })
 * ```
 */
export const idbStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      const value = await idbGet<string>(name)
      return value ?? null
    } catch {
      // IndexedDB unavailable (e.g. private browsing on some browsers)
      console.warn('[idb] getItem failed, falling back to null')
      return null
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await idbSet(name, value)
    } catch {
      console.warn('[idb] setItem failed')
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await idbDel(name)
    } catch {
      console.warn('[idb] removeItem failed')
    }
  },
}
