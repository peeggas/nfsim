import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
export const pics = window.assets;
export const money = (n) => '$' + Number(n).toLocaleString('es-CL');
export const time = (ms) =>
  new Date(ms).toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Santiago',
    hourCycle: 'h23',
  });
export const offline = !['http:', 'https:'].includes(location.protocol);
export function Logo({ href = '/', pro = false }) {
  return (
    <a className="nf" href={href} aria-label="NFSim · Inicio">
      <img src={pics.logo} alt="NFSim" />
      {pro && <b>Pro</b>}
    </a>
  );
}
export function Sun() {
  return (
    <svg
      className="sun"
      viewBox="0 0 66 38"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
    >
      {Array.from({ length: 13 }, (_, i) => (
        <path
          key={i}
          d={'M33 19 V' + (i % 2 ? 7 : 2)}
          transform={'rotate(' + (i - 6) * 14 + ' 33 34)'}
        />
      ))}
      <path d="M5 36 Q14 28 21 33 C23 16 43 16 45 33 Q54 28 61 36" />
    </svg>
  );
}
export function Cafe() {
  return (
    <span className="cafebrand">
      <Sun />
      <span>Café Meridiano</span>
    </span>
  );
}
export function Dialog({ label, close, children, xlabel = 'Cerrar' }) {
  const ref = useRef(null);
  useEffect(() => {
    let d = ref.current;
    d.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      d.close();
      document.body.style.overflow = '';
    };
  }, []);
  return (
    <dialog
      aria-label={label}
      ref={ref}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="sheet">
        <button className="dismiss sq" aria-label={xlabel} onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export async function api(action, data = {}) {
  const res = await fetch('/api/pro/' + action, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-NFSim': '1' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10000),
  });
  const v = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(Error(v.error || 'Solicitud no disponible.'), { status: res.status });
  return v;
}
export const pending = (a) => a.state < (a.kind === 'order' ? 3 : 1);
export const qty = (items) => items.reduce((total, a) => total + a.q, 0);
export const total = (items) => items.reduce((total, a) => total + a.q * a.p, 0);
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(18)), (i) => i.toString(16).padStart(2, '0')).join(
    '',
  );
// RUT chileno: se guarda sin puntos ni guion (76354771K) y se valida con el dígito verificador.
export const cleanRut = (v) => String(v || '').replace(/[^0-9kK]/g, '').toUpperCase();
export function validRut(v) {
  const n = cleanRut(v);
  if (!/^[0-9]{6,8}[0-9K]$/.test(n)) return false;
  let sum = 0,
    f = 2;
  for (let i = n.length - 2; i >= 0; i--) {
    sum += +n[i] * f;
    f = f === 7 ? 2 : f + 1;
  }
  const r = 11 - (sum % 11);
  return n.slice(-1) === (r === 11 ? '0' : r === 10 ? 'K' : String(r));
}
export function formatRut(v) {
  const n = cleanRut(v);
  if (n.length < 2) return n;
  return n.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '-' + n.slice(-1);
}
export const roleNames = { admin: 'Administrador', dueno: 'Dueño', cocina: 'Cocina', mesero: 'Mesero' };
