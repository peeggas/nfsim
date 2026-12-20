-- Datos de la Suite (migración "nfsim_suite_datos").
-- Reemplaza los ejemplos anteriores (empresas, locales y cuentas ficticias) por la carta de ejemplo
-- de la demo pública "Café Meridiano". La cuenta de administrador real no se toca.

delete from pedidos where local_id in (select id from locales where id in ('casa-oliva', 'cafe-meridiano', 'sakura-nunoa', 'demo-plantilla') or es_demo);
delete from resenas where local_id in (select id from locales where id in ('casa-oliva', 'cafe-meridiano', 'sakura-nunoa', 'demo-plantilla') or es_demo);
delete from solicitudes_mesa where local_id in (select id from locales where id in ('casa-oliva', 'cafe-meridiano', 'sakura-nunoa', 'demo-plantilla') or es_demo);
delete from usuarios where rol <> 'admin' and (
  empresa_id in ('emp-grupo-oliva', 'emp-sakura')
  or local_id in ('casa-oliva', 'cafe-meridiano', 'sakura-nunoa', 'demo-plantilla')
  or correo like '%.test');
delete from locales where id in ('casa-oliva', 'cafe-meridiano', 'sakura-nunoa', 'demo-plantilla') or es_demo;
delete from empresas where id in ('emp-grupo-oliva', 'emp-sakura');

delete from plantillas_carta;
insert into plantillas_carta(plantilla, orden, ref, nombres, precio, grupo) values
  ('cafe',0,'0','["Huevo a la mantequilla", "Butter-fried egg", "Ovo na manteiga"]',3200,0),
  ('cafe',1,'1','["Tostadas con palta y limón", "Avocado and lime toast", "Torradas com abacate e limão"]',5200,0),
  ('cafe',2,'2','["Yogur con granola y frutos rojos", "Yogurt with granola and berries", "Iogurte com granola e frutas vermelhas"]',4500,0),
  ('cafe',3,'3','["Pancakes con miel y plátano", "Banana pancakes with honey", "Panquecas com banana e mel"]',5600,0),
  ('cafe',4,'4','["Desayuno continental con café y jugo", "Continental breakfast with coffee and juice", "Café continental com café e suco"]',8200,0),
  ('cafe',5,'5','["Omelette de champiñones", "Mushroom omelette", "Omelete de cogumelos"]',4900,0),
  ('cafe',6,'6','["Espresso doble", "Double espresso", "Espresso duplo"]',2200,1),
  ('cafe',7,'7','["Americano", "Americano", "Americano"]',2400,1),
  ('cafe',8,'8','["Cappuccino", "Cappuccino", "Cappuccino"]',3100,1),
  ('cafe',9,'9','["Latte de vainilla", "Vanilla latte", "Latte de baunilha"]',3500,1),
  ('cafe',10,'10','["Flat white", "Flat white", "Flat white"]',3100,1),
  ('cafe',11,'11','["Café filtrado V60", "V60 pour-over", "Café coado V60"]',3600,1),
  ('cafe',12,'12','["Té negro Earl Grey", "Earl Grey black tea", "Chá preto Earl Grey"]',2400,2),
  ('cafe',13,'13','["Infusión de menta", "Peppermint infusion", "Infusão de hortelã"]',2200,2),
  ('cafe',14,'14','["Matcha latte", "Matcha latte", "Matcha latte"]',3600,2),
  ('cafe',15,'15','["Chocolate caliente", "Hot chocolate", "Chocolate quente"]',3400,2),
  ('cafe',16,'16','["Jugo de naranja recién exprimido", "Freshly squeezed orange juice", "Suco de laranja natural"]',3200,3),
  ('cafe',17,'17','["Limonada de menta y jengibre", "Mint and ginger lemonade", "Limonada com hortelã e gengibre"]',3200,3),
  ('cafe',18,'18','["Cold brew", "Cold brew", "Cold brew"]',3400,3),
  ('cafe',19,'19','["Latte helado de avena", "Iced oat latte", "Latte gelado de aveia"]',3700,3),
  ('cafe',20,'20','["Batido de frutos rojos", "Berry smoothie", "Vitamina de frutas vermelhas"]',3900,3),
  ('cafe',21,'21','["Agua mineral con o sin gas", "Still or sparkling mineral water", "Água mineral com ou sem gás"]',1800,3),
  ('cafe',22,'22','["Ensalada de salmón y palta", "Salmon and avocado salad", "Salada de salmão e abacate"]',7900,4),
  ('cafe',23,'23','["Melón con jamón curado", "Melon and cured ham", "Melão com presunto cru"]',6800,4),
  ('cafe',24,'24','["Ciabatta de pollo al pesto", "Chicken pesto ciabatta", "Ciabatta de frango com pesto"]',6500,4),
  ('cafe',25,'25','["Focaccia de tomate y mozzarella", "Tomato and mozzarella focaccia", "Focaccia de tomate e muçarela"]',5900,4),
  ('cafe',26,'26','["Bagel de hummus y verduras", "Hummus and vegetable bagel", "Bagel de homus e legumes"]',5400,4),
  ('cafe',27,'27','["Croissant de mantequilla", "Butter croissant", "Croissant de manteiga"]',2500,5),
  ('cafe',28,'28','["Roll de canela", "Cinnamon roll", "Rolinho de canela"]',2900,5),
  ('cafe',29,'29','["Torta de chocolate amargo", "Dark chocolate cake", "Bolo de chocolate amargo"]',4200,5),
  ('cafe',30,'30','["Tarta de limón", "Lemon tart", "Torta de limão"]',3900,5),
  ('cafe',31,'31','["Galleta de avena y pasas", "Oatmeal raisin cookie", "Biscoito de aveia e passas"]',1800,5),
  ('restaurant',0,'burger','["Hamburguesa clásica", "Hamburguesa clásica", "Hamburguesa clásica"]',8400,6),
  ('restaurant',1,'lomo','["Lomo saltado", "Lomo saltado", "Lomo saltado"]',12900,6),
  ('restaurant',2,'pizza','["Pizza margarita", "Pizza margarita", "Pizza margarita"]',9900,6),
  ('restaurant',3,'ceviche','["Ceviche de la casa", "Ceviche de la casa", "Ceviche de la casa"]',10900,6),
  ('restaurant',4,'papas','["Papas de la casa", "Papas de la casa", "Papas de la casa"]',5900,7),
  ('restaurant',5,'cesar','["Ensalada César", "Ensalada César", "Ensalada César"]',7600,6),
  ('restaurant',6,'michelada','["Michelada clásica", "Michelada clásica", "Michelada clásica"]',4500,8),
  ('bar',0,'michelada','["Michelada clásica", "Michelada clásica", "Michelada clásica"]',4500,8),
  ('bar',1,'pizza','["Pizza margarita", "Pizza margarita", "Pizza margarita"]',9900,6),
  ('bar',2,'papas','["Papas de la casa", "Papas de la casa", "Papas de la casa"]',5900,7),
  ('bar',3,'burger','["Hamburguesa clásica", "Hamburguesa clásica", "Hamburguesa clásica"]',8400,6),
  ('bar',4,'17','["Limonada de menta y jengibre", "Mint and ginger lemonade", "Limonada com hortelã e gengibre"]',3200,3),
  ('bar',5,'18','["Cold brew", "Cold brew", "Cold brew"]',3400,3);

-- Local de la demo pública (nfsim.cl/demo). No vence y no aparece en el panel de administración.
insert into locales(id, nombre, direccion, tipo, comuna, plan, marca, es_demo, demo_expira, perfil)
values ('meridiano', 'Café Meridiano', 'Providencia', 'Cafetería', 'Providencia', 'Pro',
        '{"logo":"","primary":"#143D32","accent":"#F5D69E","background":"#FAF9F4","logoOnly":false}', true, null, 0);
insert into platos(local_id, nombre, precio, categoria, nombres, grupo, ref, orden)
select 'meridiano', nombres->>0, precio, '', nombres, grupo, ref, orden from plantillas_carta where plantilla = 'cafe';
