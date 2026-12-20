// Contraseñas en el modo de prueba (memoria): PBKDF2-SHA256 con Web Crypto.
// En Supabase las contraseñas se guardan con bcrypt dentro de la base de datos (pgcrypto).
const enc = new TextEncoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const deB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derivar(clave: string, sal: Uint8Array<ArrayBuffer>, iteraciones: number) {
  const base = await crypto.subtle.importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iteraciones }, base, 256));
}

export async function hashClave(clave: string): Promise<string> {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$50000$${b64(sal)}$${b64(await derivar(clave, sal, 50000))}`;
}

export async function verificarClave(clave: string, guardado: string): Promise<boolean> {
  const [tipo, iter, sal, hash] = guardado.split("$");
  if (tipo !== "pbkdf2") return false;
  const calc = await derivar(clave, deB64(sal), Number(iter));
  const esperado = deB64(hash);
  if (calc.length !== esperado.length) return false;
  let dif = 0;
  for (let i = 0; i < calc.length; i++) dif |= calc[i] ^ esperado[i];
  return dif === 0;
}
