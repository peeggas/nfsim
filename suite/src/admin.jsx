import { Registration, Settings, ImageField } from './business';
import { photo, menuURL, groups } from './identity';
import { Palette, Plus } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { useState, useEffect, useRef } from 'react';
import {
  Store,
  BookOpen,
  ChefHat,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  LogOut,
  Search,
  ChevronRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Check,
  Clock3,
  CircleCheck,
  RefreshCw,
  CalendarDays,
  ShoppingBag,
  ReceiptText,
  BellRing,
  UtensilsCrossed,
  Star,
  PenLine,
  LayoutDashboard,
  Coffee,
  Wine,
  ChevronDown,
} from 'lucide-react';
import { Logo, Dialog, pics, api, qty, total, pending, offline, money, time, formatRut, roleNames } from './lib';
import { DemoBanner, ChangePassword } from './account';
const defaultTabs = [
  ['report', LayoutDashboard, 'Vista general'],
  ['live', ChefHat, 'Sala y cocina'],
  ['menu', BookOpen, 'Editar carta'],
];
const labels = ['Recibido', 'En preparación', 'Listo', 'Entregado'];
const action = ['Preparar', 'Marcar listo', 'Entregar'];
const num = (n) => n.toLocaleString('es-CL');
const sum = (arr, field) => arr.reduce((x, r) => x + r[field], 0);
const initial = (name) =>
  name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
function Login({ enter }) {
  const [busy, B] = useState(false),
    [err, E] = useState(''),
    [reveal, R] = useState(false);
  async function submit(ev) {
    ev.preventDefault();
    B(true);
    E('');
    const f = new FormData(ev.currentTarget);
    try {
      await api('login', Object.fromEntries(f));
      await enter(true);
    } catch (e) {
      E(
        e.status
          ? e.message
          : 'No hay conexión con el servidor de NFSim. Abre el enlace de la vista previa.',
      );
    } finally {
      B(false);
    }
  }
  return (
    <main className="login">
      <section>
        <div className="line">
          <Logo pro />
          <a href="/" className="link">
            <ArrowLeft />
            Inicio
          </a>
        </div>
        <div className="form">
          <h1>Inicia sesión</h1>
          {offline ? (
            <>
              <p className="sub">
                Los paneles privados necesitan el servidor de NFSim. Abre el enlace de acceso o inicia el
                servidor incluido en el paquete.
              </p>
              <a className="btn" href="/demo">
                Probar la demo <ArrowRight />
              </a>
            </>
          ) : (
            <>
              <p className="sub">Entra con tu correo, el RUT de tu empresa (o el tuyo) y tu contraseña.</p>
              <form onSubmit={submit}>
                <label className="field">
                  Correo electrónico
                  <input
                    name="email"
                    type="email"
                    required
                    maxLength="190"
                    autoComplete="username"
                    placeholder="nombre@tulocal.cl"
                  />
                </label>
                <label className="field">
                  RUT de la empresa o tuyo
                  <input
                    name="rut"
                    required
                    maxLength="14"
                    autoComplete="off"
                    inputMode="text"
                    placeholder="76.354.771-K"
                    onBlur={(e) => (e.target.value = formatRut(e.target.value))}
                  />
                </label>
                <label className="field">
                  Contraseña
                  <div className="pass">
                    <input
                      name="password"
                      type={reveal ? 'text' : 'password'}
                      required
                      maxLength="200"
                      autoComplete="current-password"
                      placeholder="Tu contraseña"
                    />
                    <button
                      type="button"
                      className="sq"
                      onClick={() => R(!reveal)}
                      aria-label={reveal ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {reveal ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                </label>
                {err && (
                  <p className="err" role="alert">
                    {err}
                  </p>
                )}
                <button type="submit" className="btn full" disabled={busy}>
                  {busy ? 'Verificando…' : 'Ingresar'}
                  <ArrowRight />
                </button>
              </form>
              <div className="row hint">
                <LockKeyhole />
                ¿Olvidaste tu contraseña? Escríbenos y te damos una clave nueva.
              </div>
            </>
          )}
        </div>
        <a className="link" href="/demo">
          Explorar la demo <ArrowUpRight />
        </a>
      </section>
      <aside>
        <div>
          <img src={pics[8]} alt="Cappuccino de Café Meridiano" />
        </div>
        <img src={pics[1]} alt="Tostada con palta" />
        <img src={pics[27]} alt="Croissant" />
      </aside>
    </main>
  );
}
function Metrics({ items }) {
  return (
    <div className="kpis">
      {items.map(([Icon, label, v, note]) => (
        <article key={label}>
          <div className="row">
            <Icon />
            {label}
          </div>
          <strong>{v}</strong>
          <small>{note}</small>
        </article>
      ))}
    </div>
  );
}
function Kind({ shop }) {
  const Icon = shop.kind === 'Bar' ? Wine : shop.kind === 'Restaurante' ? UtensilsCrossed : Coffee;
  return (
    <span className={'kind icon ' + shop.id}>
      {shop.brand?.logo ? <img src={shop.brand.logo} alt="" /> : <Icon />}
    </span>
  );
}
function Overview({ stores, choose }) {
  const [q, Q] = useState('');
  return (
    <div className="stores">
      <Metrics
        items={[
          [Store, 'Locales activos', stores.length, 'Locales registrados'],
          [ReceiptText, 'Importe cobrado', money(sum(stores, 'money')), 'Pesos chilenos'],
          [ShoppingBag, 'Pedidos', num(sum(stores, 'count')), 'Todos los locales'],
          [BellRing, 'Pendientes', sum(stores, 'open'), 'Sala y cocina ahora'],
        ]}
      />
      <section className="box registry">
        <div className="line boxtop">
          <h2>Mis locales</h2>
          <label className="searchbar row">
            <Search />
            <input
              aria-label="Buscar local"
              placeholder="Buscar local o comuna"
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
          </label>
        </div>
        <div className="storegrid legends">
          <span>Local</span>
          <span>Plan</span>
          <span>Pedidos</span>
          <span>Importe cobrado</span>
          <span>Reseñas</span>
          <span>Pendientes</span>
          <i />
        </div>
        {stores
          .filter((s) =>
            (s.title + ' ' + s.zone + ' ' + s.kind).toLowerCase().includes(q.trim().toLowerCase()),
          )
          .map((s) => (
            <button key={s.id} className="storegrid store" onClick={() => choose(s.id)} data-shop={s.id}>
              <span className="row where">
                <Kind shop={s} />
                <span>
                  <b>{s.title}</b>
                  <small>
                    {s.kind} · {s.zone}
                  </small>
                </span>
              </span>
              <span className="package">{s.plan}</span>
              <span className="vol">
                {num(s.count)} <i>pedidos</i>
              </span>
              <span className="amount">{money(s.money)}</span>
              <span className="stars">
                <Star />
                {s.rating ? String(s.rating).replace('.', ',') : '—'}
              </span>
              <span className="badge">
                <span className={'status ' + (s.open ? 'warn' : '')}>
                  {s.open} <i>pendientes</i>
                </span>
              </span>
              <ChevronRight />
            </button>
          ))}
        {!stores.some((s) =>
          (s.title + ' ' + s.zone + ' ' + s.kind).toLowerCase().includes(q.trim().toLowerCase()),
        ) && <div className="empty">No hay locales que coincidan.</div>}
      </section>
      <p className="small footnote">
        Selecciona un local para revisar su actividad, atender pedidos o editar la carta.
      </p>
    </div>
  );
}
function Chart({ series }) {
  const [focus, F] = useState(-1);
  const top = Math.max(...series.map((v) => v.value)),
    unit = 10 ** Math.floor(Math.log10(Math.max(top / 4, 1))),
    step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10].map((k) => k * unit).find((k) => k * 4 >= top && Number.isInteger(k)) ?? unit * 10,
    max = step * 4;
  return (
    <div className="chart">
      <div className="scale">
        {[1, 0.75, 0.5, 0.25, 0].map((r) => (
          <span key={r}>{Math.round(max * r)}</span>
        ))}
      </div>
      <div className="bars" onMouseLeave={() => F(-1)}>
        {series.map((s, i) => (
          <button
            className="plot"
            key={i}
            aria-label={s.label + ' · ' + s.value + ' pedidos'}
            onMouseEnter={() => F(i)}
            onFocus={() => F(i)}
            onBlur={() => F(-1)}
            onClick={() => F(i)}
          >
            <div
              className={'bar ' + (s.value === top && top > 0 ? 'peak' : '')}
              style={{ height: (100 * s.value) / max + '%' }}
            >
              {i === focus && (
                <span
                  style={{
                    left: i < 2 ? '0' : i > series.length - 3 ? 'auto' : '50%',
                    right: i > series.length - 3 ? '0' : 'auto',
                    transform: i < 2 || i > series.length - 3 ? 'none' : 'translateX(-50%)',
                  }}
                >
                  {s.label} · {s.value}
                </span>
              )}
            </div>
            {(i % Math.ceil(series.length / 6) === 0 ||
              (i === series.length - 1 && series.length < 12)) && <small>{s.label.split(' ')[0]}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
function Analytics({ report, days, select, store }) {
  const { stats: a, events, menu } = report;
  const live = events.filter(pending),
    rated = a.rating?.toLocaleString('es-CL');
  return (
    <div className="analytics">
      <Metrics
        items={[
          [ReceiptText, 'Importe cobrado', money(a.money), 'CLP · sin propinas'],
          [ShoppingBag, 'Pedidos', num(a.count), 'En el período'],
          [Clock3, 'Tiempo en cocina', a.average ? a.average + ' min' : '—', 'Promedio del local'],
          [Star, 'Reseñas', rated ? rated + ' / 5' : '—', a.reviews + ' opiniones'],
        ]}
      />
      <div className="graphs">
        <article className="box graph">
          <div className="line boxtop">
            <h2>Actividad {days === 1 ? 'por hora' : 'diaria'}</h2>
            <span className="legend">Pedidos</span>
          </div>
          <Chart series={a.series} />
        </article>
        <article className="box ranking">
          <div className="line boxtop">
            <h2>Más pedidos</h2>
            <small>Unidades</small>
          </div>
          {!a.best.length && <div className="empty">Aquí aparecerán los productos más pedidos.</div>}
          {a.best.slice(0, 5).map(([name, n], i) => {
            const item = menu.find((m) => m.n[0] === name);
            return (
              <div className="row topdish" key={name}>
                {item && <img alt="" src={photo(item, report.shop)} />}
                <span>{name}</span>
                <b>{n}</b>
              </div>
            );
          })}
        </article>
      </div>
      <section className="box service">
        <div className="line boxtop">
          <h2>
            Servicio actual <small>({live.length})</small>
          </h2>
          <button className="link" onClick={() => select('live')}>
            Ver todo <ArrowRight />
          </button>
        </div>
        {live.slice(0, 4).map((e) => (
          <button className="event" key={e.id} onClick={() => select('live')}>
            <b>Mesa {e.tab}</b>
            <span>{desc(e)}</span>
            <span className="small">{time(e.created)}</span>
            <Flag e={e} />
            <ChevronRight />
          </button>
        ))}
        {!live.length && <div className="empty">El equipo está al día.</div>}
      </section>
    </div>
  );
}
function desc(e) {
  return e.kind === 'order'
    ? e.items.map((a) => a.q + ' × ' + a.n[0]).join(', ')
    : e.kind === 'call'
      ? 'Llamado al mesero'
      : e.items[0]?.parts > 1
        ? 'Cuenta dividida en ' + e.items[0].parts
        : 'Solicitud de cuenta';
}
function Flag({ e }) {
  return (
    <span
      className={
        'status ' + (pending(e) ? (e.kind === 'order' ? (e.state < 2 ? 'info' : '') : 'warn') : '')
      }
    >
      {e.kind === 'order' ? labels[e.state] : pending(e) ? 'Pendiente' : 'Atendido'}
    </span>
  );
}
function Live({ report, advance, busy }) {
  const [tab, set] = useState(0),
    [filter, f] = useState('');
  const matches = report.events.filter(
    (e) =>
      e.tab.includes(filter.trim()) &&
      (tab === 2 ? !pending(e) : pending(e) && (tab === 0 || e.kind !== 'order')),
  );
  return (
    <>
      <div className="line livehead">
        <div className="segments">
          {['Pendientes', 'Avisos', 'Historial'].map((s, i) => (
            <button aria-pressed={tab === i} key={i} onClick={() => set(i)}>
              {s}
            </button>
          ))}
        </div>
        <label className="searchbar row">
          <Search />
          <input
            type="search"
            placeholder="Buscar mesa"
            aria-label="Buscar mesa"
            value={filter}
            onChange={(e) => f(e.target.value)}
          />
        </label>
      </div>
      <div className="tickets">
        {matches.map((e) => {
          const items =
            e.kind === 'bill'
              ? report.events
                  .filter((y) => y.kind === 'order' && y.visit === e.visit)
                  .flatMap((o) => o.items)
              : e.items;
          const net = total(items),
            parts = e.items[0]?.parts || 1;
          return (
            <article className="box slip" key={e.id}>
              <div className="line">
                <h2>Mesa {e.tab}</h2>
                <Flag e={e} />
              </div>
              <p className="small">
                #{e.id} · {time(e.created)} · {e.kind === 'order' ? 'Cocina' : 'Sala'}
              </p>
              <div className="slipbody">
                {e.kind !== 'order' && <h3>{desc(e)}</h3>}
                {items.map((a, i) => (
                  <div key={i}>
                    <b>
                      {a.q} × {a.n[0]}
                    </b>
                    {a.note && <p>{a.note}</p>}
                  </div>
                ))}
                {e.kind === 'bill' && (
                  <>
                    <div className="line">
                      <b>Total</b>
                      <b>{money(net)}</b>
                    </div>
                    {parts > 1 && (
                      <small>
                        {Array.from({ length: parts }, (_, i) =>
                          money(Math.floor(net / parts) + (i < net % parts ? 1 : 0)),
                        ).join(' + ')}
                      </small>
                    )}
                  </>
                )}
              </div>
              {pending(e) && (
                <button className="btn full" disabled={busy} onClick={() => advance(e)}>
                  {e.kind === 'order' ? action[e.state] : 'Marcar atendido'}
                  <Check />
                </button>
              )}
            </article>
          );
        })}
      </div>
      {!matches.length && (
        <div className="box empty">
          <CircleCheck />
          No hay registros en esta vista.
        </div>
      )}
    </>
  );
}
function MenuEditor({ report, save, busy, store }) {
  const [loading, L] = useState(false);
  const fresh = () => {
    E('');
    I({ n: ['', '', ''], p: '', g: 6, on: true, photo: '', description: '' });
  };
  const [q, Q] = useState(''),
    [item, I] = useState(null),
    [err, E] = useState('');
  const heading = item?.id == null ? 'Agregar producto' : 'Editar producto';
  const rows = report.menu.filter((item) => item.n[0].toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <section className="box registry edit">
      <div className="line boxtop">
        <h2>
          {report.menu.length} {report.menu.length === 1 ? 'producto' : 'productos'}
        </h2>
        <button className="btn additem" onClick={fresh}>
          <Plus />
          Agregar producto
        </button>
        <label className="row searchbar">
          <Search />
          <input
            type="search"
            aria-label="Buscar producto"
            placeholder="Buscar producto"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
      </div>
      {rows.map((m) => (
        <button
          className="product"
          key={m.id}
          onClick={() => {
            E('');
            I(m);
          }}
        >
          <img src={photo(m, report.shop)} alt="" />
          <b>{m.n[0]}</b>
          <span className="prc">{money(m.p)}</span>
          <span className={'status ' + (m.on ? '' : 'warn')}>{m.on ? 'Disponible' : 'Agotado'}</span>
          <PenLine />
        </button>
      ))}
      {!rows.length && (
        <div className="empty">
          {q
            ? 'No encontramos ese producto.'
            : 'Agrega el primer producto para que aparezca en la carta de este local.'}
        </div>
      )}
      {item && (
        <Dialog label={heading} close={() => !busy && !loading && I(null)}>
          <h2>{heading}</h2>
          <form
            onSubmit={async (ev) => {
              ev.preventDefault();
              try {
                await save(item);
                Q('');
                I(null);
              } catch (e) {
                E(e.message);
              }
            }}
          >
            {item.n.map((n, i) => (
              <label className="field" key={i}>
                {['Nombre del producto', 'Nombre en inglés', 'Nombre en portugués'][i]}
                <input
                  maxLength="82"
                  name={'name' + i}
                  required={i === 0}
                  placeholder={i ? 'Opcional' : 'Nombre en español'}
                  value={n}
                  onChange={(e) =>
                    I({ ...item, n: item.n.map((s, j) => (j === i ? e.target.value : s)) })
                  }
                />
              </label>
            ))}
            <label className="field">
              Categoría
              <select
                value={item.g}
                name="group"
                onChange={(e) => I({ ...item, g: Number(e.target.value) })}
              >
                {groups.map((g, i) => (
                  <option key={i} value={i}>
                    {g[0]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Descripción
              <input
                name="desc"
                maxLength={220}
                placeholder="Ingredientes o detalles"
                value={item.description || ''}
                onChange={(e) => I({ ...item, description: e.target.value })}
              />
            </label>
            <ImageField
              setLoading={L}
              src={item.photo || ''}
              onChange={(v) => I((x) => ({ ...x, photo: v }))}
            />
            <label className="field">
              Precio en pesos chilenos
              <input
                type="number"
                min="1"
                max="9999999"
                required
                value={item.p}
                onChange={(e) => I({ ...item, p: e.target.value })}
              />
            </label>
            <label className="row">
              <input
                type="checkbox"
                checked={item.on}
                onChange={(e) => I({ ...item, on: e.target.checked })}
              />
              Disponible para pedir
            </label>
            {err && <p className="err">{err}</p>}
            <button type="submit" disabled={busy || loading} className="btn full">
              Guardar cambios
              <Check />
            </button>
          </form>
        </Dialog>
      )}
    </section>
  );
}
function App() {
  const [register, showRegistration] = useState(false),
    [created, Mark] = useState(null);
  const [auth, A] = useState(undefined),
    [section, T] = useState('report'),
    [store, D] = useState(null),
    [days, Y] = useState(1),
    [report, R] = useState(null),
    [error, E] = useState(''),
    [busy, B] = useState(false),
    [stamp, S] = useState(0);
  const ver = useRef(0);
  const [password, setPassword] = useState(false);
  async function leave() {
    const demo = auth?.me?.demo;
    try {
      await api('logout');
    } catch {
      E('No se pudo cerrar la sesión. Vuelve a intentarlo.');
      return;
    }
    if (demo) {
      location.href = '/demo';
      return;
    }
    ver.current++;
    R(null);
    A(null);
    D(null);
    showRegistration(false);
    Mark(null);
    history.replaceState(null, '', '/ingresar');
  }
  async function enter(go = false) {
    if (offline) {
      A(null);
      return;
    }
    try {
      const result = await api('session');
      D(result.me.store);
      T(['cocina', 'mesero'].includes(result.me.role) ? 'live' : 'report');
      Y(1);
      A(result);
      if (location.pathname !== '/panel') history.replaceState(null, '', '/panel');
    } catch (e) {
      A(null);
      if (go)
        throw Object.assign(Error('No se pudo abrir la sesión. Habilita las cookies de este sitio.'), {
          status: 401,
        });
    }
  }
  useEffect(() => {
    enter();
    const refresh = (e) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener('pageshow', refresh);
    return () => window.removeEventListener('pageshow', refresh);
  }, []);
  async function work(act = store ? 'report' : 'overview', data = {}) {
    let id = ++ver.current;
    try {
      const result = await api(act, { days, store, ...data });
      if (id === ver.current) {
        E('');
        S(Date.now());
        if (result.stores) A((old) => (old ? { ...old, stores: result.stores } : null));
        R(result);
      }
    } catch (e) {
      if (id !== ver.current) return;
      if (e.status === 401) {
        A(null);
        R(null);
      } else E(e.status ? e.message : 'No se pudo actualizar la información. Vuelve a intentarlo.');
      if (act === 'edit' || act === 'product') throw e;
    }
  }
  useEffect(() => {
    if (!auth || busy || auth.me.mustChange) return;
    work();
    const tick = setInterval(() => {
      if (!document.hidden && !busy) work();
    }, 6000);
    return () => clearInterval(tick);
  }, [store, days, auth?.me?.email, auth?.me?.mustChange, busy]);
  const select = (v) => {
    Mark(null);
    T(v);
    window.scrollTo(0, 0);
  };
  const choose = (id) => {
    if (id === store) {
      select('report');
      return;
    }
    ver.current++;
    R(null);
    D(id);
    select('report');
  };
  const advance = async (e) => {
    B(true);
    try {
      await work('advance', { id: e.id, state: e.state });
    } finally {
      B(false);
    }
  };
  const save = async (a) => {
    B(true);
    try {
      await work(a.id == null ? 'product' : 'edit', {
        id: a.id,
        names: a.n.map((n) => n.trim() || a.n[0]),
        price: +a.p,
        on: a.on,
        details: { g: a.g, photo: a.photo || '', description: a.description || '' },
      });
    } finally {
      B(false);
    }
  };
  if (auth === undefined) return <div className="empty">Cargando NFSim…</div>;
  if (!auth) return <Login enter={enter} />;
  if (auth.me.mustChange)
    return <ChangePassword forced me={auth.me} done={() => enter(true)} leave={leave} />;
  const { me, stores } = auth,
    shop = stores.find((s) => s.id === store),
    admin = me.role === 'admin',
    manager = admin || me.role === 'dueno',
    multi = admin || stores.length > 1,
    tabs = manager
      ? [...defaultTabs, ['identity', Palette, admin ? 'Diseño y accesos' : 'Diseño y equipo']]
      : [['live', ChefHat, 'Sala y cocina']],
    reporting = manager && (!shop || section === 'report');
  return (
    <div className="panel">
      {password && <ChangePassword me={me} close={() => setPassword(false)} done={() => setPassword(false)} />}
      {admin && register && (
        <Registration
          companies={auth.companies || []}
          close={() => showRegistration(false)}
          done={(v) => {
            ver.current++;
            showRegistration(false);
            A((prev) => ({ ...prev, stores: [...prev.stores.filter((x) => x.id !== v.id), v] }));
            api('session')
              .then((s) => A((prev) => ({ ...prev, companies: s.companies })))
              .catch(() => {});
            R(null);
            D(v.id);
            T('identity');
            Mark(v.id);
            window.scrollTo(0, 0);
          }}
        />
      )}
      <aside className="sidebar">
        <Logo pro />
        <nav>
          {multi && (
            <button className={!shop ? 'sel' : ''} onClick={() => choose(null)}>
              <Store />
              {admin ? 'Todos los locales' : 'Mis locales'}
            </button>
          )}
          {multi && !shop && (
            <div className="quick">
              <p className="cap">Acceso rápido</p>
              {stores.map((s) => (
                <button key={s.id} onClick={() => choose(s.id)}>
                  <Kind shop={s} />
                  {s.title}
                </button>
              ))}
            </div>
          )}
          {shop && (
            <>
              <p className="cap">{shop.title}</p>
              {tabs.map(([v, Icon, title]) => (
                <button
                  key={v}
                  data-tab={v}
                  onClick={() => select(v)}
                  className={section === v ? 'sel' : ''}
                >
                  <Icon />
                  {title}
                </button>
              ))}
            </>
          )}
        </nav>
        <div className="sbfoot">
          {
            <a
              className="link"
              href={shop ? menuURL(shop.id) : '/demo'}
              target="_blank"
              rel="noopener"
            >
              {shop ? 'Ver carta pública' : 'Abrir demo'}
              <ArrowUpRight />
            </a>
          }
          <div className="row">
            <span className="icon">{initial(me.name)}</span>
            <div>
              <b>{me.name}</b>
              <small>{me.demo ? 'Demo en vivo' : roleNames[me.role]}</small>
              {!me.demo && (
                <button className="link mypass" onClick={() => setPassword(true)}>
                  Cambiar mi contraseña
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>
      <main className="workspace">
        <header className="line">
          <Logo pro />
          <div className="row crumb">
            {multi && shop ? (
              <>
                <button onClick={() => choose(null)}>Locales</button>
                <ChevronRight />
              </>
            ) : null}
            {shop?.title || (admin ? 'Administración general' : 'Mis locales')}
          </div>
          <div className="row">
            {me.demo && <span className="status info">Datos de ejemplo</span>}
            <button
              className="link out"
              onClick={leave}
            >
              <LogOut />
              Salir
            </button>
          </div>
        </header>
        <div className="inside">
          <div className="line reporthead">
            <div>
              {multi && shop && (
                <button className="link back" onClick={() => choose(null)}>
                  <ArrowLeft />
                  {admin ? 'Todos los locales' : 'Mis locales'}
                </button>
              )}
              <h1>{shop ? shop.title : admin ? 'Todos los locales' : 'Mis locales'}</h1>
              <p className="small">
                {shop
                  ? shop.kind + ' · ' + shop.zone + ' · Plan ' + shop.plan
                  : admin
                    ? 'Actividad de los locales con NFSim'
                    : 'Actividad de tus locales'}
              </p>
            </div>
            <div className="row head-actions">
              {reporting && (
                <label className="period">
                  <CalendarDays />
                  <select value={days} aria-label="Período" onChange={(e) => Y(+e.target.value)}>
                    <option value="1">Hoy</option>
                    <option value="7">Últimos 7 días</option>
                    <option value="30">Últimos 30 días</option>
                  </select>
                  <ChevronDown />
                </label>
              )}
              {!shop && admin && (
                <button className="btn addplace" onClick={() => showRegistration(true)}>
                  <Plus />
                  Agregar local
                </button>
              )}
              {shop && reporting && manager && (
                <button className="btn light personalize" onClick={() => select('identity')}>
                  <Palette />
                  Personalizar carta
                </button>
              )}
            </div>
          </div>
          {shop && (
            <nav className={'mini ' + (tabs.length > 3 ? 'multi' : tabs.length === 1 ? 'single' : '')}>
              {tabs.map(([v, Icon, title]) => (
                <button
                  key={v}
                  data-tab={v}
                  onClick={() => select(v)}
                  className={section === v ? 'sel' : ''}
                >
                  <Icon />
                  {title}
                </button>
              ))}
            </nav>
          )}
          {me.demo && shop && <DemoBanner shop={shop} />}
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          {!report ? (
            <div className="empty">Consultando información…</div>
          ) : !shop ? (
            <Overview stores={report.stores || []} choose={choose} />
          ) : section === 'report' ? (
            <Analytics report={report} days={days} store={store} select={select} />
          ) : section === 'identity' && manager ? (
            <Settings
              key={store}
              admin={admin}
              demo={me.demo}
              report={report}
              created={created === store}
              changed={(updated) => {
                A((prev) => ({
                  ...prev,
                  stores: prev.stores.map((s) => (s.id === store ? updated : s)),
                }));
                R((old) => ({ ...old, shop: updated }));
                work();
              }}
            />
          ) : section === 'live' ? (
            <Live report={report} busy={busy} advance={advance} />
          ) : manager ? (
            <MenuEditor report={report} save={save} busy={busy} store={store} />
          ) : (
            <Live report={report} busy={busy} advance={advance} />
          )}
          <footer className="line">
            <span>{stamp ? 'Actualizado a las ' + time(stamp) + ' · Santiago de Chile' : ''}</span>
            <button className="link" onClick={() => work()}>
              <RefreshCw />
              Actualizar
            </button>
          </footer>
          {
            <a
              className="mobilelink link"
              href={shop ? menuURL(shop.id) : '/demo'}
              target="_blank"
              rel="noopener"
            >
              {shop ? 'Ver carta pública' : 'Abrir demo'}
              <ArrowUpRight />
            </a>
          }
        </div>
      </main>
    </div>
  );
}
createRoot(document.getElementById('app')).render(<App />);
