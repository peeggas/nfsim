-- Datos de prueba para cuentas y demo (después de db/seed.sql). Personas y empresas ficticias.
-- Las cuentas de prueba no tienen contraseña: el administrador de NFSim les da una clave temporal desde /admin.

insert into empresas(id, nombre, rut) values
  ('emp-grupo-oliva', 'Grupo Oliva SpA (prueba)', '76354771K'),
  ('emp-sakura', 'Sakura Ñuñoa SpA (prueba)', '77102338K');

update locales set empresa_id = 'emp-grupo-oliva' where id in ('casa-oliva', 'cafe-meridiano');
update locales set empresa_id = 'emp-sakura' where id = 'sakura-nunoa';

insert into usuarios(id, nombre, rol, empresa_id, correo, rut) values
  ('u-dueno-oliva', 'Paula Oliva', 'dueno', 'emp-grupo-oliva', 'paula@grupooliva.test', '154826300'),
  ('u-dueno-sakura', 'Hiro Tanaka', 'dueno', 'emp-sakura', 'hiro@sakura.test', '169032742');

update usuarios set correo = v.correo from (values
  ('u-cocina-oliva', 'cocina@casaoliva.test'),
  ('u-mesero-ana', 'ana@casaoliva.test'),
  ('u-mesero-diego', 'diego@casaoliva.test'),
  ('u-cocina-meridiano', 'cocina@cafemeridiano.test'),
  ('u-mesero-sofia', 'sofia@cafemeridiano.test'),
  ('u-cocina-sakura', 'cocina@sakura.test'),
  ('u-mesero-kenji', 'kenji@sakura.test')
) as v(id, correo) where usuarios.id = v.id;

-- El administrador de prueba se reemplaza por la cuenta real de NFSim.
delete from usuarios where id = 'u-admin';

-- Plantilla de la demo en vivo: los platos del menú de /demo (el resto se crea al pedirlos).
insert into locales(id, nombre, direccion, estado, mesas, es_demo) values
  ('demo-plantilla', 'Tu Restaurante (demo)', 'Local de ejemplo', 'abierto', 12, true);
insert into platos(local_id, nombre, precio, categoria, orden) values
  ('demo-plantilla', 'Empanada de pino', 3500, 'Para picar', 1),
  ('demo-plantilla', 'Papas fritas', 3900, 'Para picar', 2),
  ('demo-plantilla', 'Churrasco italiano', 8900, 'Sándwiches', 3),
  ('demo-plantilla', 'Pastel de choclo', 9900, 'Fondos', 4),
  ('demo-plantilla', 'Café americano', 2200, 'Bebidas y café', 5),
  ('demo-plantilla', 'Limonada menta jengibre', 2900, 'Bebidas y café', 6),
  ('demo-plantilla', 'Torta de la casa', 3900, 'Postres', 7);
