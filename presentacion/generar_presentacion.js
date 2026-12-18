// Genera Presentacion_CRM_Impulso.pptx
// Uso: node build.js <carpeta_capturas> <url_vercel> <repo> <salida.pptx>
const pptxgen = require('pptxgenjs');
const { applyTheme } = require('/mnt/skills/public/pptx/scripts/apply_theme.js');

const [CAP = '/tmp/capturas', URL = 'https://crm-impulso-estudio.vercel.app', REPO = 'github.com/ndur-prog/crm-impulso-estudio', OUT = 'Presentacion_CRM_Impulso.pptx'] = process.argv.slice(2);

const THEME = {
  name: 'Impulso',
  headFontFace: 'Calibri',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '0F172A', lt1: 'FFFFFF', dk2: '334155', lt2: 'F1F5F9',
    accent1: '059669', accent2: 'D97706', accent3: '1D4ED8', accent4: 'B91C1C', accent5: '64748B', accent6: '6D28D9',
    hlink: '059669', folHlink: '047857',
  },
};

(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5
  pres.author = 'Beatriz';
  pres.title = 'CRM Impulso Estudio';
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;
  const W = 13.333;
  const M = 0.6;

  // ---------- Layouts ----------
  pres.defineSlideMaster({
    title: 'OSCURA',
    background: { color: '0F172A' },
    objects: [
      { text: { text: 'Impulso Estudio · CRM', options: { x: M, y: 7.0, w: 5, h: 0.3, fontSize: 10, color: '94A3B8', margin: 0 } } },
    ],
    slideNumber: { x: W - M - 0.5, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: '94A3B8', align: 'right' },
  });
  pres.defineSlideMaster({
    title: 'CLARA',
    background: { color: 'FFFFFF' },
    margin: [0.5, 0.6, 0.6, 0.6],
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.35, w: W - 2 * M, h: 0.8, fontSize: 32, bold: true, color: C.text1, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
      { text: { text: 'Impulso Estudio · CRM', options: { x: M, y: 7.0, w: 5, h: 0.3, fontSize: 10, color: '64748B', margin: 0 } } },
    ],
    slideNumber: { x: W - M - 0.5, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: '64748B', align: 'right' },
  });

  const shadow = () => ({ type: 'outer', color: '0F172A', opacity: 0.18, blur: 8, offset: 2, angle: 90 });
  const num = (slide, n, x, y, d = 0.42, fill = C.accent1) => {
    slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: 'none' }, objectName: `num-${n}` });
    slide.addText(String(n), { x, y, w: d, h: d, align: 'center', valign: 'middle', fontSize: 14, bold: true, color: C.background1, margin: 0, isTextBox: true });
  };

  // =====================================================================
  // 1. El negocio y su problema
  // =====================================================================
  pres.addSection({ title: 'Negocio' });
  let s = pres.addSlide({ masterName: 'OSCURA', sectionTitle: 'Negocio' });
  s.addText('PRÁCTICA · CRM PARA UN PEQUEÑO NEGOCIO', { x: M, y: 0.55, w: 8, h: 0.3, fontSize: 12, bold: true, color: C.accent1, charSpacing: 2, margin: 0, isTextBox: true });
  s.addText('Impulso Estudio: que ningún cliente se nos escape', { x: M, y: 0.95, w: 9.6, h: 1.3, fontSize: 40, bold: true, color: C.background1, margin: 0, valign: 'top', isTextBox: true, fontFace: THEME.headFontFace });
  s.addText('Estudio de entrenamiento personal con 2 entrenadores y unos 25 clientes que vienen cada semana y pagan bonos de 5, 10 o 20 sesiones.', { x: M, y: 2.42, w: 8.4, h: 0.75, fontSize: 16, color: 'CBD5E1', margin: 0, valign: 'top', isTextBox: true });

  s.addText('HOY: AGENDA EN PAPEL, EXCEL Y WHATSAPP', { x: M, y: 3.35, w: 7, h: 0.3, fontSize: 12, bold: true, color: '94A3B8', charSpacing: 1, margin: 0, isTextBox: true });
  const problemas = [
    ['Se acaba un bono y nadie avisa', 'Se pierden renovaciones, la principal fuente de ingresos'],
    ['Quien deja de venir no se detecta', 'Se nota cuando ya lleva meses sin volver'],
    ['Interesados de la web sin llamar', 'Los leads se enfrían en el WhatsApp del móvil'],
  ];
  problemas.forEach(([t, d], i) => {
    const y = 3.8 + i * 0.95;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y, w: 7.4, h: 0.8, rectRadius: 0.1, fill: { color: '1E293B' }, line: { type: 'none' }, objectName: `problema-${i + 1}` });
    num(s, i + 1, M + 0.2, y + 0.19, 0.42, C.accent2);
    s.addText([
      { text: t, options: { bold: true, fontSize: 16, color: C.background1, breakLine: true } },
      { text: d, options: { fontSize: 13, color: 'CBD5E1' } },
    ], { x: M + 0.8, y: y + 0.06, w: 6.4, h: 0.68, margin: 0, valign: 'middle', isTextBox: true });
  });

  // Objetivo
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.55, y: 3.35, w: 4.18, h: 3.25, rectRadius: 0.12, fill: { color: C.accent1 }, line: { type: 'none' }, objectName: 'objetivo' });
  s.addText([
    { text: 'OBJETIVO DEL CRM', options: { fontSize: 12, bold: true, color: 'D1FAE5', charSpacing: 1, breakLine: true } },
    { text: ' ', options: { fontSize: 8, breakLine: true } },
    { text: 'Un solo sitio con cada cliente, su historial, su bono y lo que hay que hacer hoy.', options: { fontSize: 20, bold: true, color: C.background1, breakLine: true } },
    { text: ' ', options: { fontSize: 8, breakLine: true } },
    { text: 'Elegido frente a fisioterapia, academia, peluquería, fotógrafo, reformas y asesoría: es el que más repite clientes y vende con bonos.', options: { fontSize: 13, color: 'ECFDF5' } },
  ], { x: 8.8, y: 3.55, w: 3.7, h: 2.9, margin: 0, valign: 'top', isTextBox: true });
  s.addNotes(
    'Hemos elegido Impulso Estudio, un estudio de entrenamiento personal inventado, con dos entrenadores y unos veinticinco clientes. ' +
    'Lo elegimos tras comparar siete negocios: aquí los clientes vuelven cada semana, pagan bonos de sesiones y hay que hacerles seguimiento, que es justo lo que pide un CRM. ' +
    'Hoy el estudio trabaja con agenda en papel, un Excel y WhatsApp, y eso provoca tres problemas: nadie avisa cuando se acaba un bono, no se detecta a quien deja de venir y los interesados de la web se quedan sin llamar. ' +
    'El objetivo del CRM es tener en un solo sitio cada cliente, su historial, su bono y lo que hay que hacer hoy.'
  );

  // =====================================================================
  // 2. Diseño y modelo tecnológico
  // =====================================================================
  pres.addSection({ title: 'Diseño' });
  s = pres.addSlide({ masterName: 'CLARA', sectionTitle: 'Diseño' });
  s.addText('Qué guarda el CRM y con qué sistemas habla', { placeholder: 'title' });
  const entidades = [
    ['Cliente', 'Contacto, estado (lead / cliente / baja), objetivo, entrenador, cómo nos conoció, permiso para promociones'],
    ['Actividad', 'Sesión, venta, sesión de prueba, llamada, WhatsApp o email, con fecha, importe y resultado'],
    ['Tarea', 'Qué hacer, con quién, para cuándo, prioridad y si está hecha'],
  ];
  entidades.forEach(([t, d], i) => {
    const y = 1.4 + i * 1.22;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y, w: 3.75, h: 1.07, rectRadius: 0.1, fill: { color: C.background2 }, line: { type: 'none' }, objectName: `entidad-${t}` });
    s.addText([
      { text: t, options: { bold: true, fontSize: 16, color: C.text1, breakLine: true } },
      { text: d, options: { fontSize: 12, color: C.text2 } },
    ], { x: M + 0.2, y: y + 0.08, w: 3.4, h: 0.92, margin: 0, valign: 'middle', isTextBox: true });
  });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 5.08, w: 3.75, h: 1.62, rectRadius: 0.1, fill: { color: 'ECFDF5' }, line: { color: C.accent1, width: 1 }, objectName: 'calculado' });
  s.addText([
    { text: 'Se calcula solo, a partir de los registros', options: { bold: true, fontSize: 13, color: '047857', breakLine: true } },
    { text: 'Saldo del bono, última sesión, «activo» o «no vuelve» y los 3 indicadores del panel. Ninguna cifra está escrita a mano.', options: { fontSize: 12, color: C.text2 } },
  ], { x: M + 0.2, y: 5.16, w: 3.4, h: 1.46, margin: 0, valign: 'middle', isTextBox: true });

  // Mapa de sistemas (captura real de la pantalla «Sistemas» del CRM)
  const mapW = 7.85, mapH = mapW * 968 / 2212;
  s.addImage({ path: `${CAP}/mapa_sistemas.png`, x: 4.85, y: 1.4, w: mapW, h: mapH, altText: 'Mapa de sistemas: formulario web e Instagram, agenda de reservas y WhatsApp/email alimentan el CRM; el CRM envía datos a facturación, recordatorios por WhatsApp y email marketing', objectName: 'mapa-sistemas' });
  const leyenda = [
    ['059669', 'Funciona ya', 'CSV de ventas para la gestoría y WhatsApp con el mensaje escrito'],
    ['D97706', 'A mano', 'leads, sesiones y contactos se registran en el CRM'],
    ['94A3B8', 'Futuro', 'conexión automática por API (formulario, agenda, email)'],
  ];
  leyenda.forEach(([col, t, d], i) => {
    const y = 5.08 + i * 0.55;
    s.addShape(pres.shapes.OVAL, { x: 4.95, y: y + 0.12, w: 0.2, h: 0.2, fill: { color: col }, line: { type: 'none' }, objectName: `leyenda-${i}` });
    s.addText([{ text: t + ': ', options: { bold: true, color: C.text1 } }, { text: d, options: { color: C.text2 } }], { x: 5.3, y, w: 7.3, h: 0.44, fontSize: 14, margin: 0, valign: 'middle', isTextBox: true });
  });
  s.addNotes(
    'El CRM se apoya en tres tipos de registro: el cliente, la actividad (cada sesión, venta o contacto) y la tarea. ' +
    'Todo lo demás se calcula a partir de ellos: el saldo del bono, si el cliente está activo o ha dejado de venir, y los indicadores. Así un indicador nunca contradice a las fichas. ' +
    'En el mapa de sistemas, a la izquierda están las fuentes: el formulario web e Instagram traen leads, la agenda trae las sesiones y WhatsApp o email las conversaciones. ' +
    'A la derecha, lo que sale del CRM: las ventas en CSV para la gestoría, los recordatorios por WhatsApp y, en el futuro, el email marketing. ' +
    'Los colores son honestos: en verde lo que ya funciona, en naranja lo que se registra a mano y en gris lo que sería una mejora futura con API.'
  );

  // =====================================================================
  // 3. Construcción con IA
  // =====================================================================
  pres.addSection({ title: 'IA' });
  s = pres.addSlide({ masterName: 'CLARA', sectionTitle: 'IA' });
  s.addText('Construido con IA: dirigir, comprobar y corregir', { placeholder: 'title' });
  const pasos = ['Encargo detallado', 'Diseño', 'Primera versión', 'Pruebas reales', 'Correcciones'];
  const subp = ['requisitos + 6 auditorías', 'negocio, datos y mapa', 'HTML, CSS y JS', '30 pruebas en Chrome', 'y vuelta a probar'];
  const pw = (W - 2 * M - 4 * 0.12) / 5;
  pasos.forEach((p, i) => {
    const x = M + i * (pw + 0.12);
    s.addShape(i === 0 ? pres.shapes.PENTAGON : pres.shapes.CHEVRON, { x, y: 1.35, w: pw, h: 0.9, fill: { color: i === 4 ? C.accent1 : C.text1 }, line: { type: 'none' }, objectName: `paso-${i + 1}` });
    s.addText([{ text: p, options: { bold: true, fontSize: 14, color: C.background1, breakLine: true } }, { text: subp[i], options: { fontSize: 11, color: i === 4 ? 'D1FAE5' : 'CBD5E1' } }],
      { x: x + (i === 0 ? 0.18 : 0.5), y: 1.38, w: pw - (i === 0 ? 0.55 : 0.85), h: 0.84, margin: 0, valign: 'middle', align: 'left', isTextBox: true });
  });
  const hdr = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 }, fontSize: 12 } });
  const filas = [
    ['Con fechas fijas, el profesor vería «0 € este mes» al abrirlo semanas después', 'Revisión del diseño', 'Los datos se generan relativos al día de hoy'],
    ['Algunos días del mes los ingresos salían a 0 €', 'Simulación en 27 fechas', 'Escalonar las renovaciones de cada cliente'],
    ['Al registrar una sesión aparecían los campos de venta', 'Captura en el móvil', 'Fallo de CSS corregido + prueba nueva que lo vigila'],
    ['Mapa de sistemas con las etiquetas tapadas', 'Revisión visual', 'Diagrama rediseñado'],
    ['Tarea de «renovar bono» a un cliente con 18 sesiones', 'Auditoría de coherencia', 'Datos de ejemplo corregidos'],
  ];
  s.addTable([
    [hdr('Qué falló'), hdr('Cómo lo detectamos'), hdr('Qué se pidió corregir')],
    ...filas.map((f, i) => f.map((t, j) => ({ text: t, options: { fontSize: 13, color: j === 0 ? C.text1 : C.text2, bold: j === 0, fill: { color: i % 2 ? 'FFFFFF' : 'F8FAFC' } } }))),
  ], { x: M, y: 2.55, w: 8.75, colW: [3.75, 1.9, 3.1], rowH: 0.64, border: { type: 'solid', pt: 0.75, color: 'E2E8F0' }, valign: 'middle', margin: [0.04, 0.08, 0.04, 0.08], objectName: 'tabla-fallos' });

  const stats = [['30/30', 'pruebas automáticas superadas en un navegador real'], ['13', 'iteraciones reales documentadas en el registro'], ['v1 → v2', 'una prueba nueva detecta el fallo en la versión 1 y confirma el arreglo en la 2']];
  stats.forEach(([n, t], i) => {
    const y = 2.55 + i * 1.42;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.65, y, w: 3.08, h: 1.27, rectRadius: 0.1, fill: { color: i === 0 ? 'ECFDF5' : C.background2 }, line: { type: 'none' }, objectName: `stat-${i}` });
    s.addText([{ text: n, options: { fontSize: 32, bold: true, color: i === 0 ? '047857' : C.text1, breakLine: true } }, { text: t, options: { fontSize: 12, color: C.text2 } }], { x: 9.85, y: y + 0.08, w: 2.75, h: 1.12, margin: 0, valign: 'middle', isTextBox: true });
  });
  s.addNotes(
    'Para construirlo usamos Claude. No le pedimos «hazme un CRM»: le dimos un encargo detallado con los requisitos del profesor, los criterios de evaluación y seis auditorías obligatorias. ' +
    'Primero diseñó el negocio, los datos y el mapa de sistemas; después hizo una primera versión y la probamos de verdad, con treinta pruebas automáticas en Chrome y capturas en ordenador y móvil. ' +
    'Ahí aparecieron fallos reales. Por ejemplo, si los datos tenían fechas fijas, el profesor vería cero euros de ingresos al abrirlo semanas después, así que se generan relativos al día de hoy. ' +
    'Otro: al registrar una sesión aparecían los campos de una venta. Lo detectamos en la captura del móvil, se corrigió y se añadió una prueba que falla en la versión uno y pasa en la dos. ' +
    'Todo está en el registro de iteraciones y en el historial de GitHub.'
  );

  // =====================================================================
  // 4. El CRM en funcionamiento
  // =====================================================================
  pres.addSection({ title: 'Demo' });
  s = pres.addSlide({ masterName: 'CLARA', sectionTitle: 'Demo' });
  s.addText('El CRM en funcionamiento', { placeholder: 'title' });
  s.addImage({ path: `${CAP}/panel_crop.png`, x: M, y: 1.35, w: 7.7, h: 7.7 * 1320 / 2400, shadow: shadow(), altText: 'Panel del CRM con los tres indicadores, ingresos por mes, bonos a punto de agotarse y tareas de hoy', objectName: 'captura-panel' });
  s.addImage({ path: `${CAP}/ficha_crop.png`, x: 3.3, y: 4.1, w: 5.0, h: 5.0 * 1080 / 2400, shadow: shadow(), altText: 'Ficha de la clienta Marta Sánchez con saldo de bono, historial y aviso de renovación', objectName: 'captura-ficha' });
  num(s, 1, M + 7.7 - 0.3, 1.22, 0.42);
  num(s, 2, 3.3 + 5.0 - 0.3, 3.97, 0.42);
  const funcs = [
    ['Panel con 3 indicadores', 'Clientes activos, ingresos del mes y clientes que no vuelven, con su fórmula a la vista'],
    ['Ficha de cada cliente', 'Bono, gasto, historial y botón de WhatsApp con el mensaje ya escrito'],
    ['Buscar y filtrar', 'Por nombre, teléfono o email, estado, entrenador y origen'],
    ['Tareas y seguimientos', 'Vencidas en rojo; se crean desde un contacto o desde un aviso'],
    ['Registrar en 10 segundos', 'Sesión, venta o contacto. Una venta convierte al lead en cliente'],
  ];
  funcs.forEach(([t, d], i) => {
    const y = 1.38 + i * 1.08;
    s.addShape(pres.shapes.OVAL, { x: 8.75, y: y + 0.05, w: 0.3, h: 0.3, fill: { color: C.accent1 }, line: { type: 'none' }, objectName: `check-${i}` });
    s.addText('✓', { x: 8.75, y: y + 0.05, w: 0.3, h: 0.3, fontSize: 12, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText([{ text: t, options: { bold: true, fontSize: 15, color: C.text1, breakLine: true } }, { text: d, options: { fontSize: 12, color: C.text2 } }], { x: 9.2, y, w: 3.55, h: 0.98, margin: 0, valign: 'top', isTextBox: true });
  });
  s.addText('Capturas reales del CRM · 27 clientes ficticios', { x: 8.75, y: 6.75, w: 4, h: 0.25, fontSize: 10, color: C.accent5, margin: 0, isTextBox: true, italic: true });
  s.addNotes(
    'Así se ve el CRM. En el panel, número uno, están los tres indicadores: clientes activos, ingresos del mes y clientes que no vuelven, y cada uno muestra cómo se calcula. ' +
    'Debajo, los bonos que están a punto de agotarse y las tareas de hoy, con las vencidas en rojo. ' +
    'En la ficha, número dos, se ve el saldo del bono, cuánto ha gastado, todo su historial y un aviso para ofrecerle la renovación por WhatsApp. ' +
    'Se puede buscar por nombre o teléfono, filtrar por estado o entrenador, y registrar una sesión, una venta o un contacto en segundos. ' +
    'Si registramos una venta a un interesado, pasa a ser cliente automáticamente y los ingresos del mes suben en ese mismo momento.'
  );

  // =====================================================================
  // 5. Publicación y conclusiones
  // =====================================================================
  pres.addSection({ title: 'Publicación' });
  s = pres.addSlide({ masterName: 'OSCURA', sectionTitle: 'Publicación' });
  s.addText('Publicado y listo para usar', { x: M, y: 0.5, w: 12, h: 0.8, fontSize: 36, bold: true, color: C.background1, margin: 0, isTextBox: true });
  const flujo = [['Código', 'HTML, CSS y JavaScript sin servidor'], ['GitHub', REPO.replace(/^https?:\/\//, '')], ['Vercel', 'plan Hobby gratuito; cada cambio se publica solo'], ['URL pública', 'sin usuario ni contraseña']];
  const fw = 2.75;
  flujo.forEach(([t, d], i) => {
    const x = M + i * (fw + 0.36);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.55, w: fw, h: 1.1, rectRadius: 0.1, fill: { color: i === 3 ? C.accent1 : '1E293B' }, line: { type: 'none' }, objectName: `flujo-${i}` });
    s.addText([{ text: t, options: { bold: true, fontSize: 16, color: C.background1, breakLine: true } }, { text: d, options: { fontSize: 11.5, color: i === 3 ? 'ECFDF5' : 'CBD5E1' } }], { x: x + 0.2, y: 1.6, w: fw - 0.4, h: 1.0, margin: 0, valign: 'middle', isTextBox: true });
    if (i < 3) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + fw + 0.06, y: 1.97, w: 0.24, h: 0.26, fill: { color: '64748B' }, line: { type: 'none' }, objectName: `flecha-${i}` });
  });
  s.addText([{ text: 'ÁBRELO AQUÍ  ', options: { fontSize: 12, bold: true, color: '94A3B8', charSpacing: 1 } }, { text: URL.replace(/^https:\/\//, ''), options: { fontSize: 26, bold: true, color: '34D399', hyperlink: { url: URL } } }],
    { x: M, y: 2.95, w: 12.1, h: 0.7, margin: 0, valign: 'middle', isTextBox: true });

  const col = (x, titulo, items, color) => {
    s.addText(titulo, { x, y: 3.95, w: 5.8, h: 0.35, fontSize: 13, bold: true, color, charSpacing: 1, margin: 0, isTextBox: true });
    s.addText(items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1, paraSpaceAfter: 8 } })), { x, y: 4.35, w: 5.8, h: 2.35, fontSize: 15, color: 'E2E8F0', margin: 0, valign: 'top', isTextBox: true });
  };
  col(M, 'QUÉ GANA EL NEGOCIO', ['Ninguna renovación se olvida: el panel avisa con 2 sesiones de margen', 'Quien deja de venir aparece en cuanto pasan 30 días', 'Los ingresos del mes, al día y sin hacer cuentas'], '34D399');
  col(6.95, 'PRÓXIMOS PASOS', ['Conectar el formulario web para que los leads entren solos', 'Recordatorios automáticos por la API de WhatsApp Business', 'Usuarios y base de datos en la nube para varios dispositivos'], 'FBBF24');
  s.addNotes(
    'El CRM está hecho con HTML, CSS y JavaScript, sin servidor, y los clientes ficticios vienen cargados en el propio código. ' +
    'El código está en GitHub y Vercel lo publica gratis: cada cambio que subimos aparece solo en la misma dirección, que se abre sin usuario ni contraseña. ' +
    'Para el negocio supone no olvidar ninguna renovación, detectar a tiempo a quien deja de venir y tener los ingresos al día. ' +
    'Como siguientes pasos, conectaríamos el formulario web y WhatsApp Business para que todo entre solo, y añadiríamos usuarios y una base de datos en la nube. Gracias.'
  );

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('ok', OUT);
})();
