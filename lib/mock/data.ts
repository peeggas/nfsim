// Datos de prueba. Todos los locales y personas son ficticios.
// Las cartas vienen de los archivos que ya existían:
//   - Casa Oliva: los platos del panel NFSim Pro.
//   - Café Meridiano: la carta de cafeteria.html (mismos nombres, para que sus pedidos lleguen a la cocina).
//   - Sakura Ñuñoa: los sushis y platos principales de la demo.

import type {
  Empresa, Local, Plato, Pedido, PedidoItem, Resena, SolicitudMesa, Usuario, EstadoPedido, Rating,
} from "@/types";

export interface DatosMock {
  empresas: Empresa[];
  locales: Local[];
  usuarios: Usuario[];
  /** Hash de la contraseña por usuario (pbkdf2$iteraciones$sal$hash). */
  claves: Record<string, string>;
  versiones: Record<string, number>;
  intentos: { correo: string; exito: boolean; t: number }[];
  platos: Plato[];
  pedidos: Pedido[];
  pedidoItems: PedidoItem[];
  resenas: Resena[];
  solicitudes: SolicitudMesa[];
}

export const empresas: Empresa[] = [
  { id: "emp-grupo-oliva", nombre: "Grupo Oliva SpA (prueba)", rut: "76354771K", created_at: "2026-11-02T12:00:00.000Z" },
  { id: "emp-sakura", nombre: "Sakura Ñuñoa SpA (prueba)", rut: "77102338K", created_at: "2026-11-20T12:00:00.000Z" },
];

export const locales: Local[] = [
  { id: "casa-oliva", nombre: "Casa Oliva", direccion: "Av. Italia 1180, Providencia", estado: "abierto", mesas: 12, empresa_id: "emp-grupo-oliva" },
  { id: "cafe-meridiano", nombre: "Café Meridiano", direccion: "Merced 340, Santiago Centro", estado: "abierto", mesas: 20, empresa_id: "emp-grupo-oliva" },
  { id: "sakura-nunoa", nombre: "Sakura Ñuñoa", direccion: "Irarrázaval 3050, Ñuñoa", estado: "pausado", mesas: 8, empresa_id: "emp-sakura" },
  // Plantilla de la demo en vivo: no aparece en los listados. Cada visita recibe una copia.
  { id: "demo-plantilla", nombre: "Tu Restaurante (demo)", direccion: "Local de ejemplo", estado: "abierto", mesas: 12, empresa_id: null, es_demo: true, demo_expira: null },
];

const cuenta = (u: Omit<Usuario, "activo" | "debe_cambiar_clave">, cambiar = false): Usuario =>
  ({ ...u, activo: true, debe_cambiar_clave: cambiar, ultimo_acceso: null });

// En modo de prueba todas las cuentas usan la contraseña "prueba1234".
// El RUT para entrar es el de la empresa (o el personal, si la cuenta tiene uno).
export const usuarios: Usuario[] = [
  cuenta({ id: "u-admin", nombre: "Martín Silva", rol: "admin", local_id: null, correo: "admin@nfsim.test", rut: "123456785", empresa_id: null }),
  cuenta({ id: "u-dueno-oliva", nombre: "Paula Oliva", rol: "dueno", local_id: null, correo: "paula@grupooliva.test", rut: "154826300", empresa_id: "emp-grupo-oliva" }),
  cuenta({ id: "u-dueno-sakura", nombre: "Hiro Tanaka", rol: "dueno", local_id: null, correo: "hiro@sakura.test", rut: "169032742", empresa_id: "emp-sakura" }),
  cuenta({ id: "u-cocina-oliva", nombre: "Cocina Casa Oliva", rol: "cocina", local_id: "casa-oliva", correo: "cocina@casaoliva.test" }),
  cuenta({ id: "u-mesero-ana", nombre: "Ana Rojas", rol: "mesero", local_id: "casa-oliva", correo: "ana@casaoliva.test" }),
  cuenta({ id: "u-mesero-diego", nombre: "Diego Muñoz", rol: "mesero", local_id: "casa-oliva", correo: "diego@casaoliva.test" }, true),
  cuenta({ id: "u-cocina-meridiano", nombre: "Cocina Café Meridiano", rol: "cocina", local_id: "cafe-meridiano", correo: "cocina@cafemeridiano.test" }),
  cuenta({ id: "u-mesero-sofia", nombre: "Sofía Pérez", rol: "mesero", local_id: "cafe-meridiano", correo: "sofia@cafemeridiano.test" }),
  cuenta({ id: "u-cocina-sakura", nombre: "Cocina Sakura", rol: "cocina", local_id: "sakura-nunoa", correo: "cocina@sakura.test" }),
  cuenta({ id: "u-mesero-kenji", nombre: "Kenji Tapia", rol: "mesero", local_id: "sakura-nunoa", correo: "kenji@sakura.test" }),
];

/** "prueba1234" con PBKDF2-SHA256 (solo modo de prueba; en Supabase se usa bcrypt). */
export const CLAVE_PRUEBA_HASH = "pbkdf2$50000$bmZzaW0tc2VtaWxsYS0wMQ==$1zGPXvqZC60wIBXSq79U5ZDIiP2PVCjvaR6Z9fDaTAw=";

type FilaPlato = [nombre: string, precio: number, descripcion?: string];

const cartas: Record<string, Record<string, FilaPlato[]>> = {
  // Los mismos platos del menú de /demo (los de la cinta y la órbita se crean al pedirlos).
  "demo-plantilla": {
    "Para picar": [["Empanada de pino", 3500], ["Papas fritas", 3900]],
    "Sándwiches": [["Churrasco italiano", 8900]],
    "Fondos": [["Pastel de choclo", 9900]],
    "Bebidas y café": [["Café americano", 2200], ["Limonada menta jengibre", 2900]],
    "Postres": [["Torta de la casa", 3900]],
  },
  "casa-oliva": {
    Entradas: [
      ["Ceviche de la casa", 10900, "Reineta, leche de tigre, camote y choclo."],
      ["Ensalada César", 7600, "Lechuga, pollo, crutones y parmesano."],
    ],
    Fondos: [
      ["Hamburguesa clásica", 8400, "Carne de vacuno, cheddar y pepinillos."],
      ["Lomo saltado", 12900, "Lomo, cebolla, tomate y papas fritas."],
      ["Pizza margarita", 9900, "Tomate, mozzarella y albahaca."],
    ],
    Acompañamientos: [["Papas de la casa", 5900, "Papas rústicas con merkén."]],
    Bebidas: [
      ["Michelada clásica", 4500],
      ["Limonada menta jengibre", 3200],
    ],
    Postres: [["Tiramisú", 4900]],
  },
  "cafe-meridiano": {
    "Desayunos y brunch": [
      ["Huevo a la mantequilla", 3200], ["Tostadas con palta y limón", 5200],
      ["Yogur con granola y frutos rojos", 4500], ["Pancakes con miel y plátano", 5600],
      ["Desayuno continental con café y jugo", 8200], ["Omelette de champiñones", 4900],
    ],
    "Café de especialidad": [
      ["Espresso doble", 2200], ["Americano", 2400], ["Cappuccino", 3100],
      ["Latte de vainilla", 3500], ["Flat white", 3100], ["Café filtrado V60", 3600],
    ],
    "Tés y bebidas calientes": [
      ["Té negro Earl Grey", 2400], ["Infusión de menta", 2200], ["Matcha latte", 3600], ["Chocolate caliente", 3400],
    ],
    "Bebidas frías": [
      ["Jugo de naranja recién exprimido", 3200], ["Limonada de menta y jengibre", 3200], ["Cold brew", 3400],
      ["Latte helado de avena", 3700], ["Batido de frutos rojos", 3900], ["Agua mineral con o sin gas", 1800],
    ],
    "Sándwiches y ensaladas": [
      ["Ensalada de salmón y palta", 7900], ["Melón con jamón curado", 6800], ["Ciabatta de pollo al pesto", 6500],
      ["Focaccia de tomate y mozzarella", 5900], ["Bagel de hummus y verduras", 5400],
    ],
    "Panadería y dulces": [
      ["Croissant de mantequilla", 2500], ["Roll de canela", 2900], ["Torta de chocolate amargo", 4200],
      ["Tarta de limón", 3900], ["Galleta de avena y pasas", 1800],
    ],
  },
  "sakura-nunoa": {
    "Sushi especiales": [
      ["California Roll", 4200, "Palta, pepino y cangrejo, con ajonjolí."],
      ["Salmón Roll", 6800, "Salmón fresco, palta y queso crema."],
      ["Spicy Tuna", 4200, "Atún picante, pepino y salsa especial."],
      ["Dragon Roll", 5400, "Anguila, palta y salsa dulce de anguila."],
      ["Philadelphia Roll", 8500, "Salmón, queso crema y palta."],
      ["Ebi Tempura Roll", 3200, "Camarón tempura, palta y salsa teriyaki."],
      ["Avocado Roll", 3200, "Palta fresca y sésamo."],
      ["Rainbow Roll", 5400, "Variedad de pescados frescos y palta."],
    ],
    "Platos principales": [
      ["Pasta Trufada", 9900, "Fettuccine en salsa cremosa de trufa y champiñones."],
      ["Salmón Teriyaki", 11900, "Salmón glaseado con arroz y vegetales."],
      ["Wok de Camarones", 10900, "Camarones salteados con noodles y salsa oriental."],
      ["Pollo Asian", 9400, "Pollo a la parrilla, quinoa y ensalada."],
    ],
  },
};

function construirPlatos(): Plato[] {
  const out: Plato[] = [];
  for (const [localId, categorias] of Object.entries(cartas)) {
    let n = 0;
    for (const [categoria, filas] of Object.entries(categorias)) {
      for (const [nombre, precio, descripcion] of filas) {
        n += 1;
        out.push({
          id: `${localId}-pl${String(n).padStart(2, "0")}`,
          local_id: localId,
          nombre,
          precio,
          categoria,
          disponible: true,
          descripcion,
        });
      }
    }
  }
  // Un plato agotado para ver el estado en la carta.
  const agotado = out.find((p) => p.nombre === "Tiramisú");
  if (agotado) agotado.disponible = false;
  return out;
}

/** Generador pseudoaleatorio con semilla: los datos son iguales en cada arranque. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/**
 * Pedidos de hoy: un historial entregado (para ventas y ranking) y varios activos
 * en cada estado (para la cocina y el mesero). Las horas son relativas a `ahora`.
 */
export function crearDatosIniciales(ahora = new Date()): DatosMock {
  const platos = construirPlatos();
  const pedidos: Pedido[] = [];
  const pedidoItems: PedidoItem[] = [];
  const rand = rng(42);
  const hace = (min: number) => new Date(ahora.getTime() - min * 60_000).toISOString();
  let nPedido = 1000;
  let nItem = 0;

  const meseros = (localId: string) => usuarios.filter((u) => u.rol === "mesero" && u.local_id === localId);

  function agregar(local: Local, mesa: number, estado: EstadoPedido, minutos: number, delQR = false) {
    const carta = platos.filter((p) => p.local_id === local.id && p.disponible);
    const id = `ped-${++nPedido}`;
    const ms = meseros(local.id);
    pedidos.push({
      id,
      local_id: local.id,
      mesa,
      mesero_id: delQR || !ms.length ? null : ms[Math.floor(rand() * ms.length)].id,
      estado,
      created_at: hace(minutos),
      updated_at: hace(Math.max(0, minutos - (estado === "pendiente" ? 0 : 4))),
    });
    const lineas = 1 + Math.floor(rand() * 3);
    const usados = new Set<string>();
    for (let i = 0; i < lineas; i++) {
      // Sesgo hacia los primeros platos de cada carta: el ranking no queda plano.
      const plato = carta[Math.floor(Math.pow(rand(), 1.7) * carta.length)];
      if (usados.has(plato.id)) continue;
      usados.add(plato.id);
      pedidoItems.push({
        id: `it-${++nItem}`,
        pedido_id: id,
        plato_id: plato.id,
        cantidad: 1 + Math.floor(rand() * 3),
        notas: rand() < 0.18 ? ["Sin cebolla", "Bien cocido", "Para compartir", "Sin gluten si se puede"][Math.floor(rand() * 4)] : null,
      });
    }
  }

  for (const local of locales.filter((l) => !l.es_demo)) {
    // Historial del día (entregado), cada 12–25 minutos desde hace ~9 horas.
    const historial = local.estado === "pausado" ? 10 : 26;
    for (let k = 0, t = 540; k < historial; k++, t -= 12 + Math.floor(rand() * 13)) {
      if (t < 45) break;
      agregar(local, 1 + Math.floor(rand() * local.mesas), "entregado", t);
    }
    if (local.estado === "pausado") continue;
    // Pedidos activos.
    agregar(local, 3, "listo", 22);
    agregar(local, 7, "cocinando", 14);
    agregar(local, 5, "cocinando", 9);
    agregar(local, 9, "pendiente", 4, true);
    agregar(local, 2, "pendiente", 1);
  }

  const resenas: Resena[] = [];
  const comentarios: [Rating, string][] = [
    [5, "Todo muy rico y llegó rápido a la mesa."],
    [5, "Pedir desde el celular fue muy cómodo."],
    [4, "Buena comida, el local estaba lleno pero atendieron bien."],
    [5, "Volvería. El postre, excelente."],
    [3, "La comida bien, tardaron en traer la cuenta."],
    [4, "Muy buena relación precio y calidad."],
    [2, "Mi plato llegó frío."],
    [5, ""],
  ];
  let nRes = 0;
  for (const local of locales.filter((l) => !l.es_demo)) {
    const carta = platos.filter((p) => p.local_id === local.id);
    comentarios.forEach(([rating, comentario], i) => {
      resenas.push({
        id: `res-${++nRes}`,
        local_id: local.id,
        plato_id: i % 3 === 0 ? null : carta[(i * 3) % carta.length].id,
        rating,
        comentario,
        created_at: hace(30 + i * 95),
      });
    });
  }

  const solicitudes: SolicitudMesa[] = [
    { id: "sol-1", local_id: "casa-oliva", mesa: 3, tipo: "cuenta", atendida: false, created_at: hace(6) },
    { id: "sol-2", local_id: "casa-oliva", mesa: 7, tipo: "mesero", atendida: false, created_at: hace(3) },
    { id: "sol-3", local_id: "cafe-meridiano", mesa: 4, tipo: "mesero", atendida: false, created_at: hace(2) },
  ];

  return {
    empresas: structuredClone(empresas),
    locales: structuredClone(locales),
    usuarios: structuredClone(usuarios),
    claves: Object.fromEntries(usuarios.map((u) => [u.id, CLAVE_PRUEBA_HASH])),
    versiones: Object.fromEntries(usuarios.map((u) => [u.id, 1])),
    intentos: [],
    platos,
    pedidos,
    pedidoItems,
    resenas,
    solicitudes,
  };
}
