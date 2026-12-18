// Batería de pruebas funcionales del CRM (Playwright + Chrome)
// Uso: node funcional.js <url> <salida.json>
// Versión 2: 30 pruebas originales (algunas adaptadas) + 22 nuevas (funciones nuevas, integración, casos extremos, accesibilidad, rendimiento)
const { chromium } = require('playwright');
const fs = require('fs');
const URL = process.argv[2] || 'http://localhost:8765/';
const OUT = process.argv[3] || '/tmp/resultados.json';

const resultados = [];
// SOLO=P35,P41 node tests/funcional.js … repite solo esas pruebas (las demás se saltan).
const SOLO = (process.env.SOLO || '').split(',').filter(Boolean);
async function prueba(id, nombre, esperado, fn) {
  if (SOLO.length && !SOLO.includes(id)) return;
  try {
    const obtenido = await fn();
    resultados.push({ id, nombre, esperado, obtenido: String(obtenido), ok: true });
    console.log('OK  ', id, nombre, '→', obtenido);
  } catch (e) {
    resultados.push({ id, nombre, esperado, obtenido: e.message.split('\n')[0], ok: false });
    console.log('FAIL', id, nombre, '→', e.message.split('\n')[0]);
  }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errores = [];
  let dialogos = 0;
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('dialog', async (d) => { dialogos++; await d.dismiss(); });
  const kpis = () => page.evaluate(() => window.__crm.calcularKPIs());
  const go = async (h) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(150); };
  const filas = () => page.locator('#cli-results .desktop-table tbody tr').count();
  if (SOLO.length) await page.goto(URL, { waitUntil: 'networkidle' });

  await prueba('P01', 'Abrir el CRM', 'Carga sin errores y muestra el panel', async () => {
    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    const h1 = await page.locator('h1').first().textContent();
    assert(errores.length === 0, 'Errores: ' + errores.join(' | '));
    assert(await page.locator('.kpi').count() === 3, 'No hay 3 KPI');
    return `Panel cargado («${h1.trim()}»), 3 indicadores, 0 errores en consola`;
  });

  await prueba('P02', 'Consultar clientes', 'Aparecen al menos 20', async () => {
    await go('#/clientes');
    const n = await filas();
    assert(n >= 20, 'Solo ' + n);
    return `${n} clientes en la tabla`;
  });

  await prueba('P03', 'Buscar un cliente por nombre', 'Devuelve solo los que coinciden', async () => {
    await page.fill('#cli-q', 'marta');
    const n = await filas();
    const t = await page.locator('#cli-results tbody tr').first().textContent();
    assert(n === 1 && t.includes('Marta Sánchez'), `n=${n}`);
    return '«marta» → 1 resultado: Marta Sánchez Vidal';
  });

  await prueba('P04', 'Buscar sin tildes y por teléfono', 'Encuentra «Óscar» escribiendo «oscar» y a Marta por «611 204»', async () => {
    await page.fill('#cli-q', 'oscar');
    const t1 = await page.locator('#cli-results tbody tr').first().textContent();
    await page.fill('#cli-q', '611 204');
    const t2 = await page.locator('#cli-results tbody tr').first().textContent();
    const n2 = await filas();
    assert(t1.includes('Óscar') && t2.includes('Marta') && n2 === 1, 'no coincide');
    return '«oscar» → Óscar Guerrero; «611 204» → Marta Sánchez';
  });

  await prueba('P05', 'Búsqueda sin resultados', 'Mensaje claro y botón para quitar filtros', async () => {
    await page.fill('#cli-q', 'zzzz');
    const txt = await page.locator('#cli-results').textContent();
    assert(txt.includes('No hay clientes'), 'sin mensaje');
    await page.click('[data-action="cli-clear"]');
    const n = await filas();
    assert(n === 28, 'no se limpian filtros: ' + n);
    return 'Muestra «No hay clientes…» y «Quitar filtros» devuelve los 28';
  });

  await prueba('P06', 'Filtros por estado y entrenador', 'Los recuentos cuadran con los indicadores', async () => {
    const k = await kpis();
    await page.click('[data-action="cli-seg"][data-seg="activo"]');
    const act = await filas();
    await page.click('[data-action="cli-seg"][data-seg="novuelve"]');
    const nov = await filas();
    await page.click('[data-action="cli-seg"][data-seg="lead"]');
    const leads = await filas();
    await page.click('[data-action="cli-seg"][data-seg="todos"]');
    await page.selectOption('[data-filter="cli-ent"]', 'Dani');
    const dani = await filas();
    const todosDani = await page.evaluate(() => window.__crm.db.clientes.filter((c) => c.entrenador === 'Dani').length);
    await page.selectOption('[data-filter="cli-ent"]', '');
    assert(act === k.activos && nov === k.noVuelven && leads === 5 && dani === todosDani, `act ${act}/${k.activos} nov ${nov}/${k.noVuelven} leads ${leads} dani ${dani}/${todosDani}`);
    return `Activos ${act} (=KPI), No vuelven ${nov} (=KPI), Leads ${leads}, Dani ${dani}`;
  });

  await prueba('P07', 'Ordenar la tabla', 'Al pulsar «Total gastado» el primero es el que más ha gastado', async () => {
    await page.click('[data-action="cli-sort"][data-key="gastado"]');
    const primero = await page.locator('#cli-results tbody tr').first().locator('td').nth(6).textContent();
    const max = await page.evaluate(() => Math.max(...window.__crm.db.clientes.map((c) => window.__crm.stats(c.id).gastado)));
    assert(Number(primero.replace(/\D/g, '')) === max, primero + ' vs ' + max);
    await page.click('[data-action="cli-sort"][data-key="nombre"]');
    return `Primero: ${primero.trim()} (máximo real ${max} €)`;
  });

  await prueba('P08', 'Añadir cliente: validaciones', 'Formulario vacío muestra errores y no guarda', async () => {
    await page.click('.page-head [data-action="new-client"]');
    await page.click('.modal button[type="submit"]');
    const errs = await page.locator('.modal .field.invalid').count();
    await page.fill('#f-nombre', 'Prueba');
    await page.fill('#f-apellidos', 'Demo Test');
    await page.fill('#f-telefono', '12345');
    await page.fill('#f-email', 'correo-malo');
    await page.click('.modal button[type="submit"]');
    const errTel = await page.locator('[data-field="telefono"] .err').textContent();
    const errMail = await page.locator('[data-field="email"] .err').textContent();
    await page.fill('#f-telefono', '611 204 318'); // teléfono de Marta
    await page.click('.modal button[type="submit"]');
    const dup = await page.locator('[data-field="telefono"] .err').textContent();
    assert(errs >= 3 && errTel && errMail && dup.includes('ya es de Marta'), 'validación incompleta: ' + dup);
    return `Vacío: ${errs} campos en rojo; teléfono corto, email mal y teléfono duplicado rechazados`;
  });

  await prueba('P09', 'Añadir cliente', 'Se crea, abre su ficha y aparece en la lista (29)', async () => {
    await page.fill('#f-telefono', '699 111 222');
    await page.fill('#f-email', 'prueba.demo@example.com');
    await page.selectOption('#f-objetivo', 'Ganar fuerza');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(200);
    const h1 = await page.locator('.profile-head h1').textContent();
    const toast = await page.locator('.toast').last().textContent();
    await go('#/clientes');
    const n = await filas();
    assert(h1.includes('Prueba Demo Test') && n === 29, `${h1} ${n}`);
    return `Ficha «${h1}» creada; aviso «${toast.trim()}»; lista con ${n}`;
  });

  await prueba('P10', 'Editar cliente', 'Los cambios se guardan y se ven en la ficha', async () => {
    await page.fill('#cli-q', 'prueba demo');
    await page.locator('#cli-results tbody tr').first().click();
    await page.waitForTimeout(150);
    await page.click('.profile-head [data-action="edit-client"]');
    await page.selectOption('#f-objetivo', 'Preparar una carrera');
    await page.fill('#f-notas', 'Nota editada en la prueba');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const txt = await page.locator('.dl').textContent();
    const notas = await page.locator('.notes').textContent();
    assert(txt.includes('Preparar una carrera') && notas.includes('editada'), 'no guardado');
    return 'Objetivo → «Preparar una carrera» y nota visibles en la ficha';
  });

  await prueba('P11', 'Registrar una venta a un lead', 'El lead pasa a cliente, sube el saldo y los ingresos del mes', async () => {
    const id = await page.evaluate(() => window.__crm.db.clientes.find((c) => c.nombre === 'Prueba').id);
    const antes = await kpis();
    await page.click('.profile-head [data-action="new-activity"]');
    await page.selectOption('#f-tipo', 'venta');
    await page.selectOption('#f-producto', 'b5');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const despues = await kpis();
    const seg = await page.evaluate((x) => window.__crm.segmento(x), id);
    const saldo = await page.evaluate((x) => window.__crm.stats(x).saldo, id);
    assert(despues.ingMes - antes.ingMes === 210 && seg === 'activo' && saldo === 5, `${antes.ingMes}->${despues.ingMes} ${seg} ${saldo}`);
    return `Ingresos del mes ${antes.ingMes} € → ${despues.ingMes} € (+210); estado Lead → ${seg}; saldo 5 sesiones`;
  });

  await prueba('P12', 'Registrar una sesión', 'Aparece en el historial y descuenta 1 del bono', async () => {
    await page.click('.profile-head [data-action="new-activity"]');
    await page.selectOption('#f-tipo', 'sesion');
    const aviso = await page.locator('#aviso-saldo').textContent();
    await page.fill('#f-descripcion', 'Primera sesión de fuerza');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const primero = await page.locator('.timeline .tl-item').first().textContent();
    const saldo = await page.locator('.stat .val').first().textContent();
    assert(primero.includes('Primera sesión de fuerza') && saldo.trim().startsWith('4'), primero + saldo);
    return `Aviso previo: «${aviso.trim()}». Historial muestra la sesión; saldo 5 → 4`;
  });

  await prueba('P13', 'Registrar contacto con seguimiento', 'Crea la actividad y la tarea a la vez', async () => {
    const tAntes = await page.evaluate(() => window.__crm.db.tareas.length);
    await page.click('.profile-head [data-action="new-activity"]');
    await page.selectOption('#f-tipo', 'llamada');
    await page.click('.modal button[type="submit"]');
    const err = await page.locator('[data-field="descripcion"] .err').textContent();
    await page.fill('#f-descripcion', 'Llamada para resolver dudas del plan');
    await page.check('#f-seguir');
    await page.fill('#f-tdesc', 'Confirmar horario de la semana que viene');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const tDespues = await page.evaluate(() => window.__crm.db.tareas.length);
    const tareas = await page.locator('.stack .card').first().textContent();
    assert(err && tDespues === tAntes + 1 && tareas.includes('Confirmar horario'), 'falla');
    return `Sin descripción: «${err}». Con ella: llamada en historial + tarea en la ficha`;
  });

  await prueba('P14', 'Fecha futura en actividad', 'Se rechaza con un mensaje', async () => {
    await page.click('.profile-head [data-action="new-activity"]');
    await page.fill('#f-fecha', '2099-01-01');
    await page.click('.modal button[type="submit"]');
    const err = await page.locator('[data-field="fecha"] .err').textContent();
    await page.keyboard.press('Escape');
    assert(err.includes('futuras'), err);
    return `«${err}»`;
  });

  await prueba('P15', 'Crear una tarea', 'Aparece en pendientes con su fecha', async () => {
    await go('#/tareas');
    const antes = await page.locator('.task').count();
    await page.click('.page-head [data-action="new-task"]');
    await page.selectOption('#f-cliente', { label: 'Carmen Navarro Soler' });
    await page.fill('#f-descripcion', 'Felicitar por su cumpleaños');
    await page.selectOption('#f-prioridad', 'alta');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const despues = await page.locator('.task').count();
    const txt = await page.locator('.card').textContent();
    assert(despues === antes + 1 && txt.includes('Felicitar por su cumpleaños'), `${antes}->${despues}`);
    return `Pendientes ${antes} → ${despues}; aparece en «Próximos 7 días»`;
  });

  await prueba('P16', 'Completar una tarea', 'Pasa a completadas y se puede deshacer', async () => {
    const pend0 = await page.evaluate(() => window.__crm.db.tareas.filter((t) => t.estado === 'pendiente').length);
    const tarea = page.locator('.task', { hasText: 'Felicitar por su cumpleaños' });
    await tarea.locator('[data-action="toggle-task"]').click();
    await page.waitForTimeout(150);
    const pend1 = await page.evaluate(() => window.__crm.db.tareas.filter((t) => t.estado === 'pendiente').length);
    await page.click('[data-action="tareas-tab"][data-tab="hechas"]');
    const enHechas = await page.locator('.task.done', { hasText: 'Felicitar por su cumpleaños' }).count();
    await page.click('[data-action="tareas-tab"][data-tab="pendientes"]');
    assert(pend1 === pend0 - 1 && enHechas === 1, `${pend0}->${pend1} hechas ${enHechas}`);
    return `Pendientes ${pend0} → ${pend1}; aparece tachada en «Completadas»`;
  });

  await prueba('P17', 'Tareas vencidas en rojo', 'Las vencidas se agrupan arriba y se marcan en rojo', async () => {
    const n = await page.locator('.task.overdue').count();
    const color = await page.locator('.task.overdue .task-due').first().evaluate((e) => getComputedStyle(e).color);
    const grupo = await page.locator('.group-title').first().textContent();
    assert(n >= 1 && grupo.includes('Vencidas'), 'sin vencidas');
    return `${n} tareas vencidas, grupo «${grupo.trim()}», color ${color}`;
  });

  await prueba('P18', 'Indicadores coherentes con los datos', 'Activos + no vuelven = clientes; ingresos = suma de ventas del mes en Actividad', async () => {
    await go('#/panel');
    const k = await kpis();
    const vals = await page.locator('.kpi-value').allTextContents();
    await page.click('.kpi:nth-child(2) .kpi-link');
    await page.waitForTimeout(150);
    const resumen = await page.locator('#act-results .result-count').textContent();
    const sumaTabla = Number((resumen.match(/= ([\d.\s]+)\s*€/) || [])[1].replace(/\D/g, ''));
    assert(k.activos + k.noVuelven === k.totalClientes, 'suma clientes');
    assert(sumaTabla === k.ingMes, `${sumaTabla} vs ${k.ingMes}`);
    assert(Number(vals[1].replace(/\D/g, '')) === k.ingMes, 'panel');
    return `Panel: ${vals.join(' | ')}. ${k.activos}+${k.noVuelven}=${k.totalClientes}. Actividad → Ventas este mes: ${resumen.trim()}`;
  });

  await prueba('P19', 'Recargar la página', 'Se conservan los cambios', async () => {
    await page.reload({ waitUntil: 'networkidle' });
    await go('#/clientes');
    const n = await filas();
    const dirty = await page.evaluate(() => window.__crm.db.dirty);
    assert(n === 29 && dirty, 'n=' + n);
    return `Tras recargar siguen ${n} clientes (incluido el creado en P09)`;
  });

  await prueba('P20', 'Crear tarea rápida desde el panel', 'El botón «Crear tarea» abre la tarea ya rellena y luego indica «Tarea creada»', async () => {
    await go('#/panel');
    const btn = page.locator('#oportunidades [data-action="quick-task"]').first();
    await btn.click();
    const desc = await page.inputValue('#f-descripcion');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const tags = await page.locator('#oportunidades .tag.green').count();
    assert(desc.includes('renovación') && tags >= 1, desc);
    return `Prellenado: «${desc}»; la fila muestra «Tarea creada»`;
  });

  await prueba('P21', 'Buscador global', 'Escribir y pulsar Enter abre la ficha', async () => {
    await page.fill('#global-search', 'carmen');
    await page.waitForTimeout(100);
    const n = await page.locator('#global-results [data-go]').count();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    const h1 = await page.locator('.profile-head h1').textContent();
    assert(n >= 1 && h1.includes('Carmen'), h1);
    return `${n} resultado(s); Enter abre la ficha de ${h1}`;
  });

  await prueba('P22', 'Navegación y botón Atrás', 'Las secciones cambian y Atrás vuelve a la anterior', async () => {
    for (const s of ['clientes', 'tareas', 'actividad', 'sistemas', 'panel']) {
      await page.click(`#nav a[href="#/${s}"]`);
      await page.waitForTimeout(80);
      const act = await page.locator('#nav a.active').getAttribute('href');
      assert(act === '#/' + s, 'nav ' + s);
    }
    await page.goBack();
    await page.waitForTimeout(150);
    assert(page.url().endsWith('#/sistemas'), page.url());
    return 'Panel → Clientes → Tareas → Actividad → Sistemas → Panel; Atrás vuelve a Sistemas';
  });

  await prueba('P23', 'Exportar CSV', 'Descarga un fichero con todos los clientes', async () => {
    await go('#/clientes');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="export-clients"]')]);
    const p = await dl.path();
    const lineas = fs.readFileSync(p, 'utf8').trim().split(/\r\n/);
    await go('#/actividad');
    await page.click('[data-action="act-tipo"][data-tipo="venta"]');
    const [dl2] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="export-activity"]')]);
    const l2 = fs.readFileSync(await dl2.path(), 'utf8').trim().split(/\r\n/);
    assert(lineas.length === 30, 'lineas ' + lineas.length);
    return `${dl.suggestedFilename()}: cabecera + ${lineas.length - 1} clientes; ${dl2.suggestedFilename()}: ${l2.length - 1} ventas del mes`;
  });

  await prueba('P24', 'Acción peligrosa pide confirmación', 'Cancelar no borra; confirmar borra el cliente y su historial', async () => {
    await page.evaluate(() => { location.hash = '#/cliente/' + window.__crm.db.clientes.find((c) => c.nombre === 'Prueba').id; });
    await page.waitForTimeout(150);
    await page.click('[data-action="delete-client"]');
    const txt = await page.locator('.modal').textContent();
    await page.click('.modal [data-close]:not(.icon-btn)');
    const sigue = await page.evaluate(() => window.__crm.db.clientes.length);
    await page.click('[data-action="delete-client"]');
    await page.click('.modal [data-ok]');
    await page.waitForTimeout(150);
    const despues = await page.evaluate(() => window.__crm.db.clientes.length);
    const huerf = await page.evaluate(() => window.__crm.db.actividades.filter((a) => !window.__crm.db.clientes.some((c) => c.id === a.clienteId)).length);
    assert(txt.includes('deshacerlo durante unos segundos') && sigue === 29 && despues === 28 && huerf === 0, `${sigue} ${despues} ${huerf}`);
    return 'Cancelar: siguen 29. Confirmar: 28 clientes y 0 actividades huérfanas';
  });

  await prueba('P25', 'Seguridad: texto con código HTML', 'Se muestra como texto, no se ejecuta', async () => {
    await page.click('.page-head [data-action="new-client"]');
    await page.fill('#f-nombre', '<img src=x onerror=alert(1)>');
    await page.fill('#f-apellidos', 'Xss');
    await page.fill('#f-telefono', '699 333 444');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(300);
    const h1 = await page.locator('.profile-head h1').textContent();
    const imgs = await page.locator('.profile-head h1 img').count();
    assert(dialogos === 0 && imgs === 0 && h1.includes('<img'), 'XSS');
    return 'El nombre aparece literalmente; 0 diálogos ejecutados';
  });

  await prueba('P26', 'Restaurar datos de demostración', 'Pide confirmación y vuelve a los 28 clientes', async () => {
    await page.click('.data-menu summary');
    await page.click('.sidebar [data-action="reset-demo"]');
    await page.click('.modal [data-ok]');
    await page.waitForTimeout(200);
    const n = await page.evaluate(() => window.__crm.db.clientes.length);
    const dirty = await page.evaluate(() => window.__crm.db.dirty);
    assert(n === 28 && !dirty, n);
    return `28 clientes de nuevo, cambios descartados`;
  });

  await prueba('P27', 'Ficha de cliente completa', 'Muestra saldo, gasto, historial filtrable y tareas', async () => {
    await go('#/cliente/C01');
    const stat = await page.locator('.stat-row').textContent();
    const total = await page.locator('.timeline .tl-item').count();
    await page.click('[data-action="ficha-filtro"][data-f="venta"]');
    const ventas = await page.locator('.timeline .tl-item').count();
    const todasVenta = await page.locator('.timeline .tl-item .t-venta').count();
    await page.click('[data-action="ficha-filtro"][data-f="todo"]');
    await page.click('[data-action="ficha-todo"]');
    const todo = await page.locator('.timeline .tl-item').count();
    assert(ventas === todasVenta && todo > total, 'filtro');
    return `Marta: ${total} registros visibles (de ${todo}), filtro Ventas → ${ventas}; «Ver historial completo» funciona`;
  });

  await prueba('P28', 'Abrir en móvil (390×844)', 'Menú inferior, sin desplazamiento horizontal', async () => {
    const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const mp = await m.newPage();
    await mp.goto(URL, { waitUntil: 'networkidle' });
    const res = [];
    for (const h of ['#/panel', '#/clientes', '#/leads', '#/cliente/C05', '#/tareas', '#/actividad', '#/sistemas']) {
      await mp.evaluate((x) => { location.hash = x; }, h);
      await mp.waitForTimeout(200);
      const ov = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      res.push(ov);
    }
    const navBottom = await mp.locator('.sidebar').evaluate((e) => getComputedStyle(e).position + ' ' + Math.round(e.getBoundingClientRect().bottom));
    const tarjetas = await mp.evaluate(() => { location.hash = '#/clientes'; return true; }) && await mp.locator('.mobile-list .list-item').count();
    await m.close();
    assert(res.every((x) => x <= 1), 'overflow ' + res);
    return `Desbordamiento horizontal: ${res.join(',')} px en 7 pantallas; menú ${navBottom}; clientes en ${tarjetas} tarjetas`;
  });

  await prueba('P30', 'El formulario muestra solo los campos del tipo elegido', 'Sesión: sin campos de venta; Venta: con producto; seguimiento oculto hasta marcarlo', async () => {
    await go('#/cliente/C01');
    await page.click('.profile-head [data-action="new-activity"]');
    await page.selectOption('#f-tipo', 'sesion');
    const prodSesion = await page.locator('#f-producto').isVisible();
    const seguir0 = await page.locator('#f-tdesc').isVisible();
    await page.selectOption('#f-tipo', 'venta');
    const prodVenta = await page.locator('#f-producto').isVisible();
    await page.check('#f-seguir');
    const seguir1 = await page.locator('#f-tdesc').isVisible();
    await page.keyboard.press('Escape');
    assert(!prodSesion && prodVenta && !seguir0 && seguir1, `${prodSesion} ${prodVenta} ${seguir0} ${seguir1}`);
    return 'Sesión → producto oculto; Venta → producto visible; bloque de seguimiento aparece solo al marcar la casilla';
  });


  /* =====================================================================
     VERSIÓN 2 · Funciones nuevas, integración, casos extremos, accesibilidad
     ===================================================================== */
  const reiniciar = async () => {
    await page.evaluate(() => localStorage.clear());
    await page.goto(URL, { waitUntil: 'networkidle' });
  };
  const toastTxt = () => page.locator('.toast').last().textContent();
  const pendientes = () => page.evaluate(() => window.__crm.db.tareas.filter((t) => t.estado === 'pendiente').length);

  await prueba('P31', 'Embudo de leads', 'Etapas 2/1/2/7, conversión 54 %; una venta mueve al lead a «Ganados»', async () => {
    await reiniciar();
    await go('#/leads');
    const n = async (id) => Number(await page.locator(`.kcol-${id} .kcount`).textContent());
    const antes = [await n('nuevo'), await n('contacto'), await n('prueba'), await n('ganado')];
    const conv0 = (await page.locator('.stats-strip > div').nth(1).locator('.val').textContent()).trim();
    const tarjeta = page.locator('.kcol-prueba .kcard', { hasText: 'Rocío' });
    await tarjeta.locator('[data-tipo="venta"]').click();
    await page.selectOption('#f-producto', 'b10');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(200);
    const despues = [await n('nuevo'), await n('contacto'), await n('prueba'), await n('ganado')];
    const conv1 = (await page.locator('.stats-strip > div').nth(1).locator('.val').textContent()).trim();
    const enGanados = await page.locator('.kcol-ganado .kcard', { hasText: 'Rocío' }).count();
    assert(antes.join() === '2,1,2,7' && conv0 === '54 %' && despues.join() === '2,1,1,8' && conv1 === '62 %' && enGanados === 1, `${antes} ${conv0} → ${despues} ${conv1}`);
    return `Etapas ${antes.join('/')} y conversión ${conv0} → tras la venta a Rocío: ${despues.join('/')} y ${conv1}`;
  });

  await prueba('P32', 'Acciones recomendadas', 'Pestañas con ratón y flechas; «Recuperar» = KPI no vuelven; reglas explicadas', async () => {
    await go('#/panel');
    const k = await kpis();
    const nRen = await page.locator('#oportunidades .list-item').count();
    const regla = await page.locator('#oportunidades .card-foot').textContent();
    await page.click('#op-tab-recuperar');
    const nRec = await page.locator('#oportunidades .list-item').count();
    const wa = await page.locator('#oportunidades a[href^="https://wa.me/34"]').first().getAttribute('href');
    await page.focus('#op-tab-recuperar');
    await page.keyboard.press('ArrowRight');
    const activa = await page.locator('#oportunidades [role="tab"][aria-selected="true"]').getAttribute('data-tab');
    const foco = await page.evaluate(() => document.activeElement.id);
    await page.click('#op-tab-renovar');
    assert(nRec === k.noVuelven && nRen >= 1 && regla.includes('Cómo se elige') && wa.includes('?text=') && activa === 'leads' && foco === 'op-tab-leads', `${nRec} ${k.noVuelven} ${activa} ${foco}`);
    return `Renovar ${nRen}, Recuperar ${nRec} (= KPI ${k.noVuelven}); flecha → pasa a «Leads por cerrar» con el foco; WhatsApp con texto prellenado`;
  });

  await prueba('P33', 'Deshacer', 'Completar y eliminar tareas se pueden deshacer con el botón o con Ctrl+Z', async () => {
    await go('#/tareas');
    const p0 = await pendientes();
    await page.locator('.task [data-action="toggle-task"]').first().click();
    await page.waitForTimeout(100);
    const p1 = await pendientes();
    await page.click('.toast-btn');
    await page.waitForTimeout(100);
    const p2 = await pendientes();
    await page.locator('.task [data-action="delete-task"]').first().click();
    await page.waitForTimeout(100);
    const total1 = await page.evaluate(() => window.__crm.db.tareas.length);
    await page.locator('h1').click();
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(100);
    const total2 = await page.evaluate(() => window.__crm.db.tareas.length);
    assert(p1 === p0 - 1 && p2 === p0 && total2 === total1 + 1, `${p0} ${p1} ${p2} ${total1} ${total2}`);
    return `Pendientes ${p0} → ${p1} → Deshacer → ${p2}; eliminar → ${total1} tareas → Ctrl+Z → ${total2}`;
  });

  await prueba('P34', 'Posponer y editar tareas', 'Una vencida pospuesta pasa a mañana; editar guarda los cambios', async () => {
    await go('#/tareas');
    const manana = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 1); return window.CRMCore.toISO(d); });
    const vencida = page.locator('.task.overdue').first();
    const desc = (await vencida.locator('.task-desc').textContent()).trim();
    await vencida.locator('[data-action="task-postpone"]').click();
    await page.waitForTimeout(100);
    const vence = await page.evaluate((d) => window.__crm.db.tareas.find((t) => t.descripcion === d).vence, desc);
    await page.locator('.task', { hasText: desc }).locator('[data-action="task-edit"]').click();
    await page.fill('#f-descripcion', desc + ' (editada)');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(100);
    const editada = await page.locator('.task-desc', { hasText: '(editada)' }).count();
    assert(vence === manana && editada === 1, `${vence} ${manana} ${editada}`);
    return `«${desc}» vencida → ${vence} (mañana); descripción editada y visible`;
  });

  await prueba('P35', 'Importar leads desde CSV', 'El ejemplo crea 3 leads con su tarea, omite 1 duplicado y 1 fila inválida; se puede deshacer', async () => {
    await go('#/leads');
    const n0 = await page.evaluate(() => window.__crm.db.clientes.length);
    const t0 = await page.evaluate(() => window.__crm.db.tareas.length);
    await page.click('[data-action="leads-import"]');
    await page.setInputFiles('#f-csv', require('path').join(__dirname, '..', 'ejemplos', 'leads_formulario_web.csv'));
    await page.waitForSelector('.import-sum');
    const resumen = await page.locator('.import-sum').textContent();
    const errores = await page.locator('.import-errors li').allTextContents();
    await page.click('#btn-importar');
    await page.waitForTimeout(200);
    const n1 = await page.evaluate(() => window.__crm.db.clientes.length);
    const t1 = await page.evaluate(() => window.__crm.db.tareas.length);
    const enNuevo = await page.locator('.kcol-nuevo .kcard', { hasText: 'Clara Vidal' }).count();
    const botonesDeshacer = await page.locator('.toast-btn').count();
    await page.locator('.toast-btn').last().click();
    await page.waitForTimeout(150);
    const n2 = await page.evaluate(() => window.__crm.db.clientes.length);
    assert(n1 === n0 + 3 && t1 === t0 + 3 && enNuevo === 1 && errores.length === 2 && /duplicad|Ya existe/.test(errores.join()) && n2 === n0 && botonesDeshacer === 1, `${n0} ${n1} ${n2} ${botonesDeshacer} ${errores}`);
    return `Vista previa: «${resumen.trim()}»; ${n0} → ${n1} fichas y ${t1 - t0} tareas; Deshacer → ${n2}`;
  });

  await prueba('P36', 'Descartar un lead', 'Sale del embudo, pasa a Baja y cierra sus tareas si se marca', async () => {
    await go('#/leads');
    await page.locator('.kcard', { hasText: 'Sara Lozano' }).locator('[data-action="lead-discard"]').click();
    await page.selectOption('#f-motivo', 'No contesta');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(200);
    const seg = await page.evaluate(() => window.__crm.segmento('C25'));
    const pend = await page.evaluate(() => window.__crm.db.tareas.filter((t) => t.clienteId === 'C25' && t.estado === 'pendiente').length);
    const desc = await page.locator('.list-item', { hasText: 'Sara Lozano' }).textContent();
    assert(seg === 'baja' && pend === 0 && desc.includes('No contesta'), `${seg} ${pend}`);
    return 'Sara Lozano → Baja, 0 tareas pendientes, aparece en «Descartados» con el motivo';
  });

  await prueba('P37', 'Exportar tareas al calendario (.ics)', 'Un evento por tarea pendiente, formato iCalendar', async () => {
    await go('#/tareas');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="export-ics"]')]);
    const txt = fs.readFileSync(await dl.path(), 'utf8');
    const eventos = (txt.match(/BEGIN:VEVENT/g) || []).length;
    const pend = await pendientes();
    assert(txt.startsWith('BEGIN:VCALENDAR') && txt.trim().endsWith('END:VCALENDAR') && eventos === pend, `${eventos} vs ${pend}`);
    return `${dl.suggestedFilename()}: ${eventos} eventos = ${pend} tareas pendientes`;
  });

  await prueba('P38', 'Lista de marketing (RGPD)', 'Solo exporta contactos que aceptan promociones', async () => {
    await go('#/clientes');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="export-marketing"]')]);
    const lineas = fs.readFileSync(await dl.path(), 'utf8').trim().split(/\r\n/).slice(1);
    const esperados = await page.evaluate(() => window.__crm.db.clientes.filter((c) => c.consentimiento && c.estado !== 'baja' && c.email).map((c) => c.email).sort());
    const sinPermiso = await page.evaluate(() => window.__crm.db.clientes.filter((c) => !c.consentimiento).map((c) => c.email));
    const emails = lineas.map((l) => l.split(';')[2]).sort();
    assert(emails.join() === esperados.join() && !emails.some((e) => sinPermiso.includes(e)), `${emails.length} vs ${esperados.length}`);
    return `${emails.length} contactos con permiso; 0 de los ${sinPermiso.length} que no lo dieron`;
  });

  await prueba('P39', 'Copia de seguridad', 'Descargar copia, hacer cambios y restaurarla deja los datos como estaban', async () => {
    await page.click('.data-menu summary');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="backup-export"]')]);
    const ruta = await dl.path();
    const n0 = await page.evaluate(() => window.__crm.db.clientes.length);
    await page.evaluate(() => { window.__crm.db.clientes.pop(); });
    await page.click('.data-menu summary');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-action="backup-import"]')]);
    await chooser.setFiles(ruta);
    await page.waitForSelector('.modal [data-ok]');
    const msg = await page.locator('.modal').textContent();
    await page.click('.modal [data-ok]');
    await page.waitForTimeout(200);
    const n1 = await page.evaluate(() => window.__crm.db.clientes.length);
    assert(n1 === n0 && msg.includes(`${n0} fichas`), `${n0} ${n1}`);
    return `${dl.suggestedFilename()} restaurada: ${n1} fichas (confirmación previa con el resumen)`;
  });

  await prueba('P40', 'Datos dañados en el navegador', 'JSON roto → carga la demo y avisa; registros manipulados → se ignoran sin romper la app', async () => {
    await page.evaluate(() => localStorage.setItem('impulso-crm', '{esto no es JSON'));
    await page.reload({ waitUntil: 'networkidle' });
    const aviso1 = await toastTxt();
    const copia = await page.evaluate(() => localStorage.getItem('impulso-crm-danado'));
    const n = await page.evaluate(() => window.__crm.db.clientes.length);
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('impulso-crm'));
      d.dirty = true;
      d.clientes.push({ id: '"><img src=x onerror=alert(1)>', nombre: 'X', apellidos: 'Y', alta: '2026-01-01', estado: 'cliente' });
      d.actividades.push({ id: 'AZ', clienteId: 'C01', fecha: '2026-01-01', tipo: 'venta', producto: 'b10', importe: -999, sesiones: 10 });
      d.tareas.push({ id: 'TZ', clienteId: 'C01', descripcion: 'x', vence: 'mañana', prioridad: 'alta', estado: 'pendiente' });
      localStorage.setItem('impulso-crm', JSON.stringify(d));
    });
    await page.reload({ waitUntil: 'networkidle' });
    const aviso2 = await toastTxt();
    await go('#/clientes');
    const n2 = await filas();
    assert(/dañados/.test(aviso1) && copia === '{esto no es JSON' && n === 28 && /3 registros dañados/.test(aviso2) && n2 === 28 && dialogos === 0, `${aviso1} | ${aviso2} | ${n} ${n2}`);
    return `«${aviso1.trim()}» (copia guardada aparte); después: «${aviso2.trim()}»`;
  });

  await prueba('P41', 'Casos extremos en formularios', 'Importe 0 vale; 3.001 € no; fecha anterior al alta no; tarea en el pasado no; nombre repetido sí (con otro teléfono)', async () => {
    await reiniciar();
    await go('#/cliente/C13');
    await page.click('.profile-head [data-action="new-activity"]');
    await page.selectOption('#f-tipo', 'venta');
    await page.fill('#f-importe', '3001');
    await page.click('.modal button[type="submit"]');
    const errMax = await page.locator('[data-field="importe"] .err').textContent();
    await page.fill('#f-importe', '0');
    const alta = await page.evaluate(() => window.__crm.db.clientes.find((c) => c.id === 'C13').alta);
    const antes = await page.evaluate((a) => { const d = window.CRMCore.parseISO(a); d.setDate(d.getDate() - 1); return window.CRMCore.toISO(d); }, alta);
    await page.fill('#f-fecha', antes);
    await page.click('.modal button[type="submit"]');
    const errAlta = await page.locator('[data-field="fecha"] .err').textContent();
    await page.fill('#f-fecha', alta);
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const ventaCero = await page.evaluate(() => window.__crm.db.actividades.some((a) => a.clienteId === 'C13' && a.tipo === 'venta' && a.importe === 0));
    await page.click('.profile-head [data-action="new-task"]');
    await page.fill('#f-descripcion', 'Prueba');
    await page.fill('#f-vence', '2020-01-01');
    await page.click('.modal button[type="submit"]');
    const errTarea = await page.locator('[data-field="vence"] .err').textContent();
    await page.keyboard.press('Escape');
    await page.click('.topbar [data-action="new-client"]');
    await page.fill('#f-nombre', 'Marta');
    await page.fill('#f-apellidos', 'Sánchez Vidal');
    await page.fill('#f-telefono', '600 999 111');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const martas = await page.evaluate(() => window.__crm.db.clientes.filter((c) => c.nombre === 'Marta').length);
    const ficha = (await page.locator('.stat-row').textContent()).replace(/\u00a0/g, ' ');
    assert(/máximo/.test(errMax) && /alta/.test(errAlta) && ventaCero && /anterior a hoy/.test(errTarea) && martas === 2 && ficha.includes('0 €'), `${errMax} | ${errAlta} | ${ventaCero} | ${errTarea} | ${martas}`);
    return `«${errMax}» · «${errAlta}» · venta de 0 € aceptada · «${errTarea}» · 2 «Marta Sánchez» con distinto teléfono; ficha sin actividad muestra 0 € y «—»`;
  });

  await prueba('P42', 'Integración: crear cliente → panel; cambiar estado → filtros', 'Un cliente nuevo suma en activos; pasarlo a Baja lo saca de los indicadores y lo muestra en «Bajas»', async () => {
    const k0 = await kpis();
    await page.click('.topbar [data-action="new-client"]');
    await page.fill('#f-nombre', 'Integración');
    await page.fill('#f-apellidos', 'Prueba');
    await page.fill('#f-telefono', '600 888 777');
    await page.selectOption('#f-estado', 'cliente');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const k1 = await kpis();
    await go('#/panel');
    const panel = (await page.locator('.kpi-value').first().textContent()).trim();
    await go('#/clientes');
    await page.click('[data-action="cli-seg"][data-seg="baja"]');
    const bajas0 = await filas();
    await page.evaluate(() => { location.hash = '#/cliente/' + window.__crm.db.clientes.find((c) => c.nombre === 'Integración').id; });
    await page.waitForTimeout(150);
    await page.click('.profile-head [data-action="edit-client"]');
    await page.selectOption('#f-estado', 'baja');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const k2 = await kpis();
    await go('#/clientes');
    const bajas1 = await filas();
    await page.click('[data-action="cli-seg"][data-seg="todos"]');
    assert(k1.totalClientes === k0.totalClientes + 1 && k1.activos === k0.activos + 1 && panel === String(k1.activos) && k2.totalClientes === k0.totalClientes && bajas1 === bajas0 + 1, `${k0.activos}/${k1.activos}/${k2.activos} bajas ${bajas0}->${bajas1}`);
    return `Activos ${k0.activos} → ${k1.activos} (panel muestra ${panel}); al pasar a Baja: clientes ${k2.totalClientes}, Bajas ${bajas0} → ${bajas1}`;
  });

  await prueba('P43', 'Integración: un cliente de baja que vuelve a comprar se reactiva', 'Pasa de «Baja» a cliente y su venta suma en los ingresos', async () => {
    const k0 = await kpis();
    await go('#/cliente/C26');
    await page.click('.profile-head [data-action="new-activity"]');
    await page.selectOption('#f-tipo', 'venta');
    await page.selectOption('#f-producto', 'b5');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const msg = await toastTxt();
    const k1 = await kpis();
    const estado = await page.evaluate(() => window.__crm.db.clientes.find((c) => c.id === 'C26').estado);
    assert(estado === 'cliente' && k1.ingMes === k0.ingMes + 210 && /vuelve a ser cliente/.test(msg), `${estado} ${msg}`);
    return `«${msg.trim()}»; ingresos ${k0.ingMes} € → ${k1.ingMes} €`;
  });

  await prueba('P44', 'Accesibilidad con teclado', 'Foco atrapado en la ventana, Escape devuelve el foco, ordenar con Enter, búsqueda como combobox', async () => {
    await go('#/clientes');
    const boton = page.locator('.page-head [data-action="new-client"]');
    await boton.focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('.modal');
    const etiqueta = await page.locator('.modal').getAttribute('aria-labelledby');
    const inerte = await page.evaluate(() => document.querySelector('.app').hasAttribute('inert'));
    await page.locator('.modal button[type="submit"]').focus();
    await page.keyboard.press('Tab');
    const dentro = await page.evaluate(() => document.querySelector('.modal').contains(document.activeElement));
    await page.keyboard.press('Escape');
    const vuelve = await page.evaluate(() => document.activeElement.dataset.action);
    await page.locator('[data-action="cli-sort"][data-key="gastado"]').focus();
    await page.keyboard.press('Enter');
    const orden = await page.locator('th[aria-sort="descending"]').count();
    await page.keyboard.press('Enter');
    await page.locator('[data-action="cli-sort"][data-key="nombre"]').click();
    await page.fill('#global-search', 'ma');
    const exp = await page.getAttribute('#global-search', 'aria-expanded');
    await page.keyboard.press('ArrowDown');
    const act = await page.getAttribute('#global-search', 'aria-activedescendant');
    await page.keyboard.press('Escape');
    await page.fill('#global-search', '');
    const skip = await page.locator('a.skip-link').count();
    assert(etiqueta === 'modal-titulo' && inerte && dentro && vuelve === 'new-client' && orden === 1 && exp === 'true' && act === 'gs-op-0' && skip === 1, `${etiqueta} ${inerte} ${dentro} ${vuelve} ${orden} ${exp} ${act}`);
    return 'Ventana con título asociado y fondo inerte; Tab no sale; Escape devuelve el foco al botón; Enter ordena; combobox con aria-expanded y aria-activedescendant; enlace «Saltar al contenido»';
  });

  await prueba('P45', 'Atajos de teclado', '«/» busca, «N» abre nuevo cliente, «2» va a Clientes; se pueden desactivar', async () => {
    await go('#/panel');
    await page.locator('h1').click();
    await page.keyboard.press('/');
    const foco = await page.evaluate(() => document.activeElement.id);
    await page.locator('h1').click();
    await page.keyboard.press('n');
    const modal = (await page.locator('#modal-titulo').textContent()).trim();
    await page.keyboard.press('Escape');
    await page.keyboard.press('2');
    await page.waitForTimeout(100);
    const ruta = await page.evaluate(() => location.hash);
    await page.keyboard.press('?');
    await page.uncheck('#f-atajos');
    await page.keyboard.press('Escape');
    await page.keyboard.press('3');
    await page.waitForTimeout(100);
    const sigue = await page.evaluate(() => location.hash);
    await page.evaluate(() => localStorage.removeItem('impulso-atajos'));
    assert(foco === 'global-search' && modal === 'Nuevo cliente' && ruta === '#/clientes' && sigue === '#/clientes', `${foco} ${modal} ${ruta} ${sigue}`);
    return '«/» → buscador; «N» → «Nuevo cliente»; «2» → Clientes; desactivados, «3» ya no navega';
  });

  await prueba('P46', 'Tablet (900×1200)', 'Barra lateral de iconos con nombres accesibles y sin desplazamiento horizontal', async () => {
    const t = await browser.newContext({ viewport: { width: 900, height: 1200 } });
    const tp = await t.newPage();
    tp.on('pageerror', (e) => errores.push(e.message));
    await tp.goto(URL, { waitUntil: 'networkidle' });
    const ancho = await tp.locator('.sidebar').evaluate((e) => Math.round(e.getBoundingClientRect().width));
    const nombres = await tp.locator('.nav a').evaluateAll((as) => as.map((a) => a.textContent.trim()).join(','));
    const res = [];
    for (const h of ['#/panel', '#/clientes', '#/leads', '#/cliente/C05', '#/tareas', '#/actividad', '#/sistemas']) {
      await tp.evaluate((x) => { location.hash = x; }, h);
      await tp.waitForTimeout(150);
      res.push(await tp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth));
    }
    await t.close();
    assert(ancho <= 80 && nombres.startsWith('Panel,Clientes,Leads') && res.every((x) => x <= 1), `${ancho} ${nombres} ${res}`);
    return `Barra de ${ancho} px; nombres para lectores: ${nombres}; desbordamiento ${res.join(',')} px`;
  });

  await prueba('P47', 'Rendimiento con 10 veces más datos', '280 fichas y ~8.000 actividades: panel, clientes y embudo en menos de 300 ms', async () => {
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('impulso-crm'));
      const base = { clientes: d.clientes.slice(), actividades: d.actividades.slice(), tareas: d.tareas.slice() };
      for (let k = 1; k < 10; k++) {
        const m = (id) => id + 'x' + k;
        base.clientes.forEach((c) => d.clientes.push(Object.assign({}, c, { id: m(c.id), telefono: '6' + String(10000000 + k * 1000 + d.clientes.length).slice(-8), email: k + c.email })));
        base.actividades.forEach((a) => d.actividades.push(Object.assign({}, a, { id: m(a.id), clienteId: m(a.clienteId) })));
        base.tareas.forEach((t) => d.tareas.push(Object.assign({}, t, { id: m(t.id), clienteId: m(t.clienteId) })));
      }
      d.dirty = true;
      localStorage.setItem('impulso-crm', JSON.stringify(d));
    });
    await page.reload({ waitUntil: 'networkidle' });
    const tiempos = {};
    for (const h of ['#/panel', '#/clientes', '#/leads', '#/actividad']) {
      tiempos[h] = await page.evaluate((x) => new Promise((ok) => {
        const t0 = performance.now();
        location.hash = x;
        requestAnimationFrame(() => setTimeout(() => ok(Math.round(performance.now() - t0)), 0));
      }), h);
    }
    const n = await page.evaluate(() => [window.__crm.db.clientes.length, window.__crm.db.actividades.length]);
    await reiniciar();
    assert(Object.values(tiempos).every((t) => t < 300), JSON.stringify(tiempos));
    return `${n[0]} fichas y ${n[1]} actividades → ${Object.entries(tiempos).map(([h, t]) => `${h.slice(2)} ${t} ms`).join(', ')}`;
  });

  await prueba('P48', 'Primeros días del mes', 'El KPI de ingresos da contexto en vez de un porcentaje engañoso', async () => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const cp = await c.newPage();
    await cp.clock.install({ time: new Date(2027, 0, 2, 10, 0, 0) });
    await cp.goto(URL, { waitUntil: 'networkidle' });
    const sub = (await cp.locator('.kpi').nth(1).locator('.kpi-sub').textContent()).trim();
    const valor = (await cp.locator('.kpi').nth(1).locator('.kpi-value').textContent()).trim();
    await c.close();
    assert(/Mes recién empezado · diciembre cerró con/.test(sub), sub);
    return `2 de enero: ${valor} · «${sub}»`;
  });

  await prueba('P49', 'Datos guardados por la versión anterior', 'La demo sin tocar de la v1 se sustituye por la actual; si la v1 tenía cambios del usuario, se conservan', async () => {
    const v1 = await page.evaluate(() => {
      const d = JSON.parse(JSON.stringify(window.__crm.db));
      d.version = 1; d.dirty = false; d.clientes = d.clientes.filter((c) => c.id !== 'C28');
      return d;
    });
    await page.evaluate((d) => localStorage.setItem('impulso-crm', JSON.stringify(d)), v1);
    await page.reload({ waitUntil: 'networkidle' });
    const sinTocar = await page.evaluate(() => ({ n: window.__crm.db.clientes.length, v: JSON.parse(localStorage.getItem('impulso-crm')).version }));
    v1.dirty = true;
    await page.evaluate((d) => localStorage.setItem('impulso-crm', JSON.stringify(d)), v1);
    await page.reload({ waitUntil: 'networkidle' });
    const conCambios = await page.evaluate(() => window.__crm.db.clientes.length);
    assert(sinTocar.n === 28 && sinTocar.v === 2 && conCambios === 27, `${JSON.stringify(sinTocar)} ${conCambios}`);
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    return `Demo v1 sin tocar (27 fichas) → se carga la v2 con ${sinTocar.n}; v1 con cambios del usuario → se conservan sus ${conCambios} fichas`;
  });

  /* ---------- Versión 2.1: mejoras tras la prueba de uso y el informe de buenas prácticas ---------- */
  await prueba('P50', 'Ficha 360: resumen y próxima acción', 'Arriba de la ficha: frase con los datos (sin IA) y la próxima acción con sus botones', async () => {
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await go('#/cliente/C01');
    const resumen = (await page.locator('.ficha-360 .resumen').textContent()).replace(/\s+/g, ' ');
    const prox = (await page.locator('#proxima-accion').textContent()).replace(/\s+/g, ' ');
    const saldo = (await page.locator('.stat .val').first().textContent()).replace(/\s+/g, ' ').trim();
    await go('#/cliente/C21');
    const lead = (await page.locator('#proxima-accion').textContent()).replace(/\s+/g, ' ');
    const botonesLead = await page.locator('#proxima-accion [data-action="lead-discard"], #proxima-accion [data-tipo="venta"], #proxima-accion a[href^="https://wa.me/"]').count();
    await page.locator('#proxima-accion [data-action="toggle-task"]').click();
    await page.waitForTimeout(150);
    const tras = (await page.locator('#proxima-accion .proxima-txt').textContent()).trim();
    await page.locator('.toast-btn').last().click();
    await page.waitForTimeout(150);
    const deshecho = (await page.locator('#proxima-accion .proxima-txt').textContent()).trim();
    assert(/sin IA/.test(resumen) && /48 sesiones/.test(resumen) && /Ofrecer la renovación del bono/.test(prox) && /^2 de 10 · bono del/.test(saldo)
      && /tarea programada/.test(lead) && botonesLead === 3 && tras === 'Cerrar la venta del primer bono' && /Llamar para cerrar/.test(deshecho), `${resumen} | ${prox} | ${saldo} | ${lead} | ${botonesLead} | ${tras}`);
    return `Marta: «${resumen.replace(/^.*sin IA\s*/, '').slice(0, 60)}…» · próxima acción «Ofrecer la renovación del bono» · saldo «${saldo}». Rocío: tarea de hoy → «Hecha» → pasa a la regla «Cerrar la venta del primer bono» → Deshacer`;
  });

  await prueba('P51', 'Registrar actividad y nueva tarea desde una ficha abierta', 'El botón superior y las teclas A y T traen el cliente ya elegido; fuera de una ficha, no', async () => {
    await go('#/cliente/C05');
    await page.click('.topbar [data-action="new-activity"]');
    const a = await page.inputValue('#f-cliente');
    await page.keyboard.press('Escape');
    await page.keyboard.press('t');
    const t = await page.inputValue('#f-cliente');
    await page.keyboard.press('Escape');
    await go('#/panel');
    await page.click('.topbar [data-action="new-activity"]');
    const panel = await page.inputValue('#f-cliente');
    await page.keyboard.press('Escape');
    assert(a === 'C05' && t === 'C05' && panel === '', `${a} ${t} ${panel}`);
    return 'Desde la ficha C05: actividad y tarea con C05 elegido; desde el panel, sin elegir';
  });

  await prueba('P52', 'Duplicados mientras se escribe', 'Avisa antes de guardar: teléfono o email repetido bloquea y enlaza la ficha; nombre igual solo avisa', async () => {
    await page.click('.topbar [data-action="new-client"]');
    await page.fill('#f-nombre', 'marta');
    await page.fill('#f-apellidos', 'sanchez');
    await page.waitForTimeout(400);
    const nombre = (await page.locator('#aviso-duplicado').textContent()).replace(/\s+/g, ' ');
    await page.fill('#f-telefono', '611-204-318');
    await page.waitForTimeout(400);
    const tel = (await page.locator('#aviso-duplicado').textContent()).replace(/\s+/g, ' ');
    const rojo = await page.locator('#aviso-duplicado .alert-box.red').count();
    await page.click('#aviso-duplicado [data-action="open-dup"]');
    await page.waitForTimeout(200);
    const hash = await page.evaluate(() => location.hash);
    const modal = await page.locator('#modal-root .modal').count();
    assert(/Ya tienes una ficha con este nombre: Marta Sánchez Vidal/.test(nombre) && /teléfono ya es de Marta Sánchez Vidal/.test(tel) && rojo === 1 && hash === '#/cliente/C01' && modal === 0, `${nombre} | ${tel} | ${hash}`);
    return `Al escribir «marta sanchez»: aviso amarillo; con su teléfono en otro formato: aviso rojo; «Abrir ficha de Marta» cierra el formulario y abre ${hash}`;
  });

  await prueba('P53', 'Tareas por entrenador/a', 'El filtro deja solo las tareas de los clientes de cada entrenador y suma el total', async () => {
    await go('#/tareas');
    const total = await page.locator('.task').count();
    await page.selectOption('[data-filter="tareas-ent"]', 'Laura');
    const laura = await page.locator('.task').count();
    const okLaura = await page.evaluate(() => [...document.querySelectorAll('.task a.link')].every((a) => {
      const id = a.getAttribute('href').split('/').pop();
      return window.__crm.db.clientes.find((c) => c.id === id).entrenador === 'Laura';
    }));
    await page.selectOption('[data-filter="tareas-ent"]', 'Dani');
    const dani = await page.locator('.task').count();
    await page.selectOption('[data-filter="tareas-ent"]', '');
    assert(laura + dani === total && laura > 0 && dani > 0 && okLaura, `${laura}+${dani} vs ${total}`);
    return `Laura ${laura} + Dani ${dani} = ${total} tareas pendientes`;
  });

  await prueba('P54', 'Botones con nombre propio para lectores de pantalla', 'Cada casilla y cada botón de tarea dice qué tarea es (sin nombres repetidos)', async () => {
    await go('#/tareas');
    const nombres = await page.locator('.task button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    const unicos = new Set(nombres).size;
    assert(nombres.length > 10 && unicos === nombres.length && nombres.every((n) => /: ./.test(n)), `${unicos}/${nombres.length}`);
    return `${nombres.length} botones, ${unicos} nombres distintos (p. ej. «${nombres[0]}»)`;
  });

  await prueba('P55', 'Tabla de clientes en portátil y tableta', 'Sin scroll lateral escondido: siempre se ven «Total gastado» y «Próximo seguimiento»', async () => {
    const out = [];
    for (const w of [902, 1024, 1280, 1366]) {
      await page.setViewportSize({ width: w, height: 800 });
      await go('#/clientes');
      const r = await page.evaluate(() => {
        const tw = document.querySelector('#cli-results .table-wrap');
        const vis = [...tw.querySelectorAll('th')].filter((t) => t.offsetParent !== null).map((t) => t.textContent.trim());
        return { sobra: tw.scrollWidth - tw.clientWidth, vis };
      });
      assert(r.sobra <= 0 && r.vis.some((v) => v.startsWith('Total gastado')) && r.vis.some((v) => v.startsWith('Próximo')), `${w}: ${JSON.stringify(r)}`);
      out.push(`${w} px: ${r.vis.length} columnas`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    return out.join(' · ') + ' (0 px ocultos)';
  });

  await prueba('P56', 'Acciones recomendadas: lista corta', 'Muestra 5 por pestaña y «Ver N más» enseña el resto', async () => {
    await go('#/panel');
    const total = Number(await page.locator('#op-tab-renovar .n').textContent());
    const antes = await page.locator('#oportunidades .list-item').count();
    await page.click('[data-action="op-mas"]');
    const despues = await page.locator('#oportunidades .list-item').count();
    const foco = await page.evaluate(() => document.activeElement.textContent.trim());
    await page.click('#op-tab-recuperar');
    await page.click('#op-tab-renovar');
    const otraVez = await page.locator('#oportunidades .list-item').count();
    assert(antes === Math.min(5, total) && despues === total && otraVez === antes && foco.length > 0, `${antes} ${despues} ${total} ${otraVez}`);
    return `Renovar: ${antes} visibles de ${total}; «Ver más» → ${despues} y el foco va a la 6.ª fila («${foco}»)`;
  });

  await prueba('P29', 'Sin errores en consola', '0 errores durante toda la batería', async () => {
    assert(errores.length === 0, errores.join(' | '));
    return '0 errores';
  });

  fs.writeFileSync(OUT, JSON.stringify(resultados, null, 1));
  console.log(`\n${resultados.filter((r) => r.ok).length}/${resultados.length} superadas`);
  await browser.close();
})();
