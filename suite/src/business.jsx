import { useState, useRef } from 'react';
import {
  Check,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  RefreshCw,
  Upload,
  Palette,
  Store,
  UserRound,
  KeyRound,
  UserRoundPlus,
  Copy,
  ExternalLink,
  Plus,
  Trash2,
  ChevronRight,
  Smartphone,
  ImagePlus,
  ClipboardCheck,
  ShieldCheck,
} from 'lucide-react';
import { Dialog, pics, api, validRut, cleanRut, formatRut, roleNames } from './lib';
import { designs, Brand, menuURL, photo, colorVars, validHex } from './identity';
const kinds = ['Cafetería', 'Restaurante', 'Bar', 'Panadería', 'Heladería', 'Otro'];
const categories = {
  cafe: 'Cafetería · 32 productos',
  restaurant: 'Restaurante · 7 productos',
  bar: 'Bar · 6 productos',
  empty: 'Carta vacía',
};
const labels = { primary: 'Principal', accent: 'Acento', background: 'Fondo' };
const baseTemplate = (kind) =>
  ({ Cafetería: 'cafe', Restaurante: 'restaurant', Bar: 'bar' })[kind] || 'empty';
function sample(template) {
  const item = {
    cafe: [0, 'Huevo a la mantequilla', 1],
    restaurant: ['burger', 'Hamburguesa clásica', 'lomo'],
    bar: ['michelada', 'Michelada clásica', 'pizza'],
    empty: [27, 'Tu primer producto', 8],
  }[template];
  return [{ id: item[0], n: [item[1]] }, { id: item[2] }];
}
export function Preview({ shop, items, template }) {
  const list = items?.length ? items : sample(template || 'empty');
  const [a, b] = list;
  return (
    <aside className="brandpreview">
      <div className="row pvlabel">
        <Smartphone />
        Vista previa de la carta
      </div>
      <div className="proofcard" style={colorVars(shop.brand)}>
        <div className="line proofhead">
          <Brand shop={shop} />
          <span>Mesa 01</span>
        </div>
        <div className="proofspot">
          <div>
            <small>Favoritos</small>
            <b>{a.n[0]}</b>
            <span>
              Elegir <Plus />
            </span>
          </div>
          <img src={photo(a, shop)} alt="" />
        </div>
        <div className="row proofbar">
          <span>Todo</span>
          <b>Especiales</b>
          <b>Bebidas</b>
        </div>
        <div className="proofimages">
          <img alt="" src={photo(a, shop)} />
          <img alt="" src={photo(b || a, shop)} />
        </div>
        <img
          alt="Tecnología NFSim"
          className="proofsign"
          src={
            pics[colorVars(shop.brand)['--over-paper'] === '#ffffff' ? 'Firma-Blanco' : 'Firma-Grafito']
          }
        />
      </div>
      {!items?.length && (!template || template === 'empty') && (
        <small>Los productos ilustran el diseño. La carta empieza vacía.</small>
      )}
    </aside>
  );
}
async function exportImage(file, logo) {
  if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 8 * 1024 * 1024)
    throw Error('Elige un PNG, JPG o WebP de hasta 8 MB.');
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    const factor = Math.min(
      1,
      (logo ? 720 : 900) / img.naturalWidth,
      (logo ? 340 : 900) / img.naturalHeight,
    );
    canvas.width = Math.max(1, Math.round(img.naturalWidth * factor));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * factor));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const scale of [0.93, 0.81, 0.66, 0.48]) {
      const result = canvas.toDataURL('image/webp', scale);
      if (/^data:image\/(webp|png);/.test(result) && result.length < 320000) return result;
      if (result.startsWith('data:image/png;')) {
        canvas.width = Math.max(1, Math.round(canvas.width * 0.65));
        canvas.height = Math.max(1, Math.round(canvas.height * 0.65));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }
    }
    throw Error('Prueba con una imagen más pequeña.');
  } finally {
    URL.revokeObjectURL(src);
  }
}
export function ImageField({ src, onChange, logo = false, setLoading }) {
  const [error, E] = useState(''),
    [busy, B] = useState(false);
  const file = useRef();
  const label = logo ? 'Logo del local' : 'Foto del producto';
  async function read(f) {
    if (!f || busy) return;
    B(true);
    setLoading(true);
    E('');
    try {
      onChange(await exportImage(f, logo));
    } catch (e) {
      E(e.name === 'EncodingError' ? 'No se pudo leer la imagen. Prueba con otro archivo.' : e.message);
    } finally {
      B(false);
      setLoading(false);
      if (file.current) file.current.value = '';
    }
  }
  return (
    <div className="filefield">
      <b>{label}</b>
      <div
        className="filebox row"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          read(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          ref={file}
          hidden
          aria-label={label}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => read(e.target.files[0])}
        />
        <button
          type="button"
          disabled={busy}
          className="row filebtn"
          onClick={() => file.current.click()}
        >
          {src ? (
            <img src={src} alt={label} />
          ) : (
            <span>
              <ImagePlus />
            </span>
          )}
          <span>
            <b>
              {busy ? 'Preparando imagen…' : src ? 'Cambiar imagen' : logo ? 'Subir logo' : 'Subir foto'}
            </b>
            <small>PNG, JPG o WebP · hasta 8 MB</small>
          </span>
        </button>
        {src ? (
          <button
            type="button"
            className="sq"
            aria-label="Quitar imagen"
            disabled={busy}
            onClick={() => {
              onChange('');
              E('');
            }}
          >
            <Trash2 />
          </button>
        ) : (
          <Upload />
        )}
      </div>
      {error && (
        <p role="alert" className="err">
          {error}
        </p>
      )}
    </div>
  );
}
function Designer({ brand, set, setLoading }) {
  const patch = (values) => set((x) => ({ ...x, ...values }));
  return (
    <div className="designform">
      <ImageField
        logo
        src={brand.logo}
        onChange={(logo) => patch({ logo, logoOnly: !!logo && !!brand.logoOnly })}
        setLoading={setLoading}
      />
      {brand.logo && (
        <label className="onlybrand row">
          <input
            type="checkbox"
            checked={!!brand.logoOnly}
            onChange={(e) => patch({ logoOnly: e.target.checked })}
          />
          El logo ya incluye el nombre del local
        </label>
      )}
      <div className="palette">
        <b>Paletas sugeridas</b>
        <div className="themes">
          {designs.map(({ name, ...colors }) => (
            <button
              type="button"
              key={name}
              aria-pressed={Object.keys(labels).every(
                (k) => brand[k].toLowerCase() === colors[k].toLowerCase(),
              )}
              onClick={() => patch(colors)}
            >
              <span>
                {Object.keys(labels).map((k) => (
                  <i key={k} style={{ background: colors[k] }} />
                ))}
              </span>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="pickers">
        {Object.entries(labels).map(([k, l]) => (
          <div key={k}>
            <label htmlFor={'hex-' + k}>{l}</label>
            <div className="hex">
              <input
                type="color"
                aria-label={'Color ' + l.toLowerCase()}
                value={validHex(brand[k]) ? brand[k] : '#000000'}
                onChange={(e) => patch({ [k]: e.target.value.toUpperCase() })}
              />
              <input
                id={'hex-' + k}
                name={k}
                spellCheck="false"
                required
                pattern="#[A-Fa-f0-9]{6}"
                title="Usa un color como #143D32"
                maxLength={7}
                value={brand[k]}
                onChange={(e) => patch({ [k]: e.target.value.toUpperCase() })}
              />
            </div>
          </div>
        ))}
      </div>
      <small className="tinyhint">El color del texto se ajusta para mantener la legibilidad.</small>
    </div>
  );
}
function Password({ value, change }) {
  const [shown, V] = useState(false),
    [copied, C] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      C('Copiada');
    } catch {
      V(true);
      requestAnimationFrame(() => document.getElementById('newpass')?.select());
      C('Seleccionada');
    }
    setTimeout(() => C(''), 2000);
  }
  function generate() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-!@%_+=';
    const data = crypto.getRandomValues(new Uint8Array(18));
    change(Array.from(data, (n) => abc[n % abc.length]).join(''));
    V(true);
  }
  return (
    <div className="newpass">
      <div className="line">
        <label htmlFor="newpass">Contraseña</label>
        <div className="row">
          {value && (
            <button className="link" type="button" onClick={copy}>
              <Copy />
              {copied || 'Copiar'}
            </button>
          )}
          <button type="button" className="link" onClick={generate}>
            <RefreshCw />
            Generar
          </button>
        </div>
      </div>
      <div className="pass">
        <input
          id="newpass"
          name="password"
          required
          minLength={10}
          maxLength={128}
          autoComplete="new-password"
          value={value}
          type={shown ? 'text' : 'password'}
          onChange={(e) => change(e.target.value)}
          placeholder="Mínimo 10 caracteres"
        />
        <button
          type="button"
          className="sq"
          aria-label={shown ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onClick={() => V(!shown)}
        >
          {shown ? <EyeOff /> : <Eye />}
        </button>
      </div>
      <small>Compártela en privado. Es temporal: la persona crea su propia contraseña al entrar.</small>
    </div>
  );
}
function OwnerFields({ owner, set, role = 'dueno' }) {
  return (
    <>
      <label className="field">
        {role === 'dueno' ? 'Nombre del dueño' : 'Nombre'}
        <input
          required
          name="ownerName"
          autoComplete="off"
          maxLength={80}
          value={owner.name}
          onChange={(e) => set({ ...owner, name: e.target.value })}
          placeholder="Nombre y apellido"
        />
      </label>
      <label className="field">
        Correo de acceso
        <input
          name="email"
          required
          type="email"
          autoComplete="off"
          maxLength={190}
          value={owner.email}
          onChange={(e) => set({ ...owner, email: e.target.value })}
          placeholder="nombre@local.cl"
        />
      </label>
      <label className="field">
        {role === 'dueno' ? 'RUT del dueño' : 'RUT de la persona (opcional)'}
        <input
          name="personRut"
          required={role === 'dueno'}
          autoComplete="off"
          maxLength={14}
          value={owner.rut || ''}
          onChange={(e) => set({ ...owner, rut: e.target.value })}
          onBlur={(e) => set({ ...owner, rut: formatRut(e.target.value) })}
          placeholder="12.345.678-5"
        />
        <small>
          {role === 'dueno'
            ? 'Puede entrar con el RUT de la empresa o con este.'
            : 'Sin RUT propio, entra con el RUT de la empresa.'}
        </small>
      </label>
      <Password value={owner.password} change={(password) => set({ ...owner, password })} />
    </>
  );
}
const initOwner = () => ({ name: '', email: '', rut: '', password: '' });
export function Registration({ close, done, companies = [] }) {
  const [step, S] = useState(0),
    [place, P] = useState({ title: '', zone: '', kind: 'Cafetería', plan: 'Pro', template: 'cafe' }),
    [owner, U] = useState(initOwner),
    [brand, D] = useState({ ...designs[0], logo: '' }),
    [company, Co] = useState({ id: '', name: '', rut: '' }),
    [busy, B] = useState(false),
    [loading, L] = useState(false),
    [error, E] = useState('');
  const patch = (k, v) => P({ ...place, [k]: v });
  const steps = ['Local', 'Cliente', 'Diseño'];
  const dialog = useRef();
  const move = (n, err = '') => {
    E(err);
    S(n);
    const d = dialog.current.closest('dialog');
    d.scrollTop = 0;
    requestAnimationFrame(() =>
      d.querySelector('input:not([hidden]),button.theme')?.focus({ preventScroll: true }),
    );
  };
  async function submit(e) {
    e.preventDefault();
    if (busy || loading) return;
    if (!step && (!place.title.trim() || !place.zone.trim()))
      return E('Completa el nombre y la comuna del local.');
    if (step === 1 && !company.id) {
      if (!validRut(company.rut)) return E('Revisa el RUT de la empresa.');
      if (!owner.name.trim() || !owner.password.trim() || !/^\S+@\S+\.\S+$/.test(owner.email.trim()))
        return E('Revisa el nombre, el correo y la contraseña del dueño.');
      if (!validRut(owner.rut)) return E('Revisa el RUT del dueño.');
    }
    if (step < 2) {
      move(step + 1);
      return;
    }
    B(true);
    E('');
    try {
      const { shop } = await api('register', {
        ...place,
        brand,
        company: company.id
          ? { id: company.id }
          : { name: company.name.trim() || place.title.trim(), rut: cleanRut(company.rut) },
        owner: company.id ? null : { ...owner, rut: cleanRut(owner.rut) },
      });
      done(shop);
    } catch (e) {
      if (e.status === 409) move(1, e.message);
      else E(e.status ? e.message : 'No se pudo crear el local. Revisa la conexión.');
    } finally {
      B(false);
    }
  }
  return (
    <Dialog label="Agregar local" close={() => !busy && close()}>
      <div className="registration" ref={dialog}>
        <div className="regtop">
          <h2>Agregar local</h2>
          <div className="stepstrip">
            {steps.map((s, i) => (
              <span
                key={s}
                aria-current={step === i ? 'step' : undefined}
                className={i <= step ? 'reached' : ''}
              >
                <b>{step > i ? <Check /> : i + 1}</b>
                {s}
              </span>
            ))}
          </div>
        </div>
        <div className="regbody">
          <form onSubmit={submit} autoComplete="off">
            <div className="stagefields" key={step}>
              <h3>{['Datos del local', 'Empresa y dueño', 'Identidad de la carta'][step]}</h3>
              <p className="small">
                {
                  [
                    'El nombre aparecerá en la carta y en el panel.',
                    'El dueño entra con su correo, el RUT y una clave temporal que cambia al entrar.',
                    'Sube el logo y elige los colores de la marca.',
                  ][step]
                }
              </p>
              {step === 0 ? (
                <>
                  <label className="field">
                    Nombre del local
                    <input
                      name="title"
                      value={place.title}
                      required
                      maxLength={70}
                      onChange={(e) => patch('title', e.target.value)}
                      placeholder="Ej. Café Alameda"
                    />
                  </label>
                  <div className="pair">
                    <label className="field">
                      Tipo de local
                      <select
                        name="kind"
                        value={place.kind}
                        onChange={(e) => {
                          const kind = e.target.value;
                          P({ ...place, kind, template: baseTemplate(kind) });
                        }}
                      >
                        {kinds.map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      Comuna o ciudad
                      <input
                        name="zone"
                        required
                        maxLength={70}
                        value={place.zone}
                        onChange={(e) => patch('zone', e.target.value)}
                        placeholder="Providencia"
                      />
                    </label>
                  </div>
                  <label className="field">
                    Plan
                    <select
                      name="plan"
                      value={place.plan}
                      onChange={(e) => patch('plan', e.target.value)}
                    >
                      {['Reviews', 'Menu', 'Restaurant', 'Pro'].map((v) => (
                        <option value={v} key={v}>
                          NFSim {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Carta inicial
                    <select
                      name="template"
                      value={place.template}
                      onChange={(e) => patch('template', e.target.value)}
                    >
                      {Object.entries(categories).map(([key, v]) => (
                        <option key={key} value={key}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : step === 1 ? (
                <>
                  <label className="field">
                    Empresa
                    <select value={company.id} onChange={(e) => Co({ ...company, id: e.target.value })}>
                      <option value="">Nueva empresa</option>
                      {companies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} · {formatRut(c.rut)}
                        </option>
                      ))}
                    </select>
                  </label>
                  {company.id ? (
                    <p className="secureline row">
                      <ShieldCheck />
                      Los dueños de esta empresa verán el local nuevo en su panel con su misma cuenta.
                    </p>
                  ) : (
                    <>
                      <div className="pair">
                        <label className="field">
                          Razón social
                          <input
                            name="companyName"
                            maxLength={120}
                            value={company.name}
                            onChange={(e) => Co({ ...company, name: e.target.value })}
                            placeholder={place.title || 'Ej. Café Alameda SpA'}
                          />
                        </label>
                        <label className="field">
                          RUT de la empresa
                          <input
                            name="companyRut"
                            required
                            maxLength={14}
                            autoComplete="off"
                            value={company.rut}
                            onChange={(e) => Co({ ...company, rut: e.target.value })}
                            onBlur={(e) => Co({ ...company, rut: formatRut(e.target.value) })}
                            placeholder="76.354.771-K"
                          />
                        </label>
                      </div>
                      <OwnerFields owner={owner} set={U} />
                    </>
                  )}
                  <p className="secureline row">
                    <ShieldCheck />
                    Comparte el acceso en privado con el dueño. No se envían correos automáticos.
                  </p>
                </>
              ) : (
                <Designer brand={brand} set={D} setLoading={L} />
              )}
            </div>
            {error && (
              <p role="alert" className="err">
                {error}
              </p>
            )}
            <div className="line regactions">
              <button
                type="button"
                className="link"
                disabled={busy || loading}
                onClick={() => (step ? move(step - 1) : close())}
              >
                {step > 0 && <ArrowLeft />}
                {step ? 'Atrás' : 'Cancelar'}
              </button>
              <button type="submit" className="btn" disabled={busy || loading}>
                {busy ? 'Guardando…' : step === 2 ? 'Crear local' : 'Continuar'}
                {step === 2 ? <Check /> : <ArrowRight />}
              </button>
            </div>
          </form>
          <Preview shop={{ ...place, brand }} template={place.template} />
        </div>
      </div>
    </Dialog>
  );
}
function Accounts({ shop, accounts, admin, changed }) {
  const [entry, A] = useState(null),
    [busy, B] = useState(false),
    [error, E] = useState(''),
    [result, T] = useState('');
  const roles = admin ? ['dueno', 'cocina', 'mesero'] : ['cocina', 'mesero'];
  function open(u, mode) {
    A(u ? { ...u, mode, password: '' } : { ...initOwner(), role: 'cocina', mode: 'new' });
    E('');
    T('');
  }
  async function run(action, body, message) {
    B(true);
    E('');
    try {
      const { shop: updated } = await api(action, { store: shop.id, ...body });
      T(message);
      A(null);
      changed(updated);
    } catch (e) {
      E(e.status ? e.message : 'No se pudo guardar el acceso.');
    } finally {
      B(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    if (entry.mode === 'reset')
      return run(
        'password',
        { id: entry.id, password: entry.password },
        'Clave temporal lista para ' + entry.email + '. Se cerraron sus sesiones.',
      );
    if (entry.role === 'dueno' && !validRut(entry.rut)) return E('Revisa el RUT del dueño.');
    if (entry.rut && !validRut(entry.rut)) return E('Revisa el RUT de la persona o déjalo en blanco.');
    run(
      'account',
      {
        role: entry.role,
        account: { name: entry.name, email: entry.email, rut: cleanRut(entry.rut), password: entry.password },
      },
      'Cuenta creada para ' + entry.email + '. Comparte la clave temporal en privado.',
    );
  }
  const editable = (u) => admin || u.role !== 'dueno';
  return (
    <section className="box accounts">
      <div className="line">
        <div>
          <h2>{admin ? 'Accesos del local' : 'Equipo del local'}</h2>
          <p className="small">
            {admin
              ? 'Los dueños ven todos los locales de su empresa. Cocina y meseros solo ven «Sala y cocina» de ' +
                shop.title +
                '.'
              : 'Crea las cuentas de cocina y meseros. Solo verán «Sala y cocina» de ' + shop.title + '.'}
          </p>
        </div>
        <button className="btn light" onClick={() => open()}>
          <UserRoundPlus />
          Agregar cuenta
        </button>
      </div>
      {accounts?.map((u) => (
        <div className={'ownerrow line' + (u.active ? '' : ' off')} key={u.id}>
          <div className="row">
            <span className="icon">
              <UserRound />
            </span>
            <div>
              <b>
                {u.name} <span className="status">{roleNames[u.role]}</span>
                {!u.active && <span className="status warn">Desactivada</span>}
              </b>
              <small>
                {u.email}
                {u.mustChange && u.active ? ' · Aún no crea su contraseña' : ''}
              </small>
            </div>
          </div>
          {editable(u) && (
            <div className="row rowactions">
              {u.active && (
                <button className="link" disabled={busy} onClick={() => open(u, 'reset')}>
                  <KeyRound />
                  Clave nueva
                </button>
              )}
              <button
                className="link"
                disabled={busy}
                onClick={() =>
                  run(
                    'active',
                    { id: u.id, active: !u.active },
                    u.active ? 'Cuenta de ' + u.name + ' desactivada.' : 'Cuenta de ' + u.name + ' activada.',
                  )
                }
              >
                {u.active ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          )}
        </div>
      ))}
      {!accounts?.length && <div className="empty">Este local aún no tiene cuentas.</div>}
      {result && (
        <p className="oktext" role="status">
          {result}
        </p>
      )}
      {error && !entry && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      {entry && (
        <Dialog
          label={entry.mode === 'reset' ? 'Clave nueva' : 'Agregar cuenta'}
          close={() => !busy && A(null)}
        >
          <h2>{entry.mode === 'reset' ? 'Clave nueva' : 'Agregar cuenta'}</h2>
          <p className="muted">
            {shop.title} {entry.mode === 'reset' ? '· ' + entry.email : ''}
          </p>
          <form onSubmit={submit}>
            {entry.mode === 'reset' ? (
              <>
                <Password value={entry.password} change={(password) => A({ ...entry, password })} />
                <p className="small">
                  Es una clave temporal: al entrar, la persona crea su propia contraseña. Se cierran sus
                  sesiones abiertas.
                </p>
              </>
            ) : (
              <>
                <label className="field">
                  Tipo de cuenta
                  <select value={entry.role} onChange={(e) => A({ ...entry, role: e.target.value })}>
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {roleNames[r]}
                      </option>
                    ))}
                  </select>
                </label>
                <OwnerFields owner={entry} set={A} role={entry.role} />
              </>
            )}
            {error && (
              <p className="err" role="alert">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className="btn full">
              {entry.mode === 'reset' ? 'Guardar clave temporal' : 'Crear cuenta'}
              <Check />
            </button>
          </form>
        </Dialog>
      )}
    </section>
  );
}
export function LinkBox({ shop }) {
  const [table, T] = useState('1'),
    [copied, C] = useState('');
  const path = menuURL(shop.id, Number(table)),
    url = new URL(path, location.href).href;
  const valid = Number.isInteger(+table) && +table > 0 && +table <= 99;
  const input = useRef();
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      C('Copiado');
    } catch {
      input.current.focus();
      input.current.select();
      C('Seleccionado');
    }
    setTimeout(() => C(''), 2500);
  }
  return (
    <section className="box linkbox">
      <div>
        <h2>Enlace de la carta</h2>
        <p className="small">Elige la mesa para abrir su carta o copiar el enlace.</p>
      </div>
      <div className="urlrow">
        <label>
          Mesa
          <input
            type="number"
            min="1"
            max="99"
            value={table}
            onChange={(e) => {
              T(e.target.value);
              C('');
            }}
          />
        </label>
        <input
          className="address"
          ref={input}
          aria-label="Enlace de la mesa"
          readOnly
          onFocus={(e) => e.target.select()}
          value={valid ? url : 'Indica una mesa del 1 al 99'}
        />
        <button className="btn light" onClick={copy} disabled={!valid}>
          {copied ? <ClipboardCheck /> : <Copy />}
          {copied || 'Copiar'}
        </button>
        {valid ? (
          <a className="btn" target="_blank" rel="noopener" href={path}>
            Ver carta
            <ExternalLink />
          </a>
        ) : (
          <button className="btn" disabled>
            Ver carta
          </button>
        )}
      </div>
    </section>
  );
}
export function Settings({ report, changed, created, admin, demo }) {
  const { shop, menu, accounts } = report;
  const [brand, D] = useState(shop.brand),
    [busy, B] = useState(false),
    [loading, L] = useState(false),
    [error, E] = useState(''),
    [saved, T] = useState(false);
  const dirty = Object.keys(brand).some((k) => shop.brand[k] !== brand[k]);
  async function save(e) {
    e.preventDefault();
    if (loading || busy) return;
    B(true);
    E('');
    T(false);
    try {
      const { shop: updated } = await api('branding', { store: shop.id, brand });
      D(updated.brand);
      changed(updated);
      T(true);
    } catch (e) {
      E(e.status ? e.message : 'No se pudo guardar el diseño.');
    } finally {
      B(false);
    }
  }
  const preview = menu.filter((x) => x.on);
  return (
    <div className="settings">
      {created && (
        <div className="ready row" role="status">
          <Check />
          Local creado. Comparte con el dueño su correo, el RUT y la clave temporal.
        </div>
      )}
      <section className="box brandsetup">
        <form onSubmit={save}>
          <h2>Personalizar carta</h2>
          <p className="small">Los cambios se publican al guardar.</p>
          <Designer brand={brand} set={D} setLoading={L} />
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          <div className="line footbrand">
            <button className="btn" type="submit" disabled={!dirty || busy || loading}>
              {busy ? 'Guardando…' : 'Guardar diseño'}
              <Check />
            </button>
            {dirty ? (
              <button
                type="button"
                className="link"
                disabled={busy || loading}
                onClick={() => D(shop.brand)}
              >
                Deshacer
              </button>
            ) : saved ? (
              <span role="status" className="oktext">
                Diseño guardado
              </span>
            ) : null}
          </div>
        </form>
        <Preview
          shop={{ ...shop, brand }}
          items={
            shop.demo
              ? [1, 8].map((id) => preview.find((x) => x.id === id)).filter(Boolean)
              : preview
          }
        />
      </section>
      <LinkBox shop={shop} />
      {demo ? (
        <section className="box accounts">
          <h2>Equipo del local</h2>
          <p className="small">
            En tu panel real, aquí creas las cuentas de cocina y meseros. Cada una ve solo «Sala y cocina».
          </p>
        </section>
      ) : (
        <Accounts accounts={accounts} shop={shop} admin={admin} changed={changed} />
      )}
    </div>
  );
}
