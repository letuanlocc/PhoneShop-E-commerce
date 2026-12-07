import { storage } from './storage.js';

const getStorageKey = (scope: string) => `idempotency:${scope}`;

export function createKey(scope: string, key: string) {
  storage.set(getStorageKey(scope), key);
}

export const useKey = (scope: string): string => {
  const storageKey = getStorageKey(scope);
  const existingKey = storage.get(storageKey);
  if (existingKey) {
    return existingKey;
  }

  const newKey = crypto.randomUUID();
  createKey(scope, newKey);
  return newKey;
};

export function removeKey(scope: string) {
  storage.remove(getStorageKey(scope));
}

