export async function hashPin(pin: string, salt = crypto.randomUUID() as string) {
  const material = await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:210000,hash:'SHA-256'},material,256);
  return salt + ':' + Array.from(new Uint8Array(bits),x => x.toString(16).padStart(2,'0')).join('');
}
export async function verifyPin(pin: string, stored?: string) {
  if (!stored) return false;
  if (!stored.includes(':')) return pin === stored;
  return await hashPin(pin,stored.split(':')[0]) === stored;
}
