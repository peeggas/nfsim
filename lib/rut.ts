// RUT chileno: normaliza, valida el dígito verificador (módulo 11) y da formato.
// En la base de datos se guarda normalizado: 76354771K.

export function normalizarRut(valor: string): string {
  return valor.replace(/[^0-9kK]/g, "").toUpperCase();
}

export function digitoVerificador(cuerpo: string): string {
  let suma = 0;
  let factor = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const r = 11 - (suma % 11);
  return r === 11 ? "0" : r === 10 ? "K" : String(r);
}

/** RUT normalizado si es válido; null si no. */
export function validarRut(valor: string): string | null {
  const n = normalizarRut(valor);
  if (!/^[0-9]{7,8}[0-9K]$/.test(n)) return null;
  return digitoVerificador(n.slice(0, -1)) === n.slice(-1) ? n : null;
}

/** 76354771K -> 76.354.771-K */
export function formatoRut(valor: string): string {
  const n = normalizarRut(valor);
  if (n.length < 2) return n;
  const cuerpo = n.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${cuerpo}-${n.slice(-1)}`;
}
