import { gcm } from '@noble/ciphers/aes.js';

let sessionKey: Uint8Array;
const prefix = 'KK2:';

function encode(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decode(text: string) {
  return Uint8Array.from(atob(text), char => char.charCodeAt(0));
}

// IndexedDB keeps the non-exportable wrapping key in the browser profile.
// Acquire the record in one write transaction so first-run tabs agree on a key.
export async function initializeVault() {
  const wrapping = await crypto.subtle.generateKey({name: 'AES-GCM', length: 256}, false, ['encrypt','decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const wrapped = await crypto.subtle.encrypt({name:'AES-GCM', iv}, wrapping, crypto.getRandomValues(new Uint8Array(32)));
  const db = await new Promise<IDBDatabase>((resolve,reject) => {
    const open = indexedDB.open('kantongku-vault',1);
    open.onupgradeneeded = () => open.result.createObjectStore('keys');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    const record = await new Promise<{wrapping:CryptoKey, iv:Uint8Array<ArrayBuffer>, wrapped:ArrayBuffer}>((resolve,reject) => {
      const tx = db.transaction('keys','readwrite');
      const store = tx.objectStore('keys');
      const get = store.get('ledger');
      let selected = {wrapping,iv,wrapped};
      get.onsuccess = () => {
        if (get.result) selected = get.result;
        else store.add(selected,'ledger');
      };
      tx.oncomplete = () => resolve(selected);
      tx.onabort = () => reject(tx.error);
    });
    sessionKey = new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv},record.wrapping,record.wrapped));
  } finally { db.close(); }
}

export function writeRecord(key:string, value:string) {
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const cipher = gcm(sessionKey, nonce, new TextEncoder().encode(key));
  const bytes = cipher.encrypt(new TextEncoder().encode(value));
  localStorage.setItem(key,prefix + encode(nonce) + '.' + encode(bytes));
}
export function readRecord(key:string) {
  const raw = localStorage.getItem(key);
  if (raw === null) return null;
  if (raw.startsWith(prefix)) {
    const [nonce, bytes] = raw.slice(prefix.length).split('.');
    return new TextDecoder().decode(gcm(sessionKey,decode(nonce),new TextEncoder().encode(key)).decrypt(decode(bytes)));
  }
  const legacy = raw.startsWith('ENC_v1:') ? decodeURIComponent(atob(raw.slice(7))) : raw;
  JSON.parse(legacy);
  writeRecord(key,legacy);
  return legacy;
}
