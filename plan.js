// =====================================================================
//  PLAN DE TIGRE · datos de la dieta, el entreno y los objetivos
//  Puedes editar este archivo: cantidades, opciones, ejercicios u objetivos.
// =====================================================================

// ---------- Objetivos y punto de partida ----------
const PLAN = {
  perfil: { nombre: "Tigre", altura: 167, edad: 22, sexo: "hombre" },
  inicio: { fecha: "2026-12-16" }, // el punto de partida sale de tus primeros registros en la app
  objetivos: {
    peso: 65,            // categoría de debut
    grasa: 12,           // % de grasa objetivo
    magra: 60,           // kg de masa magra (la que tenías en marzo)
    dominadas: 10,
    flexiones: 40,
    cooper: 2800,        // metros en 12 minutos
    agua: 3000,          // ml al día
    kcalEntreno: 2050,   // 1.850 + batido de después del boxeo
    kcalDescanso: 1850,
    proteina: 150,       // g al día
    sabadoExtra: 500,    // kcal reservadas para el sábado (comida libre)
  },
  // Debut: la línea del plan te lleva al peso de la categoría «margenDias» antes del combate
  debut: { fecha: "2027-09-09", peso: 65, margenDias: 14 },
  // Gráfica de bajada de peso: supuestos de las dos líneas de proyección
  proyeccion: {
    boxeoKcal: 900,         // kcal netas que quema una sesión de boxeo (afínalo con el pulsómetro)
    gymKcal: 150,           // kcal de una sesión ligera de pesas
    comidaLibreExtra: 500,  // lo que suma la comida libre del sábado frente a un tupper (línea "plan")
    findeMalExtra: 2500,    // kcal de más cada sábado y domingo cuando se come mal (línea "mal")
    kcalPorKg: 7700,
  },
};

// ---------- Alimentos: por 100 g (g) o por unidad (u) ----------
// k = kcal, p = proteína, c = hidratos, f = grasa
const FOODS = {
  pollo:      { n: "Pollo especiado (texmex)",       e: "🍗", per: "g", k: 110, p: 23,  c: 0,   f: 1.5 },
  rojo:       { n: "Carne roja magra",               e: "🥩", per: "g", k: 150, p: 21,  c: 0,   f: 7 },
  blanco:     { n: "Pescado blanco",                 e: "🐟", per: "g", k: 80,  p: 17,  c: 0,   f: 1 },
  azul:       { n: "Pescado azul",                   e: "🐟", per: "g", k: 200, p: 20,  c: 0,   f: 13 },
  arroz:      { n: "Arroz",                          e: "🍚", per: "g", k: 345, p: 7.9, c: 76,  f: 0.7 },
  pasta:      { n: "Pasta sin gluten",               e: "🍝", per: "g", k: 355, p: 7,   c: 78,  f: 1.5 },
  quinoa:     { n: "Quinoa",                         e: "🌾", per: "g", k: 368, p: 14,  c: 64,  f: 6 },
  patata:     { n: "Patata o boniato",               e: "🥔", per: "g", k: 80,  p: 1.8, c: 18,  f: 0.1 },
  noquis:     { n: "Ñoquis sin gluten",              e: "🥟", per: "g", k: 160, p: 3,   c: 34,  f: 1 },
  legumbre:   { n: "Legumbre (en seco)",             e: "🫘", per: "g", k: 330, p: 21,  c: 50,  f: 2 },
  pansg:      { n: "Pan sin gluten",                 e: "🍞", per: "g", k: 250, p: 4,   c: 45,  f: 5 },
  sarraceno:  { n: "Pan de trigo sarraceno 100 %",   e: "🍞", per: "g", k: 250, p: 7,   c: 45,  f: 3 },
  huevo:      { n: "Huevo",                          e: "🥚", per: "u", k: 87,  p: 7.5, c: 0.5, f: 6 },
  clara:      { n: "Clara de huevo",                 e: "🥚", per: "u", k: 17,  p: 3.6, c: 0.2, f: 0 },
  quesito:    { n: "Quesito fresco individual",      e: "🧀", per: "u", k: 60,  p: 7,   c: 2,   f: 2.5 },
  atun:       { n: "Lata de atún al natural",        e: "🐟", per: "u", k: 60,  p: 14,  c: 0,   f: 0.5 },
  pavo:       { n: "Fiambre de pechuga de pavo",     e: "🦃", per: "g", k: 100, p: 20,  c: 2,   f: 1.5 },
  aguacate:   { n: "Aguacate",                       e: "🥑", per: "g", k: 160, p: 2,   c: 2,   f: 15 },
  tomate:     { n: "Tomate",                         e: "🍅", per: "g", k: 18,  p: 0.9, c: 3.5, f: 0.2 },
  quesofresco:{ n: "Queso fresco",                   e: "🧀", per: "g", k: 180, p: 13,  c: 3,   f: 13 },
  aove:       { n: "Aceite de oliva virgen extra",   e: "🫒", per: "g", k: 884, p: 0,   c: 0,   f: 100 },
  kefir:      { n: "Kéfir",                          e: "🥛", per: "g", k: 60,  p: 3.4, c: 4,   f: 3.2 },
  yogur:      { n: "Yogur natural",                  e: "🥛", per: "g", k: 62,  p: 3.6, c: 4.5, f: 3.2 },
  griego:     { n: "Yogur griego natural",           e: "🥛", per: "g", k: 129, p: 3.9, c: 3.9, f: 10.8 },
  pepino:     { n: "Pepino y pimiento (½ y ½)",      e: "🥒", per: "u", k: 25,  p: 1.2, c: 5,   f: 0.2 },
  skyr:       { n: "Skyr natural",                   e: "🥛", per: "g", k: 62,  p: 11,  c: 4,   f: 0.2 },
  batido0:    { n: "Queso fresco batido 0 %",        e: "🥛", per: "g", k: 46,  p: 8,   c: 3.5, f: 0.1 },
  yprot:      { n: "Yogur proteico",                 e: "🥛", per: "u", k: 90,  p: 15,  c: 6,   f: 0.5 },
  cereales:   { n: "Cereales sin azúcar y sin gluten", e: "🥣", per: "g", k: 375, p: 7, c: 80,  f: 2 },
  avena:      { n: "Copos de avena sin gluten",      e: "🥣", per: "g", k: 370, p: 14,  c: 58,  f: 6.5 },
  chia:       { n: "Semillas de chía",               e: "🌱", per: "g", k: 464, p: 22,  c: 2.6, f: 34 },
  platano:    { n: "Plátano",                        e: "🍌", per: "u", k: 105, p: 1.3, c: 27,  f: 0.4 },
  aguacate:   { n: "Aguacate (pulpa)",               e: "🥑", per: "g", k: 160, p: 2,   c: 8.5, f: 14.7 },
  cebolla:    { n: "Cebolla mediana",                e: "🧅", per: "u", k: 44,  p: 1.2, c: 10,  f: 0.1 },
  lima:       { n: "Lima (zumo)",                    e: "🍋", per: "u", k: 11,  p: 0.2, c: 3.7, f: 0.1 },
  fruta:      { n: "Pieza de fruta",                 e: "🍎", per: "u", k: 80,  p: 0.5, c: 20,  f: 0.2 },
  choco:      { n: "Onza de chocolate negro 85 %",   e: "🍫", per: "u", k: 60,  p: 1,   c: 2,   f: 5 },
  tortita:    { n: "Tortita de arroz",               e: "🍘", per: "u", k: 30,  p: 0.6, c: 6.5, f: 0.2 },
  embutido:   { n: "Embutido de calidad (90-95 % carne)", e: "🥓", per: "g", k: 150, p: 22, c: 1, f: 6 },
  cremaarroz: { n: "Crema de arroz",                 e: "🍚", per: "g", k: 365, p: 7,   c: 80,  f: 1 },
  leche:      { n: "Leche semidesnatada",            e: "🥛", per: "g", k: 46,  p: 3.2, c: 4.7, f: 1.6 },
  lecheEntera:{ n: "Leche entera (El Torrejón)",     e: "🥛", per: "g", k: 62,  p: 3.2, c: 4.7, f: 3.4 },
  panTostada: { n: "Pan tostado (tu barra)",         e: "🍞", per: "g", k: 264, p: 2.5, c: 41,  f: 8.2 },
  mantequilla:{ n: "Mantequilla magra con sal",      e: "🧈", per: "g", k: 371, p: 2.8, c: 1.4, f: 39.3 },
  miel:       { n: "Miel",                           e: "🍯", per: "g", k: 320, p: 0.3, c: 80,  f: 0 },
  datil:      { n: "Dátil",                          e: "🌴", per: "u", k: 22,  p: 0.2, c: 6,   f: 0 },
  jamon:      { n: "Loncha de jamón cocido",         e: "🍖", per: "u", k: 16,  p: 2.8, c: 0.5, f: 0.4 },
  verdura:    { n: "Verdura (vapor, papillote o asada)", e: "🥦", per: "u", k: 50, p: 2.5, c: 8, f: 0.5 },
  cafe:       { n: "Café (330 ml máx.)",             e: "☕", per: "u", k: 20,  p: 1,   c: 2,   f: 0.5 },
  proteina:   { n: "Proteína en polvo (30 g)",       e: "💪", per: "u", k: 115, p: 24,  c: 3,   f: 1.5 },
  relax:      { n: "Comida libre (estimación)",      e: "🍔", per: "u", k: 1000, p: 40, c: 100, f: 45 },
  creatina:   { n: "Creatina monohidrato",           e: "💊", per: "u", k: 0,   p: 0,   c: 0,   f: 0 },
};

// ---------- Tu dieta ----------
const it = (food, q) => ({ food, q }); // q en g (per:"g") o unidades (per:"u")

const DESAYUNOS = [
  { id: "bol",      n: "Tu bol de yogur griego", items: [it("griego", 200), it("avena", 50), it("chia", 12), it("platano", 1)] },
  { id: "bolmiel",  n: "Tu bol con leche y miel", items: [it("griego", 200), it("avena", 50), it("chia", 12), it("platano", 1), it("leche", 50), it("miel", 20)] },
  { id: "bolskyr",  n: "Tu bol con skyr (más proteína)", items: [it("skyr", 250), it("avena", 50), it("chia", 12), it("platano", 1)] },
  { id: "tostadas", n: "Tostadas con mantequilla y leche", items: [it("panTostada", 120), it("mantequilla", 32), it("lecheEntera", 200)] },
  { id: "tostadasP", n: "Tostadas con mantequilla + batido con leche", items: [it("panTostada", 120), it("mantequilla", 32), it("lecheEntera", 200), it("proteina", 1)] },
  { id: "guaca",    n: "Guacamole + batido de proteína con leche", items: [it("aguacate", 300), it("cebolla", 1), it("lima", 2), it("proteina", 1), it("lecheEntera", 200)] },
];

const TUPPER = [
  { id: "tupper",   n: "Pollo texmex con arroz", items: [it("pollo", 200), it("arroz", 80), it("aove", 10)] },
  { id: "tupper60", n: "Pollo con menos arroz (60 g)", items: [it("pollo", 200), it("arroz", 60), it("aove", 10)] },
];

const EXTRAS_VERDURA = [{ id: "verdura", n: "Pepino y pimiento crudos", items: [it("pepino", 1)] }];
const BATIDO = [{ id: "batido", n: "Batido de proteína + plátano", items: [it("proteina", 1), it("platano", 1)] }];
const TENTEMPIES = [
  { id: "t1", n: "Yogur proteico",         items: [it("yprot", 1)] },
  { id: "t2", n: "Fruta",                  items: [it("fruta", 1)] },
  { id: "t3", n: "Queso batido 0 % con fruta", items: [it("batido0", 150), it("fruta", 1)] },
];
const LIBRE = [{ id: "libre", n: "Comida libre (1 a la semana)", items: [it("relax", 1)] }];

// ---------- Estructura del día ----------
// pick: eliges una opción · optional: extra que marcas solo si lo tomas
const COMIDAS_BASE = [
  { id: "desayuno", hora: "07:10", n: "Desayuno", e: "🥣", parts: [{ pick: DESAYUNOS, def: "bol" }] },
  { id: "comida",   hora: "13:30", n: "Comida",   e: "🍽️", parts: [{ pick: TUPPER, def: "tupper" }] },
  { id: "verdura1", hora: "13:30", n: "Verdura con la comida", e: "🥒", optional: true, parts: [{ pick: EXTRAS_VERDURA, def: "verdura" }] },
  { id: "tent",     hora: "17:00", n: "Tentempié", e: "🍎", optional: true, parts: [{ pick: TENTEMPIES, def: "t1" }] },
  { id: "cena",     hora: "21:30", n: "Cena",     e: "🌙", parts: [{ pick: TUPPER, def: "tupper" }] },
  { id: "verdura2", hora: "21:30", n: "Verdura con la cena", e: "🥒", optional: true, parts: [{ pick: EXTRAS_VERDURA, def: "verdura" }] },
];

const DAY_TEMPLATES = {
  entreno: {
    nombre: "Día de entreno",
    kcal: () => PLAN.objetivos.kcalEntreno,
    comidas: [...COMIDAS_BASE,
      { id: "batido", hora: "20:30", n: "Al salir del boxeo", e: "💪", optional: true, parts: [{ pick: BATIDO, def: "batido" }] }],
  },
  descanso: {
    nombre: "Día de descanso",
    kcal: () => PLAN.objetivos.kcalDescanso,
    comidas: [...COMIDAS_BASE],
  },
};
for (const t of Object.values(DAY_TEMPLATES)) t.comidas.sort((a, b) => a.hora.localeCompare(b.hora));

// ---------- Semana tipo ----------
// 0 = domingo … 6 = sábado
const SEMANA = {
  1: { tipo: "entreno", boxeo: true, gym: "pierna" },
  2: { tipo: "entreno", boxeo: true, gym: "empuje" },
  3: { tipo: "entreno", boxeo: true, gym: "tiron" },
  4: { tipo: "entreno", boxeo: true, sparring: true, gym: null },
  5: { tipo: "entreno", boxeo: true, gym: "torso", gymDesdeSemana: 4 },
  6: { tipo: "descanso", boxeo: false, gym: null, libre: true },
  0: { tipo: "descanso", boxeo: false, gym: null },
};

// ---------- Boxeo (lo dirige Rober; esto es la estructura genérica) ----------
const BOXEO = {
  hora: "18:00 – 20:30",
  bloques: [
    { e: "🔥", n: "Calentamiento", min: 40, d: "Comba, movilidad y desplazamientos." },
    { e: "🥊", n: "Manoplas", min: 60, d: "Técnica y combinaciones con el entrenador." },
    { e: "🎯", n: "Saco", min: 30, d: "Asaltos de trabajo a ritmo." },
    { e: "➕", n: "Extra con Rober", min: 20, d: "Lo que toque ese día." },
  ],
  sparring: { e: "🛡️", n: "Sparring (jueves)", d: "Bucal y cabezal siempre. Si hay dolor de cabeza, mareo o náuseas: se para y no se vuelve a boxear sin ver a un médico." },
};

// ---------- Rutina de pesas (después del boxeo, ~45 min) ----------
// pose: dibujo del ejercicio. musc: músculos principales.
const GYM = {
  reglas: [
    "Las 2 primeras semanas, solo 2 series por ejercicio.",
    "Deja siempre 2-3 repeticiones en reserva: nada al fallo.",
    "Descansa 60-90 s entre series.",
    "Si llegas reventado del boxeo, haz la mitad o vete a casa.",
  ],
  sesiones: {
    pierna: { n: "Pierna", e: "🦵", ej: [
      { id: "hack",   n: "Sentadilla hack", s: 3, r: "8-10", pose: "hack", musc: "Cuádriceps y glúteo",
        d: "Espalda y cadera pegadas al respaldo, pies a la anchura de la cadera. Baja controlado hasta que el muslo quede paralelo y empuja con todo el pie." },
      { id: "prensa", n: "Prensa", s: 2, r: "10-12", pose: "prensa", musc: "Cuádriceps y glúteo",
        d: "Pies en el centro de la plataforma. Baja hasta 90° de rodilla sin despegar la zona lumbar y empuja sin bloquear las rodillas." },
      { id: "femoral",n: "Curl femoral", s: 3, r: "10-12", pose: "femoral", musc: "Isquiotibiales",
        d: "Tumbado boca abajo, rodillas justo fuera del banco. Lleva los talones al glúteo sin levantar la cadera y baja despacio." },
      { id: "ext",    n: "Extensión de cuádriceps", s: 2, r: "12-15", pose: "extension", musc: "Cuádriceps",
        d: "Espalda pegada al respaldo. Estira las piernas del todo, aprieta 1 segundo arriba y baja en 2-3 segundos." },
      { id: "gemelo", n: "Gemelos de pie", s: 3, r: "12-15", pose: "gemelo", musc: "Gemelos",
        d: "Punta de los pies en un escalón. Sube todo lo alto que puedas, pausa arriba y baja hasta notar estiramiento." },
      { id: "plancha",n: "Plancha", s: 2, r: "30-45 s", pose: "plancha", musc: "Core",
        d: "Antebrazos bajo los hombros, cuerpo en línea recta. Aprieta glúteo y abdomen sin hundir la cadera." },
    ]},
    empuje: { n: "Empuje", e: "💪", ej: [
      { id: "incl",   n: "Press inclinado con mancuernas", s: 3, r: "8-10", pose: "inclinado", musc: "Pecho alto y hombro",
        d: "Banco a 30°. Baja las mancuernas a los lados del pecho con los codos a 45° y empuja hacia arriba juntándolas." },
      { id: "militar",n: "Press militar", s: 2, r: "8-10", pose: "militar", musc: "Hombro",
        d: "Sentado o de pie con el abdomen firme. Empuja las mancuernas desde la altura de las orejas hasta arriba sin arquear la espalda." },
      { id: "apert",  n: "Aperturas en máquina", s: 2, r: "12", pose: "aperturas", musc: "Pecho",
        d: "Codos ligeramente flexionados y fijos. Junta los brazos delante del pecho, aprieta y abre despacio." },
      { id: "lat",    n: "Elevaciones laterales", s: 3, r: "12-15", pose: "laterales", musc: "Hombro lateral",
        d: "Mancuernas ligeras. Sube los brazos hacia los lados hasta la altura del hombro, con el codo un poco flexionado." },
      { id: "triP",   n: "Extensión de tríceps en polea", s: 2, r: "12", pose: "triceps", musc: "Tríceps",
        d: "Codos pegados al cuerpo. Estira los brazos hacia abajo del todo y sube sin que se muevan los codos." },
      { id: "triO",   n: "Extensión de tríceps por encima de la cabeza", s: 2, r: "12", pose: "trinuca", musc: "Tríceps",
        d: "Cuerda o mancuerna detrás de la cabeza. Codos apuntando arriba y quietos; estira los brazos por completo." },
    ]},
    tiron: { n: "Tirón", e: "🧗", ej: [
      { id: "jalon",  n: "Jalón al pecho", s: 3, r: "8-10", pose: "jalon", musc: "Dorsal",
        d: "Pecho arriba. Lleva la barra a la parte alta del pecho tirando con los codos hacia abajo y sube controlado." },
      { id: "remoA",  n: "Remo alto con agarre neutro", s: 3, r: "10", pose: "remo", musc: "Espalda media y dorsal",
        d: "Pecho apoyado o espalda recta. Tira hacia el pecho juntando las escápulas y vuelve estirando los brazos." },
      { id: "remoB",  n: "Remo bajo con agarre neutro", s: 2, r: "10-12", pose: "remo", musc: "Dorsal",
        d: "Sentado, espalda recta. Lleva el agarre al ombligo con los codos pegados y no balancees el tronco." },
      { id: "face",   n: "Face pull", s: 2, r: "15", pose: "facepull", musc: "Hombro posterior",
        d: "Polea a la altura de la cara con cuerda. Tira hacia la frente abriendo las manos y los codos altos. Protege el hombro del boxeador." },
      { id: "martillo",n: "Curl martillo", s: 2, r: "10-12", pose: "curl", musc: "Bíceps y antebrazo",
        d: "Palmas mirándose. Sube las mancuernas sin mover los codos ni balancear el cuerpo." },
      { id: "curl",   n: "Curl de bíceps", s: 2, r: "10-12", pose: "curl", musc: "Bíceps",
        d: "Palmas hacia arriba. Sube apretando el bíceps y baja en 2-3 segundos." },
    ]},
    torso: { n: "Torso", e: "🛡️", ej: [
      { id: "pressM", n: "Press de pecho en máquina", s: 3, r: "8-10", pose: "pressmaquina", musc: "Pecho y tríceps",
        d: "Agarres a la altura del pecho. Empuja hasta casi estirar los brazos y vuelve sin dejar caer el peso." },
      { id: "remoMan",n: "Remo con mancuerna", s: 3, r: "10 por lado", pose: "remomancuerna", musc: "Dorsal",
        d: "Mano y rodilla en el banco, espalda plana. Lleva la mancuerna a la cadera con el codo pegado." },
      { id: "jalonT", n: "Jalón o dominadas asistidas", s: 2, r: "8-10", pose: "jalon", musc: "Dorsal",
        d: "Igual que el jalón al pecho, o dominadas con banda o máquina asistida." },
      { id: "latT",   n: "Elevaciones laterales", s: 2, r: "15", pose: "laterales", musc: "Hombro lateral",
        d: "Ligero y controlado, hasta la altura del hombro." },
      { id: "pallof", n: "Pallof press", s: 2, r: "10 por lado", pose: "pallof", musc: "Core antirrotación",
        d: "De lado a la polea, agarre en el pecho. Estira los brazos al frente sin dejar que la polea te gire y vuelve." },
    ]},
  },
};

// ---------- Logros ----------
const LOGROS = [
  { id: "primer_pesaje", e: "⚖️", n: "Primer pesaje", d: "Registra tu peso por primera vez" },
  { id: "racha7", e: "🔥", n: "Racha de 7", d: "7 días seguidos registrando el peso" },
  { id: "boxeo10", e: "🥊", n: "10 entrenos de boxeo", d: "Marca 10 días de boxeo" },
  { id: "gym10", e: "🏋️", n: "10 sesiones de pesas", d: "Completa 10 sesiones de pesas" },
  { id: "finde", e: "🛡️", n: "Fin de semana blindado", d: "Sábado y domingo dentro de tus calorías" },
  { id: "menos1", e: "📉", n: "−1 kg", d: "Media semanal 1 kg por debajo del inicio" },
  { id: "menos5", e: "🏅", n: "−5 kg", d: "Media semanal 5 kg por debajo del inicio" },
  { id: "bajo80", e: "🎯", n: "Por debajo de 80", d: "Media semanal por debajo de 80 kg" },
  { id: "bajo75", e: "🏆", n: "Por debajo de 75", d: "Vuelves a tu peso de marzo" },
  { id: "cintura100", e: "📏", n: "Cintura bajo 100", d: "Cintura (ombligo) por debajo de 100 cm" },
  { id: "dominadas5", e: "🧗", n: "5 dominadas", d: "5 dominadas limpias en un test" },
  { id: "agua7", e: "💧", n: "Semana hidratada", d: "7 días seguidos llegando a 3 L" },
];
