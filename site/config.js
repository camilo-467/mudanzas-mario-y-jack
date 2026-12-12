// Configuración del negocio. Es el ÚNICO archivo que hay que tocar para adaptar la web.
// IMPORTANTE: los valores marcados como "EJEMPLO" o vacíos ('') deben reemplazarse
// por los datos reales que dé la empresa antes de publicar la web.

export const CONFIG = {
  // Mientras sea true, la web muestra un aviso de "vista previa".
  demoMode: true,

  business: {
    name: 'Mudanzas Mario y Jack',
    initials: 'MJ',
    area: 'Retiro, Madrid',
    // Solo dígitos con prefijo de país, sin "+" ni espacios. Ej.: '34600000000'. PENDIENTE.
    whatsapp: '',
    // Teléfono en formato internacional, ej.: '+34600000000'. PENDIENTE.
    phone: '',
    email: '', // PENDIENTE
    // Datos exigidos por la LSSI-CE (art. 10.1) para el aviso legal. PENDIENTE.
    legalName: '',
    nif: '',
    address: '',
    // Enlace a la ficha de Google (reseñas). Si queda vacío, no se muestra nada.
    reviewsUrl: '',
  },

  locale: 'es-ES',
  currency: 'EUR',
  // Texto sobre impuestos que exige la LSSI-CE al mostrar precios. PENDIENTE de confirmar.
  // Ej.: 'IVA incluido' o 'IVA no incluido (21 %)'.
  vatNote: '',

  // Precio mínimo de cualquier servicio (horquilla). Tomado de la propuesta anterior: CONFIRMAR.
  minimum: { min: 120, max: 180 },

  // Tarifas por m³ según distancia. Tomadas de la propuesta anterior: CONFIRMAR.
  routes: [
    { id: 'local', label: 'Local', maxKm: 15, rate: { min: 30, max: 50 } },
    { id: 'interurban', label: 'Interurbana', maxKm: 50, rate: { min: 45, max: 70 } },
    { id: 'national', label: 'Nacional', maxKm: 300, rate: { min: 65, max: 100 } },
  ],

  // Capacidad de los vehículos en m³. Tomada de la propuesta anterior: CONFIRMAR.
  vehicles: [
    { id: 'van', label: 'Furgoneta', capacity: 8 },
    { id: 'small', label: 'Camión pequeño', capacity: 25 },
    { id: 'medium', label: 'Camión mediano', capacity: 50 },
    { id: 'large', label: 'Camión grande', capacity: 90 },
  ],

  // Recargos en porcentaje. TODOS SON VALORES DE EJEMPLO: hay que pedirlos a la empresa.
  surcharges: {
    noLiftPerFloorPct: 5, // por cada planta sin ascensor, en origen y en destino
    saturdayPct: 10,
    sundayPct: 20,
    highSeasonPct: 10,
    highSeasonMonths: [7, 8], // julio y agosto (1 = enero)
  },

  // Servicios extra. Precios tomados de la propuesta anterior: CONFIRMAR.
  // Si price es null, se muestra "a consultar" y no suma a la horquilla.
  extras: [
    { id: 'pack-partial', label: 'Embalaje parcial', hint: 'Vajilla, cristalería y objetos frágiles', price: { min: 150, max: 300 } },
    { id: 'pack-full', label: 'Embalaje completo', hint: 'Todo embalado con cajas y material profesional', price: { min: 300, max: 800 } },
    { id: 'disassembly', label: 'Desmontaje y montaje de armarios', hint: 'Se desmonta en origen y se monta en destino', price: { min: 80, max: 300 } },
    { id: 'lift', label: 'Elevador de fachada', hint: 'Para pisos altos sin ascensor o muebles que no caben', price: { min: 250, max: 600 } },
    { id: 'permit', label: 'Permiso de vía pública', hint: 'Gestión de la reserva de aparcamiento para el camión', price: { min: 60, max: 150 } },
  ],

  // Catálogo de muebles: volumen aproximado en m³ por unidad (valores habituales del sector).
  rooms: [
    {
      id: 'living', label: 'Salón y comedor',
      items: [
        { id: 'sofa2', label: 'Sofá de 2 plazas', volume: 1.0 },
        { id: 'sofa3', label: 'Sofá de 3 plazas', volume: 1.6 },
        { id: 'sofaCorner', label: 'Sofá rinconera o chaise longue', volume: 2.5 },
        { id: 'armchair', label: 'Sillón o butaca', volume: 0.6 },
        { id: 'coffeeTable', label: 'Mesa de centro', volume: 0.3 },
        { id: 'tvUnit', label: 'Mueble de TV', volume: 0.8 },
        { id: 'bookcase', label: 'Librería o estantería', volume: 0.9 },
        { id: 'sideboard', label: 'Aparador', volume: 0.8 },
        { id: 'diningTable', label: 'Mesa de comedor', volume: 0.8 },
        { id: 'chair', label: 'Silla', volume: 0.15 },
        { id: 'tv', label: 'Televisor', volume: 0.2 },
        { id: 'rug', label: 'Alfombra enrollada', volume: 0.1 },
        { id: 'lamp', label: 'Lámpara de pie', volume: 0.1 },
      ],
    },
    {
      id: 'bedroom', label: 'Dormitorios',
      items: [
        { id: 'bedSingle', label: 'Cama individual', volume: 0.8 },
        { id: 'bedDouble', label: 'Cama de matrimonio o canapé', volume: 1.5 },
        { id: 'bunk', label: 'Litera', volume: 1.2 },
        { id: 'crib', label: 'Cuna', volume: 0.5 },
        { id: 'wardrobe2', label: 'Armario de 2 puertas', volume: 1.2 },
        { id: 'wardrobe4', label: 'Armario de 3 o 4 puertas', volume: 2.0 },
        { id: 'wardrobe5', label: 'Armario de 5 puertas o más', volume: 3.5 },
        { id: 'dresser', label: 'Cómoda', volume: 0.6 },
        { id: 'nightstand', label: 'Mesilla de noche', volume: 0.15 },
        { id: 'desk', label: 'Escritorio', volume: 0.6 },
        { id: 'officeChair', label: 'Silla de oficina', volume: 0.25 },
      ],
    },
    {
      id: 'kitchen', label: 'Cocina y baño',
      items: [
        { id: 'fridge', label: 'Frigorífico', volume: 1.0 },
        { id: 'fridgeXl', label: 'Frigorífico americano', volume: 1.6 },
        { id: 'washer', label: 'Lavadora', volume: 0.5 },
        { id: 'dryer', label: 'Secadora', volume: 0.5 },
        { id: 'dishwasher', label: 'Lavavajillas', volume: 0.5 },
        { id: 'microwave', label: 'Microondas u horno pequeño', volume: 0.15 },
        { id: 'kitchenTable', label: 'Mesa de cocina', volume: 0.5 },
        { id: 'bathUnit', label: 'Mueble de baño', volume: 0.3 },
      ],
    },
    {
      id: 'storage', label: 'Trastero y terraza',
      items: [
        { id: 'bike', label: 'Bicicleta', volume: 0.5 },
        { id: 'treadmill', label: 'Cinta de correr o bici estática', volume: 1.0 },
        { id: 'patioTable', label: 'Mesa de terraza', volume: 0.6 },
        { id: 'patioChair', label: 'Silla de terraza', volume: 0.15 },
        { id: 'suitcase', label: 'Maleta', volume: 0.15 },
        { id: 'stroller', label: 'Carrito de bebé', volume: 0.3 },
      ],
    },
    {
      id: 'boxes', label: 'Cajas y bolsas',
      items: [
        { id: 'boxS', label: 'Caja pequeña (libros)', volume: 0.04 },
        { id: 'boxM', label: 'Caja mediana', volume: 0.07 },
        { id: 'boxL', label: 'Caja grande', volume: 0.1 },
        { id: 'boxWardrobe', label: 'Caja armario (ropa colgada)', volume: 0.25 },
        { id: 'bag', label: 'Bolsa grande de ropa', volume: 0.06 },
      ],
    },
  ],

  // Viviendas tipo: rellenan un inventario de partida que el cliente puede ajustar.
  presets: [
    { id: 'studio', label: 'Estudio', items: { sofa2: 1, bedDouble: 1, wardrobe2: 1, tvUnit: 1, tv: 1, diningTable: 1, chair: 2, fridge: 1, washer: 1, microwave: 1, boxM: 15, bag: 4 } },
    { id: 'flat1', label: '1 dormitorio', items: { sofa3: 1, coffeeTable: 1, tvUnit: 1, tv: 1, diningTable: 1, chair: 4, bedDouble: 1, nightstand: 2, wardrobe4: 1, dresser: 1, fridge: 1, washer: 1, microwave: 1, boxM: 20, boxL: 5, bag: 4 } },
    { id: 'flat2', label: '2 dormitorios', items: { sofa3: 1, armchair: 1, coffeeTable: 1, tvUnit: 1, tv: 1, bookcase: 1, diningTable: 1, chair: 4, bedDouble: 1, bedSingle: 1, nightstand: 3, wardrobe4: 1, wardrobe2: 1, dresser: 1, desk: 1, officeChair: 1, fridge: 1, washer: 1, dishwasher: 1, microwave: 1, boxM: 30, boxL: 10, boxWardrobe: 2, bag: 6 } },
    { id: 'flat3', label: '3 dormitorios', items: { sofaCorner: 1, armchair: 1, coffeeTable: 1, tvUnit: 1, tv: 2, bookcase: 2, sideboard: 1, diningTable: 1, chair: 6, bedDouble: 1, bedSingle: 2, nightstand: 4, wardrobe4: 2, wardrobe2: 1, dresser: 2, desk: 1, officeChair: 1, fridge: 1, washer: 1, dryer: 1, dishwasher: 1, microwave: 1, kitchenTable: 1, bike: 1, boxM: 40, boxL: 15, boxWardrobe: 4, bag: 8 } },
    { id: 'house', label: '4 dormitorios o casa', items: { sofaCorner: 1, sofa2: 1, armchair: 2, coffeeTable: 1, tvUnit: 2, tv: 2, bookcase: 3, sideboard: 1, diningTable: 1, chair: 8, bedDouble: 2, bedSingle: 2, nightstand: 6, wardrobe5: 1, wardrobe4: 2, wardrobe2: 1, dresser: 2, desk: 2, officeChair: 2, fridgeXl: 1, washer: 1, dryer: 1, dishwasher: 1, microwave: 1, kitchenTable: 1, bike: 2, patioTable: 1, patioChair: 4, boxM: 55, boxL: 25, boxWardrobe: 6, bag: 10 } },
  ],
};
