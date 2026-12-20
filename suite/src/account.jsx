// Pantallas de cuenta de nfsim.cl: crear o cambiar la contraseña, y el aviso de la demo en vivo.
import { useState, useMemo } from 'react';
import { Check, Eye, EyeOff, KeyRound, LogOut, QrCode, Smartphone, ArrowUpRight } from 'lucide-react';
import qrcode from 'qrcode-generator';
import { Logo, Dialog, api, pics } from './lib';
import { menuURL } from './identity';

function Field({ label, name, value, set, auto, hint }) {
  const [shown, V] = useState(false);
  return (
    <label className="field">
      {label}
      <div className="pass">
        <input
          name={name}
          type={shown ? 'text' : 'password'}
          required
          minLength={name === 'current' ? 1 : 10}
          maxLength={128}
          autoComplete={auto}
          value={value}
          onChange={(e) => set(e.target.value)}
          placeholder={hint}
        />
        <button
          type="button"
          className="sq"
          onClick={() => V(!shown)}
          aria-label={shown ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        >
          {shown ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </label>
  );
}

/** Cambio de contraseña. Con `forced`, es la pantalla que aparece al entrar con una clave temporal. */
export function ChangePassword({ forced = false, me, done, close, leave }) {
  const [current, C] = useState(''),
    [next, N] = useState(''),
    [again, G] = useState(''),
    [busy, B] = useState(false),
    [err, E] = useState('');
  async function submit(ev) {
    ev.preventDefault();
    if (next !== again) return E('Las dos contraseñas nuevas no coinciden.');
    if (next.length < 10) return E('Usa una contraseña de al menos 10 caracteres.');
    B(true);
    E('');
    try {
      await api('mypassword', { current, password: next });
      await done();
    } catch (e) {
      E(e.status ? e.message : 'No se pudo guardar. Revisa la conexión.');
    } finally {
      B(false);
    }
  }
  const form = (
    <form onSubmit={submit}>
      <Field
        label={forced ? 'Clave temporal' : 'Contraseña actual'}
        name="current"
        value={current}
        set={C}
        auto="current-password"
        hint={forced ? 'La que te enviaron' : 'Tu contraseña actual'}
      />
      <Field label="Nueva contraseña" name="password" value={next} set={N} auto="new-password" hint="Mínimo 10 caracteres" />
      <Field label="Repite la nueva contraseña" name="again" value={again} set={G} auto="new-password" hint="Escríbela otra vez" />
      {err && (
        <p className="err" role="alert">
          {err}
        </p>
      )}
      <button type="submit" className="btn full" disabled={busy}>
        {busy ? 'Guardando…' : forced ? 'Guardar y entrar' : 'Guardar contraseña'}
        <Check />
      </button>
    </form>
  );
  if (!forced)
    return (
      <Dialog label="Cambiar mi contraseña" close={() => !busy && close()}>
        <h2>Cambiar mi contraseña</h2>
        <p className="muted">Se cerrarán tus sesiones en otros equipos.</p>
        {form}
      </Dialog>
    );
  return (
    <main className="login">
      <section>
        <div className="line">
          <Logo pro />
          <button className="link" onClick={leave}>
            <LogOut />
            Salir
          </button>
        </div>
        <div className="form">
          <p className="row hint">
            <KeyRound />
            Hola, {me.name.split(' ')[0]}
          </p>
          <h1>Crea tu contraseña</h1>
          <p className="sub">
            Entraste con una clave temporal. Elige una contraseña propia para proteger el panel de tu
            local.
          </p>
          {form}
        </div>
        <span />
      </section>
      <aside>
        <div>
          <img src={pics[8]} alt="" />
        </div>
        <img src={pics[1]} alt="" />
        <img src={pics[27]} alt="" />
      </aside>
    </main>
  );
}

function Qr({ text }) {
  const svg = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [text]);
  return <span className="qr" role="img" aria-label="Código QR de la carta" dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** Aviso de la demo en vivo: QR de la mesa 04 de este local de prueba. */
export function DemoBanner({ shop }) {
  const path = menuURL(shop.id, 4),
    url = new URL(path, location.href).href;
  return (
    <section className="box demobanner">
      <Qr text={url} />
      <div>
        <p className="row cap">
          <Smartphone />
          Demo en vivo
        </p>
        <h2>Pide desde tu celular y mira cómo llega aquí</h2>
        <p className="small">
          Escanea el código con la cámara. Se abre la carta de la mesa 04 de este local de prueba. Lo que
          pidas aparece en «Sala y cocina» en unos segundos. La demo se borra sola en 24 horas.
        </p>
        <div className="row actions">
          <a className="btn light" href={path} target="_blank" rel="noopener">
            <QrCode />
            Abrir la carta aquí
            <ArrowUpRight />
          </a>
          <a className="link" href="/salir?a=demo">
            Terminar la demo
          </a>
        </div>
      </div>
    </section>
  );
}
