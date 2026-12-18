// Reproduce, clic a clic, la demo del vídeo (docs/05_Guion_video_y_defensa.md)
// para asegurar que cada paso hace lo que dice el guion y anotar las cifras reales.
// Uso: node tests/demo_guion.js <url>
const { chromium } = require('playwright');
(async () => {
  const URL = process.argv[2] || 'http://localhost:8765/';
  const b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid' })).newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  const log = (n, t) => console.log(`Paso ${n}: ${t}`);
  const txt = async (sel) => (await p.locator(sel).first().textContent()).replace(/\s+/g, ' ').trim();
  const kpis = async () => (await p.locator('.kpi-value').allTextContents()).map((t) => t.trim()).join(' | ');
  await p.goto(URL, { waitUntil: 'networkidle' });

  // Preparación: «Datos y copias» → «Restaurar datos de demostración»
  await p.click('.data-menu summary');
  await p.click('[data-action="reset-demo"]');
  await p.click('.modal [data-ok]');
  await p.waitForTimeout(250);
  log(0, `Demo restaurada: ${await p.evaluate(() => window.__crm.db.clientes.length)} fichas`);

  // 1. Panel e indicadores
  const k0 = await kpis();
  log(1, `Panel: ${k0}. Debajo de cada cifra, la línea «Cálculo:»`);

  // 2. Acciones recomendadas: renovar bono → crear tarea
  const pestañas = (await p.locator('#oportunidades [role="tab"]').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim());
  const primera = await txt('#oportunidades [role="tabpanel"] .list-item');
  await p.locator('#oportunidades [data-action="quick-task"]').first().click();
  const desc = await p.inputValue('#f-descripcion');
  await p.click('.modal button[type="submit"]');
  await p.waitForTimeout(250);
  log(2, `Pestañas ${pestañas.join(' / ')}. Primera fila: «${primera.slice(0, 140)}». Tarea creada: «${desc}»`);

  // 3. Buscar a Marta y ver su ficha
  await p.fill('#global-search', 'marta');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(250);
  const cifras = (await p.locator('.stat .val').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim());
  const resumen360 = (await p.locator('.ficha-360 .resumen p').textContent()).trim();
  const prox = (await p.locator('#proxima-accion .proxima-txt').textContent()).trim();
  const porque = (await p.locator('#proxima-accion .proxima-why').textContent()).trim();
  log(3, `«marta» + Enter → ${await txt('.profile-head h1')}. Resumen: «${resumen360}» Próxima acción: «${prox}» (${porque}). Cifras: ${cifras.join(' | ')}`);

  // 4. Embudo de leads y venta a Rocío desde su tarjeta
  await p.click('#nav a[href="#/leads"]');
  await p.waitForTimeout(250);
  const etapas = async () => (await p.locator('.kcol .kcount').allTextContents()).map((t) => t.trim()).join('/');
  const conv0 = (await p.locator('.stats-strip > *').nth(1).innerText()).replace(/\s+/g, ' ');
  const e0 = await etapas();
  await p.locator('.kcard', { hasText: 'Rocío Benítez' }).locator('[data-tipo="venta"]').click();
  const prod = (await p.locator('#f-producto option:checked').textContent()).trim();
  const imp = await p.inputValue('#f-importe');
  await p.click('.modal button[type="submit"]');
  await p.waitForTimeout(250);
  const aviso = (await p.locator('.toast').last().textContent()).trim();
  const e1 = await etapas();
  const enGanados = await p.locator('.kcol-ganado .kcard', { hasText: 'Rocío Benítez' }).count();
  log(4, `Embudo ${e0} («${conv0}»). Venta a Rocío: ${prod}, ${imp} €. Aviso: «${aviso}». Embudo después ${e1}; Rocío en Ganados: ${enGanados === 1 ? 'sí' : 'NO'}; ${(await p.locator('.stats-strip > *').nth(1).innerText()).replace(/\s+/g, ' ')}`);

  // 5. Panel: los indicadores se han actualizado solos
  await p.click('#nav a[href="#/panel"]');
  await p.waitForTimeout(250);
  log(5, `Panel después: ${await kpis()} (antes ${k0})`);

  // 6. Tareas: completar la llamada pendiente de Rocío
  await p.click('#nav a[href="#/tareas"]');
  await p.waitForTimeout(200);
  await p.locator('.task', { hasText: 'Llamar para cerrar bono tras la sesión de prueba' }).locator('[data-action="toggle-task"]').click();
  await p.waitForTimeout(250);
  log(6, `Tarea de Rocío completada; aviso: «${(await p.locator('.toast').last().textContent()).trim()}»`);

  // 7. Mapa de sistemas
  await p.click('#nav a[href="#/sistemas"]');
  await p.waitForTimeout(250);
  const leyenda = (await p.locator('.legend-row').first().textContent()).replace(/\s+/g, ' ').trim();
  log(7, `Sistemas: ${await p.locator('svg.sysmap').count()} mapa; leyenda «${leyenda}»; ${await p.locator('.sys-table tbody tr').count()} filas en la tabla`);

  // 8 (opcional). Importar leads del formulario web
  await p.click('#nav a[href="#/leads"]');
  await p.click('[data-action="leads-import"]');
  await p.setInputFiles('#f-csv', require('path').join(__dirname, '..', 'ejemplos', 'leads_formulario_web.csv'));
  await p.waitForSelector('.import-sum');
  const resumen = await txt('.import-sum');
  await p.click('#btn-importar');
  await p.waitForTimeout(250);
  log(8, `Importar CSV: «${resumen}» → ${await p.locator('.kcol-nuevo .kcard').count()} tarjetas en «Nuevo»`);

  // 9 (opcional). Recargar
  await p.reload({ waitUntil: 'networkidle' });
  await p.evaluate(() => { location.hash = '#/panel'; });
  await p.waitForTimeout(250);
  log(9, `Tras recargar, panel: ${await kpis()}`);
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'Sin errores');
  await b.close();
})();
