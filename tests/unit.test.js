// Pruebas unitarias de la lógica del CRM (js/core.js y js/data.js)
// Sin dependencias: usan el ejecutor de pruebas que trae Node (node:test).
// Uso: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const D = require('../js/data.js');
const C = require('../js/core.js');

const fecha = (y, m, d) => new Date(y, m - 1, d);
function demo(dia) {
  const g = D.generarDatos(dia);
  const db = { version: C.CONFIG.VERSION, anchor: C.toISO(dia), dirty: false, clientes: g.clientes, actividades: g.actividades, tareas: g.tareas };
  return { db, idx: C.construirIndice(db), hoy: C.toISO(dia) };
}
// 400 días seguidos: cubre todos los días del mes, meses de 28-31 días y cambio de año
const DIAS = Array.from({ length: 400 }, (_, k) => fecha(2026, 1, 1 + k));

/* ------------------------------------------------------------------
   1. Datos de demostración: coherentes en cualquier fecha
   ------------------------------------------------------------------ */
test('Datos: al menos 20 clientes ficticios, con ids, teléfonos y emails únicos', () => {
  const { db } = demo(fecha(2026, 12, 18));
  assert.ok(db.clientes.filter((c) => c.estado === 'cliente').length >= 20);
  const unico = (arr) => new Set(arr).size === arr.length;
  assert.ok(unico(db.clientes.map((c) => c.id)));
  assert.ok(unico(db.clientes.map((c) => C.digitos(c.telefono))));
  assert.ok(unico(db.clientes.map((c) => c.email)));
  assert.ok(unico(db.actividades.map((a) => a.id)));
  assert.ok(unico(db.tareas.map((t) => t.id)));
  db.clientes.forEach((c) => {
    assert.match(c.email, /@example\.com$/, 'los emails usan el dominio reservado example.com');
    assert.match(C.digitos(c.telefono), /^[6789]\d{8}$/);
  });
});

test('Datos: ningún registro anterior al alta ni posterior a hoy (400 fechas)', () => {
  DIAS.forEach((dia) => {
    const { db, hoy } = demo(dia);
    const alta = new Map(db.clientes.map((c) => [c.id, c.alta]));
    db.actividades.forEach((a) => {
      assert.ok(a.fecha >= alta.get(a.clienteId), `${hoy}: ${a.id} anterior al alta`);
      assert.ok(a.fecha <= hoy, `${hoy}: ${a.id} en el futuro`);
    });
    db.tareas.forEach((t) => {
      assert.ok(t.creada >= alta.get(t.clienteId), `${hoy}: ${t.id} creada antes del alta`);
      if (t.estado === 'hecha') assert.ok(t.completada <= hoy);
    });
  });
});

test('Datos: el saldo de bono nunca es negativo y cada venta cuadra con su producto', () => {
  const { db } = demo(fecha(2026, 12, 18));
  db.clientes.forEach((c) => {
    const acts = db.actividades.filter((a) => a.clienteId === c.id).sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
    let saldo = 0;
    acts.forEach((a) => {
      if (a.tipo === 'venta') {
        const p = D.PRODUCTOS[a.producto];
        assert.equal(a.importe, p.precio);
        assert.equal(a.sesiones, p.sesiones);
        saldo += a.sesiones;
      }
      if (a.tipo === 'sesion') saldo -= 1;
      assert.ok(saldo >= 0, `${c.id} saldo negativo el ${a.fecha}`);
    });
  });
});

test('Datos: el historial de cada cliente empieza en su alta (máximo 10 días de diferencia)', () => {
  const { db, idx } = demo(fecha(2026, 12, 18));
  db.clientes.forEach((c) => {
    const s = idx.get(c.id);
    if (s.primeraActividad) assert.ok(C.diasEntre(c.alta, s.primeraActividad) <= 10, `${c.id}: ${c.alta} → ${s.primeraActividad}`);
  });
});

test('Datos: la carga segura conserva íntegros los datos de demostración', () => {
  const { db } = demo(fecha(2026, 12, 18));
  const r = C.sanitizar(JSON.parse(JSON.stringify(db)));
  assert.equal(r.ok, true);
  assert.equal(r.descartados, 0);
  assert.deepEqual(r.db.clientes, db.clientes);
  assert.equal(r.db.actividades.length, db.actividades.length);
  assert.equal(r.db.tareas.length, db.tareas.length);
});

/* ------------------------------------------------------------------
   2. Indicadores recalculados de forma independiente
      (otro algoritmo, escrito aparte, debe dar exactamente lo mismo)
   ------------------------------------------------------------------ */
function kpisIndependientes(db, hoyDate) {
  const utc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const hoyUTC = Date.UTC(hoyDate.getFullYear(), hoyDate.getMonth(), hoyDate.getDate());
  let activos = 0;
  let clientes = 0;
  for (const c of db.clientes) {
    if (c.estado !== 'cliente') continue;
    clientes += 1;
    let ultima = null;
    for (const a of db.actividades) if (a.clienteId === c.id && a.tipo === 'sesion' && (ultima === null || utc(a.fecha) > ultima)) ultima = utc(a.fecha);
    const ref = ultima === null ? utc(c.alta) : ultima;
    if ((hoyUTC - ref) / 86400000 <= 30) activos += 1;
  }
  const y = hoyDate.getFullYear();
  const m = hoyDate.getMonth() + 1;
  const d = hoyDate.getDate();
  const [py, pm] = m === 1 ? [y - 1, 12] : [y, m - 1];
  let ingMes = 0;
  let ingPrev = 0;
  for (const a of db.actividades) {
    if (a.tipo !== 'venta') continue;
    const [ay, am, ad] = a.fecha.split('-').map(Number);
    if (ay === y && am === m && ad <= d) ingMes += a.importe;
    if (ay === py && am === pm && ad <= d) ingPrev += a.importe;
  }
  return { activos, clientes, ingMes, ingPrev };
}

test('KPI: activos, no vuelven e ingresos coinciden con un cálculo independiente en 400 fechas', () => {
  DIAS.forEach((dia) => {
    const { db, idx, hoy } = demo(dia);
    const k = C.calcularKPIs(db, idx, hoy);
    const ref = kpisIndependientes(db, dia);
    assert.equal(k.activos, ref.activos, `${hoy} activos`);
    assert.equal(k.totalClientes, ref.clientes, `${hoy} clientes`);
    assert.equal(k.activos + k.noVuelven, k.totalClientes, `${hoy} activos + no vuelven`);
    assert.equal(k.ingMes, ref.ingMes, `${hoy} ingresos del mes`);
    assert.equal(k.ingPrevMismo, ref.ingPrev, `${hoy} mismo periodo del mes anterior`);
  });
});

test('KPI: el gráfico de 6 meses suma exactamente las ventas de esos meses', () => {
  DIAS.filter((_, i) => i % 7 === 0).forEach((dia) => {
    const { db, hoy } = demo(dia);
    const serie = C.serieIngresos(db, hoy, 6);
    assert.equal(serie.length, 6);
    assert.equal(serie[5].actual, true);
    const claves = new Set(serie.map((s) => s.clave));
    const total = db.actividades.filter((a) => a.tipo === 'venta' && claves.has(a.fecha.slice(0, 7))).reduce((t, a) => t + a.importe, 0);
    assert.equal(serie.reduce((t, s) => t + s.total, 0), total);
    assert.equal(serie[5].total, C.calcularKPIs(db, C.construirIndice(db), hoy).ingMes);
  });
});

test('KPI: el día 18 de diciembre de 2026 da 16 activos, 2.610 € y 4 que no vuelven', () => {
  const { db, idx, hoy } = demo(fecha(2026, 12, 18));
  const k = C.calcularKPIs(db, idx, hoy);
  assert.deepEqual([k.activos, k.ingMes, k.noVuelven, k.totalClientes], [16, 2610, 4, 20]);
});

test('Segmento: 30 días sin venir sigue activo; 31 ya "no vuelve"', () => {
  const hoy = '2026-12-18';
  const c = { id: 'X', estado: 'cliente', alta: '2026-01-01' };
  assert.equal(C.segmento(c, { ultimaSesion: C.sumarDias(hoy, -30) }, hoy), 'activo');
  assert.equal(C.segmento(c, { ultimaSesion: C.sumarDias(hoy, -31) }, hoy), 'novuelve');
  assert.equal(C.segmento({ ...c, alta: C.sumarDias(hoy, -5) }, { ultimaSesion: null }, hoy), 'activo', 'cliente nuevo sin sesiones: cuenta desde el alta');
  assert.equal(C.segmento({ ...c, estado: 'lead' }, { ultimaSesion: null }, hoy), 'lead');
  assert.equal(C.segmento({ ...c, estado: 'baja' }, { ultimaSesion: hoy }, hoy), 'baja');
});

/* ------------------------------------------------------------------
   3. Embudo de leads y acciones recomendadas
   ------------------------------------------------------------------ */
test('Embudo: etapas y conversión a 90 días con los datos de demostración', () => {
  const { db, idx, hoy } = demo(fecha(2026, 12, 18));
  const e = C.embudo(db, idx, hoy);
  const ids = (k) => e.etapas[k].map((c) => c.id).sort().join(',');
  assert.equal(ids('nuevo'), 'C22,C24');
  assert.equal(ids('contacto'), 'C25');
  assert.equal(ids('prueba'), 'C21,C23');
  assert.equal(ids('ganado'), 'C06,C07,C08,C10,C11,C13,C16');
  assert.equal(ids('descartado'), 'C28');
  assert.equal(e.cohorte, 13);
  assert.equal(e.conversion, 7 / 13);
  assert.equal(e.abiertos, 5);
});

test('Embudo: un lead que compra pasa a "ganados" y sube la conversión', () => {
  const { db, hoy } = demo(fecha(2026, 12, 18));
  db.clientes.find((c) => c.id === 'C21').estado = 'cliente';
  db.actividades.push({ id: 'AX1', clienteId: 'C21', fecha: hoy, tipo: 'venta', producto: 'b10', importe: 390, sesiones: 10, pago: 'Tarjeta', descripcion: '' });
  const e = C.embudo(db, C.construirIndice(db), hoy);
  assert.equal(e.ganados, 8);
  assert.equal(e.etapas.prueba.length, 1);
  assert.equal(e.conversion, 8 / 13);
});

test('Acciones recomendadas: cumplen sus reglas y vienen ordenadas', () => {
  DIAS.filter((_, i) => i % 11 === 0).forEach((dia) => {
    const { db, idx, hoy } = demo(dia);
    const o = C.oportunidades(db, idx, hoy);
    o.renovar.forEach((r) => {
      assert.equal(C.segmento(r.c, idx.get(r.c.id), hoy), 'activo');
      assert.ok(r.saldo <= C.CONFIG.UMBRAL_BONO);
    });
    for (let i = 1; i < o.renovar.length; i++) assert.ok((o.renovar[i - 1].dias ?? 9999) <= (o.renovar[i].dias ?? 9999));
    o.recuperar.forEach((r) => assert.equal(C.segmento(r.c, idx.get(r.c.id), hoy), 'novuelve'));
    for (let i = 1; i < o.recuperar.length; i++) assert.ok(o.recuperar[i - 1].gastado >= o.recuperar[i].gastado);
    o.leads.forEach((l) => assert.ok(l.c.estado === 'lead' && (l.prueba || l.diasSinContacto >= C.CONFIG.DIAS_LEAD_FRIO)));
    const k = C.calcularKPIs(db, idx, hoy);
    assert.equal(o.recuperar.length, k.noVuelven, 'todos los que no vuelven aparecen para recuperar');
  });
});

test('Ritmo semanal: sesiones de las últimas 4 semanas / 4', () => {
  const hoy = '2026-12-18';
  const acts = [0, 3, 7, 10, 14, 27, 28, 40].map((d, i) => ({ id: 'a' + i, tipo: 'sesion', fecha: C.sumarDias(hoy, -d) }));
  assert.equal(C.ritmoSemanal({ acts }, hoy), 6 / 4); // el día 28 ya queda fuera
});

/* ------------------------------------------------------------------
   4. Validaciones (casos extremos)
   ------------------------------------------------------------------ */
test('Validación de cliente', () => {
  const { db, idx, hoy } = demo(fecha(2026, 12, 18));
  const base = { nombre: 'Ana', apellidos: 'Prueba', telefono: '600 111 222', email: 'ana@example.com', alta: hoy, estado: 'lead' };
  assert.deepEqual(C.validarCliente(base, db, null, hoy, null), {});
  const e1 = C.validarCliente({ ...base, nombre: '', apellidos: '', telefono: '', alta: '' }, db, null, hoy, null);
  assert.deepEqual(Object.keys(e1).sort(), ['alta', 'apellidos', 'nombre', 'telefono']);
  assert.ok(C.validarCliente({ ...base, telefono: '12345' }, db, null, hoy, null).telefono);
  assert.match(C.validarCliente({ ...base, telefono: '611204318' }, db, null, hoy, null).telefono, /ya es de Marta/);
  assert.match(C.validarCliente({ ...base, email: 'marta.sanchez@example.com' }, db, null, hoy, null).email, /ya es de Marta/);
  assert.ok(C.validarCliente({ ...base, email: 'sin-arroba' }, db, null, hoy, null).email);
  assert.match(C.validarCliente({ ...base, alta: '2027-01-01' }, db, null, hoy, null).alta, /futura/);
  const marta = db.clientes.find((c) => c.id === 'C01');
  assert.deepEqual(C.validarCliente({ ...marta }, db, 'C01', hoy, idx.get('C01')), {}, 'editar sin cambios es válido');
  assert.match(C.validarCliente({ ...marta, alta: hoy }, db, 'C01', hoy, idx.get('C01')).alta, /primer registro/);
  assert.match(C.validarCliente({ ...marta, estado: 'lead' }, db, 'C01', hoy, idx.get('C01')).estado, /compras/);
});

test('Validación de actividad: fechas, importes y descripción', () => {
  const hoy = '2026-12-18';
  const cli = { id: 'C01', alta: '2026-06-01' };
  const v = (a) => C.validarActividad({ tipo: 'venta', fecha: hoy, importe: 390, descripcion: '', ...a }, cli, hoy);
  assert.deepEqual(v({}), {});
  assert.deepEqual(v({ importe: 0 }), {}, 'importe 0 permitido (invitación)');
  assert.ok(v({ importe: -5 }).importe);
  assert.ok(v({ importe: NaN }).importe);
  assert.match(v({ importe: 3001 }).importe, /máximo/);
  assert.deepEqual(v({ importe: 3000 }), {});
  assert.match(v({ fecha: '2026-12-19' }).fecha, /futuras/);
  assert.match(v({ fecha: '2026-05-31' }).fecha, /alta/);
  assert.ok(C.validarActividad({ tipo: 'venta', fecha: hoy, importe: 10 }, null, hoy).cliente);
  assert.ok(C.validarActividad({ tipo: 'llamada', fecha: hoy, descripcion: '  ' }, cli, hoy).descripcion);
  assert.deepEqual(C.validarActividad({ tipo: 'sesion', fecha: hoy, descripcion: '' }, cli, hoy), {});
});

test('Validación de tarea: no se crean con fecha pasada, pero se puede editar una ya vencida', () => {
  const hoy = '2026-12-18';
  const t = { clienteId: 'C01', descripcion: 'Llamar', vence: '2026-12-17' };
  assert.ok(C.validarTarea(t, hoy, null).vence);
  assert.deepEqual(C.validarTarea(t, hoy, '2026-12-17'), {});
  assert.deepEqual(C.validarTarea({ ...t, vence: hoy }, hoy, null), {});
  assert.ok(C.validarTarea({ ...t, descripcion: ' ' }, hoy, null).descripcion);
});

/* ------------------------------------------------------------------
   5. Carga segura de datos dañados o manipulados
   ------------------------------------------------------------------ */
test('Carga segura: estructuras inválidas se rechazan', () => {
  [null, 'texto', 42, {}, { clientes: [] }, { clientes: {}, actividades: [], tareas: [] }].forEach((x) => assert.equal(C.sanitizar(x).ok, false));
});

test('Carga segura: registros dañados o maliciosos se descartan sin romper nada', () => {
  const raw = {
    version: 2, anchor: '2026-12-18', dirty: true,
    clientes: [
      { id: 'C01', nombre: 'Ana', apellidos: 'Bien', telefono: '600000000', email: '', alta: '2026-01-01', estado: 'cliente', consentimiento: 'sí' },
      { id: '"><img src=x onerror=alert(1)>', nombre: 'Malo', apellidos: 'X', alta: '2026-01-01', estado: 'cliente' },
      { id: 'C02', nombre: 'Fecha', apellidos: 'Rota', alta: '2026-02-31', estado: 'cliente' },
      { id: 'C03', nombre: 'Estado', apellidos: 'Raro', alta: '2026-01-01', estado: 'vip' },
      { id: 'C01', nombre: 'Duplicado', apellidos: 'X', alta: '2026-01-01', estado: 'cliente' },
      null,
    ],
    actividades: [
      { id: 'A1', clienteId: 'C01', fecha: '2026-03-01', tipo: 'venta', producto: 'b10', importe: 390, sesiones: 10 },
      { id: 'A2', clienteId: 'C01', fecha: '2026-03-01', tipo: 'venta', producto: 'b10', importe: -390, sesiones: 10 },
      { id: 'A3', clienteId: 'C01', fecha: '2026-03-01', tipo: 'venta', producto: 'inventado', importe: 10, sesiones: 1 },
      { id: 'A4', clienteId: 'C99', fecha: '2026-03-01', tipo: 'sesion' },
      { id: 'A5', clienteId: 'C01', fecha: '2026-03-02', tipo: '<script>' },
      { id: 'A6', clienteId: 'C01', fecha: '2026-03-02', tipo: 'sesion', descripcion: 'x'.repeat(5000) },
    ],
    tareas: [
      { id: 'T1', clienteId: 'C01', tipo: 'Llamada', descripcion: 'Ok', vence: '2026-12-20', prioridad: 'alta', estado: 'pendiente' },
      { id: 'T2', clienteId: 'C01', tipo: 'Llamada', descripcion: 'Mal', vence: '2026-12-20', prioridad: 'urgentísima', estado: 'pendiente' },
    ],
  };
  const r = C.sanitizar(raw);
  assert.equal(r.ok, true);
  assert.deepEqual(r.db.clientes.map((c) => c.id), ['C01']);
  assert.equal(r.db.clientes[0].consentimiento, false, 'solo true cuenta como consentimiento');
  assert.deepEqual(r.db.actividades.map((a) => a.id), ['A1', 'A6']);
  assert.equal(r.db.actividades[1].descripcion.length, 300, 'textos recortados a su máximo');
  assert.deepEqual(r.db.tareas.map((t) => t.id), ['T1']);
  assert.equal(r.descartados, 5 + 4 + 1);
});

/* ------------------------------------------------------------------
   6. CSV, importación de leads y calendario
   ------------------------------------------------------------------ */
test('CSV: se neutralizan fórmulas y se escapan comillas y separadores', () => {
  assert.equal(C.celdaCSV('=HYPERLINK("http://x")'), `"'=HYPERLINK(""http://x"")"`);
  assert.equal(C.celdaCSV('+34 600'), "'+34 600");
  assert.equal(C.celdaCSV('-5'), "'-5");
  assert.equal(C.celdaCSV('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(C.celdaCSV('\tx'), "'\tx");
  assert.equal(C.celdaCSV('a;b'), '"a;b"');
  assert.equal(C.celdaCSV('línea1\nlínea2'), '"línea1\nlínea2"');
  assert.equal(C.celdaCSV(null), '');
  assert.equal(C.celdaCSV(390), '390');
});

test('CSV: lo que se exporta se vuelve a leer igual (ida y vuelta)', () => {
  const filas = [['Ana; "la jefa"', 'multi\nlínea', '390'], ['Óscar', '', '0']];
  const leido = C.parsearCSV(C.generarCSV(['Nombre', 'Notas', 'Importe'], filas));
  assert.deepEqual(leido, [['Nombre', 'Notas', 'Importe'], ...filas]);
  assert.deepEqual(C.parsearCSV('a,b\n1,"2,5"\n\n'), [['a', 'b'], ['1', '2,5']], 'detecta coma como separador y salta líneas vacías');
});

test('Importar leads: el archivo de ejemplo crea 3 leads, detecta 1 duplicado y 1 fila inválida', () => {
  const { db, hoy } = demo(fecha(2026, 12, 18));
  const texto = fs.readFileSync(path.join(__dirname, '..', 'ejemplos', 'leads_formulario_web.csv'), 'utf8');
  const r = C.prepararImportacion(texto, db, hoy);
  assert.equal(r.total, 5);
  assert.deepEqual(r.nuevos.map((n) => n.cliente.nombre), ['Clara', 'Diego', 'Marcos']);
  assert.equal(r.nuevos[0].cliente.telefono, '617 482 903', 'quita el +34 y formatea');
  assert.equal(r.nuevos[0].cliente.objetivo, 'Pérdida de peso');
  assert.equal(r.nuevos[0].cliente.consentimiento, true);
  assert.equal(r.nuevos[1].cliente.consentimiento, false);
  assert.ok(r.nuevos.every((n) => n.cliente.estado === 'lead' && n.cliente.origen === 'Formulario web'));
  assert.deepEqual(r.omitidas.map((o) => o.fila), [4, 5]);
  assert.match(r.omitidas[0].motivo, /Ya existe: Lucía Herrero/);
});

test('Importar leads: archivos vacíos, sin columnas o con duplicados dentro del propio archivo', () => {
  const { db, hoy } = demo(fecha(2026, 12, 18));
  assert.ok(C.prepararImportacion('', db, hoy).error);
  assert.ok(C.prepararImportacion('Nombre;Teléfono', db, hoy).error);
  assert.ok(C.prepararImportacion('Ciudad;Edad\nMadrid;30', db, hoy).error);
  const r = C.prepararImportacion('Nombre;Teléfono;Fecha\nLuis Uno;600 123 456;01/01/2030\nLuis Dos;600123456;\nSin Tel;;', db, hoy);
  assert.equal(r.nuevos.length, 1);
  assert.equal(r.nuevos[0].cliente.alta, hoy, 'fecha futura → hoy');
  assert.match(r.omitidas[0].motivo, /Ya existe/);
  assert.match(r.omitidas[1].motivo, /teléfono/);
});

test('Calendario .ics: formato válido, caracteres escapados y líneas de 75 bytes como máximo', () => {
  const { db } = demo(fecha(2026, 12, 18));
  const t = { id: 'T9', clienteId: 'C05', tipo: 'Llamada', descripcion: 'Confirmar horario; traer informe, revisar equilibrio y movilidad de cadera con calma', vence: '2026-12-31', prioridad: 'alta' };
  const ics = C.generarICS([t], db, '20261218T080000Z');
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
  assert.match(ics, /DTSTART;VALUE=DATE:20261231/);
  assert.match(ics, /DTEND;VALUE=DATE:20270101/, 'el día siguiente cruza de año');
  assert.match(ics, /SUMMARY:Llamada: Carmen Navarro Soler/);
  assert.match(ics, /Confirmar horario\\; traer informe\\,/);
  ics.split('\r\n').forEach((l) => assert.ok(Buffer.byteLength(l, 'utf8') <= 75, l));
});

test('Fechas: lectura de formatos habituales y fechas imposibles', () => {
  assert.equal(C.leerFecha('2026-12-18'), '2026-12-18');
  assert.equal(C.leerFecha('18/12/2026'), '2026-12-18');
  assert.equal(C.leerFecha('8/1/26'), '2026-01-08');
  assert.equal(C.leerFecha('31/02/2026'), null);
  assert.equal(C.leerFecha('mañana'), null);
  assert.equal(C.esFechaISO('2026-02-29'), false);
  assert.equal(C.esFechaISO('2028-02-29'), true);
  assert.equal(C.diasEntre('2026-03-28', '2026-03-30'), 2, 'cambio de hora de marzo');
  assert.equal(C.sumarDias('2026-12-31', 1), '2027-01-01');
});

test('Escapado HTML: el texto del usuario nunca se interpreta como código', () => {
  assert.equal(C.esc('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  assert.equal(C.esc("O'Brien & Cía"), 'O&#39;Brien &amp; Cía');
  assert.equal(C.esc(undefined), '');
});

/* ------------------------------------------------------------------
   Versión 2.1: ficha 360 (resumen y próxima acción) y duplicados
   ------------------------------------------------------------------ */
test('Ficha 360: resumen y próxima acción salen en todas las fichas, sin huecos (400 fechas)', () => {
  DIAS.forEach((dia) => {
    const { db, idx, hoy } = demo(dia);
    db.clientes.forEach((c) => {
      const s = idx.get(c.id);
      const r = C.resumenCliente(c, s, hoy);
      const p = C.proximaAccion(c, s, hoy);
      assert.ok(r.length > 30 && r.endsWith('.'), r);
      assert.doesNotMatch(r + p.texto + p.motivo, /undefined|NaN|null|—/, `${c.id} ${hoy}: ${r} | ${p.texto} | ${p.motivo}`);
      assert.ok(p.texto);
    });
  });
  // Fichas recién creadas, sin ningún registro: lead, cliente y baja
  const { db, hoy } = demo(fecha(2026, 12, 18));
  ['lead', 'cliente', 'baja'].forEach((estado) => {
    const c = { id: 'N1', nombre: 'Nueva', apellidos: 'Ficha', telefono: '699 111 222', email: '', estado, entrenador: 'Laura', origen: 'Instagram', objetivo: 'Ganar fuerza', alta: hoy, consentimiento: false, notas: '' };
    const db2 = { ...db, clientes: db.clientes.concat(c) };
    const s = C.construirIndice(db2).get('N1');
    const txt = C.resumenCliente(c, s, hoy) + ' ' + C.proximaAccion(c, s, hoy).texto + ' ' + C.proximaAccion(c, s, hoy).motivo;
    assert.doesNotMatch(txt, /undefined|NaN|null|—|0 sesiones y 0 €/, txt);
  });
});

test('Ficha 360: la próxima acción es la tarea que vence antes y, si no hay, la misma regla que «Acciones recomendadas»', () => {
  DIAS.filter((_, k) => k % 7 === 0).forEach((dia) => {
    const { db, idx, hoy } = demo(dia);
    db.clientes.forEach((c) => {
      const s = idx.get(c.id);
      const p = C.proximaAccion(c, s, hoy);
      const pend = db.tareas.filter((t) => t.clienteId === c.id && t.estado === 'pendiente');
      if (pend.length) {
        const primera = pend.map((t) => t.vence).sort()[0];
        assert.equal(p.origen, 'tarea');
        assert.equal(p.tarea.vence, primera);
        assert.equal(p.pendientes, pend.length);
      } else {
        assert.equal(p.origen, 'regla');
      }
    });
    const op = C.oportunidades(db, idx, hoy);
    op.renovar.forEach((o) => assert.equal(C.proximaAccion(o.c, idx.get(o.c.id), hoy).id, 'renovar'));
    op.recuperar.forEach((o) => assert.equal(C.proximaAccion(o.c, idx.get(o.c.id), hoy).id, 'recuperar'));
    op.leads.forEach((o) => assert.equal(C.proximaAccion(o.c, idx.get(o.c.id), hoy).id, o.prueba ? 'cerrar' : 'retomar'));
  });
});

test('Ficha 360: el saldo se explica con el último bono comprado, no con el total histórico', () => {
  const { db, idx } = demo(fecha(2026, 12, 18));
  db.clientes.filter((c) => c.estado === 'cliente').forEach((c) => {
    const s = idx.get(c.id);
    const ub = C.ultimoBono(s);
    const compras = s.acts.filter((a) => a.tipo === 'venta' && a.sesiones > 0);
    assert.ok(ub, c.id);
    assert.ok(compras.every((a) => a.fecha <= ub.fecha));
    assert.ok(ub.sesiones <= s.comprado);
  });
});

test('Duplicados: teléfono con otro formato, email en mayúsculas y mismo nombre y primer apellido', () => {
  const { db } = demo(fecha(2026, 12, 18));
  const a = db.clientes[0];
  const tel = C.digitos(a.telefono);
  const d1 = C.buscarDuplicados({ nombre: 'Otra', apellidos: 'Persona', telefono: `+34 ${tel.slice(0, 3)}-${tel.slice(3)}`.replace('+34 ', ''), email: a.email.toUpperCase() }, db, null);
  assert.equal(d1.telefono.id, a.id);
  assert.equal(d1.email.id, a.id);
  assert.equal(d1.nombre.length, 0);
  const d2 = C.buscarDuplicados({ nombre: a.nombre.toUpperCase(), apellidos: `${a.apellidos.split(' ')[0]} Otro`, telefono: '699 000 000', email: '' }, db, null);
  assert.equal(d2.telefono, null);
  assert.deepEqual(d2.nombre.map((x) => x.id), [a.id]);
  const d3 = C.buscarDuplicados({ nombre: a.nombre, apellidos: a.apellidos, telefono: a.telefono, email: a.email }, db, a.id);
  assert.equal(d3.telefono, null, 'al editar no se compara consigo mismo');
  assert.equal(d3.nombre.length, 0);
  const d4 = C.buscarDuplicados({ nombre: '', apellidos: '', telefono: tel.slice(0, 5), email: 'a@b' }, db, null);
  assert.deepEqual(d4, { telefono: null, email: null, nombre: [] }, 'datos a medio escribir no dan falsos avisos');
  const e = C.validarCliente({ nombre: 'X', apellidos: 'Y', telefono: a.telefono, email: '', estado: 'lead', alta: '2026-12-01' }, db, null, '2026-12-18', null);
  assert.equal(e.telefono, `Este teléfono ya es de ${C.nombreCompleto(a)}.`);
});
