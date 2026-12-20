import { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ChefHat,
  CircleCheck,
  ConciergeBell,
  Globe2,
  Minus,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  ShoppingBag,
  Store,
  X,
  WifiOff,
  Send,
  BookOpen,
} from 'lucide-react';
import {
  Logo,
  Cafe,
  Sun,
  Dialog,
  api,
  pics,
  money,
  time,
  qty,
  total,
  pending,
  uid,
  offline,
} from './lib';
import { Scene } from './Scene';
import { groups, photo, Brand, colorVars, cafe } from './identity';
import { menu as base } from '../res/catalog.json';
const localParam = new URLSearchParams(location.search).get('local');
const site = localParam ?? 'meridiano',
  directShop = localParam !== null;
const standalone = directShop || document.body.hasAttribute('data-carta');
const table =
  (new URLSearchParams(location.search).get('mesa') || '07')
    .match(/^(0?[1-9]|[1-9][0-9])$/)?.[0]
    ?.padStart(2, '0') || '07';
const mem = {},
  key = 'nfs.' + site + '.v2.' + table;
function get(k, alt) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? alt;
  } catch {
    return mem[k] ?? alt;
  }
}
function put(k, v) {
  mem[k] = v;
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}
const screen = () =>
  directShop
    ? 'carta'
    : ['carta', 'cocina', 'inicio'].includes(location.hash.slice(1))
      ? location.hash.slice(1)
      : standalone
        ? 'carta'
        : 'inicio';
const tags = [
  'Brunch|Brunch|Brunch',
  'Cafés|Coffee|Cafés',
  'Tés y más|Tea & more|Chás e mais',
  'Bebidas frías|Cold drinks|Gelados',
  'Salados|Savory|Salgados',
  'Dulces|Sweets|Doces',
  'Platos|Main courses|Pratos',
  'Para compartir|To share|Para compartilhar',
  'Bar|Bar|Bar',
  'Postres|Desserts|Sobremesas',
  'Especiales|Specials|Especiais',
];
const descriptions = [
  'Mantequilla dorada, ciboulette y pimienta.|Brown butter, chives and black pepper.|Manteiga dourada, cebolinha e pimenta.',
  'Pan de masa madre, palta fresca y rábanos.|Sourdough, fresh avocado and radishes.|Pão de fermentação natural, abacate e rabanetes.',
  'Yogur natural, granola crujiente y berries.|Natural yogurt, crunchy granola and berries.|Iogurte natural, granola crocante e frutas vermelhas.',
  'Panqueques esponjosos con plátano fresco.|Fluffy pancakes with fresh banana.|Panquecas fofinhas com banana fresca.',
  'Croissant, mermelada, jugo de naranja y café.|Croissant, jam, orange juice and coffee.|Croissant, geleia, suco de laranja e café.',
  'Huevos, champiñones salteados y ciboulette.|Eggs, sautéed mushrooms and chives.|Ovos, cogumelos salteados e cebolinha.',
  'Corto, intenso y con una crema sedosa.|Short and rich with a silky crema.|Curto e intenso com creme sedoso.',
  'Doble espresso con agua caliente.|Double espresso and hot water.|Espresso duplo com água quente.',
  'Espresso, leche al vapor y espuma cremosa.|Espresso, steamed milk and creamy foam.|Espresso, leite vaporizado e espuma cremosa.',
  'Espresso con leche y un toque de vainilla.|Espresso, milk and a hint of vanilla.|Espresso, leite e um toque de baunilha.',
  'Doble espresso y una capa fina de microespuma.|Double espresso and a thin layer of microfoam.|Espresso duplo e uma fina camada de microespuma.',
  'Filtrado a mano para resaltar sus aromas.|Hand brewed to bring out its aroma.|Coado à mão para realçar o aroma.',
  'Té negro con notas de bergamota.|Black tea with bergamot.|Chá preto com bergamota.',
  'Hojas frescas de menta y agua caliente.|Fresh mint leaves and hot water.|Folhas de hortelã fresca e água quente.',
  'Té verde molido y leche espumada.|Ground green tea and frothed milk.|Chá verde em pó e leite cremoso.',
  'Chocolate intenso con leche y virutas de cacao.|Rich hot chocolate with milk and cocoa shavings.|Chocolate intenso com leite e raspas de cacau.',
  'Naranjas de temporada, exprimidas al momento.|Seasonal oranges, freshly pressed.|Laranjas da estação espremidas na hora.',
  'Limón, menta fresca y un toque de jengibre.|Lemon, mint and a hint of ginger.|Limão, hortelã e um toque de gengibre.',
  'Café de extracción lenta en frío, servido con hielo.|Slow cold extraction, served over ice.|Café de extração lenta a frio, servido com gelo.',
  'Espresso, bebida de avena y hielo.|Espresso, oat milk and ice.|Espresso, leite de aveia e gelo.',
  'Frutillas, arándanos y frambuesas.|Strawberries, blueberries and raspberries.|Morangos, mirtilos e framboesas.',
  'Indica en la nota si prefieres con o sin gas.|Tell us in the note if you prefer still or sparkling.|Indique na observação se prefere com ou sem gás.',
  'Salmón curado, palta, pepino y eneldo.|Cured salmon, avocado, cucumber and dill.|Salmão curado, abacate, pepino e endro.',
  'Melón fresco, jamón curado y rúcula.|Fresh melon, cured ham and arugula.|Melão fresco, presunto cru e rúcula.',
  'Pollo asado, albahaca y pesto en pan tostado.|Roasted chicken, basil and pesto on toasted bread.|Frango assado, manjericão e pesto no pão tostado.',
  'Mozzarella fresca, tomate y albahaca.|Fresh mozzarella, tomato and basil.|Muçarela fresca, tomate e manjericão.',
  'Hummus de garbanzos, verduras asadas y sésamo.|Chickpea hummus, roasted vegetables and sesame.|Homus de grão-de-bico, legumes assados e gergelim.',
  'Hojaldre de mantequilla, dorado y crujiente.|Golden, flaky butter pastry.|Massa folhada amanteigada, dourada e crocante.',
  'Masa suave, canela y glaseado de vainilla.|Soft dough, cinnamon and vanilla glaze.|Massa macia, canela e cobertura de baunilha.',
  'Bizcocho de cacao y ganache de chocolate amargo.|Cocoa sponge and dark chocolate ganache.|Bolo de cacau e ganache de chocolate amargo.',
  'Base crujiente, crema de limón y merengue.|Buttery crust, lemon cream and meringue.|Massa crocante, creme de limão e merengue.',
  'Avena tostada, pasas y un toque de canela.|Toasted oats, raisins and a hint of cinnamon.|Aveia tostada, passas e um toque de canela.',
];
const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const initial = () => ({ token: uid(), cart: [], events: [], key: uid() });
function Signal() {
  return (
    <svg
      viewBox="0 0 26 26"
      width="22"
      height="22"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
    >
      <path d="M4 10q2 3 0 6 M9 7q3 6 0 12 M14 5q4 8 0 16 M19 2q6 11 0 22" />
    </svg>
  );
}
function App() {
  const [view, V] = useState(screen),
    [run, R] = useState(false),
    [lang, L] = useState(() => get('mer-lang', 0)),
    [cat, C] = useState(-1),
    [query, Q] = useState(''),
    [search, F] = useState(false),
    [sheet, S] = useState(''),
    [dish, D] = useState(null),
    [note, N] = useState(''),
    [units, U] = useState(1),
    [data, Z] = useState(() => get(key, initial())),
    [menu, M] = useState(directShop ? [] : base),
    [shop, SetShop] = useState(directShop ? null : cafe),
    [missing, Wrong] = useState(false),
    [busy, B] = useState(false),
    [error, E] = useState(''),
    [toast, T] = useState(''),
    [offlineMode, O] = useState(offline),
    [hero, H] = useState(0);
  const [scrolled, scroll] = useState(false);
  const wait = useRef(),
    version = useRef(0),
    locked = useRef(false),
    searchField = useRef(null);
  const t = (s) => s.split('|')[lang] || s.split('|')[0],
    name = (x) => x.n[lang] || x.n[0],
    { cart, events, token } = data;
  const orders = events.filter((e) => e.kind === 'order'),
    bill = events.find((e) => e.kind === 'bill'),
    call = events.find((e) => e.kind === 'call' && !e.state),
    sent = orders.flatMap((e) => e.items),
    n = qty(cart),
    price = total(sent);
  const byId = Object.fromEntries(menu.map((x) => [x.id, x]));
  const unavailable = cart.some((a) => !byId[a.id]?.on);
  const cartPrice = cart.reduce((s, a) => s + (byId[a.id]?.p || 0) * a.q, 0);
  const desc = (d) => d.description || t(descriptions[d.id] || '');
  const image = (d) => photo(byId[d?.id] || d, shop);

  const paths = ['inicio', 'carta', 'cocina'],
    labels = ['Conexión|Connect|Conexão', 'Carta|Menu|Cardápio', 'Cocina|Kitchen|Cozinha'];
  const states = [
    'Recibido|Received|Recebido',
    'En preparación|Preparing|Preparando',
    'Listo|Ready|Pronto',
    'Entregado|Served|Entregue',
  ];
  const next = [
    'Preparar|Start preparing|Preparar',
    'Marcar listo|Mark ready|Marcar pronto',
    'Entregar|Serve|Entregar',
  ];
  function inform(str) {
    T(str);
    clearTimeout(wait.current);
    wait.current = setTimeout(() => T(''), 3500);
  }
  function commit(d) {
    version.current++;
    Z(d);
    put(key, d);
  }
  function go(n) {
    S('');
    E('');
    V(n);
    R(false);
    if (!offline || location.protocol === 'file:') location.hash = n;
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const handle = () => scroll(window.scrollY > 206);
    handle();
    window.addEventListener('scroll', handle, { passive: true });
    return () => window.removeEventListener('scroll', handle);
  }, []);
  useEffect(() => {
    function sync() {
      V(screen());
      R(false);
      S('');
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', sync);
    put(key, data);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    document.documentElement.lang = ['es', 'en', 'pt'][lang];
    put('mer-lang', lang);
  }, [lang]);
  useEffect(() => {
    if (run) {
      const id = setTimeout(
        () => go('carta'),
        matchMedia('(prefers-reduced-motion:reduce)').matches ? 50 : 1920,
      );
      return () => clearTimeout(id);
    }
  }, [run]);
  useEffect(() => () => clearTimeout(wait.current), []);
  useEffect(() => {
    if (search) searchField.current?.focus();
  }, [search, view]);
  useEffect(() => {
    if (offline || view === 'inicio') return;
    let alive = true;
    const refresh = async () => {
      if (locked.current || document.hidden) return;
      const id = version.current;
      try {
        const v = await api('table', { token, table, store: site, action: 'poll' });
        if (!alive || locked.current || id !== version.current) return;
        O(false);
        Wrong(false);
        SetShop(v.shop);
        M(v.menu);
        if (standalone) document.title = v.shop.title + ' · ' + table;
        Z((d) => {
          const x = { ...d, events: v.events };
          put(key, x);
          return x;
        });
      } catch (e) {
        if (alive) {
          O(true);
          if (e.status === 404 || e.status === 400) Wrong(true);
        }
      }
    };
    refresh();
    const tm = setInterval(refresh, 4500);
    return () => {
      alive = false;
      clearInterval(tm);
    };
  }, [token, view]);
  function edit(x, q, note = x.note || '') {
    const c = cart.filter((y) => y.id !== x.id);
    if (q) c.push({ id: x.id, n: x.n, q: Math.min(20, q), note });
    commit({ ...data, cart: c.sort((a, b) => a.id - b.id), key: uid() });
  }
  function pick(d) {
    const a = cart.find((v) => v.id === d.id);
    D(d);
    N(a?.note || '');
    U(a?.q || 1);
    S('item');
  }
  async function send(action, e) {
    if (locked.current) return;
    locked.current = true;
    B(true);
    E('');
    version.current++;
    try {
      let incoming;
      if (offline) {
        incoming =
          action === 'next'
            ? events.map((y) => (y.id === e.id ? { ...y, state: y.state + 1 } : y))
            : [
                ...events,
                {
                  kind: action,
                  id: events.length + 1,
                  state: 0,
                  created: Date.now(),
                  items: action === 'order' ? cart.map((z) => ({ ...z, p: base[z.id].p })) : [],
                },
              ];
      } else {
        const result = await api('table', {
          token,
          store: site,
          table,
          action,
          cart: action === 'order' ? cart : [],
          key: action === 'order' ? data.key : uid(),
          id: e?.id,
          state: e?.state,
        });
        incoming = result.events;
      }
      commit({
        ...data,
        events: incoming,
        cart: action === 'order' ? [] : cart,
        key: action === 'order' ? uid() : data.key,
      });
      if (action === 'order') S('sent');
      if (action === 'bill') S('cart');
      if (action === 'call') {
        close();
        inform(t('Mesero avisado|Server notified|Garçom chamado'));
      }
    } catch (err) {
      E(
        err.status === 409
          ? t(
              'Un producto cambió. Revisa tu pedido.|An item changed. Check your order.|Um produto mudou. Revise seu pedido.',
            )
          : t(
              'No se pudo enviar. Vuelve a intentarlo.|Could not send. Please retry.|Não foi possível enviar. Tente novamente.',
            ),
      );
    } finally {
      B(false);
      locked.current = false;
    }
  }
  function reset() {
    T('');
    commit(initial());
    E('');
    C(-1);
    F(false);
    Q('');
    S('');
    H(0);
    go(standalone ? 'carta' : 'inicio');
  }
  const showIntro = view === 'inicio',
    showCafe = view === 'carta';
  const onCart = () => {
      E('');
      S('cart');
    },
    close = () => {
      S('');
      E('');
    };
  const callBtn = (
    <button
      type="button"
      className="link call"
      disabled={!!call || busy || !!bill?.state}
      onClick={() => send('call')}
    >
      <ConciergeBell />
      {call
        ? t('Mesero avisado|Server notified|Garçom chamado')
        : t('Llamar al mesero|Call server|Chamar garçom')}
    </button>
  );
  const langBtn = (
    <label className="lang">
      <Globe2 />
      {['ES', 'EN', 'PT'][lang]}
      <ChevronDown />
      <select aria-label="Idioma / Language / Idioma" value={lang} onChange={(e) => L(+e.target.value)}>
        {['Español', 'English', 'Português'].map((a, i) => (
          <option value={i} key={a}>
            {a}
          </option>
        ))}
      </select>
    </label>
  );
  const tabs = (
    <nav className="path" aria-label={t('Pasos de la demo|Demo steps|Etapas da demo')}>
      {paths.map((v, i) => (
        <button key={i} aria-current={view === v ? 'step' : undefined} onClick={() => go(v)}>
          {[<Signal />, <BookOpen />, <ChefHat />][i]}
          {t(labels[i])}
          {i === 2 && events.filter(pending).length > 0 && <i />}
        </button>
      ))}
    </nav>
  );
  const counter = (q, change, x) => (
    <div className="quantity">
      <button
        disabled={busy || q <= 0}
        onClick={() => change(q - 1)}
        aria-label={t('Quitar |Remove |Remover ') + name(x)}
      >
        <Minus />
      </button>
      <strong>{q}</strong>
      <button
        disabled={busy || q >= 20}
        aria-label={t('Sumar |Add |Adicionar ') + name(x)}
        onClick={() => change(q + 1)}
      >
        <Plus />
      </button>
    </div>
  );
  const row = (a, i, mode) => (
    <div key={i} className="foodrow">
      <img src={image(a)} alt="" />
      <div>
        <b>
          {mode === 'edit' ? '' : a.q + ' × '}
          {name(a)}
        </b>
        {a.note && <small>{a.note}</small>}
        {mode === 'edit' && !byId[a.id]?.on && <small>{t('Agotado|Sold out|Esgotado')}</small>}
        {mode === 'edit' && (
          <button className="change" disabled={!byId[a.id]} onClick={() => pick(byId[a.id])}>
            {t('Editar nota|Edit note|Editar nota')}
          </button>
        )}
      </div>
      {mode === 'edit' ? (
        counter(a.q, (c) => edit(a, c), a)
      ) : mode === 'price' ? (
        <b>{money(a.q * a.p)}</b>
      ) : null}
    </div>
  );
  if (!shop)
    return (
      <main className="empty" aria-live="polite">
        <BookOpen />
        <h2>
          {missing
            ? 'No encontramos este local'
            : offlineMode
              ? 'No se pudo cargar la carta'
              : 'Abriendo carta…'}
        </h2>
        {(missing || offlineMode) && (
          <button className="btn light" onClick={() => location.reload()}>
            Volver a intentar
          </button>
        )}
      </main>
    );
  const featured = site === 'meridiano' ? [1, 8, 3, 27].map((i) => byId[i]).filter((x) => x?.on) : [];
  const feat = featured.length ? featured : menu.filter((d) => d.on).slice(0, 4),
    feature = feat[hero % feat.length];
  const visible = menu.filter(
    (d) => (cat === -1 || d.g === cat) && norm(name(d) + ' ' + desc(d)).includes(norm(query.trim())),
  );
  const item = cart.find((a) => a.id === dish?.id);
  const kitchenButton = (
    <button className="btn full" onClick={() => go('cocina')}>
      <ChefHat />
      {t('Ver en cocina|View kitchen|Ver na cozinha')}
      <ArrowRight />
    </button>
  );
  function activate() {
    if (!run) R(true);
  }
  return (
    <div
      style={colorVars(shop.brand)}
      className={'demo ' + view + (standalone ? ' direct' : '') + (showCafe ? ' styled' : '')}
    >
      {(!standalone || !showCafe) && (
        <header className="topbar">
          <div className="frame line">
            <Logo />
            {tabs}
            <div className="row topright">
              {!showCafe && langBtn}
              <a href="/ingresar" className="link enter">
                <Store />
                {t('Ingresar|Sign in|Entrar')}
                <ArrowUpRight />
              </a>
            </div>
          </div>
        </header>
      )}
      {offlineMode && !showIntro && (
        <div className="offline">
          <WifiOff />
          {offline
            ? t(
                'Prueba local en este dispositivo|Local preview on this device|Simulação neste dispositivo',
              )
            : t('Sin conexión al servidor. Reintentando…|Reconnecting…|Reconectando…')}
        </div>
      )}
      {showIntro ? (
        <main className="frame intro">
          <div className="introcopy">
            <p className="cap row">
              <span></span>
              {t('Demo interactiva|Interactive demo|Demo interativa')}
            </p>
            <h1>
              {t('La carta,|The menu,|O cardápio,')}
              <br />
              <em>{t('a un toque.|one tap away.|a um toque.')}</em>
            </h1>
            <p className="sub">
              {t(
                'Acerca tu teléfono a la tarjeta de la mesa, elige tus platos y sigue el pedido hasta la cocina.|Hold your phone near the table card, choose your dishes and follow your order to the kitchen.|Aproxime o celular do cartão da mesa, escolha seus pratos e acompanhe o pedido até a cozinha.',
              )}
            </p>
            <div className="cta row">
              <button className="btn tap" aria-busy={run} onClick={activate}>
                <Signal />
                {run
                  ? t('Abriendo carta…|Opening menu…|Abrindo cardápio…')
                  : t('Acercar teléfono|Tap phone|Aproximar celular')}
                <ArrowRight />
              </button>
              <button onClick={() => go('carta')} className="link">
                {t('Ir a la carta|Go to menu|Ver cardápio')}
                <ChevronRight />
              </button>
            </div>
            <a className="livepanel" href="/demo/panel">
              <span>
                <b>{t('¿Tienes un local?|Own a venue?|Tem um restaurante?')}</b>
                {t(
                  'Abre tu panel de prueba y pide desde tu celular con el código QR.|Open your test dashboard and order from your phone with the QR code.|Abra seu painel de teste e peça pelo celular com o QR code.',
                )}
              </span>
              <span className="btn light">
                {t('Ver el panel en vivo|See the live dashboard|Ver o painel ao vivo')}
                <ArrowUpRight />
              </span>
            </a>
            <div className="venue row">
              <span className="seal">
                <Sun />
              </span>
              <div>
                <strong>Café Meridiano</strong>
                <small>
                  {t('Mesa|Table|Mesa')} {table} <span>·</span>{' '}
                  {t('Simulación sin pedidos reales|Demo orders only|Simulação sem pedidos reais')}
                </small>
              </div>
            </div>
          </div>
          <Scene
            run={run}
            activate={activate}
            label={t('Simular lectura NFC|Simulate an NFC tap|Simular leitura NFC')}
          />
        </main>
      ) : showCafe ? (
        <main className="cafe">
          <div className="cafehead frame line">
            <div>
              <Brand shop={shop} />
              <span className="table">
                {t('Mesa|Table|Mesa')} {table}
              </span>
            </div>
            <div className="row tools">
              {langBtn}
              {callBtn}
              <button className="btn bag" onClick={onCart}>
                <ShoppingBag />
                <span>{t('Mi pedido|My order|Meu pedido')}</span>
                <b>{n || qty(sent)}</b>
              </button>
            </div>
          </div>
          <div className="frame">
            {error && !sheet && (
              <p className="err" role="alert">
                {error}
              </p>
            )}
            {bill && (
              <button className="billnote full line" onClick={onCart}>
                <span>
                  <ReceiptText />
                  {t('Tu cuenta|Your bill|Sua conta')} · {money(price)}
                </span>
                <ChevronRight />
              </button>
            )}
            {cat === -1 && !search && feature && (
              <section className="spotlight" key={feature.id}>
                <div className="spottext">
                  <p className="cap row">
                    <Sun />
                    {t('Favoritos de la casa|House favorites|Favoritos da casa')}
                  </p>
                  <h1>{name(feature)}</h1>
                  <p>{desc(feature)}</p>
                  <button className="btn" onClick={() => (bill ? onCart() : pick(feature))}>
                    {bill
                      ? t('Ver cuenta|View bill|Ver conta')
                      : t('Elegir plato|Select item|Escolher item')}
                    <Plus />
                  </button>
                </div>
                <div className={feat.length === 1 ? 'spic solo' : 'spic'}>
                  <img src={image(feature)} alt={name(feature)} />
                  <img src={image(feat[(hero + 1) % feat.length])} alt="" />
                </div>
                {feat.length > 1 && (
                  <div className="spotctrl row">
                    <button
                      className="sq"
                      aria-label={t('Anterior|Previous|Anterior')}
                      onClick={() => H((hero + feat.length - 1) % feat.length)}
                    >
                      <ChevronLeft />
                    </button>
                    <span>
                      {(hero % feat.length) + 1} / {feat.length}
                    </span>
                    <button
                      className="sq"
                      aria-label={t('Siguiente|Next|Próximo')}
                      onClick={() => H((hero + 1) % feat.length)}
                    >
                      <ChevronRight />
                    </button>
                  </div>
                )}
              </section>
            )}
            <div className="filters">
              {search ? (
                <div className="search row">
                  <Search />
                  <input
                    ref={searchField}
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                    placeholder={t('Buscar en la carta|Search menu|Buscar no cardápio')}
                  />
                  <button
                    className="sq"
                    aria-label={t('Cerrar|Close|Fechar')}
                    onClick={() => {
                      Q('');
                      F(false);
                    }}
                  >
                    <X />
                  </button>
                </div>
              ) : (
                <>
                  <nav className="cats">
                    {['Todo|All|Tudo', ...tags].map((s, i) =>
                      i > 0 && !menu.some((x) => x.g === i - 1) ? null : (
                        <button
                          key={s}
                          aria-pressed={i === cat + 1}
                          onClick={(e) => {
                            C(i - 1);
                            e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                            window.scrollTo(0, 0);
                          }}
                        >
                          {t(s)}
                        </button>
                      ),
                    )}
                  </nav>
                  <button
                    className="sq searchop"
                    aria-label={t('Buscar|Search|Buscar')}
                    onClick={() => {
                      F(true);
                      C(-1);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <Search />
                  </button>
                </>
              )}
            </div>
            {!visible.length && (
              <div className="empty">
                <Search />
                {menu.length
                  ? t('No encontramos coincidencias.|No matches found.|Nenhum resultado encontrado.')
                  : t(
                      'La carta aún no tiene productos.|The menu has no items yet.|O cardápio ainda não tem produtos.',
                    )}
              </div>
            )}
            {groups.map((names, i) => {
              const a = visible.filter((x) => x.g === i);
              return a.length ? (
                <section key={i} className="menugroup">
                  <h2>{names[lang]}</h2>
                  <div className="foodgrid">
                    {a.map((d) => {
                      let q = cart.find((x) => x.id === d.id)?.q || 0;
                      return (
                        <button
                          className="food"
                          key={d.id}
                          disabled={!d.on}
                          onClick={() => (bill ? onCart() : pick(d))}
                        >
                          <div className="photo">
                            <img loading="lazy" alt="" src={image(d)} />
                            {d.on ? (
                              <span className={q ? 'added' : ''}>{q || <Plus />}</span>
                            ) : (
                              <b>{t('Agotado|Sold out|Esgotado')}</b>
                            )}
                          </div>
                          <h3>{name(d)}</h3>
                          <p>{desc(d)}</p>
                          {d.p > 0 && <b className="price">{money(d.p)}</b>}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : null;
            })}
            <div className="signature line">
              <img
                src={
                  pics[
                    colorVars(shop.brand)['--over-paper'] === '#ffffff'
                      ? 'Firma-Blanco'
                      : 'Firma-Grafito'
                  ]
                }
                alt="Tecnología NFSim"
              />
              {!directShop && (
                <button className="link" onClick={() => S('reset')}>
                  <RotateCcw />
                  {t('Reiniciar demo|Restart demo|Reiniciar demo')}
                </button>
              )}
            </div>
          </div>
          <div className="mobcart">
            {callBtn}
            <button className="btn bag" onClick={onCart}>
              <ShoppingBag />
              {bill ? t('Ver cuenta|View bill|Ver conta') : t('Mi pedido|My order|Meu pedido')}
              <b>{n || qty(sent)}</b>
            </button>
          </div>
          {scrolled && n + sent.length > 0 && (
            <button onClick={onCart} className="btn floatbag">
              <ShoppingBag />
              {bill ? t('Ver cuenta|View bill|Ver conta') : t('Mi pedido|My order|Meu pedido')}
              <b>{n || qty(sent)}</b>
            </button>
          )}
        </main>
      ) : (
        <main className="frame cook">
          <div className="line heading">
            <div>
              <div className="cap">
                {shop.title} · {t('Mesa|Table|Mesa')} {table}
              </div>
              <h1>{t('Sala y cocina|Service & kitchen|Salão e cozinha')}</h1>
            </div>
            <div className="row">
              <button className="btn light" onClick={() => S('reset')}>
                <RotateCcw />
                {t('Reiniciar|Restart|Reiniciar')}
              </button>
              <button className="btn" onClick={() => go('carta')}>
                <BookOpen />
                {t('Ver carta|See menu|Ver cardápio')}
              </button>
            </div>
          </div>
          <p className="sub">
            {t(
              'Prueba cómo el equipo recibe tu pedido y actualiza su estado.|Try receiving and updating your order as the team would.|Veja como a equipe recebe e atualiza seu pedido.',
            )}
          </p>
          {error && <p className="err">{error}</p>}
          {!offline && (
            <a className="livepanel" href="/demo/panel">
              <span>
                <b>{t('Así lo ve tu equipo|This is what your team sees|É assim que sua equipe vê')}</b>
                {t(
                  'El panel NFSim Pro recibe los pedidos, llamados y cuentas de todas las mesas.|NFSim Pro receives orders, calls and bills from every table.|O NFSim Pro recebe pedidos, chamados e contas de todas as mesas.',
                )}
              </span>
              <span className="btn light">
                {t('Ver el panel en vivo|See the live dashboard|Ver o painel ao vivo')}
                <ArrowUpRight />
              </span>
            </a>
          )}
          {events
            .filter((e) => e.kind !== 'order')
            .map((e) => (
              <div className="notice line" key={e.id}>
                <b className="row">
                  {e.kind === 'call' ? <ConciergeBell /> : <ReceiptText />}
                  {e.kind === 'call'
                    ? t('Llamado al mesero|Server requested|Garçom chamado')
                    : t('Cuenta solicitada|Bill requested|Conta solicitada') + ' · ' + money(price)}
                </b>
                {pending(e) ? (
                  <button className="link" onClick={() => send('next', e)}>
                    {t('Atender|Acknowledge|Atender')}
                    <Check />
                  </button>
                ) : (
                  <CircleCheck />
                )}
              </div>
            ))}
          {orders.length ? (
            <section className="kgrid">
              {orders
                .slice()
                .reverse()
                .map((e, i) => (
                  <article className="ticket" key={e.id}>
                    <div className="line">
                      <b>
                        {t('Pedido|Order|Pedido')} #{e.id}
                      </b>
                      <small>{time(e.created)}</small>
                    </div>
                    <div className="progress">
                      {states.map((s, j) => (
                        <span key={j} className={e.state >= j ? 'done' : ''} />
                      ))}
                    </div>
                    <h3>{t(states[e.state])}</h3>
                    <div>{e.items.map((a, k) => row(a, k))}</div>
                    {pending(e) ? (
                      <button className="btn full" disabled={busy} onClick={() => send('next', e)}>
                        {t(next[e.state])}
                        <ArrowRight />
                      </button>
                    ) : (
                      <span className="status">
                        <Check />
                        {t(states[3])}
                      </span>
                    )}
                  </article>
                ))}
            </section>
          ) : (
            <div className="empty">
              <ChefHat />
              <h3>{t('Aún no hay pedidos|No orders yet|Nenhum pedido ainda')}</h3>
              <p>
                {t(
                  'Envía tu primer pedido desde la carta de la mesa.|Place your first order from the menu.|Faça o primeiro pedido pelo cardápio.',
                )}
              </p>
              <button className="btn" onClick={() => go('carta')}>
                {t('Abrir la carta|Open menu|Abrir cardápio')}
                <ArrowRight />
              </button>
            </div>
          )}
        </main>
      )}
      {sheet && (
        <Dialog
          label={sheet === 'item' ? name(dish) : t('Mi pedido|My order|Meu pedido')}
          close={close}
          xlabel={t('Cerrar|Close|Fechar')}
        >
          {sheet === 'item' ? (
            <>
              <img className="dishhero" src={image(dish)} alt="" />
              <h2>{name(dish)}</h2>
              {dish.p > 0 && <p className="dishprice">{money(dish.p)}</p>}
              <p className="muted">{desc(dish)}</p>
              <label className="field">
                {t('Nota para cocina|Kitchen note|Observação para a cozinha')}
                <input
                  value={note}
                  onChange={(e) => N(e.target.value)}
                  maxLength={100}
                  placeholder={t('Opcional|Optional|Opcional')}
                />
              </label>
              <div className="row">
                {counter(units, U, dish)}
                <button
                  className="btn full green"
                  disabled={(!units && !item) || (!byId[dish.id]?.on && units > 0)}
                  onClick={() => {
                    edit(dish, units, note.trim());
                    close();
                    inform(t('Pedido actualizado|Order updated|Pedido atualizado'));
                  }}
                >
                  {units
                    ? item
                      ? t('Actualizar|Update|Atualizar')
                      : t('Agregar|Add to order|Adicionar')
                    : t('Quitar|Remove|Remover')}
                  <Check />
                </button>
              </div>
            </>
          ) : sheet === 'reset' ? (
            <>
              <h2>{t('¿Iniciar nueva visita?|Start a new visit?|Iniciar nova visita?')}</h2>
              <p className="muted">
                {t(
                  'Empezarás una nueva visita sin platos seleccionados.|Start a new visit with an empty order.|Inicie uma nova visita com o pedido vazio.',
                )}
              </p>
              <button className="btn full" onClick={reset}>
                {t('Nueva visita|New visit|Nova visita')}
              </button>
            </>
          ) : sheet === 'sent' ? (
            <div className="success">
              <span className="icon">
                <CircleCheck />
              </span>
              <h2>{t('Pedido enviado|Order sent|Pedido enviado')}</h2>
              <p className="muted">
                {t(
                  'Cocina recibió tu pedido de la mesa|The kitchen received your order for table|A cozinha recebeu o pedido da mesa',
                )}{' '}
                {table}.
              </p>
              {!directShop && kitchenButton}
              <button className="btn light full" onClick={() => S('cart')}>
                {t('Mi pedido y cuenta|My order and bill|Meu pedido e conta')}
              </button>
              <button className="link" onClick={close}>
                {t('Seguir eligiendo|Keep browsing|Continuar escolhendo')}
              </button>
            </div>
          ) : (
            <>
              <p className="cap">
                {shop.title} · {t('Mesa|Table|Mesa')} {table}
              </p>
              <h2>{bill ? t('Tu cuenta|Your bill|Sua conta') : t('Mi pedido|My order|Meu pedido')}</h2>
              {!sent.length && !cart.length && (
                <div className="empty">
                  <ShoppingBag />
                  {t(
                    'Agrega platos y envíalos para poder pedir la cuenta.|Add and send items to request the bill.|Adicione e envie os itens para pedir a conta.',
                  )}
                  <button className="btn light" onClick={close}>
                    {t('Ver carta|See menu|Ver cardápio')}
                  </button>
                </div>
              )}
              {cart.length > 0 && (
                <>
                  <h4>{t('Por enviar|Pending|Para enviar')}</h4>
                  {cart.map((a, i) => row(a, i, 'edit'))}
                  {unavailable && (
                    <p className="err">
                      {t(
                        'Retira los platos agotados para continuar.|Remove unavailable items to continue.|Remova os itens esgotados para continuar.',
                      )}
                    </p>
                  )}
                  {cartPrice > 0 && (
                    <div className="line subtotal">
                      <span>{t('Total por enviar|Subtotal|Subtotal')}</span>
                      <b>{money(cartPrice)}</b>
                    </div>
                  )}
                  <button
                    className="btn full green"
                    disabled={busy || unavailable}
                    onClick={() => send('order')}
                  >
                    <Send />
                    {t('Enviar pedido|Place order|Enviar pedido')} ({n})
                  </button>
                  <p className="small">
                    {t(
                      'Envía los platos pendientes para pedir la cuenta.|Send pending items to request the bill.|Envie os itens pendentes para pedir a conta.',
                    )}
                  </p>
                </>
              )}
              {orders.map((o) => (
                <div key={o.id} className="batch">
                  <div className="line">
                    <b>
                      #{o.id} · {time(o.created)}
                    </b>
                    <span className="status">{t(states[o.state])}</span>
                  </div>
                  {o.items.map((a, i) => row(a, i, bill ? 'price' : ''))}
                </div>
              ))}
              {bill ? (
                <>
                  <div className="line sum">
                    <b>Total CLP</b>
                    {money(price)}
                  </div>
                  <p className="status">
                    <Check />
                    {bill.state
                      ? t('Cuenta atendida|Bill acknowledged|Conta atendida')
                      : t('Cuenta solicitada|Bill requested|Conta solicitada')}
                  </p>
                  <button className="btn full light" onClick={() => S('reset')}>
                    <RotateCcw />
                    {t('Nueva visita|New visit|Nova visita')}
                  </button>
                </>
              ) : (
                <button
                  className="btn full light"
                  onClick={() => send('bill')}
                  disabled={!orders.length || !!n || busy}
                >
                  <ReceiptText />
                  {t('Pedir cuenta|Request bill|Pedir conta')}
                </button>
              )}
              <div className="line extras">
                {callBtn}
                {!directShop && events.length > 0 && (
                  <button className="link" onClick={() => go('cocina')}>
                    <ChefHat />
                    {t('Cocina|Kitchen|Cozinha')}
                  </button>
                )}
              </div>
            </>
          )}
          {error && (
            <div className="err" role="alert">
              {error}
            </div>
          )}
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check />
          {toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById('app')).render(<App />);
