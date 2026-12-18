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
    'He elegido Impulso Estudio, un estudio de entrenamiento personal inventado, con dos entrenadores y unos veinticinco clientes. ' +
    'Lo elegí tras comparar siete negocios: aquí los clientes vuelven cada semana, pagan bonos de sesiones y hay que hacerles seguimiento, que es justo lo que pide un CRM. ' +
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
    ['Cliente', 'Contacto, estado (lead / cliente / baja), objetivo, entrenador, origen y permiso para promociones (RGPD)'],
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
    { text: 'Saldo del bono, «activo» o «no vuelve», etapa del embudo, acciones recomendadas y los 3 indicadores. Ninguna cifra está escrita a mano.', options: { fontSize: 12, color: C.text2 } },
  ], { x: M + 0.2, y: 5.16, w: 3.4, h: 1.46, margin: 0, valign: 'middle', isTextBox: true });

  // Mapa de sistemas (captura real de la pantalla «Sistemas» del CRM)
  const mapW = 7.85, mapH = mapW * 1044 / 2212;
  s.addImage({ path: `${CAP}/mapa_sistemas.png`, x: 4.85, y: 1.4, w: mapW, h: mapH, altText: 'Mapa de sistemas: el formulario web (CSV), Instagram y WhatsApp, la agenda y los cobros alimentan el CRM; el CRM envía ventas a la gestoría, mensajes de WhatsApp, tareas al calendario y la lista de marketing', objectName: 'mapa-sistemas' });
  const leyenda = [
    ['059669', 'Funciona hoy (5)', 'leads por CSV, gestoría, WhatsApp, calendario y marketing'],
    ['D97706', 'A mano (3)', 'contactos, sesiones y cobros, con formularios que validan los datos'],
    ['94A3B8', 'Futuro (4)', 'base de datos con usuarios y conexiones por API'],
  ];
  leyenda.forEach(([col, t, d], i) => {
    const y = 5.32 + i * 0.46;
    s.addShape(pres.shapes.OVAL, { x: 4.95, y: y + 0.1, w: 0.2, h: 0.2, fill: { color: col }, line: { type: 'none' }, objectName: `leyenda-${i}` });
    s.addText([{ text: t + ': ', options: { bold: true, color: C.text1 } }, { text: d, options: { color: C.text2 } }], { x: 5.3, y, w: 7.4, h: 0.4, fontSize: 14, margin: 0, valign: 'middle', isTextBox: true });
  });
  s.addNotes(
    'El CRM se apoya en tres tipos de registro: el cliente, la actividad (cada sesión, venta o contacto) y la tarea. ' +
    'Todo lo demás se calcula a partir de ellos: el saldo del bono, si el cliente está activo o ha dejado de venir, y los indicadores. Así un indicador nunca contradice a las fichas. ' +
    'En el mapa de sistemas, a la izquierda están las fuentes: el formulario web, cuyas solicitudes se importan en CSV; los mensajes de Instagram y WhatsApp, la agenda y los cobros, que se registran a mano. ' +
    'A la derecha, lo que sale del CRM: las ventas en CSV para la gestoría, los mensajes de WhatsApp ya escritos, las tareas al calendario y la lista de marketing solo con quien ha dado permiso. ' +
    'He sido honesta con los colores: en verde lo que funciona hoy, en naranja lo que se registra a mano y en gris lo que necesitaría una API o una base de datos. Ninguna integración automática se presenta como real.'
  );

  // =====================================================================
  // 3. Construcción con IA
  // =====================================================================
  pres.addSection({ title: 'IA' });
  s = pres.addSlide({ masterName: 'CLARA', sectionTitle: 'IA' });
  s.addText('Construido con IA: dirigir, comprobar y corregir', { placeholder: 'title' });
  const pasos = ['Encargo detallado', 'Versión 1', 'Pruebas reales', 'Auditoría → v2', 'Contraste → v2.1'];
  const subp = ['requisitos + 6 auditorías', 'HTML, CSS y JS', '30 pruebas en Chrome', '15 reglas: código, datos, UX', 'uso real + informe de Perplexity'];
  const pw = (W - 2 * M - 4 * 0.12) / 5;
  pasos.forEach((p, i) => {
    const x = M + i * (pw + 0.12);
    s.addShape(i === 0 ? pres.shapes.PENTAGON : pres.shapes.CHEVRON, { x, y: 1.35, w: pw, h: 0.9, fill: { color: i === 4 ? C.accent1 : C.text1 }, line: { type: 'none' }, objectName: `paso-${i + 1}` });
    s.addText([{ text: p, options: { bold: true, fontSize: 14, color: C.background1, breakLine: true } }, { text: subp[i], options: { fontSize: 11, color: i === 4 ? 'D1FAE5' : 'CBD5E1' } }],
      { x: x + (i === 0 ? 0.18 : 0.5), y: 1.38, w: pw - (i === 0 ? 0.55 : 0.85), h: 0.84, margin: 0, valign: 'middle', align: 'left', isTextBox: true });
  });
  const hdr = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 }, fontSize: 12 } });
  const filas = [
    ['Con fechas fijas, el profesor vería «0 € este mes» semanas después', 'Revisión del diseño', 'Datos generados respecto al día de hoy'],
    ['7 clientes dados de alta meses antes de su primer registro', 'Auditoría de datos', 'Historial desde el alta, comprobado en 400 fechas'],
    ['Contraste bajo y botones sin nombre para lectores de pantalla', 'Lighthouse: 90 en accesibilidad (móvil)', 'Colores AA y etiquetas: ahora 100'],
    ['Tras publicar, quien ya había abierto la v1 seguía viendo 27 clientes', 'Comprobación en la web pública', 'La demo sin tocar se renueva + prueba nueva'],
    ['«2 de 50 compradas» confundía y lo que tocaba hacer quedaba al final de la ficha', 'Uso real + informe de Perplexity', 'Resumen y próxima acción arriba (reglas, sin IA)'],
  ];
  s.addTable([
    [hdr('Qué falló'), hdr('Cómo se detectó'), hdr('Qué se pidió corregir')],
    ...filas.map((f, i) => f.map((t, j) => ({ text: t, options: { fontSize: 13, color: j === 0 ? C.text1 : C.text2, bold: j === 0, fill: { color: i % 2 ? 'FFFFFF' : 'F8FAFC' } } }))),
  ], { x: M, y: 2.55, w: 8.75, colW: [3.55, 2.15, 3.05], rowH: 0.64, border: { type: 'solid', pt: 0.75, color: 'E2E8F0' }, valign: 'middle', margin: [0.04, 0.08, 0.04, 0.08], objectName: 'tabla-fallos' });

  const stats = [['56/56', 'pruebas funcionales y de integración en Chrome'], ['29/29', 'pruebas unitarias de los cálculos: indicadores, embudo, ficha y validaciones'], ['100', 'en las 4 categorías de PageSpeed, web publicada, móvil y ordenador']];
  stats.forEach(([n, t], i) => {
    const y = 2.55 + i * 1.42;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.65, y, w: 3.08, h: 1.27, rectRadius: 0.1, fill: { color: i === 0 ? 'ECFDF5' : C.background2 }, line: { type: 'none' }, objectName: `stat-${i}` });
    s.addText([{ text: n, options: { fontSize: 32, bold: true, color: i === 0 ? '047857' : C.text1, breakLine: true } }, { text: t, options: { fontSize: 12, color: C.text2 } }], { x: 9.85, y: y + 0.08, w: 2.75, h: 1.12, margin: 0, valign: 'middle', isTextBox: true });
  });
  s.addNotes(
    'Para construirlo usé Claude. No le pedí «hazme un CRM»: le di un encargo detallado con los requisitos del profesor, los criterios de evaluación y seis auditorías obligatorias. ' +
    'Hizo una primera versión y la probé de verdad, con treinta pruebas automáticas en Chrome. Salieron fallos reales: con fechas fijas, el profesor vería cero euros de ingresos al abrirlo semanas después, así que los datos se generan respecto al día de hoy. ' +
    'Después le pedí una auditoría integral con quince reglas, como no inventar integraciones ni resultados y no romper nada que ya funcionara. Encontró, por ejemplo, siete clientes dados de alta meses antes de su primer registro y problemas de contraste para personas con baja visión. ' +
    'Otro fallo apareció al comprobar la web ya publicada: quien había abierto la versión uno ese día seguía viendo los datos antiguos. Se corrigió y se añadió una prueba. ' +
    'Por último, no me fié solo de la IA: le hice usar el CRM en su navegador como lo usaría Laura y lo contrasté con un informe de Perplexity sobre lo que valoran los mejores CRM. De ahí salió que cada ficha diga arriba quién es el cliente y qué toca hacer, y el aviso de duplicados; y descarté lo que no tiene sentido para un estudio pequeño, como facturas o una campana de avisos. ' +
    'Ahora hay 56 pruebas funcionales y 29 unitarias, y la web publicada saca 100 en PageSpeed. Todo está en el registro de iteraciones y en el historial de GitHub.'
  );

  // =====================================================================
  // 4. El CRM en funcionamiento
  // =====================================================================
  pres.addSection({ title: 'Demo' });
  s = pres.addSlide({ masterName: 'CLARA', sectionTitle: 'Demo' });
  s.addText('El CRM en funcionamiento', { placeholder: 'title' });
  s.addImage({ path: `${CAP}/panel_crop.png`, x: M, y: 1.35, w: 7.7, h: 7.7 * 1404 / 2328, shadow: shadow(), altText: 'Panel del CRM con los tres indicadores, ingresos por mes, acciones recomendadas y tareas de hoy', objectName: 'captura-panel' });
  s.addImage({ path: `${CAP}/ficha360_crop.png`, x: 2.6, y: 4.85, w: 5.7, h: 5.7 * 656 / 2288, shadow: shadow(), altText: 'Ficha de una clienta con el resumen automático, la próxima acción y el saldo del bono', objectName: 'captura-ficha' });
  num(s, 1, M + 7.7 - 0.3, 1.22, 0.42);
  num(s, 2, 2.6 + 5.7 - 0.3, 4.72, 0.42);
  const funcs = [
    ['Panel con 3 indicadores', 'Activos, ingresos del mes y clientes que no vuelven, con su fórmula a la vista'],
    ['Acciones recomendadas', 'A quién renovar, recuperar o cerrar, y por qué. Reglas fijas, sin IA'],
    ['Embudo de leads', 'Nuevo, en contacto, prueba hecha y ganado, con la conversión real'],
    ['Fichas con próxima acción', 'Quién es y qué toca hacer, arriba de cada ficha; aviso de duplicados al escribir'],
    ['Tareas con deshacer', 'Vencidas en rojo, posponer en un clic y exportar al calendario'],
  ];
  funcs.forEach(([t, d], i) => {
    const y = 1.38 + i * 1.08;
    s.addShape(pres.shapes.OVAL, { x: 8.75, y: y + 0.05, w: 0.3, h: 0.3, fill: { color: C.accent1 }, line: { type: 'none' }, objectName: `check-${i}` });
    s.addText('✓', { x: 8.75, y: y + 0.05, w: 0.3, h: 0.3, fontSize: 12, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText([{ text: t, options: { bold: true, fontSize: 15, color: C.text1, breakLine: true } }, { text: d, options: { fontSize: 12, color: C.text2 } }], { x: 9.2, y, w: 3.55, h: 0.98, margin: 0, valign: 'top', isTextBox: true });
  });
  s.addText('Capturas reales de la versión publicada · 28 fichas ficticias', { x: 8.75, y: 6.75, w: 4, h: 0.25, fontSize: 10, color: C.accent5, margin: 0, isTextBox: true, italic: true });
  s.addNotes(
    'Así se ve el CRM. En el panel, número uno, están los tres indicadores: clientes activos, ingresos del mes y clientes que no vuelven, y cada uno muestra cómo se calcula. ' +
    'Debajo, las acciones recomendadas: a quién ofrecer la renovación del bono, a quién recuperar y qué leads cerrar. No es inteligencia artificial: son reglas fijas, y cada fila explica por qué aparece. ' +
    'El número dos es la cabecera de una ficha: en una frase, quién es la clienta, y al lado la próxima acción con su motivo, aquí ofrecerle la renovación porque le quedan dos sesiones de su bono de diez. Es una frase hecha con sus datos, no inteligencia artificial. ' +
    'El embudo de leads lo enseño en la demo: si registro una venta a un lead, pasa a ser cliente y los ingresos del mes suben en ese mismo momento. Y casi todo se puede deshacer durante unos segundos.'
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
  col(M, 'QUÉ GANA EL NEGOCIO', ['Ninguna renovación se olvida: el panel dice a quién llamar y por qué', 'Quien deja de venir aparece en cuanto pasan 30 días', 'Se ve qué leads se enfrían y cuántos acaban comprando'], '34D399');
  col(6.95, 'PRÓXIMOS PASOS', ['Base de datos en la nube con usuarios: hoy cada navegador guarda sus datos', 'Formulario web conectado para que los leads entren solos', 'Recordatorios con la API de WhatsApp Business'], 'FBBF24');
  s.addNotes(
    'El CRM está hecho con HTML, CSS y JavaScript, sin servidor, y los clientes ficticios vienen cargados en el propio código. ' +
    'El código está en GitHub y Vercel lo publica gratis: cada cambio que subo aparece solo en la misma dirección, que se abre sin usuario ni contraseña. ' +
    'Para el negocio supone no olvidar ninguna renovación, detectar a tiempo a quien deja de venir y saber qué interesados se están enfriando. ' +
    'Un límite que conviene decir: hoy los datos se guardan en cada navegador, así que no es una base de datos compartida ni un sitio seguro para datos reales. Por eso el primer paso sería una base de datos en la nube con usuarios; después, conectar el formulario web y WhatsApp Business. Gracias.'
  );

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('ok', OUT);
})();
