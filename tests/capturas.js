// Capturas reales del CRM para el PowerPoint y la documentación.
// Uso: node tests/capturas.js [url] [carpeta]   (por defecto http://localhost:8765/ y /tmp/capturas)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const URL = process.argv[2] || 'http://localhost:8765/';
  const out = process.argv[3] || '/tmp/capturas';
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'es-ES', timezoneId: 'Europe/Madrid' });
  const p = await ctx.newPage();
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('impulso-atajos', 'off'); });
  await p.reload({ waitUntil: 'networkidle' });
  const go = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(350); };

  await go('#/panel');
  await p.screenshot({ path: `${out}/panel.png` });
  await p.screenshot({ path: `${out}/panel_crop.png`, clip: { x: 258, y: 78, width: 1164, height: 702 } }); // para el PowerPoint
  await go('#/leads');
  await p.screenshot({ path: `${out}/leads.png` });
  await p.screenshot({ path: `${out}/leads_crop.png`, clip: { x: 258, y: 84, width: 1164, height: 540 } });
  await go('#/clientes');
  await p.screenshot({ path: `${out}/clientes.png` });
  await go('#/cliente/C01');
  await p.screenshot({ path: `${out}/ficha.png` });
  await p.locator('section.card').first().screenshot({ path: `${out}/ficha360_crop.png` }); // cabecera de la ficha, para el PowerPoint
  await go('#/cliente/C21');
  await p.screenshot({ path: `${out}/ficha_lead.png` });
  await go('#/tareas');
  await p.screenshot({ path: `${out}/tareas.png` });
  await go('#/actividad');
  await p.screenshot({ path: `${out}/actividad.png` });
  await go('#/sistemas');
  await p.locator('svg.sysmap').screenshot({ path: `${out}/mapa_sistemas.png` });
  await p.screenshot({ path: `${out}/sistemas.png`, fullPage: true });
  const svg = await p.locator('svg.sysmap').evaluate((e) => e.outerHTML);
  require('fs').writeFileSync(`${out}/mapa_sistemas.svg`, svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));

  // Venta a un lead (ventana del formulario)
  await go('#/cliente/C21');
  await p.click('.profile-head [data-action="new-activity"]');
  await p.selectOption('#f-tipo', 'venta');
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/modal_venta.png` });
  await p.keyboard.press('Escape');

  // Importación del CSV del formulario web (vista previa)
  await go('#/leads');
  await p.click('[data-action="leads-import"]');
  await p.setInputFiles('#f-csv', path.join(__dirname, '..', 'ejemplos', 'leads_formulario_web.csv'));
  await p.waitForSelector('.import-sum');
  await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/modal_importar.png` });
  await p.keyboard.press('Escape');

  // Tablet
  const t = await b.newContext({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 2, locale: 'es-ES', timezoneId: 'Europe/Madrid' });
  const tp = await t.newPage();
  await tp.goto(URL + '#/panel', { waitUntil: 'networkidle' });
  await tp.waitForTimeout(350);
  await tp.screenshot({ path: `${out}/tablet_panel.png` });

  // Móvil
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid' });
  const mp = await m.newPage();
  const mgo = async (h) => { await mp.evaluate((x) => { location.hash = x; }, h); await mp.waitForTimeout(350); };
  await mp.goto(URL + '#/panel', { waitUntil: 'networkidle' });
  await mp.waitForTimeout(350);
  await mp.screenshot({ path: `${out}/movil_panel.png` });
  await mgo('#/leads');
  await mp.screenshot({ path: `${out}/movil_leads.png` });
  await mgo('#/cliente/C05');
  await mp.screenshot({ path: `${out}/movil_ficha.png` });
  await b.close();
  console.log('ok');
})();
