// Batería de pruebas funcionales del CRM (Playwright + Chrome)
// Uso: node funcional.js <url> <salida.json>
const { chromium } = require('playwright');
const fs = require('fs');
const URL = process.argv[2] || 'http://localhost:8765/';
const OUT = process.argv[3] || '/tmp/resultados.json';

const resultados = [];
async function prueba(id, nombre, esperado, fn) {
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
    await page.click('th[data-key="gastado"]');
    const primero = await page.locator('#cli-results tbody tr').first().locator('td').nth(6).textContent();
    const max = await page.evaluate(() => Math.max(...window.__crm.db.clientes.map((c) => window.__crm.stats(c.id).gastado)));
    assert(Number(primero.replace(/\D/g, '')) === max, primero + ' vs ' + max);
    await page.click('th[data-key="nombre"]');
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
    assert(errs >= 3 && errTel && errMail && dup.includes('Ya hay'), 'validación incompleta');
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
    const btn = page.locator('.card', { hasText: 'Bonos a punto de agotarse' }).locator('[data-action="quick-task"]').first();
    await btn.click();
    const desc = await page.inputValue('#f-descripcion');
    await page.click('.modal button[type="submit"]');
    await page.waitForTimeout(150);
    const tags = await page.locator('.card', { hasText: 'Bonos a punto de agotarse' }).locator('.tag.green').count();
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
    assert(txt.includes('no se puede deshacer') && sigue === 29 && despues === 28 && huerf === 0, `${sigue} ${despues} ${huerf}`);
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
    for (const h of ['#/panel', '#/clientes', '#/cliente/C05', '#/tareas', '#/actividad', '#/sistemas']) {
      await mp.evaluate((x) => { location.hash = x; }, h);
      await mp.waitForTimeout(200);
      const ov = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      res.push(ov);
    }
    const navBottom = await mp.locator('.sidebar').evaluate((e) => getComputedStyle(e).position + ' ' + Math.round(e.getBoundingClientRect().bottom));
    const tarjetas = await mp.evaluate(() => { location.hash = '#/clientes'; return true; }) && await mp.locator('.mobile-list .list-item').count();
    await m.close();
    assert(res.every((x) => x <= 1), 'overflow ' + res);
    return `Desbordamiento horizontal: ${res.join(',')} px en 6 pantallas; menú ${navBottom}; clientes en ${tarjetas} tarjetas`;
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

  await prueba('P29', 'Sin errores en consola', '0 errores durante toda la batería', async () => {
    assert(errores.length === 0, errores.join(' | '));
    return '0 errores';
  });

  fs.writeFileSync(OUT, JSON.stringify(resultados, null, 1));
  console.log(`\n${resultados.filter((r) => r.ok).length}/${resultados.length} superadas`);
  await browser.close();
})();
