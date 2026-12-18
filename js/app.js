/* =========================================================================
   Impulso Estudio · CRM
   app.js · Lógica de la aplicación (JavaScript sin librerías)

   Arquitectura:
   - db: { clientes, actividades, tareas } guardado en localStorage.
   - Todo lo demás (saldo de bono, última sesión, estado "activo / no vuelve",
     indicadores) se CALCULA a partir de esos registros en construirIndice().
     Así un indicador nunca puede contradecir a las fichas.
   - Navegación por #hash: #/panel, #/clientes, #/cliente/C01, #/tareas,
     #/actividad, #/sistemas.
   ========================================================================= */
(function () {
  'use strict';

  const D = window.CRM_DATA;
  const C = window.CRMCore; // lógica de negocio (js/core.js), probada con pruebas unitarias
  const { CONFIG, esc, norm, digitos, nombreCompleto, eur, plural } = C;
  const { STORAGE_KEY, VERSION, DIAS_NO_VUELVE, UMBRAL_BONO } = CONFIG;

  /* =======================================================================
     Utilidades de interfaz
     ======================================================================= */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const hoyISO = () => C.toISO(new Date());
  const diasEntre = C.diasEntre;
  const sumarDias = C.sumarDias;
  const MESES = C.MESES;
  const MESES_L = C.MESES_L;
  const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmtFecha = (iso) => C.fmtFecha(iso, hoyISO());
  const fmtRel = (iso) => C.fmtRel(iso, hoyISO());
  const nFmt = new Intl.NumberFormat('es-ES');
  let seq = 0;
  const uid = (p) => p + Date.now().toString(36) + (++seq).toString(36);
  const iniciales = (c) => (c.nombre[0] || '') + (c.apellidos[0] || '');
  const COLORES_AVATAR = ['#0f766e', '#2563eb', '#7c3aed', '#c2410c', '#0369a1', '#be123c', '#4d7c0f', '#a16207'];
  function colorAvatar(id) {
    let h = 0;
    for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return COLORES_AVATAR[h % COLORES_AVATAR.length];
  }
  const avatar = (c, lg) => `<span class="avatar${lg ? ' lg' : ''}" style="background:${colorAvatar(c.id)}" aria-hidden="true">${esc(iniciales(c))}</span>`;

  /* ---------- Iconos (trazos estilo Lucide, MIT) ---------- */
  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'user-plus': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
    tasks: '<path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    network: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    euro: '<path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    dumbbell: '<path d="M14.4 14.4 9.6 9.6"/><path d="M18.66 21.51a2 2 0 1 1-2.83-2.83l-1.77 1.77a2 2 0 1 1-2.83-2.83l6.37-6.37a2 2 0 1 1 2.83 2.83l-1.77 1.77a2 2 0 1 1 2.83 2.83Z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.4 12.77a2 2 0 1 1-2.83-2.83l1.77-1.77a2 2 0 1 1-2.83-2.83l2.83-2.83a2 2 0 1 1 2.83 2.83l1.77-1.77a2 2 0 1 1 2.83 2.83Z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    star: '<path d="M11.5 2.3a.5.5 0 0 1 1 0l2.3 4.7 5.2.8a.5.5 0 0 1 .3.9l-3.8 3.6.9 5.2a.5.5 0 0 1-.8.5L12 15.6l-4.6 2.4a.5.5 0 0 1-.8-.5l.9-5.2-3.8-3.6a.5.5 0 0 1 .3-.9l5.2-.8Z"/>',
    note: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    funnel: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    forward: '<path d="m15 17 5-5-5-5"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    keyboard: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  };
  const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const TIPO_ICONO = { sesion: 'dumbbell', venta: 'euro', prueba: 'star', llamada: 'phone', whatsapp: 'message', email: 'mail', nota: 'note' };
  const CONTACTOS = C.CONTACTOS;

  /* =======================================================================
     Datos y persistencia
     ======================================================================= */
  let db;
  let idx; // índice derivado (se recalcula tras cada cambio)

  function semilla() {
    const d = D.generarDatos(new Date());
    return { version: VERSION, anchor: hoyISO(), dirty: false, clientes: d.clientes, actividades: d.actividades, tareas: d.tareas };
  }
  let avisoCarga = ''; // se muestra una vez al arrancar si algo no ha ido bien
  let cambios = 0; // contador de cambios guardados (lo usa «Deshacer»)
  let deshacerPendiente = null;
  /* Carga segura: los datos del navegador se validan con C.sanitizar antes de usarlos.
     Si están dañados se guarda una copia aparte y se carga la demo. */
  function cargar() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      avisoCarga = 'Este navegador no permite guardar datos: los cambios se perderán al cerrar la pestaña.';
    }
    if (raw) {
      let s = null;
      try { s = JSON.parse(raw); } catch (e) { s = null; }
      const r = s && (s.version === VERSION || s.version === 1) ? C.sanitizar(s) : { ok: false };
      if (r.ok) {
        // Si el usuario no ha tocado nada, la demo se regenera con las fechas de hoy
        // (y también si la guardó una versión anterior del CRM, para que vea los datos actuales).
        if (r.db.dirty || (r.db.anchor === hoyISO() && s.version === VERSION)) {
          if (r.descartados) avisoCarga = `Se han ignorado ${plural(r.descartados, 'registro dañado', 'registros dañados')} de los datos guardados.`;
          return r.db;
        }
      } else {
        try { localStorage.setItem(STORAGE_KEY + '-danado', raw); } catch (e) { /* sin espacio: no se puede guardar la copia */ }
        avisoCarga = 'Los datos guardados estaban dañados y se han cargado los de demostración. Hay una copia del original en el navegador.';
      }
    }
    const s = semilla();
    persistir(s);
    return s;
  }
  function persistir(s) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      return true;
    } catch (e) {
      return false;
    }
  }
  function guardar() {
    cambios += 1;
    db.dirty = true;
    if (!persistir(db)) toast('No se han podido guardar los cambios en este navegador (modo privado o sin espacio).', 'error');
    idx = construirIndice();
  }

  /* ---------- Índice derivado: todo sale de los registros (ver core.js) ---------- */
  const construirIndice = () => C.construirIndice(db);
  const ordenActividad = C.ordenActividad;
  const cliente = (id) => db.clientes.find((c) => c.id === id);
  const stats = (id) => idx.get(id);
  const diasSinVenir = (c) => C.diasSinVenir(c, stats(c.id), hoyISO());
  const segmento = (c) => C.segmento(c, stats(c.id), hoyISO());
  const SEG = {
    activo: { label: 'Activo', cls: 'b-activo' },
    novuelve: { label: 'No vuelve', cls: 'b-novuelve' },
    lead: { label: 'Lead', cls: 'b-lead' },
    baja: { label: 'Baja', cls: 'b-baja' },
  };
  const badgeSeg = (c) => {
    const s = SEG[segmento(c)];
    return `<span class="badge ${s.cls}">${s.label}</span>`;
  };
  const PRIO = { alta: { label: 'Alta', cls: 'b-alta' }, media: { label: 'Media', cls: 'b-media' }, baja: { label: 'Baja', cls: 'b-baja-p' } };
  const badgePrio = (p) => `<span class="badge plain ${PRIO[p].cls}">${PRIO[p].label}</span>`;

  /* =======================================================================
     Indicadores (KPI)
     ======================================================================= */
  const mesClave = (offset) => C.mesClave(hoyISO(), offset);
  const calcularKPIs = () => C.calcularKPIs(db, idx, hoyISO());
  const serieIngresos = (meses) => C.serieIngresos(db, hoyISO(), meses);

  /* =======================================================================
     Estado de la interfaz (filtros)
     ======================================================================= */
  const ui = {
    cli: { q: '', seg: 'todos', ent: '', origen: '', sort: 'nombre', dir: 1 },
    tareas: { tab: 'pendientes', prio: '', tipo: '', ent: '' },
    act: { q: '', tipo: 'todo', periodo: 'mes' },
    ficha: { filtro: 'todo', todo: false, id: '' },
    panel: { tab: 'renovar', todo: false },
  };

  /* =======================================================================
     Navegación
     ======================================================================= */
  const NAV = [
    { id: 'panel', label: 'Panel', icon: 'grid' },
    { id: 'clientes', label: 'Clientes', icon: 'users' },
    { id: 'leads', label: 'Leads', icon: 'funnel' },
    { id: 'tareas', label: 'Tareas', icon: 'tasks' },
    { id: 'actividad', label: 'Actividad', icon: 'activity' },
    { id: 'sistemas', label: 'Sistemas', icon: 'network' },
  ];
  let rutaActual = '';

  function rutaDesdeHash() {
    const h = location.hash.replace(/^#\/?/, '') || 'panel';
    const [nombre, param] = h.split('/');
    return { nombre: VIEWS[nombre] ? nombre : 'panel', param: param ? decodeURIComponent(param) : '' };
  }
  /* Si hay una ficha abierta, «Registrar actividad» y «Nueva tarea» la traen ya elegida */
  function clienteEnPantalla() {
    const r = rutaDesdeHash();
    return r.nombre === 'cliente' && cliente(r.param) ? r.param : undefined;
  }
  function render() {
    const r = rutaDesdeHash();
    const clave = r.nombre + '/' + r.param;
    const cambia = clave !== rutaActual;
    rutaActual = clave;
    idx = idx || construirIndice();
    const view = $('#view');
    view.innerHTML = VIEWS[r.nombre](r.param);
    renderNav(r.nombre === 'cliente' ? 'clientes' : r.nombre);
    if (cambia) {
      window.scrollTo(0, 0);
      view.focus({ preventScroll: true });
    }
    document.title = `${TITULOS[r.nombre] || 'CRM'} · Impulso Estudio`;
  }
  const TITULOS = { panel: 'Panel', clientes: 'Clientes', leads: 'Embudo de leads', cliente: 'Ficha de cliente', tareas: 'Tareas', actividad: 'Actividad', sistemas: 'Sistemas' };
  function ir(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function renderNav(activa) {
    const hoy = hoyISO();
    const pend = db.tareas.filter((t) => t.estado === 'pendiente' && t.vence <= hoy);
    const vencidas = pend.some((t) => t.vence < hoy);
    $('#nav').innerHTML = NAV.map((n) => {
      let count = '';
      if (n.id === 'tareas' && pend.length) count = `<span class="count${vencidas ? ' alert' : ''}" title="Tareas para hoy o vencidas">${pend.length}</span>`;
      return `<a href="#/${n.id}" title="${n.label}" class="${n.id === activa ? 'active' : ''}" ${n.id === activa ? 'aria-current="page"' : ''}>${icon(n.icon)}<span class="lbl">${n.label}</span>${count}</a>`;
    }).join('');
  }

  /* =======================================================================
     VISTA: Panel
     ======================================================================= */
  function saludo() {
    const h = new Date().getHours();
    return h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
  }
  function vistaPanel() {
    const k = calcularKPIs();
    const hoy = new Date();
    const pctActivos = k.totalClientes ? Math.round((k.activos / k.totalClientes) * 100) : 0;
    let delta = '';
    if (k.dia <= 5) {
      // Los primeros días del mes casi no hay ventas: se da el contexto del mes anterior en vez de un -90 % engañoso
      const prev = serieIngresos(2)[0];
      delta = `Mes recién empezado · ${MESES_L[prev.mes]} cerró con ${eur(prev.total)}`;
    } else if (k.ingPrevMismo > 0) {
      const p = Math.round(((k.ingMes - k.ingPrevMismo) / k.ingPrevMismo) * 100);
      delta = `<span class="delta ${p >= 0 ? 'up' : 'down'}">${icon(p >= 0 ? 'up' : 'down')}${p >= 0 ? '+' : ''}${p}%</span> vs. 1–${k.dia} de ${k.mesPrevNombre}`;
    } else {
      delta = `${k.ventasMes} ventas registradas`;
    }

    return `
      <div class="page-head">
        <div>
          <h1>${saludo()}, Laura</h1>
          <p>Hoy es ${DIAS_L[hoy.getDay()]}, ${hoy.getDate()} de ${MESES_L[hoy.getMonth()]}. Esto es lo que necesita atención.</p>
        </div>
      </div>

      <section class="grid grid-3" aria-label="Indicadores">
        <article class="card kpi">
          <div class="kpi-top"><span class="kpi-label"><span class="kpi-ico green">${icon('pulse')}</span>Clientes activos</span></div>
          <div class="kpi-value">${k.activos}</div>
          <div class="kpi-sub">de ${k.totalClientes} clientes · ${pctActivos}% entrena</div>
          <div class="kpi-formula"><b>Cálculo:</b> clientes (sin leads ni bajas) con alguna sesión en los últimos ${DIAS_NO_VUELVE} días.</div>
          <a class="kpi-link" href="#/clientes" data-action="goto-seg" data-seg="activo" aria-label="Ver clientes activos"></a>
        </article>
        <article class="card kpi">
          <div class="kpi-top"><span class="kpi-label"><span class="kpi-ico blue">${icon('euro')}</span>Ingresos de ${k.mesNombre}</span></div>
          <div class="kpi-value">${eur(k.ingMes)}</div>
          <div class="kpi-sub">${delta}</div>
          <div class="kpi-formula"><b>Cálculo:</b> suma de las ventas registradas del 1 al ${k.dia} de ${k.mesNombre} (bonos, sesiones sueltas y planes).</div>
          <a class="kpi-link" href="#/actividad" data-action="goto-ventas-mes" aria-label="Ver ventas del mes"></a>
        </article>
        <article class="card kpi">
          <div class="kpi-top"><span class="kpi-label"><span class="kpi-ico amber">${icon('alert')}</span>Clientes que no vuelven</span></div>
          <div class="kpi-value">${k.noVuelven}</div>
          <div class="kpi-sub">más de ${DIAS_NO_VUELVE} días sin entrenar</div>
          <div class="kpi-formula"><b>Cálculo:</b> clientes cuya última sesión fue hace más de ${DIAS_NO_VUELVE} días. Activos + no vuelven = ${k.totalClientes}.</div>
          <a class="kpi-link" href="#/clientes" data-action="goto-seg" data-seg="novuelve" aria-label="Ver clientes que no vuelven"></a>
        </article>
      </section>

      <div class="grid grid-main mt panel-grid">
        <div class="stack">
          ${cardGrafico()}
          ${cardOportunidades()}
        </div>
        <div class="stack">
          ${cardHoy()}
          ${cardEmbudoMini()}
        </div>
      </div>`;
  }

  function cardGrafico() {
    const serie = serieIngresos(6);
    const W = 600, H = 220, padL = 46, padR = 10, padT = 22, padB = 28;
    const max = Math.max(1000, ...serie.map((s) => s.total));
    const paso = max > 4000 ? 2000 : 1000;
    const tope = Math.ceil(max / paso) * paso;
    const ancho = (W - padL - padR) / serie.length;
    const barW = Math.min(56, ancho - 18);
    const y = (v) => padT + (H - padT - padB) * (1 - v / tope);
    let grid = '';
    for (let v = 0; v <= tope; v += paso) {
      grid += `<line class="grid-line" x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}"/>`;
      grid += `<text class="axis-label" x="${padL - 8}" y="${y(v) + 4}" text-anchor="end">${v >= 1000 ? v / 1000 + ' k€' : v + ' €'}</text>`;
    }
    const barras = serie.map((s, i) => {
      const x = padL + i * ancho + (ancho - barW) / 2;
      const yy = y(s.total);
      const h = Math.max(0, H - padB - yy);
      const r = Math.min(4, h);
      const path = h > 0
        ? `M${x},${H - padB} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + barW - r} Q${x + barW},${yy} ${x + barW},${yy + r} V${H - padB} Z`
        : '';
      const tip = `${MESES_L[s.mes]} ${s.anio}${s.actual ? ' (en curso)' : ''}: ${eur(s.total)}`;
      return `<g data-tip="${esc(tip)}">
        <rect class="bar-hit" x="${padL + i * ancho}" y="${padT}" width="${ancho}" height="${H - padT - padB}"/>
        <path class="bar${s.actual ? ' current' : ''}" d="${path}"/>
        ${s.actual ? `<text class="val" x="${x + barW / 2}" y="${yy - 6}" text-anchor="middle">${eur(s.total)}</text>` : ''}
        <text class="axis-label" x="${x + barW / 2}" y="${H - 9}" text-anchor="middle">${MESES[s.mes]}${s.actual ? '*' : ''}</text>
      </g>`;
    }).join('');
    const tabla = serie.map((s) => `${MESES_L[s.mes]}: ${eur(s.total)}`).join('; ');
    const filasTabla = serie.map((s) => `<tr><td>${MESES_L[s.mes]} ${s.anio}${s.actual ? ' (en curso)' : ''}</td><td class="num">${eur(s.total)}</td></tr>`).join('');
    return `
      <section class="card" id="card-chart">
        <div class="card-head"><h2>Ingresos por mes <span class="sub">· últimos 6 meses</span></h2></div>
        <div class="card-body chart-wrap">
          <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ingresos por mes. ${esc(tabla)}">${grid}${barras}</svg>
          <div class="chart-tip" hidden></div>
        </div>
        <details class="chart-data"><summary>Ver los datos en tabla</summary>
          <table class="table compact"><thead><tr><th>Mes</th><th class="num">Ingresos</th></tr></thead><tbody>${filasTabla}</tbody></table>
        </details>
        <div class="card-foot">* Mes en curso, hasta hoy. Calculado con las ventas registradas en la pestaña Actividad.</div>
      </section>`;
  }

  function tieneTareaPendiente(clienteId, tipo) {
    return db.tareas.some((t) => t.clienteId === clienteId && t.estado === 'pendiente' && t.tipo === tipo);
  }
  function botonTareaRapida(c, tipo) {
    if (tieneTareaPendiente(c.id, tipo)) return `<span class="tag green">${icon('check')} Tarea creada</span>`;
    return `<button class="btn btn-secondary btn-sm" type="button" data-action="quick-task" data-id="${c.id}" data-tipo="${esc(tipo)}">${icon('plus')}Crear tarea</button>`;
  }

  function cardHoy() {
    const hoy = hoyISO();
    const lista = db.tareas.filter((t) => t.estado === 'pendiente' && t.vence <= hoy).sort((a, b) => (a.vence < b.vence ? -1 : 1));
    return `
      <section class="card" id="card-hoy">
        <div class="card-head"><h2>${icon('tasks')}Pendiente para hoy</h2><a class="link" href="#/tareas">Ver todas</a></div>
        ${lista.length ? `<div>${lista.map((t) => itemTarea(t, true, true)).join('')}</div>` : vacio('No hay tareas para hoy. ¡Todo al día!')}
      </section>`;
  }

  /* ---------- Acciones recomendadas (reglas de core.js, explicadas en pantalla) ---------- */
  const num1 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
  const TABS_OP = [
    { id: 'renovar', label: 'Renovar bono', vacio: 'Ningún bono está a punto de agotarse.',
      regla: `clientes activos con ${UMBRAL_BONO} sesiones o menos. Primero, a quien antes se le acabará el bono según su ritmo de las últimas 4 semanas.` },
    { id: 'recuperar', label: 'Recuperar', vacio: 'Todos tus clientes han venido en el último mes.',
      regla: `clientes con más de ${DIAS_NO_VUELVE} días sin entrenar. Primero, quien más ha invertido en el estudio.` },
    { id: 'leads', label: 'Leads por cerrar', vacio: 'No hay leads pendientes de cerrar.',
      regla: `leads que ya hicieron la sesión de prueba o llevan ${CONFIG.DIAS_LEAD_FRIO} días o más sin contacto.` },
  ];
  const MAX_OP = 5; // filas visibles por pestaña; el resto, con «Ver más»
  function cardOportunidades() {
    const op = C.oportunidades(db, idx, hoyISO());
    const tab = ui.panel.tab;
    const def = TABS_OP.find((t) => t.id === tab);
    const tabs = TABS_OP.map((t) => `<button type="button" role="tab" id="op-tab-${t.id}" aria-controls="op-panel" aria-selected="${t.id === tab}" tabindex="${t.id === tab ? 0 : -1}" class="tab${t.id === tab ? ' on' : ''}" data-action="op-tab" data-tab="${t.id}">${t.label} <span class="n">${op[t.id].length}</span></button>`).join('');
    const lista = op[tab];
    return `
      <section class="card" id="oportunidades">
        <div class="card-head"><h2>${icon('target')}Acciones recomendadas</h2><span class="sub">Reglas fijas, sin IA</span></div>
        <div class="tabs" role="tablist" aria-label="Tipo de acción">${tabs}</div>
        <div id="op-panel" role="tabpanel" aria-labelledby="op-tab-${tab}">
          ${lista.length ? `<ul class="list">${(ui.panel.todo ? lista : lista.slice(0, MAX_OP)).map((o) => filaOportunidad(tab, o)).join('')}</ul>` : vacio(def.vacio)}
          ${lista.length > MAX_OP && !ui.panel.todo ? `<div class="list-more"><button class="btn btn-ghost btn-sm" type="button" data-action="op-mas">Ver ${lista.length - MAX_OP} más</button></div>` : ''}
        </div>
        <div class="card-foot"><strong>Cómo se elige:</strong> ${esc(def.regla)}</div>
      </section>`;
  }
  function filaOportunidad(tab, o) {
    const c = o.c;
    let por;
    let wa;
    let tipoTarea;
    if (tab === 'renovar') {
      const queda = o.saldo <= 0 ? (o.saldo === 0 ? 'Bono agotado' : `Debe ${plural(-o.saldo, 'sesión', 'sesiones')}`) : o.saldo === 1 ? 'Le queda 1 sesión' : `Le quedan ${o.saldo} sesiones`;
      const ritmo = o.ritmo > 0 ? `entrena ${num1.format(o.ritmo)} ${o.ritmo === 1 ? 'vez' : 'veces'} por semana` : 'sin sesiones en 4 semanas';
      const cuando = o.saldo <= 0 ? 'renovar ya' : o.dias != null ? `se le acaba en ~${plural(o.dias, 'día', 'días')}` : '';
      por = `<span class="saldo ${o.saldo <= 0 ? 'neg' : 'low'}">${queda}</span></div><div class="why">${ritmo[0].toUpperCase() + ritmo.slice(1)}${cuando ? ` → ${cuando}` : ''}`;
      wa = waBono(c, o.saldo);
      tipoTarea = 'Renovación de bono';
    } else if (tab === 'recuperar') {
      por = `<span class="saldo low">${o.diasSin} días sin venir</span></div><div class="why">Ha invertido ${eur(o.gastado)}${o.saldo > 0 ? ` · tiene ${plural(o.saldo, 'sesión pagada', 'sesiones pagadas')} sin usar` : ''}`;
      wa = waRecuperar(c);
      tipoTarea = 'Recuperar cliente';
    } else {
      por = o.prueba
        ? `<span class="saldo info">Prueba hecha ${fmtRel(o.prueba.fecha)}</span></div><div class="why">${o.prueba.resultado ? `Resultado ${esc(o.prueba.resultado.toLowerCase())} · ` : ''}buen momento para cerrar el primer bono`
        : `<span class="saldo low">${o.diasSinContacto} días sin contacto</span></div><div class="why">Se está enfriando: conviene retomar el contacto`;
      wa = waLead(c, !!o.prueba);
      tipoTarea = 'Seguimiento de lead';
    }
    return `<li class="list-item">
        ${avatar(c)}
        <div class="grow"><a class="title" href="#/cliente/${c.id}">${esc(nombreCompleto(c))}</a><div class="meta">${por}</div></div>
        <div class="row-actions">
          <a class="btn btn-secondary btn-sm" target="_blank" rel="noopener noreferrer" href="${wa}" aria-label="WhatsApp a ${esc(c.nombre)} (se abre en otra pestaña)" title="Abre WhatsApp con el mensaje ya escrito">${icon('message')}<span class="hide-md">WhatsApp</span></a>
          ${botonTareaRapida(c, tipoTarea)}
        </div>
      </li>`;
  }
  const waBono = (c, saldo) => waLink(c, saldo <= 0
    ? `Hola ${c.nombre}, ya has usado todas las sesiones de tu bono. ¿Te lo renovamos para no perder ritmo?`
    : `Hola ${c.nombre}, te queda${saldo === 1 ? '' : 'n'} ${plural(saldo, 'sesión', 'sesiones')} de tu bono. ¿Te lo renovamos para no perder ritmo?`);
  const waRecuperar = (c) => waLink(c, `Hola ${c.nombre}, ¡te echamos de menos en Impulso! ¿Te reservamos una sesión esta semana?`);
  const waLead = (c, prueba) => waLink(c, prueba
    ? `Hola ${c.nombre}, ¿qué tal te sentiste después de la sesión de prueba? Si quieres, te reservo plaza con el bono que mejor te encaje.`
    : `Hola ${c.nombre}, soy ${c.entrenador}, de Impulso Estudio. ¿Te cuento opciones y horarios para empezar a entrenar?`);

  /* ---------- Embudo resumido ---------- */
  function cardEmbudoMini() {
    const e = C.embudo(db, idx, hoyISO());
    const filas = C.ETAPAS.map((et) => ({ et, n: e.etapas[et.id].length }));
    const max = Math.max(1, ...filas.map((f) => f.n));
    return `
      <section class="card" id="card-funnel">
        <div class="card-head"><h2>${icon('funnel')}Embudo de leads</h2><a class="link" href="#/leads">Ver embudo</a></div>
        <div class="card-body">
          <div class="funnel-mini">${filas.map((f) => `<div class="fm-row"><span class="fm-lbl">${f.et.label}</span><span class="fm-bar" aria-hidden="true"><i class="fm-${f.et.id}" style="width:${Math.round((f.n / max) * 100)}%"></i></span><span class="fm-n">${f.n}</span></div>`).join('')}</div>
          <p class="fm-conv"><strong>${Math.round(e.conversion * 100)} %</strong> de conversión: ${e.ganados} de las ${e.cohorte} altas de los últimos ${CONFIG.VENTANA_CONVERSION} días ya han comprado.</p>
        </div>
      </section>`;
  }

  const vacio = (txt) => `<div class="list-empty">${icon('check')}<div>${esc(txt)}</div></div>`;

  /* =======================================================================
     VISTA: Embudo de leads
     ======================================================================= */
  function vistaLeads() {
    const e = C.embudo(db, idx, hoyISO());
    const columna = (et) => {
      const lista = e.etapas[et.id];
      return `<section class="kcol kcol-${et.id}" aria-labelledby="kc-${et.id}">
        <header class="kcol-head"><h2 id="kc-${et.id}">${et.label}</h2><span class="kcount">${lista.length}</span></header>
        <p class="kcol-rule">${esc(et.regla)}</p>
        <div class="kcards">${lista.length ? lista.map((c) => tarjetaLead(c, et.id)).join('') : '<div class="kempty">Nadie en esta etapa.</div>'}</div>
      </section>`;
    };
    const dmc = e.diasMediosCierre == null ? '—' : num1.format(e.diasMediosCierre);
    const desc = e.etapas.descartado;
    return `
      <div class="page-head">
        <div><h1>Embudo de leads</h1><p>Del primer contacto a cliente. Cada lead cambia de etapa solo, según lo que registras en su historial.</p></div>
        <div class="actions">
          <button class="btn btn-secondary" type="button" data-action="leads-import">${icon('upload')}Importar leads (CSV)</button>
          <button class="btn btn-primary" type="button" data-action="new-client">${icon('user-plus')}Nuevo lead</button>
        </div>
      </div>
      <section class="stats-strip" aria-label="Resumen del embudo">
        <div><span class="lbl">Leads abiertos</span><span class="val">${e.abiertos}</span><span class="hint">sin comprar todavía</span></div>
        <div><span class="lbl">Conversión (${CONFIG.VENTANA_CONVERSION} días)</span><span class="val">${Math.round(e.conversion * 100)} %</span><span class="hint">${e.ganados} de ${e.cohorte} altas ya han comprado</span></div>
        <div><span class="lbl">Días hasta la primera compra</span><span class="val">${dmc}</span><span class="hint">media de los ganados</span></div>
        <div><span class="lbl">Descartados (${CONFIG.VENTANA_CONVERSION} días)</span><span class="val">${desc.length}</span><span class="hint">no llegaron a comprar</span></div>
      </section>
      <div class="kanban">${C.ETAPAS.map(columna).join('')}</div>
      ${desc.length ? `<section class="card mt"><div class="card-head"><h2>${icon('ban')}Descartados en los últimos ${CONFIG.VENTANA_CONVERSION} días</h2><span class="sub">cuentan como no convertidos</span></div>
        <ul class="list">${desc.map((c) => `<li class="list-item">${avatar(c)}<div class="grow"><a class="title" href="#/cliente/${c.id}">${esc(nombreCompleto(c))}</a><div class="meta"><span>${esc(motivoDescarte(c))}</span></div></div></li>`).join('')}</ul></section>` : ''}`;
  }
  function motivoDescarte(c) {
    const nota = stats(c.id).acts.find((a) => a.tipo === 'nota' && a.descripcion.startsWith('Lead descartado'));
    return nota ? nota.descripcion : c.notas || 'Sin motivo registrado.';
  }
  function tarjetaLead(c, etapa) {
    const s = stats(c.id);
    const hoy = hoyISO();
    if (etapa === 'ganado') {
      const primera = s.acts.filter((a) => a.tipo === 'venta').pop();
      const dias = C.diasEntre(c.alta, s.primeraVenta);
      return `<article class="kcard won">
        <div class="khead">${avatar(c)}<div><a class="kname" href="#/cliente/${c.id}">${esc(nombreCompleto(c))}</a><div class="kmeta">${esc(c.origen)}</div></div></div>
        <div class="kmeta">${icon('check')}${primera ? esc(tituloActividad(primera)) : 'Compra'} ${dias <= 0 ? 'el mismo día del alta' : `a los ${plural(dias, 'día', 'días')} del alta`}</div>
      </article>`;
    }
    const ultimo = s.ultimoContacto || c.alta;
    const frio = C.diasEntre(ultimo, hoy) >= CONFIG.DIAS_LEAD_FRIO;
    const p = s.proxima;
    return `<article class="kcard${frio ? ' cold' : ''}">
      <div class="khead">${avatar(c)}<div class="grow"><a class="kname" href="#/cliente/${c.id}">${esc(nombreCompleto(c))}</a><div class="kmeta">${esc(c.objetivo)}</div></div>
        <button class="icon-btn sm" type="button" data-action="lead-discard" data-id="${c.id}" aria-label="Descartar a ${esc(nombreCompleto(c))}" title="Descartar lead">${icon('ban')}</button></div>
      <div class="kmeta">${esc(c.origen)} · alta ${fmtRel(c.alta)}</div>
      <div class="kmeta${frio ? ' warn' : ''}">${icon(frio ? 'alert' : 'clock')}Último contacto ${fmtRel(ultimo)}${frio ? ' · se enfría' : ''}</div>
      ${s.prueba ? `<div class="kmeta">${icon('star')}Prueba ${fmtRel(s.prueba.fecha)}${s.prueba.resultado ? ` · ${esc(s.prueba.resultado.toLowerCase())}` : ''}</div>` : ''}
      ${p ? `<div class="kmeta">${icon('tasks')}<span>${esc(p.descripcion)} · <span class="task-due ${p.vence < hoy ? 'overdue' : p.vence === hoy ? 'today' : ''}">${p.vence < hoy ? 'vencida' : fmtRel(p.vence)}</span></span></div>` : ''}
      <div class="kactions">
        <button class="btn btn-secondary btn-sm" type="button" data-action="new-activity" data-id="${c.id}" data-tipo="llamada">${icon('phone')}Contacto</button>
        <button class="btn btn-primary btn-sm" type="button" data-action="new-activity" data-id="${c.id}" data-tipo="venta">${icon('euro')}Venta</button>
      </div>
    </article>`;
  }

  /* =======================================================================
     VISTA: Clientes
     ======================================================================= */
  const filtrarClientes = (f) => C.filtrarClientes(db, idx, f, hoyISO());
  const ORDEN_CLI = {
    nombre: (c) => norm(nombreCompleto(c)),
    estado: (c) => ['activo', 'novuelve', 'lead', 'baja'].indexOf(segmento(c)),
    saldo: (c) => (c.estado === 'cliente' ? stats(c.id).saldo : 999),
    ultima: (c) => stats(c.id).ultimaSesion || '0000',
    gastado: (c) => stats(c.id).gastado,
    proxima: (c) => (stats(c.id).proxima ? stats(c.id).proxima.vence : '9999'),
  };
  function ordenarClientes(lista) {
    const key = ORDEN_CLI[ui.cli.sort];
    const dir = ui.cli.dir;
    return lista.slice().sort((a, b) => {
      const ka = key(a), kb = key(b);
      return ka < kb ? -dir : ka > kb ? dir : norm(nombreCompleto(a)) < norm(nombreCompleto(b)) ? -1 : 1;
    });
  }

  function vistaClientes() {
    const f = ui.cli;
    const opts = (arr, sel, todos) => `<option value="">${todos}</option>` + arr.map((o) => `<option ${o === sel ? 'selected' : ''}>${esc(o)}</option>`).join('');
    return `
      <div class="page-head">
        <div><h1>Clientes</h1><p>${db.clientes.length} fichas · busca, filtra y abre cualquier ficha.</p></div>
        <div class="actions">
          <button class="btn btn-secondary" type="button" data-action="export-marketing" title="Solo contactos que aceptan promociones (RGPD)">${icon('mail')}Lista de marketing</button>
          <button class="btn btn-secondary" type="button" data-action="export-clients">${icon('download')}Exportar CSV</button>
          <button class="btn btn-primary" type="button" data-action="new-client">${icon('user-plus')}Nuevo cliente</button>
        </div>
      </div>
      <section class="card">
        <div class="toolbar">
          <div class="search-input"><span class="search-icon">${icon('search')}</span>
            <input type="search" id="cli-q" data-filter="cli-q" value="${esc(f.q)}" placeholder="Buscar por nombre, teléfono, email…" aria-label="Buscar en clientes" autocomplete="off"></div>
          <div class="seg" role="group" aria-label="Filtrar por estado" id="cli-segs">${segButtons()}</div>
          <select class="sel" data-filter="cli-ent" aria-label="Entrenador">${opts(D.ENTRENADORES, f.ent, 'Todos los entrenadores')}</select>
          <select class="sel" data-filter="cli-origen" aria-label="Origen">${opts(D.ORIGENES, f.origen, 'Cualquier origen')}</select>
        </div>
        <div id="cli-results">${resultadosClientes()}</div>
      </section>`;
  }
  function segButtons() {
    const base = { ...ui.cli, seg: 'todos' };
    const todos = filtrarClientes(base);
    const cuenta = (s) => todos.filter((c) => segmento(c) === s).length;
    const segs = [['todos', 'Todos', todos.length], ['activo', 'Activos', cuenta('activo')], ['novuelve', 'No vuelven', cuenta('novuelve')], ['lead', 'Leads', cuenta('lead')], ['baja', 'Bajas', cuenta('baja')]];
    return segs.map(([id, l, n]) => `<button type="button" aria-pressed="${ui.cli.seg === id}" class="${ui.cli.seg === id ? 'on' : ''}" data-action="cli-seg" data-seg="${id}">${l} <span class="n">${n}</span></button>`).join('');
  }
  /* Cabecera ordenable: un botón dentro del <th> para que funcione con teclado */
  function thSort(key, label, cls = '') {
    const on = ui.cli.sort === key;
    const arrow = on ? (ui.cli.dir === 1 ? '↑' : '↓') : '';
    return `<th class="${cls}" aria-sort="${on ? (ui.cli.dir === 1 ? 'ascending' : 'descending') : 'none'}"><button type="button" class="th-sort" data-action="cli-sort" data-key="${key}">${label}<span class="arrow" aria-hidden="true">${arrow}</span></button></th>`;
  }
  function celdaSaldo(c) {
    if (c.estado !== 'cliente') return '<span class="muted">—</span>';
    const s = stats(c.id).saldo;
    const cls = s < 0 ? 'neg' : s <= UMBRAL_BONO ? 'low' : '';
    return `<span class="saldo ${cls}">${s}</span> <span class="muted">ses.</span>`;
  }
  function celdaProxima(c) {
    const p = stats(c.id).proxima;
    if (!p) return '<span class="muted">—</span>';
    const hoy = hoyISO();
    const cls = p.vence < hoy ? 'overdue' : p.vence === hoy ? 'today' : '';
    return `<span class="task-due ${cls}">${fmtRel(p.vence)}</span><div class="muted" style="font-size:12px">${esc(p.tipo)}</div>`;
  }
  function resultadosClientes() {
    const lista = ordenarClientes(filtrarClientes(ui.cli));
    if (!lista.length) {
      return `<div class="list-empty">${icon('search')}<div>No hay clientes que coincidan con la búsqueda.</div>
        <div style="margin-top:10px"><button class="btn btn-secondary btn-sm" type="button" data-action="cli-clear">Quitar filtros</button></div></div>`;
    }
    const filas = lista.map((c) => {
      const s = stats(c.id);
      return `<tr class="clickable" data-href="#/cliente/${c.id}">
        <td><div class="who">${avatar(c)}<div><a class="name" href="#/cliente/${c.id}">${esc(nombreCompleto(c))}</a><div class="sub">${esc(c.telefono)}</div></div></div></td>
        <td>${badgeSeg(c)}</td>
        <td class="col-obj">${esc(c.objetivo)}</td>
        <td class="col-ent">${esc(c.entrenador)}</td>
        <td class="num">${celdaSaldo(c)}</td>
        <td class="num">${s.ultimaSesion ? fmtRel(s.ultimaSesion) : '<span class="muted">—</span>'}</td>
        <td class="num">${eur(s.gastado)}</td>
        <td>${celdaProxima(c)}</td>
      </tr>`;
    }).join('');
    const tarjetas = lista.map((c) => {
      const s = stats(c.id);
      return `<a class="list-item" href="#/cliente/${c.id}">${avatar(c)}
        <div class="grow"><div class="title">${esc(nombreCompleto(c))}</div>
        <div class="meta">${badgeSeg(c)}<span>${esc(c.objetivo)}</span></div>
        <div class="meta"><span>Última sesión: ${s.ultimaSesion ? fmtRel(s.ultimaSesion) : '—'}</span>${c.estado === 'cliente' ? `<span>· Bono: ${s.saldo} ses.</span>` : ''}</div></div>
        ${icon('back').replace('class="i"', 'class="i" style="transform:rotate(180deg);color:var(--faint)"')}</a>`;
    }).join('');
    return `
      <div class="toolbar" style="padding:8px 18px;border-bottom:0"><span class="result-count" style="margin-left:0">${lista.length} de ${db.clientes.length} clientes</span></div>
      <div class="table-wrap desktop-table"><table class="table">
        <thead><tr>${thSort('nombre', 'Cliente')}${thSort('estado', 'Estado')}<th class="col-obj">Objetivo</th><th class="col-ent">Entrenador</th>${thSort('saldo', 'Bono', 'num')}${thSort('ultima', 'Última sesión', 'num')}${thSort('gastado', 'Total gastado', 'num')}${thSort('proxima', 'Próximo seguimiento')}</tr></thead>
        <tbody>${filas}</tbody></table></div>
      <div class="mobile-list">${tarjetas}</div>`;
  }
  function refrescarClientes() {
    const r = $('#cli-results');
    if (!r) return;
    r.innerHTML = resultadosClientes();
    $('#cli-segs').innerHTML = segButtons();
  }

  /* =======================================================================
     VISTA: Ficha de cliente
     ======================================================================= */
  function waLink(c, texto) {
    const num = digitos(c.telefono);
    return `https://wa.me/34${num}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
  }
  function vistaCliente(id) {
    const c = cliente(id);
    if (!c) {
      return `<a class="breadcrumb" href="#/clientes">${icon('back')}Clientes</a>
        <section class="card"><div class="list-empty">${icon('alert')}<div>Este cliente no existe o se ha eliminado.</div></div></section>`;
    }
    if (ui.ficha.id !== c.id) Object.assign(ui.ficha, { id: c.id, filtro: 'todo', todo: false });
    const s = stats(c.id);
    const seg = segmento(c);

    const ub = C.ultimoBono(s);
    // El saldo se explica con la última compra (antes ponía «2 de 50 compradas», el total histórico, y confundía)
    const origenSaldo = !ub ? '' : Number(ub.sesiones) === 1 ? `sesión suelta del ${fmtFecha(ub.fecha)}`
      : s.saldo <= ub.sesiones ? `de ${ub.sesiones} · bono del ${fmtFecha(ub.fecha)}` : `último bono: ${ub.sesiones}, del ${fmtFecha(ub.fecha)}`;
    const saldoTxt = c.estado === 'cliente' || s.comprado > 0
      ? `<span class="${s.saldo < 0 ? 'saldo neg' : s.saldo <= UMBRAL_BONO ? 'saldo low' : ''}">${s.saldo}</span> <small>${origenSaldo}</small>`
      : '—';

    const pendientes = db.tareas.filter((t) => t.clienteId === c.id && t.estado === 'pendiente').sort((a, b) => (a.vence < b.vence ? -1 : 1));
    const hechas = db.tareas.filter((t) => t.clienteId === c.id && t.estado === 'hecha').sort((a, b) => (a.completada < b.completada ? 1 : -1));

    return `
      <a class="breadcrumb" href="#/clientes">${icon('back')}Clientes</a>
      <section class="card">
        <div class="profile-head">
          ${avatar(c, true)}
          <div>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h1>${esc(nombreCompleto(c))}</h1>${badgeSeg(c)}</div>
            <div class="contact">
              <a href="tel:+34${digitos(c.telefono)}">${icon('phone')}${esc(c.telefono)}</a>
              ${c.email ? `<a href="mailto:${esc(c.email)}">${icon('mail')}${esc(c.email)}</a>` : ''}
              <a href="${waLink(c)}" target="_blank" rel="noopener noreferrer">${icon('message')}WhatsApp</a>
            </div>
          </div>
          <div class="actions">
            <button class="btn btn-primary" type="button" data-action="new-activity" data-id="${c.id}">${icon('plus')}Registrar actividad</button>
            <button class="btn btn-secondary" type="button" data-action="new-task" data-id="${c.id}">${icon('tasks')}Nueva tarea</button>
            <button class="btn btn-secondary" type="button" data-action="edit-client" data-id="${c.id}">${icon('edit')}Editar</button>
          </div>
        </div>
        ${bloqueFicha360(c, s, seg)}
        <div class="stat-row">
          <div class="stat"><div class="lbl">Sesiones de bono restantes</div><div class="val">${saldoTxt}</div></div>
          <div class="stat"><div class="lbl">Total gastado</div><div class="val">${eur(s.gastado)}</div></div>
          <div class="stat"><div class="lbl">Última sesión</div><div class="val">${s.ultimaSesion ? fmtRel(s.ultimaSesion) : '—'} <small>${s.ultimaSesion ? fmtFecha(s.ultimaSesion) : ''}</small></div></div>
          <div class="stat"><div class="lbl">${c.estado === 'lead' ? 'Lead desde' : 'Cliente desde'}</div><div class="val">${fmtFecha(c.alta)} <small>${s.sesiones} sesiones</small></div></div>
        </div>
      </section>

      <div class="grid grid-main ficha-grid mt">
        <section class="card" id="historial">
          <div class="card-head"><h2>Historial</h2>
            <div class="seg" role="group" aria-label="Filtrar historial">${[['todo', 'Todo'], ['sesion', 'Sesiones'], ['venta', 'Ventas'], ['contacto', 'Contactos']].map(([k, l]) => `<button type="button" aria-pressed="${ui.ficha.filtro === k}" class="${ui.ficha.filtro === k ? 'on' : ''}" data-action="ficha-filtro" data-f="${k}">${l}</button>`).join('')}</div>
          </div>
          ${timeline(s.acts)}
        </section>
        <div class="stack">
          <section class="card" id="tareas-ficha">
            <div class="card-head"><h2>Tareas</h2><button class="btn btn-ghost btn-sm" type="button" data-action="new-task" data-id="${c.id}">${icon('plus')}Añadir</button></div>
            ${pendientes.length ? pendientes.map((t) => itemTarea(t, false)).join('') : vacio('Sin tareas pendientes.')}
            ${hechas.length ? `<div class="group-title">Completadas (${hechas.length})</div>${hechas.slice(0, 5).map((t) => itemTarea(t, false)).join('')}` : ''}
          </section>
          <section class="card">
            <div class="card-head"><h2>Datos del cliente</h2></div>
            <div class="card-body">
              <dl class="dl">
                <dt>Objetivo</dt><dd>${esc(c.objetivo)}</dd>
                <dt>Entrenador/a</dt><dd>${esc(c.entrenador)}</dd>
                <dt>Cómo nos conoció</dt><dd>${esc(c.origen)}</dd>
                ${c.estado === 'lead' ? `<dt>Etapa del embudo</dt><dd>${C.ETAPAS.find((e) => e.id === C.etapaLead(s)).label}</dd>` : ''}
                <dt>Fecha de alta</dt><dd>${fmtFecha(c.alta)}</dd>
                <dt>Último contacto</dt><dd>${s.ultimoContacto ? `${fmtRel(s.ultimoContacto)}` : '—'}</dd>
                <dt>Comunicaciones</dt><dd>${c.consentimiento ? '<span class="tag green">Acepta promociones</span>' : '<span class="tag">No quiere promociones</span>'}</dd>
              </dl>
              ${c.notas ? `<div class="notes-wrap"><div class="notes-title">Notas</div><div class="notes">${esc(c.notas)}</div></div>` : ''}
            </div>
            <div class="card-foot" style="display:flex;justify-content:flex-end"><button class="btn btn-danger-ghost btn-sm" type="button" data-action="delete-client" data-id="${c.id}">${icon('trash')}Eliminar cliente</button></div>
          </section>
        </div>
      </div>`;
  }

  /* ---------- Ficha 360: resumen y próxima acción ----------
     Texto con plantillas y reglas fijas de core.js (resumenCliente y
     proximaAccion). No es IA: con los mismos datos sale siempre lo mismo.
     Incluye los avisos y botones que antes iban en un recuadro aparte. */
  const COLOR_PROXIMA = { cerrar: 'blue', retomar: 'blue', prueba: 'blue', renovar: 'amber', recuperar: 'amber', nada: 'green', baja: 'gray' };
  const ICONO_PROXIMA = { cerrar: 'target', retomar: 'message', prueba: 'calendar', renovar: 'ticket', recuperar: 'alert', nada: 'check', baja: 'info' };
  function bloqueFicha360(c, s, seg) {
    const hoy = hoyISO();
    const p = C.proximaAccion(c, s, hoy);
    const wa = (href) => `<a class="btn btn-secondary btn-sm" target="_blank" rel="noopener noreferrer" href="${href}" title="Abre WhatsApp con el mensaje ya escrito">${icon('message')}WhatsApp</a>`;
    const rapida = (tipo) => (p.tarea && tieneTareaPendiente(c.id, tipo) ? '' : botonTareaRapida(c, tipo));
    let botones = '';
    let extra = '';
    if (seg === 'lead') {
      const etapa = C.ETAPAS.find((e) => e.id === C.etapaLead(s));
      extra = `Etapa «${etapa.label}». Cuando registres su primera venta pasará a ser cliente automáticamente.`;
      botones = `${wa(waLead(c, !!s.prueba))}
        <button class="btn btn-primary btn-sm" type="button" data-action="new-activity" data-id="${c.id}" data-tipo="venta">Registrar venta</button>
        <button class="btn btn-danger-ghost btn-sm" type="button" data-action="lead-discard" data-id="${c.id}">${icon('ban')}Descartar</button>`;
    } else if (seg === 'baja') {
      extra = 'Si vuelve, registra su compra y se reactivará automáticamente.';
    } else if (seg === 'novuelve') {
      botones = `${wa(waRecuperar(c))}${rapida('Recuperar cliente')}`;
    } else if (s.saldo <= UMBRAL_BONO) {
      botones = `${wa(waBono(c, s.saldo))}${rapida('Renovación de bono')}`;
    }
    let principal = esc(p.texto);
    let cls = COLOR_PROXIMA[p.id] || 'gray';
    let ico = ICONO_PROXIMA[p.id] || 'info';
    if (p.tarea) {
      const t = p.tarea;
      const due = p.estado === 'vencida' ? `Vencida ${fmtRel(t.vence)}` : p.estado === 'hoy' ? 'Hoy' : `${fmtFecha(t.vence)} · ${fmtRel(t.vence)}`;
      principal += ` <span class="task-due ${p.estado === 'vencida' ? 'overdue' : p.estado === 'hoy' ? 'today' : ''}">${icon(p.estado === 'vencida' ? 'alert' : 'clock')}${due}</span>`;
      botones = `<button class="btn btn-primary btn-sm" type="button" data-action="toggle-task" data-id="${t.id}" aria-label="Marcar como hecha: ${esc(t.descripcion)}">${icon('check')}Hecha</button>
        <button class="btn btn-secondary btn-sm" type="button" data-action="task-postpone" data-id="${t.id}" aria-label="Posponer un día: ${esc(t.descripcion)}" title="Pasar la tarea a mañana">${icon('forward')}Posponer</button>${botones}`;
      if (p.estado === 'vencida') cls = 'red';
      else if (cls === 'green' || cls === 'gray') cls = 'blue';
      ico = 'tasks';
    }
    const motivo = [p.motivo, extra, p.pendientes > 1 ? `Tiene ${plural(p.pendientes, 'tarea pendiente', 'tareas pendientes')}: las verás en «Tareas».` : ''].filter(Boolean).join(' ');
    return `
      <div class="ficha-360">
        <div class="resumen">
          <div class="mini-lbl">Resumen <span class="auto" title="Frase construida con plantillas a partir de los registros de la ficha. No usa inteligencia artificial.">automático, sin IA</span></div>
          <p>${esc(C.resumenCliente(c, s, hoy))}</p>
        </div>
        <div class="alert-box proxima ${cls}" id="proxima-accion">${icon(ico)}
          <div class="grow">
            <div class="mini-lbl">Próxima acción${p.origen === 'tarea' ? ' · tarea programada' : ' · según las reglas'}</div>
            <div class="proxima-txt">${principal}</div>
            ${motivo ? `<div class="proxima-why">${esc(motivo)}</div>` : ''}
            ${botones ? `<div class="proxima-btns">${botones}</div>` : ''}
          </div>
        </div>
      </div>`;
  }

  function tituloActividad(a) {
    if (a.tipo === 'venta') {
      const p = D.PRODUCTOS[a.producto];
      return p ? p.nombre : 'Venta';
    }
    return D.TIPOS_ACTIVIDAD[a.tipo] || a.tipo;
  }
  function timeline(acts) {
    const f = ui.ficha.filtro;
    const lista = acts.filter((a) => f === 'todo' || (f === 'contacto' ? CONTACTOS.includes(a.tipo) : a.tipo === f));
    if (!lista.length) return vacio('No hay registros de este tipo.');
    const MAX = ui.ficha.todo ? Infinity : 12;
    const items = lista.slice(0, MAX).map((a) => `
      <li class="tl-item">
        <span class="tl-ico t-${a.tipo}">${icon(TIPO_ICONO[a.tipo] || 'note')}</span>
        <div class="tl-body">
          <div class="tl-title">${esc(tituloActividad(a))}${a.tipo === 'venta' ? `<span class="amount">${eur(a.importe)}</span>` : ''}${a.resultado ? `<span class="tag ${a.resultado === 'Positivo' ? 'green' : a.resultado === 'Negativo' ? 'red' : a.resultado === 'Sin respuesta' ? 'amber' : ''}">${esc(a.resultado)}</span>` : ''}</div>
          ${a.descripcion && a.tipo !== 'venta' ? `<div class="tl-desc">${esc(a.descripcion)}</div>` : ''}
          <div class="tl-meta">${fmtFecha(a.fecha)} · ${fmtRel(a.fecha)}${a.tipo === 'venta' ? ` · ${esc(a.pago || '')}${a.sesiones ? ` · +${a.sesiones} sesiones` : ''}` : ''}${a.entrenador ? ` · con ${esc(a.entrenador)}` : ''}</div>
        </div>
        <button class="icon-btn" type="button" title="Eliminar registro" aria-label="Eliminar registro: ${esc(tituloActividad(a))} del ${fmtFecha(a.fecha)}" data-action="delete-activity" data-id="${a.id}">${icon('trash')}</button>
      </li>`).join('');
    const mas = lista.length > MAX
      ? `<div class="card-foot" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Mostrando los ${MAX} registros más recientes de ${lista.length}.</span><button class="btn btn-secondary btn-sm" type="button" data-action="ficha-todo">Ver historial completo</button></div>`
      : '';
    return `<ul class="timeline">${items}</ul>${mas}`;
  }

  /* =======================================================================
     VISTA: Tareas
     ======================================================================= */
  function itemTarea(t, mostrarCliente = true, compacto = false) {
    const c = cliente(t.clienteId);
    const hoy = hoyISO();
    const hecha = t.estado === 'hecha';
    const vencida = !hecha && t.vence < hoy;
    const esHoy = !hecha && t.vence === hoy;
    const due = hecha
      ? `<span class="task-due">${icon('check')}Hecha ${fmtRel(t.completada)}</span>`
      : `<span class="task-due ${vencida ? 'overdue' : esHoy ? 'today' : ''}">${icon(vencida ? 'alert' : 'clock')}${vencida ? `Vencida (${fmtRel(t.vence)})` : esHoy ? 'Hoy' : `${fmtFecha(t.vence)} · ${fmtRel(t.vence)}`}</span>`;
    return `
      <div class="task${vencida ? ' overdue' : ''}${hecha ? ' done' : ''}">
        <button type="button" class="check${hecha ? ' on' : ''}" data-action="toggle-task" data-id="${t.id}" aria-pressed="${hecha}" aria-label="${hecha ? 'Marcar como pendiente' : 'Marcar como hecha'}: ${esc(t.descripcion)}" title="${hecha ? 'Marcar como pendiente' : 'Marcar como hecha'}">${icon('check')}</button>
        <div class="task-body">
          <div class="task-desc">${esc(t.descripcion)}</div>
          <div class="task-meta">
            ${mostrarCliente && c ? `<a class="link" href="#/cliente/${c.id}">${esc(nombreCompleto(c))}</a>` : ''}
            <span class="tag">${esc(t.tipo)}</span>
            ${badgePrio(t.prioridad)}
            ${due}
          </div>
        </div>
        <div class="task-actions">
          ${hecha ? '' : `<button class="icon-btn" type="button" title="Posponer un día" aria-label="Posponer un día: ${esc(t.descripcion)}" data-action="task-postpone" data-id="${t.id}">${icon('forward')}</button>`}
          ${hecha || compacto ? '' : `<button class="icon-btn" type="button" title="Editar tarea" aria-label="Editar tarea: ${esc(t.descripcion)}" data-action="task-edit" data-id="${t.id}">${icon('edit')}</button>`}
          ${compacto ? '' : `<button class="icon-btn" type="button" title="Eliminar tarea" aria-label="Eliminar tarea: ${esc(t.descripcion)}" data-action="delete-task" data-id="${t.id}">${icon('trash')}</button>`}
        </div>
      </div>`;
  }
  function vistaTareas() {
    const f = ui.tareas;
    const hoy = hoyISO();
    const en7 = sumarDias(hoy, 7);
    const pasa = (t) => (!f.prio || t.prioridad === f.prio) && (!f.tipo || t.tipo === f.tipo) && (!f.ent || (cliente(t.clienteId) || {}).entrenador === f.ent);
    const pend = db.tareas.filter((t) => t.estado === 'pendiente' && pasa(t)).sort((a, b) => (a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : D.PRIORIDADES.indexOf(a.prioridad) - D.PRIORIDADES.indexOf(b.prioridad)));
    const hechas = db.tareas.filter((t) => t.estado === 'hecha' && pasa(t)).sort((a, b) => (a.completada < b.completada ? 1 : -1));
    const grupos = [
      ['Vencidas', pend.filter((t) => t.vence < hoy), 'red'],
      ['Hoy', pend.filter((t) => t.vence === hoy), ''],
      ['Próximos 7 días', pend.filter((t) => t.vence > hoy && t.vence <= en7), ''],
      ['Más adelante', pend.filter((t) => t.vence > en7), ''],
    ];
    let cuerpo;
    if (f.tab === 'pendientes') {
      cuerpo = pend.length
        ? grupos.filter((g) => g[1].length).map(([tit, l, cls]) => `<div class="group-title ${cls}">${cls ? icon('alert') : ''}${tit} · ${l.length}</div>${l.map((t) => itemTarea(t)).join('')}`).join('')
        : vacio('No hay tareas pendientes con estos filtros.');
    } else {
      cuerpo = hechas.length ? hechas.map((t) => itemTarea(t)).join('') : vacio('Aún no hay tareas completadas.');
    }
    const optP = `<option value="">Todas las prioridades</option>` + D.PRIORIDADES.map((p) => `<option value="${p}" ${f.prio === p ? 'selected' : ''}>Prioridad ${p}</option>`).join('');
    const optT = `<option value="">Todos los tipos</option>` + D.TIPOS_TAREA.map((t) => `<option ${f.tipo === t ? 'selected' : ''}>${esc(t)}</option>`).join('');
    const optE = `<option value="">Todo el equipo</option>` + D.ENTRENADORES.map((e) => `<option ${f.ent === e ? 'selected' : ''}>${esc(e)}</option>`).join('');
    const nVencidas = grupos[0][1].length;
    return `
      <div class="page-head">
        <div><h1>Seguimientos y tareas</h1><p>${pend.length} pendientes${nVencidas ? ` · <strong style="color:var(--red)">${nVencidas} vencidas</strong>` : ''} · marca la casilla cuando la hayas hecho.</p></div>
        <div class="actions">
          <button class="btn btn-secondary" type="button" data-action="export-ics" title="Archivo .ics para Google Calendar u Outlook">${icon('calendar')}Exportar al calendario</button>
          <button class="btn btn-primary" type="button" data-action="new-task">${icon('plus')}Nueva tarea</button>
        </div>
      </div>
      <section class="card">
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Mostrar">
            <button type="button" aria-pressed="${f.tab === 'pendientes'}" class="${f.tab === 'pendientes' ? 'on' : ''}" data-action="tareas-tab" data-tab="pendientes">Pendientes <span class="n">${pend.length}</span></button>
            <button type="button" aria-pressed="${f.tab === 'hechas'}" class="${f.tab === 'hechas' ? 'on' : ''}" data-action="tareas-tab" data-tab="hechas">Completadas <span class="n">${hechas.length}</span></button>
          </div>
          <select class="sel" data-filter="tareas-prio" aria-label="Prioridad">${optP}</select>
          <select class="sel" data-filter="tareas-tipo" aria-label="Tipo de tarea">${optT}</select>
          <select class="sel" data-filter="tareas-ent" aria-label="Entrenador/a" title="Tareas de los clientes de cada entrenador/a">${optE}</select>
        </div>
        ${cuerpo}
      </section>`;
  }

  /* =======================================================================
     VISTA: Actividad (historial global)
     ======================================================================= */
  function filtrarActividad() {
    const f = ui.act;
    const hoy = hoyISO();
    const actual = mesClave(0).clave;
    const previo = mesClave(-1).clave;
    const desde30 = sumarDias(hoy, -30);
    const q = norm(f.q);
    return db.actividades.filter((a) => {
      if (f.tipo === 'contacto' ? !CONTACTOS.includes(a.tipo) : f.tipo !== 'todo' && a.tipo !== f.tipo) return false;
      if (f.periodo === 'mes' && !a.fecha.startsWith(actual)) return false;
      if (f.periodo === 'prev' && !a.fecha.startsWith(previo)) return false;
      if (f.periodo === '30' && a.fecha < desde30) return false;
      if (q) {
        const c = cliente(a.clienteId);
        if (!c || !norm(nombreCompleto(c)).includes(q)) return false;
      }
      return true;
    }).sort(ordenActividad);
  }
  function vistaActividad() {
    const f = ui.act;
    const periodos = [['mes', 'Este mes'], ['prev', 'Mes anterior'], ['30', 'Últimos 30 días'], ['todo', 'Todo el historial']];
    return `
      <div class="page-head">
        <div><h1>Actividad</h1><p>Sesiones, ventas y contactos de todos los clientes.</p></div>
        <div class="actions">
          <button class="btn btn-secondary" type="button" data-action="export-activity">${icon('download')}Exportar CSV</button>
          <button class="btn btn-primary" type="button" data-action="new-activity">${icon('plus')}Registrar actividad</button>
        </div>
      </div>
      <section class="card">
        <div class="toolbar">
          <div class="search-input"><span class="search-icon">${icon('search')}</span>
            <input type="search" data-filter="act-q" value="${esc(f.q)}" placeholder="Filtrar por cliente" aria-label="Filtrar actividad por cliente" autocomplete="off"></div>
          <div class="seg" role="group" aria-label="Tipo de actividad">${[['todo', 'Todo'], ['sesion', 'Sesiones'], ['venta', 'Ventas'], ['contacto', 'Contactos']].map(([k, l]) => `<button type="button" aria-pressed="${f.tipo === k}" class="${f.tipo === k ? 'on' : ''}" data-action="act-tipo" data-tipo="${k}">${l}</button>`).join('')}</div>
          <select class="sel" data-filter="act-periodo" aria-label="Periodo">${periodos.map(([k, l]) => `<option value="${k}" ${f.periodo === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        </div>
        <div id="act-results">${resultadosActividad()}</div>
      </section>`;
  }
  function resultadosActividad() {
    const lista = filtrarActividad();
    const total = lista.filter((a) => a.tipo === 'venta').reduce((t, a) => t + (Number(a.importe) || 0), 0);
    const nVentas = lista.filter((a) => a.tipo === 'venta').length;
    const resumen = `<div class="toolbar" style="padding:10px 18px"><span class="result-count" style="margin-left:0">${nFmt.format(lista.length)} registros${nVentas ? ` · <strong style="color:var(--text)">${nVentas} ventas = ${eur(total)}</strong>` : ''}</span></div>`;
    if (!lista.length) return resumen + vacio('No hay actividad con estos filtros.');
    const MAX = 150;
    const filas = lista.slice(0, MAX).map((a) => {
      const c = cliente(a.clienteId);
      return `<tr>
        <td class="muted" style="white-space:nowrap">${fmtFecha(a.fecha)}</td>
        <td>${c ? `<a class="link" href="#/cliente/${c.id}">${esc(nombreCompleto(c))}</a>` : '<span class="muted">Cliente eliminado</span>'}</td>
        <td><span style="display:inline-flex;gap:8px;align-items:center"><span class="tl-ico t-${a.tipo}" style="width:24px;height:24px">${icon(TIPO_ICONO[a.tipo] || 'note')}</span>${esc(tituloActividad(a))}</span></td>
        <td class="muted">${esc(a.tipo === 'venta' ? `${a.pago || ''}${a.sesiones ? ` · ${a.sesiones} sesiones` : ''}` : a.descripcion)}${a.resultado ? ` · ${esc(a.resultado)}` : ''}</td>
        <td class="num">${a.tipo === 'venta' ? `<span class="amount">${eur(a.importe)}</span>` : ''}</td>
      </tr>`;
    }).join('');
    const mas = lista.length > MAX ? `<div class="card-foot">Mostrando ${MAX} de ${lista.length}. Usa los filtros para acotar o exporta a CSV para verlo todo.</div>` : '';
    return `${resumen}<div class="table-wrap"><table class="table"><thead><tr><th>Fecha</th><th>Cliente</th><th>Tipo</th><th>Detalle</th><th class="num">Importe</th></tr></thead><tbody>${filas}</tbody></table></div>${mas}`;
  }

  /* =======================================================================
     VISTA: Sistemas (mapa de integraciones)
     ======================================================================= */
  /* Tres niveles, proporcionados a un estudio de dos entrenadores:
     real   = funciona hoy en el CRM (archivo o enlace; sin servidores ni cuotas)
     manual = diseñada: el dato entra en el CRM a mano, con formularios validados
     futuro = recomendada cuando el volumen lo justifique (necesita API o servidor) */
  const ESTADO_SIS = {
    real: { label: 'Funciona hoy', color: '#047857', dash: '', desc: 'Implementada en el CRM: se exporta o importa un archivo, o se abre un enlace.' },
    manual: { label: 'Se registra a mano', color: '#b45309', dash: '7 5', desc: 'Diseñada: hoy una persona introduce el dato en el CRM con un formulario validado.' },
    futuro: { label: 'Mejora futura', color: '#64748b', dash: '2 5', desc: 'Recomendada cuando el negocio crezca: necesita una API, un servidor o una base de datos (ver la lista de abajo).' },
  };
  const SISTEMAS = [
    { lado: 'in', t: 'Formulario web', s: 'Solicitudes de información', f: 'leads · CSV', e: 'real',
      info: 'Nombre, teléfono, email, objetivo, mensaje y consentimiento', frec: 'Cada día', metodo: 'Se exporta el CSV del formulario y se sube en Leads → «Importar leads (CSV)». Detecta duplicados y crea la tarea de primer contacto.', herr: 'Formulario de la web' },
    { lado: 'in', t: 'Instagram y WhatsApp', s: 'Mensajes de interesados', f: 'contactos', e: 'manual',
      info: 'Quién escribe, qué pide y con qué resultado', frec: 'Cada día', metodo: 'Se anota como contacto en «Registrar actividad» y, si hace falta, con su tarea de seguimiento.', herr: 'Móvil del estudio' },
    { lado: 'in', t: 'Agenda de reservas', s: 'Sesiones y pruebas', f: 'sesiones', e: 'manual',
      info: 'Fecha, cliente, entrenador y qué se trabajó', frec: 'Tras cada sesión', metodo: 'Se registra la sesión y el CRM la descuenta del bono automáticamente.', herr: 'Agenda de Laura y Dani' },
    { lado: 'in', t: 'Cobros en el estudio', s: 'Bonos, sueltas y planes', f: 'ventas', e: 'manual',
      info: 'Producto, importe y forma de pago', frec: 'En cada venta', metodo: 'Se registra la venta: suma sesiones al bono y entra en los ingresos del mes. Importe máximo 3.000 € para evitar errores.', herr: 'Datáfono, Bizum y efectivo' },
    { lado: 'out', t: 'Facturación y gestoría', s: 'Ventas del periodo', f: 'ventas · CSV', e: 'real',
      info: 'Fecha, cliente, producto, importe y forma de pago', frec: 'Cada mes', metodo: 'Actividad → Ventas → «Exportar CSV». Se abre en Excel y está protegido contra fórmulas maliciosas.', herr: 'Gestoría o programa de facturación' },
    { lado: 'out', t: 'WhatsApp', s: 'Renovar y recuperar', f: 'mensajes', e: 'real',
      info: 'Mensaje ya redactado con el nombre y el saldo de bono', frec: 'Cuando el CRM lo recomienda', metodo: 'Botón «WhatsApp» (enlace wa.me): abre el chat con el texto escrito y una persona lo revisa y lo envía.', herr: 'WhatsApp del estudio' },
    { lado: 'out', t: 'Calendario del equipo', s: 'Tareas de seguimiento', f: 'tareas · .ics', e: 'real',
      info: 'Tipo de tarea, nombre del cliente, qué hacer y fecha', frec: 'Cada semana', metodo: 'Tareas → «Exportar al calendario» genera un archivo .ics que se importa en Google Calendar u Outlook.', herr: 'Google Calendar u Outlook' },
    { lado: 'out', t: 'Email marketing', s: 'Campañas y novedades', f: 'lista · CSV', e: 'real',
      info: 'Solo contactos que aceptan promociones (RGPD)', frec: 'Antes de cada campaña', metodo: 'Clientes → «Lista de marketing» exporta únicamente a quien ha dado su consentimiento.', herr: 'Herramienta de email marketing' },
  ];
  const FUTURAS = [
    { t: 'Base de datos en la nube con usuarios', por: 'Hoy cada navegador guarda sus propios datos, así que Laura y Dani no comparten la misma información. Es la primera mejora si el CRM se usa de verdad.', req: 'Servidor o servicio gestionado, inicio de sesión y contrato de encargado del tratamiento (RGPD).' },
    { t: 'Formulario web conectado directamente', por: 'Los leads entrarían solos, sin exportar ni importar archivos.', req: 'Webhook del formulario y una función en Vercel que escriba en la base de datos.' },
    { t: 'Sincronización con la agenda de reservas', por: 'Las sesiones se registrarían solas al marcarlas como hechas en la agenda.', req: 'API de la herramienta de reservas.' },
    { t: 'Recordatorios automáticos por WhatsApp', por: 'Avisos de renovación sin intervención manual.', req: 'API de WhatsApp Business (coste por conversación) y consentimiento expreso.' },
  ];
  function mapaSistemas() {
    const ent = SISTEMAS.filter((x) => x.lado === 'in');
    const sal = SISTEMAS.filter((x) => x.lado === 'out');
    const W = 1100;
    const bw = 252, bh = 88, gap = 20, top = 72;
    const alto = ent.length * bh + (ent.length - 1) * gap;
    const H = top + alto + 34;
    const xL = 24, xR = W - 24 - bw;
    const cw = 268, ch = 330, cx = (W - cw) / 2, cy = top + (alto - ch) / 2;
    const anclaCRM = (i, n) => cy + 70 + (i * (ch - 110)) / (n - 1);
    const yBox = (i) => top + i * (bh + gap);
    const box = (x, y, it) => {
      const e = ESTADO_SIS[it.e];
      return `<g>
        <rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="12" fill="#fff" stroke="#e2e8f0" stroke-width="1.5"/>
        <text x="${x + 18}" y="${y + 28}" font-size="16" font-weight="700" fill="#0f172a">${esc(it.t)}</text>
        <text x="${x + 18}" y="${y + 49}" font-size="13" fill="#475569">${esc(it.s)}</text>
        <circle cx="${x + 22}" cy="${y + 68}" r="4.5" fill="${e.color}"/>
        <text x="${x + 33}" y="${y + 72}" font-size="12" font-weight="600" fill="${e.color}">${e.label}</text>
      </g>`;
    };
    const conexiones = [];
    ent.forEach((it, i) => conexiones.push([xL + bw, yBox(i) + bh / 2, cx - 6, anclaCRM(i, ent.length), it]));
    sal.forEach((it, i) => conexiones.push([cx + cw, anclaCRM(i, sal.length), xR - 6, yBox(i) + bh / 2, it]));
    const flecha = (x1, y1, x2, y2, it) => {
      const e = ESTADO_SIS[it.e];
      const mx = (x1 + x2) / 2;
      return `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${e.color}" stroke-width="2.4" ${e.dash ? `stroke-dasharray="${e.dash}"` : ''} marker-end="url(#arr-${it.e})"/>`;
    };
    const etiqueta = (x1, y1, x2, y2, it) => {
      const e = ESTADO_SIS[it.e];
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const w = it.f.length * 6.9 + 20;
      return `<g><rect x="${mx - w / 2}" y="${my - 12}" width="${w}" height="24" rx="12" fill="#fff" stroke="${e.color}" stroke-width="1.2"/>
        <text x="${mx}" y="${my + 4.5}" font-size="12" font-weight="600" fill="#334155" text-anchor="middle">${esc(it.f)}</text></g>`;
    };
    let svg = `<svg class="sysmap" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="sysmap-t sysmap-d" font-family="Inter, system-ui, sans-serif">
      <title id="sysmap-t">Mapa de sistemas del CRM de Impulso Estudio</title>
      <desc id="sysmap-d">A la izquierda, ${ent.length} fuentes que alimentan el CRM: ${ent.map((x) => `${x.t} (${ESTADO_SIS[x.e].label.toLowerCase()})`).join(', ')}. A la derecha, ${sal.length} sistemas que reciben datos del CRM: ${sal.map((x) => `${x.t} (${ESTADO_SIS[x.e].label.toLowerCase()})`).join(', ')}.</desc>
      <defs>${Object.entries(ESTADO_SIS).map(([k, e]) => `<marker id="arr-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${e.color}"/></marker>`).join('')}</defs>
      <rect x="0" y="0" width="${W}" height="${H}" rx="16" fill="#f8fafc"/>
      <text x="${xL}" y="46" font-size="12.5" font-weight="700" fill="#5b6779" letter-spacing="1">ENTRADAS: ALIMENTAN EL CRM</text>
      <text x="${xR + bw}" y="46" font-size="12.5" font-weight="700" fill="#5b6779" letter-spacing="1" text-anchor="end">SALIDAS: RECIBEN DATOS DEL CRM</text>`;
    conexiones.forEach((c) => (svg += flecha(...c)));
    ent.forEach((it, i) => (svg += box(xL, yBox(i), it)));
    sal.forEach((it, i) => (svg += box(xR, yBox(i), it)));
    svg += `<g>
      <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="18" fill="#0f172a" stroke="#059669" stroke-width="3"/>
      <text x="${cx + cw / 2}" y="${cy + 44}" font-size="25" font-weight="800" fill="#fff" text-anchor="middle">CRM Impulso</text>
      <text x="${cx + cw / 2}" y="${cy + 67}" font-size="13" fill="#cbd5e1" text-anchor="middle">el centro de la información</text>
      ${['Fichas de clientes y leads', 'Sesiones y bonos', 'Ventas e ingresos', 'Tareas y seguimientos', 'Embudo e indicadores', 'Acciones recomendadas'].map((m, i) => `
        <rect x="${cx + 26}" y="${cy + 86 + i * 38}" width="${cw - 52}" height="29" rx="8" fill="#1e293b"/>
        <text x="${cx + cw / 2}" y="${cy + 105 + i * 38}" font-size="13" fill="#e2e8f0" text-anchor="middle" font-weight="500">${m}</text>`).join('')}
    </g>`;
    conexiones.forEach((c) => (svg += etiqueta(...c)));
    return svg + '</svg>';
  }
  function vistaSistemas() {
    const n = (e) => SISTEMAS.filter((x) => x.e === e).length;
    return `
      <div class="page-head"><div><h1>Mapa de sistemas</h1><p>Cómo encaja el CRM con las demás herramientas del estudio, qué funciona ya y qué se deja para más adelante.</p></div></div>
      <section class="card">
        <div class="card-body">${mapaSistemas()}
          <div class="legend-row mt-sm">${Object.entries(ESTADO_SIS).map(([k, e]) => `<span><i style="border-color:${e.color};border-top-style:${e.dash ? (e.dash.startsWith('2') ? 'dotted' : 'dashed') : 'solid'}"></i><strong>${e.label}</strong> (${k === 'futuro' ? FUTURAS.length : n(k)}): ${esc(e.desc)}</span>`).join('')}</div>
        </div>
      </section>
      <section class="card mt">
        <div class="card-head"><h2>Detalle de cada conexión</h2><span class="sub">tipo de información, sentido, frecuencia y método</span></div>
        <div class="table-wrap"><table class="table sys-table">
          <thead><tr><th>Sistema</th><th>Sentido</th><th>Información</th><th>Frecuencia</th><th>Cómo se integra</th><th>Herramienta</th><th>Estado</th></tr></thead>
          <tbody>${SISTEMAS.map((x) => `<tr><td><strong>${esc(x.t)}</strong></td><td>${x.lado === 'in' ? 'Entrada → CRM' : 'CRM → salida'}</td><td class="muted">${esc(x.info)}</td><td>${esc(x.frec)}</td><td class="muted wide">${esc(x.metodo)}</td><td class="muted">${esc(x.herr)}</td><td><span class="badge plain sis-${x.e}">${ESTADO_SIS[x.e].label}</span></td></tr>`).join('')}</tbody>
        </table></div>
      </section>
      <section class="card mt">
        <div class="card-head"><h2>Integraciones futuras recomendadas</h2><span class="sub">no están hechas: necesitan API, servidor o base de datos</span></div>
        <ul class="list futuras">${FUTURAS.map((f) => `<li class="list-item"><span class="fut-dot" aria-hidden="true"></span><div class="grow"><div class="title wrap">${esc(f.t)}</div><div class="meta"><span>${esc(f.por)}</span></div><div class="meta"><span><strong>Requiere:</strong> ${esc(f.req)}</span></div></div></li>`).join('')}</ul>
        <div class="card-foot">Proporcionado al tamaño del negocio: con dos entrenadores y unas 30 fichas, integrar por archivo y enlace no tiene coste. Las integraciones automáticas tienen cuotas y obligaciones de protección de datos que hoy no compensan.</div>
      </section>`;
  }

  const VIEWS = { panel: vistaPanel, clientes: vistaClientes, leads: vistaLeads, cliente: vistaCliente, tareas: vistaTareas, actividad: vistaActividad, sistemas: vistaSistemas };

  /* =======================================================================
     Modales y formularios
     ======================================================================= */
  let cerrarModalActual = null;
  const ENFOCABLES = 'a[href], button:not([disabled]), input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';
  /* Ventana modal accesible: título asociado, foco atrapado dentro, Escape para cerrar,
     el resto de la página queda inerte y el foco vuelve a donde estaba al cerrar. */
  function abrirModal(html, alMontar, sm) {
    cerrarModal();
    const root = $('#modal-root');
    const app = $('.app');
    const previo = document.activeElement;
    root.innerHTML = `<div class="modal-backdrop" data-backdrop><div class="modal${sm ? ' sm' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">${html}</div></div>`;
    const modal = $('.modal', root);
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cerrarModal();
      } else if (e.key === 'Tab') {
        const foco = $$(ENFOCABLES, modal).filter((x) => x.offsetParent !== null);
        if (!foco.length) return;
        const primero = foco[0];
        const ultimo = foco[foco.length - 1];
        if (!modal.contains(document.activeElement)) { e.preventDefault(); primero.focus(); }
        else if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    app.setAttribute('inert', '');
    root.querySelector('[data-backdrop]').addEventListener('mousedown', (e) => {
      if (e.target.hasAttribute('data-backdrop')) cerrarModal();
    });
    $$('[data-close]', root).forEach((b) => b.addEventListener('click', cerrarModal));
    cerrarModalActual = () => {
      document.removeEventListener('keydown', onKey);
      app.removeAttribute('inert');
      root.innerHTML = '';
      if (previo && previo.isConnected && previo.focus) previo.focus({ preventScroll: true });
    };
    if (alMontar) alMontar(modal);
    const primero = $('input:not([type=hidden]):not([type=checkbox]):not([type=file]), select, textarea, button.btn-primary, button.btn-danger', modal);
    if (primero) primero.focus();
  }
  function cerrarModal() {
    if (cerrarModalActual) {
      const f = cerrarModalActual;
      cerrarModalActual = null;
      f();
    }
  }
  const cabecera = (t) => `<div class="modal-head"><h2 id="modal-titulo">${t}</h2><button class="icon-btn" type="button" data-close aria-label="Cerrar">${icon('x')}</button></div>`;
  const campo = (id, label, control, opt = {}) => `<div class="field" data-field="${id}"><label for="f-${id}">${label}${opt.req ? ' <span class="req">*</span>' : ''}</label>${control}${opt.hint ? `<span class="hint">${opt.hint}</span>` : ''}<span class="err"></span></div>`;
  const options = (arr, sel, map) => arr.map((o) => {
    const [v, l] = map ? map(o) : [o, o];
    return `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('');

  function marcarError(form, id, msg) {
    const f = form.querySelector(`[data-field="${id}"]`);
    if (!f) return;
    f.classList.add('invalid');
    f.querySelector('.err').textContent = msg;
  }
  function limpiarErrores(form) {
    $$('.field.invalid', form).forEach((f) => f.classList.remove('invalid'));
  }
  function enfocarPrimerError(form) {
    const f = $('.field.invalid input, .field.invalid select, .field.invalid textarea', form);
    if (f) f.focus();
  }

  /* ---------- Confirmación de acciones peligrosas ---------- */
  function confirmar({ titulo, mensaje, ok = 'Eliminar' }, accion) {
    abrirModal(`${cabecera(esc(titulo))}<div class="modal-body"><p class="m0">${mensaje}</p></div>
      <div class="modal-foot"><button class="btn btn-secondary" type="button" data-close>Cancelar</button><button class="btn btn-danger" type="button" data-ok>${esc(ok)}</button></div>`,
    (m) => m.querySelector('[data-ok]').addEventListener('click', () => {
      cerrarModal();
      accion();
    }), true);
  }

  /* Un valor importado que no está en el catálogo se conserva como opción (no se pierde al editar) */
  const conValor = (lista, v) => (v && !lista.includes(v) ? lista.concat(v) : lista);

  /* ---------- Cliente: alta y edición ---------- */
  function formCliente(id) {
    const c = id ? cliente(id) : null;
    const v = c || { nombre: '', apellidos: '', telefono: '', email: '', estado: 'lead', entrenador: D.ENTRENADORES[0], origen: D.ORIGENES[0], objetivo: D.OBJETIVOS[0], alta: hoyISO(), consentimiento: false, notas: '' };
    const estados = [['lead', 'Lead (interesado, aún no ha comprado)'], ['cliente', 'Cliente'], ['baja', 'Baja']];
    abrirModal(`${cabecera(c ? 'Editar cliente' : 'Nuevo cliente')}
      <form novalidate>
        <div class="modal-body">
          <div class="form-row">
            ${campo('nombre', 'Nombre', `<input id="f-nombre" name="nombre" maxlength="40" value="${esc(v.nombre)}" autocomplete="off">`, { req: true })}
            ${campo('apellidos', 'Apellidos', `<input id="f-apellidos" name="apellidos" maxlength="60" value="${esc(v.apellidos)}" autocomplete="off">`, { req: true })}
          </div>
          <div class="form-row">
            ${campo('telefono', 'Teléfono', `<input id="f-telefono" name="telefono" inputmode="tel" maxlength="15" value="${esc(v.telefono)}" placeholder="600 000 000" autocomplete="off">`, { req: true })}
            ${campo('email', 'Email', `<input id="f-email" name="email" type="email" maxlength="80" value="${esc(v.email)}" placeholder="nombre@example.com" autocomplete="off">`)}
          </div>
          <div id="aviso-duplicado" role="status" aria-live="polite"></div>
          <div class="form-row">
            ${campo('estado', 'Estado', `<select id="f-estado" name="estado">${options(estados, v.estado, (o) => o)}</select>`)}
            ${campo('entrenador', 'Entrenador/a', `<select id="f-entrenador" name="entrenador">${options(conValor(D.ENTRENADORES, v.entrenador), v.entrenador)}</select>`)}
          </div>
          <div class="form-row">
            ${campo('objetivo', 'Objetivo', `<select id="f-objetivo" name="objetivo">${options(conValor(D.OBJETIVOS, v.objetivo), v.objetivo)}</select>`)}
            ${campo('origen', 'Cómo nos conoció', `<select id="f-origen" name="origen">${options(conValor(D.ORIGENES, v.origen), v.origen)}</select>`)}
          </div>
          <div class="form-row">
            ${campo('alta', 'Fecha de alta', `<input id="f-alta" name="alta" type="date" value="${esc(v.alta)}" max="${hoyISO()}">`, { req: true })}
            <div class="field" style="justify-content:flex-end"><label class="checkbox"><input type="checkbox" name="consentimiento" ${v.consentimiento ? 'checked' : ''}>Acepta recibir promociones</label></div>
          </div>
          ${campo('notas', 'Notas', `<textarea id="f-notas" name="notas" maxlength="500" placeholder="Preferencias de horario, lesiones a tener en cuenta…">${esc(v.notas)}</textarea>`)}
        </div>
        <div class="modal-foot"><button class="btn btn-secondary" type="button" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${c ? 'Guardar cambios' : 'Crear cliente'}</button></div>
      </form>`, (m) => {
      const form = $('form', m);
      // Aviso de posibles duplicados mientras se escribe (antes de guardar)
      let espera = null;
      const revisar = () => {
        const val = (k) => $(`#f-${k}`, m).value.trim();
        const d = C.buscarDuplicados({ nombre: val('nombre'), apellidos: val('apellidos'), telefono: val('telefono'), email: val('email') }, db, c ? c.id : null);
        $('#aviso-duplicado', m).innerHTML = avisoDuplicado(d);
      };
      ['nombre', 'apellidos', 'telefono', 'email'].forEach((k) => $(`#f-${k}`, m).addEventListener('input', () => {
        clearTimeout(espera);
        espera = setTimeout(revisar, 250);
      }));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        clearTimeout(espera);
        revisar();
        limpiarErrores(form);
        const fd = new FormData(form);
        const datos = {
          nombre: String(fd.get('nombre')).trim(),
          apellidos: String(fd.get('apellidos')).trim(),
          telefono: String(fd.get('telefono')).trim(),
          email: String(fd.get('email')).trim().toLowerCase(),
          estado: fd.get('estado'),
          entrenador: fd.get('entrenador'),
          objetivo: fd.get('objetivo'),
          origen: fd.get('origen'),
          alta: fd.get('alta'),
          consentimiento: fd.get('consentimiento') === 'on',
          notas: String(fd.get('notas')).trim(),
        };
        const errores = C.validarCliente(datos, db, c ? c.id : null, hoyISO(), c ? stats(c.id) : null);
        Object.entries(errores).forEach(([k, msg]) => marcarError(form, k, msg));
        const ok = !Object.keys(errores).length;
        if (!ok) return enfocarPrimerError(form);
        datos.telefono = C.formatearTelefono(datos.telefono);
        if (c) {
          Object.assign(c, datos);
          guardar();
          cerrarModal();
          toast('Cambios guardados.');
          render();
        } else {
          const nuevo = Object.assign({ id: uid('C') }, datos);
          db.clientes.push(nuevo);
          guardar();
          cerrarModal();
          toast(`${nuevo.nombre} se ha añadido a tus clientes.`);
          ir('#/cliente/' + nuevo.id);
        }
      });
    });
  }

  /* Recuadro de duplicados del formulario de cliente: teléfono o email
     repetidos impiden guardar (y se dice de quién son); mismo nombre y
     primer apellido solo avisa, porque pueden ser dos personas distintas. */
  function avisoDuplicado(d) {
    const ficha = (x) => `<button class="btn btn-secondary btn-sm" type="button" data-action="open-dup" data-id="${x.id}">Abrir ficha de ${esc(x.nombre)}</button>`;
    const quien = (x) => `<strong>${esc(nombreCompleto(x))}</strong> (${esc(SEG[segmento(x)].label.toLowerCase())})`;
    if (d.telefono || d.email) {
      const mismo = d.telefono && d.email && d.telefono.id === d.email.id;
      const frases = mismo
        ? [`El teléfono y el email ya son de ${quien(d.telefono)}.`]
        : [d.telefono && `El teléfono ya es de ${quien(d.telefono)}.`, d.email && `El email ya es de ${quien(d.email)}.`].filter(Boolean);
      const personas = [d.telefono, d.email].filter((x, i, arr) => x && arr.findIndex((y) => y && y.id === x.id) === i);
      return `<div class="alert-box red">${icon('alert')}<div class="grow">${frases.join(' ')} No se puede repetir: si es la misma persona, abre su ficha en lugar de crear otra.<div class="proxima-btns">${personas.map(ficha).join('')}</div></div></div>`;
    }
    if (d.nombre.length) {
      const lista = d.nombre.slice(0, 3);
      return `<div class="alert-box amber">${icon('info')}<div class="grow">Ya tienes ${lista.length === 1 ? 'una ficha' : 'fichas'} con este nombre: ${lista.map((x) => `${quien(x)}, <span style="white-space:nowrap">tel. ${esc(x.telefono)}</span>`).join('; ')}. Si es la misma persona, ábrela; si no, puedes guardar igualmente.<div class="proxima-btns">${lista.map(ficha).join('')}</div></div></div>`;
    }
    return '';
  }

  /* ---------- Actividad: sesión, venta, contacto ---------- */
  function formActividad(clienteId, tipoInicial) {
    const tipo0 = tipoInicial || 'sesion';
    const clientesOrden = db.clientes.filter((c) => c.estado !== 'baja' || c.id === clienteId).slice().sort((a, b) => (norm(nombreCompleto(a)) < norm(nombreCompleto(b)) ? -1 : 1));
    const tipos = Object.entries(D.TIPOS_ACTIVIDAD);
    const prods = Object.values(D.PRODUCTOS);
    abrirModal(`${cabecera('Registrar actividad')}
      <form novalidate>
        <div class="modal-body">
          ${campo('cliente', 'Cliente', `<select id="f-cliente" name="cliente"><option value="">Elige un cliente…</option>${options(clientesOrden, clienteId, (c) => [c.id, `${nombreCompleto(c)}${c.estado === 'lead' ? ' (lead)' : ''}`])}</select>`, { req: true })}
          <div class="form-row">
            ${campo('tipo', 'Tipo', `<select id="f-tipo" name="tipo">${options(tipos, tipo0, (o) => o)}</select>`, { req: true })}
            ${campo('fecha', 'Fecha', `<input id="f-fecha" name="fecha" type="date" value="${hoyISO()}" max="${hoyISO()}">`, { req: true })}
          </div>
          <div data-show="venta" class="fieldset">
            <div class="form-row">
              ${campo('producto', 'Producto', `<select id="f-producto" name="producto">${options(prods, 'b10', (p) => [p.id, `${p.nombre} · ${eur(p.precio)}`])}</select>`, { req: true })}
              ${campo('importe', 'Importe (€)', `<input id="f-importe" name="importe" type="number" min="0" step="1" value="${D.PRODUCTOS.b10.precio}">`, { req: true, hint: 'Puedes cambiarlo si aplicas un descuento.' })}
            </div>
            ${campo('pago', 'Forma de pago', `<select id="f-pago" name="pago">${options(D.METODOS_PAGO, 'Tarjeta')}</select>`)}
          </div>
          <div data-show="sesion" id="aviso-saldo"></div>
          <div data-show="contacto">${campo('resultado', 'Resultado', `<select id="f-resultado" name="resultado">${options(D.RESULTADOS, 'Positivo')}</select>`)}</div>
          ${campo('descripcion', 'Descripción', `<textarea id="f-descripcion" name="descripcion" maxlength="300" placeholder="Qué se ha hecho o hablado"></textarea>`)}
          <label class="checkbox"><input type="checkbox" name="seguir" id="f-seguir">Programar un seguimiento (crea una tarea)</label>
          <div class="fieldset" id="bloque-seguir" hidden>
            <div class="form-row">
              ${campo('ttipo', 'Tipo de tarea', `<select id="f-ttipo" name="ttipo">${options(D.TIPOS_TAREA, 'Llamada')}</select>`)}
              ${campo('tvence', 'Para cuándo', `<input id="f-tvence" name="tvence" type="date" value="${sumarDias(hoyISO(), 3)}" min="${hoyISO()}">`, { req: true })}
            </div>
            ${campo('tdesc', 'Qué hay que hacer', `<input id="f-tdesc" name="tdesc" maxlength="140" placeholder="Ej.: llamar para confirmar la renovación">`, { req: true })}
            ${campo('tprio', 'Prioridad', `<select id="f-tprio" name="tprio">${options(D.PRIORIDADES, 'media', (p) => [p, p[0].toUpperCase() + p.slice(1)])}</select>`)}
          </div>
        </div>
        <div class="modal-foot"><button class="btn btn-secondary" type="button" data-close>Cancelar</button><button class="btn btn-primary" type="submit">Guardar</button></div>
      </form>`, (m) => {
      const form = $('form', m);
      const selTipo = $('#f-tipo', m);
      const selCli = $('#f-cliente', m);
      const selProd = $('#f-producto', m);
      const actualizar = () => {
        const t = selTipo.value;
        $$('[data-show]', m).forEach((el) => {
          const k = el.getAttribute('data-show');
          el.hidden = !(k === t || (k === 'contacto' && CONTACTOS.includes(t) && t !== 'nota'));
        });
        $('label[for="f-descripcion"]', m).innerHTML = t === 'sesion' ? 'Qué se ha trabajado' : t === 'venta' ? 'Comentario (opcional)' : 'Descripción <span class="req">*</span>';
        const aviso = $('#aviso-saldo', m);
        aviso.innerHTML = '';
        if (t === 'sesion' && selCli.value) {
          const s = stats(selCli.value);
          const cl = cliente(selCli.value);
          if (cl.estado === 'lead') aviso.innerHTML = `<div class="alert-box blue">${icon('info')}<div>Es un lead: si es su sesión gratuita, elige el tipo «Sesión de prueba».</div></div>`;
          else if (s.saldo <= 0) aviso.innerHTML = `<div class="alert-box amber">${icon('alert')}<div>No le quedan sesiones de bono. La sesión se guardará y el saldo quedará en negativo hasta que registres la venta de un bono.</div></div>`;
          else aviso.innerHTML = `<div class="alert-box blue">${icon('ticket')}<div>Se descontará 1 sesión de su bono (le quedan ${s.saldo}).</div></div>`;
        }
      };
      selTipo.addEventListener('change', actualizar);
      selCli.addEventListener('change', actualizar);
      selProd.addEventListener('change', () => { $('#f-importe', m).value = D.PRODUCTOS[selProd.value].precio; });
      $('#f-seguir', m).addEventListener('change', (e) => { $('#bloque-seguir', m).hidden = !e.target.checked; });
      actualizar();
      if (clienteId) setTimeout(() => selTipo.focus(), 0);

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        limpiarErrores(form);
        const fd = new FormData(form);
        const cid = fd.get('cliente');
        const tipo = fd.get('tipo');
        const fecha = fd.get('fecha');
        const desc = String(fd.get('descripcion')).trim();
        const cl0 = cid ? cliente(cid) : null;
        const act = { id: uid('A'), clienteId: cid, fecha, tipo, descripcion: desc };
        if (tipo === 'venta') {
          const p = D.PRODUCTOS[fd.get('producto')];
          const crudo = String(fd.get('importe')).trim();
          const imp = crudo === '' ? NaN : Number(crudo);
          Object.assign(act, { producto: p.id, importe: Math.round(imp * 100) / 100, sesiones: p.sesiones, pago: fd.get('pago'), descripcion: desc || `Compra de ${p.nombre.toLowerCase()}` });
        } else if (tipo === 'sesion') {
          if (!desc) act.descripcion = 'Sesión de entrenamiento';
          if (cl0) act.entrenador = cl0.entrenador;
        } else if (tipo !== 'nota') {
          act.resultado = fd.get('resultado');
        }
        const errores = C.validarActividad(act, cl0, hoyISO());
        Object.entries(errores).forEach(([k, msg]) => marcarError(form, k, msg));
        let ok = !Object.keys(errores).length;
        let tarea = null;
        if (fd.get('seguir') === 'on') {
          const tdesc = String(fd.get('tdesc')).trim();
          const tvence = fd.get('tvence');
          if (!tdesc) { marcarError(form, 'tdesc', 'Indica qué hay que hacer.'); ok = false; }
          if (!tvence) { marcarError(form, 'tvence', 'Indica la fecha.'); ok = false; } else if (tvence < hoyISO()) { marcarError(form, 'tvence', 'La fecha no puede ser anterior a hoy.'); ok = false; }
          tarea = { id: uid('T'), clienteId: cid, tipo: fd.get('ttipo'), descripcion: tdesc, vence: tvence, prioridad: fd.get('tprio'), estado: 'pendiente', completada: null, creada: hoyISO() };
        }
        if (!ok) return enfocarPrimerError(form);

        db.actividades.push(act);
        if (tarea) db.tareas.push(tarea);
        const cl = cliente(cid);
        let msg = `${D.TIPOS_ACTIVIDAD[tipo]} ${tipo === 'email' || tipo === 'whatsapp' ? 'registrado' : 'registrada'} para ${cl.nombre}.`;
        if (tipo === 'venta' && cl.estado !== 'cliente') {
          // Un lead que compra pasa a cliente; un cliente de baja que vuelve a comprar se reactiva
          msg = cl.estado === 'lead' ? `Venta registrada: ${cl.nombre} ya es cliente.` : `Venta registrada: ${cl.nombre} vuelve a ser cliente.`;
          cl.estado = 'cliente';
        }
        if (tarea) msg += ' Tarea de seguimiento creada.';
        guardar();
        cerrarModal();
        toast(msg);
        render();
      });
    });
  }

  /* ---------- Tareas ---------- */
  const PLANTILLAS_TAREA = {
    'Renovación de bono': (c) => ({ desc: `Ofrecer a ${c.nombre} la renovación del bono`, prio: 'alta', dias: 1 }),
    'Recuperar cliente': (c) => ({ desc: `Llamar a ${c.nombre} para saber por qué no viene y proponer horario`, prio: 'alta', dias: 1 }),
    'Seguimiento de lead': (c) => ({ desc: `Llamar a ${c.nombre} para cerrar su primer bono`, prio: 'alta', dias: 1 }),
  };
  function formTarea(clienteId, tipoInicial, tareaId) {
    const tEdit = tareaId ? db.tareas.find((x) => x.id === tareaId) : null;
    if (tEdit) clienteId = tEdit.clienteId;
    const c0 = clienteId ? cliente(clienteId) : null;
    const pl = tEdit
      ? { desc: tEdit.descripcion, prio: tEdit.prioridad, vence: tEdit.vence }
      : Object.assign({ desc: '', prio: 'media', dias: 1 }, tipoInicial && c0 && PLANTILLAS_TAREA[tipoInicial] ? PLANTILLAS_TAREA[tipoInicial](c0) : {});
    const vence = pl.vence || sumarDias(hoyISO(), pl.dias);
    const tipo = tEdit ? tEdit.tipo : tipoInicial || 'Llamada';
    const clientesOrden = db.clientes.filter((c) => c.estado !== 'baja' || c.id === clienteId).slice().sort((a, b) => (norm(nombreCompleto(a)) < norm(nombreCompleto(b)) ? -1 : 1));
    abrirModal(`${cabecera(tEdit ? 'Editar tarea' : 'Nueva tarea')}
      <form novalidate>
        <div class="modal-body">
          ${campo('cliente', 'Cliente', `<select id="f-cliente" name="cliente"><option value="">Elige un cliente…</option>${options(clientesOrden, clienteId, (c) => [c.id, nombreCompleto(c)])}</select>`, { req: true })}
          ${campo('descripcion', 'Qué hay que hacer', `<input id="f-descripcion" name="descripcion" maxlength="140" value="${esc(pl.desc)}" placeholder="Ej.: llamar para ofrecer la renovación">`, { req: true })}
          <div class="form-row">
            ${campo('tipo', 'Tipo', `<select id="f-tipo" name="tipo">${options(conValor(D.TIPOS_TAREA, tipo), tipo)}</select>`)}
            ${campo('prioridad', 'Prioridad', `<select id="f-prioridad" name="prioridad">${options(D.PRIORIDADES, pl.prio, (p) => [p, p[0].toUpperCase() + p.slice(1)])}</select>`)}
          </div>
          ${campo('vence', 'Fecha límite', `<input id="f-vence" name="vence" type="date" value="${vence}" ${tEdit && tEdit.vence < hoyISO() ? '' : `min="${hoyISO()}"`}>`, { req: true })}
        </div>
        <div class="modal-foot"><button class="btn btn-secondary" type="button" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${tEdit ? 'Guardar cambios' : 'Crear tarea'}</button></div>
      </form>`, (m) => {
      const form = $('form', m);
      if (clienteId) setTimeout(() => $('#f-descripcion', m).focus(), 0);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        limpiarErrores(form);
        const fd = new FormData(form);
        const datos = { clienteId: fd.get('cliente'), tipo: fd.get('tipo'), descripcion: String(fd.get('descripcion')).trim(), vence: fd.get('vence'), prioridad: fd.get('prioridad') };
        const errores = C.validarTarea(datos, hoyISO(), tEdit ? tEdit.vence : null);
        Object.entries(errores).forEach(([k, msg]) => marcarError(form, k, msg));
        if (Object.keys(errores).length) return enfocarPrimerError(form);
        if (tEdit) {
          Object.assign(tEdit, datos);
          guardar();
          cerrarModal();
          toast('Tarea actualizada.');
        } else {
          db.tareas.push(Object.assign({ id: uid('T'), estado: 'pendiente', completada: null, creada: hoyISO() }, datos));
          guardar();
          cerrarModal();
          toast('Tarea creada. La verás en Tareas pendientes.');
        }
        render();
      });
    });
  }

  /* ---------- Descartar un lead (sale del embudo y cuenta como no convertido) ---------- */
  function formDescartar(id) {
    const c = cliente(id);
    if (!c) return;
    const pend = db.tareas.filter((t) => t.clienteId === c.id && t.estado === 'pendiente');
    const motivos = ['Precio', 'Horario', 'Distancia o ubicación', 'No contesta', 'Ha elegido otro centro', 'Otro'];
    abrirModal(`${cabecera('Descartar lead')}
      <form novalidate>
        <div class="modal-body">
          <p class="m0"><strong>${esc(nombreCompleto(c))}</strong> saldrá del embudo y pasará a «Baja». Contará como no convertido en la tasa de conversión. Si más adelante compra, se reactivará solo.</p>
          ${campo('motivo', 'Motivo', `<select id="f-motivo" name="motivo">${options(motivos, 'Precio')}</select>`)}
          ${campo('detalle', 'Detalle (opcional)', `<input id="f-detalle" name="detalle" maxlength="140" placeholder="Ej.: le pilla lejos de casa">`)}
          ${pend.length ? `<label class="checkbox"><input type="checkbox" name="cerrar" checked>Dar por cerradas sus ${plural(pend.length, 'tarea pendiente', 'tareas pendientes')}</label>` : ''}
        </div>
        <div class="modal-foot"><button class="btn btn-secondary" type="button" data-close>Cancelar</button><button class="btn btn-danger" type="submit">Descartar lead</button></div>
      </form>`, (m) => {
      $('form', m).addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const detalle = String(fd.get('detalle') || '').trim();
        const hoy = hoyISO();
        cerrarModal();
        conDeshacer(`${c.nombre} se ha descartado.`, () => {
          c.estado = 'baja';
          db.actividades.push({ id: uid('A'), clienteId: c.id, fecha: hoy, tipo: 'nota', descripcion: `Lead descartado. Motivo: ${fd.get('motivo')}${detalle ? ` (${detalle})` : ''}.` });
          if (fd.get('cerrar') === 'on') pend.forEach((t) => { t.estado = 'hecha'; t.completada = hoy; });
        });
      });
    }, true);
  }

  /* ---------- Importar leads desde el CSV del formulario web ---------- */
  function leerArchivo(file, cb) {
    if (file.size > 1024 * 1024) {
      toast('El archivo es demasiado grande (máximo 1 MB).', 'error');
      return;
    }
    const r = new FileReader();
    r.onload = () => {
      const texto = String(r.result);
      // Excel en Windows guarda a veces en ANSI: si hay caracteres rotos se vuelve a leer en ese formato
      if (texto.includes('\uFFFD')) {
        const r2 = new FileReader();
        r2.onload = () => cb(String(r2.result));
        r2.readAsText(file, 'windows-1252');
      } else cb(texto);
    };
    r.onerror = () => toast('No se ha podido leer el archivo.', 'error');
    r.readAsText(file, 'utf-8');
  }
  function formImportar() {
    abrirModal(`${cabecera('Importar leads desde un CSV')}
      <div class="modal-body">
        <p class="m0">Exporta las solicitudes del formulario web (o de una hoja de cálculo) como CSV y súbelas aquí. Columnas que reconoce: <strong>Nombre</strong>, <strong>Teléfono</strong>, Email, Objetivo, Fecha, Mensaje y Acepta promociones.</p>
        <div class="file-drop">
          <button class="btn btn-secondary" type="button" id="btn-elegir">${icon('upload')}Elegir archivo CSV</button>
          <input id="f-csv" type="file" accept=".csv,text/csv" hidden>
          <a class="link" href="ejemplos/leads_formulario_web.csv" download>Descargar archivo de ejemplo</a>
        </div>
        <div id="import-preview" aria-live="polite"></div>
      </div>
      <div class="modal-foot"><button class="btn btn-secondary" type="button" data-close>Cancelar</button><button class="btn btn-primary" type="button" id="btn-importar" disabled>Importar</button></div>`, (m) => {
      let plan = null;
      const input = $('#f-csv', m);
      $('#btn-elegir', m).addEventListener('click', () => input.click());
      input.addEventListener('change', () => {
        const f = input.files[0];
        if (!f) return;
        leerArchivo(f, (texto) => {
          plan = C.prepararImportacion(texto, db, hoyISO());
          const prev = $('#import-preview', m);
          const btn = $('#btn-importar', m);
          if (plan.error) {
            prev.innerHTML = `<div class="alert-box red">${icon('alert')}<div>${esc(plan.error)}</div></div>`;
            btn.disabled = true;
            return;
          }
          prev.innerHTML = `
            <p class="import-sum"><strong>${esc(f.name)}</strong>: ${plural(plan.total, 'fila', 'filas')} · <span class="ok">${plural(plan.nuevos.length, 'lead nuevo', 'leads nuevos')}</span> · <span class="ko">${plural(plan.omitidas.length, 'fila omitida', 'filas omitidas')}</span></p>
            ${plan.nuevos.length ? `<div class="table-wrap"><table class="table compact"><thead><tr><th>Nombre</th><th>Teléfono</th><th>Objetivo</th><th>Alta</th></tr></thead><tbody>${plan.nuevos.map((n) => `<tr><td>${esc(nombreCompleto(n.cliente))}</td><td>${esc(n.cliente.telefono)}</td><td>${esc(n.cliente.objetivo)}</td><td>${fmtFecha(n.cliente.alta)}</td></tr>`).join('')}</tbody></table></div>` : ''}
            ${plan.omitidas.length ? `<ul class="import-errors">${plan.omitidas.map((o) => `<li>Fila ${o.fila}: ${esc(o.motivo)}</li>`).join('')}</ul>` : ''}`;
          btn.disabled = !plan.nuevos.length;
          btn.textContent = plan.nuevos.length ? `Importar ${plural(plan.nuevos.length, 'lead', 'leads')}` : 'Nada que importar';
        });
      });
      $('#btn-importar', m).addEventListener('click', () => {
        if (!plan || !plan.nuevos.length) return;
        const hoy = hoyISO();
        cerrarModal();
        conDeshacer(`${plural(plan.nuevos.length, 'lead importado', 'leads importados')}, cada uno con su tarea de primer contacto.`, () => {
          plan.nuevos.forEach(({ cliente: datos, mensaje }) => {
            const nuevo = Object.assign({}, datos, { id: uid('C') });
            db.clientes.push(nuevo);
            db.actividades.push({ id: uid('A'), clienteId: nuevo.id, fecha: nuevo.alta, tipo: 'email', descripcion: `Solicitud recibida desde el formulario web${mensaje ? `: «${mensaje}»` : '.'}`, resultado: 'Positivo' });
            db.tareas.push({ id: uid('T'), clienteId: nuevo.id, tipo: 'Llamada', descripcion: 'Primer contacto: llamar en menos de 24 h', vence: hoy, prioridad: 'alta', estado: 'pendiente', completada: null, creada: hoy });
          });
        }, () => ir('#/leads'));
      });
    });
  }

  /* ---------- Copia de seguridad (los datos solo viven en este navegador) ---------- */
  function exportarCopia() {
    descargar(`impulso-crm-copia-${hoyISO()}.json`, JSON.stringify(db, null, 2), 'application/json');
    toast('Copia descargada. Guárdala en un lugar seguro: contiene datos de clientes.');
  }
  function restaurarCopia(texto) {
    let r = { ok: false };
    try { r = C.sanitizar(JSON.parse(texto)); } catch (e) { r = { ok: false }; }
    if (!r.ok) {
      toast('Ese archivo no es una copia válida del CRM.', 'error');
      return;
    }
    const d = r.db;
    confirmar({
      titulo: 'Restaurar copia de seguridad',
      mensaje: `Los datos actuales se sustituirán por los de la copia: <strong>${plural(d.clientes.length, 'ficha', 'fichas')}, ${plural(d.actividades.length, 'actividad', 'actividades')} y ${plural(d.tareas.length, 'tarea', 'tareas')}</strong>.${r.descartados ? ` Se ignorarán ${plural(r.descartados, 'registro dañado', 'registros dañados')}.` : ''}`,
      ok: 'Restaurar copia',
    }, () => conDeshacer('Copia restaurada.', () => {
      db.clientes = d.clientes;
      db.actividades = d.actividades;
      db.tareas = d.tareas;
    }, () => ir('#/panel')));
  }

  /* ---------- Atajos de teclado ---------- */
  const ATAJOS_KEY = 'impulso-atajos';
  const atajosActivos = () => { try { return localStorage.getItem(ATAJOS_KEY) !== 'off'; } catch (e) { return true; } };
  function ayudaAtajos() {
    const filas = [['/', 'Buscar un cliente'], ['N', 'Nuevo cliente'], ['A', 'Registrar actividad'], ['T', 'Nueva tarea'], ['1 – 6', 'Ir a Panel, Clientes, Leads, Tareas, Actividad o Sistemas'], ['Ctrl + Z', 'Deshacer el último cambio (mientras se ve el aviso)'], ['Esc', 'Cerrar una ventana'], ['?', 'Ver esta ayuda']];
    abrirModal(`${cabecera('Atajos de teclado')}
      <div class="modal-body">
        <table class="table compact kbd-table"><tbody>${filas.map(([k, d]) => `<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`).join('')}</tbody></table>
        <label class="checkbox"><input type="checkbox" id="f-atajos" ${atajosActivos() ? 'checked' : ''}>Activar los atajos de una sola tecla</label>
        <p class="hint m0">Puedes desactivarlos si usas un lector de pantalla o control por voz.</p>
      </div>
      <div class="modal-foot"><button class="btn btn-primary" type="button" data-close>Entendido</button></div>`, (m) => {
      $('#f-atajos', m).addEventListener('change', (e) => {
        try { localStorage.setItem(ATAJOS_KEY, e.target.checked ? 'on' : 'off'); } catch (err) { /* sin almacenamiento */ }
      });
    }, true);
  }

  /* =======================================================================
     Exportación CSV (para facturación / hoja de cálculo)
     ======================================================================= */
  function descargar(nombre, contenido, tipo) {
    const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const descargarCSV = (nombre, cabeceras, filas) => descargar(nombre, C.generarCSV(cabeceras, filas), 'text/csv;charset=utf-8');
  function exportarClientes() {
    const lista = ordenarClientes(filtrarClientes(ui.cli));
    descargarCSV(`clientes-${hoyISO()}.csv`,
      ['ID', 'Nombre', 'Apellidos', 'Teléfono', 'Email', 'Estado', 'Objetivo', 'Entrenador', 'Origen', 'Alta', 'Sesiones de bono', 'Última sesión', 'Total gastado (€)', 'Acepta promociones'],
      lista.map((c) => {
        const s = stats(c.id);
        return [c.id, c.nombre, c.apellidos, c.telefono, c.email, SEG[segmento(c)].label, c.objetivo, c.entrenador, c.origen, c.alta, c.estado === 'cliente' ? s.saldo : '', s.ultimaSesion || '', s.gastado, c.consentimiento ? 'Sí' : 'No'];
      }));
    toast(`Exportados ${lista.length} clientes a CSV.`);
  }
  function exportarMarketing() {
    const lista = db.clientes.filter((c) => c.consentimiento && c.estado !== 'baja' && c.email);
    descargarCSV(`lista-marketing-${hoyISO()}.csv`, ['Nombre', 'Apellidos', 'Email', 'Objetivo', 'Estado'],
      lista.map((c) => [c.nombre, c.apellidos, c.email, c.objetivo, SEG[segmento(c)].label]));
    toast(`Lista de marketing: ${plural(lista.length, 'contacto', 'contactos')} con permiso para recibir promociones.`);
  }
  function exportarCalendario() {
    const pend = db.tareas.filter((t) => t.estado === 'pendiente').sort((a, b) => (a.vence < b.vence ? -1 : 1));
    if (!pend.length) {
      toast('No hay tareas pendientes que exportar.');
      return;
    }
    const sello = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    descargar(`seguimientos-impulso-${hoyISO()}.ics`, C.generarICS(pend, db, sello), 'text/calendar;charset=utf-8');
    toast(`${plural(pend.length, 'tarea exportada', 'tareas exportadas')}: abre el archivo con Google Calendar u Outlook.`);
  }
  function exportarActividad() {
    const lista = filtrarActividad();
    descargarCSV(`actividad-${hoyISO()}.csv`,
      ['Fecha', 'Cliente', 'Tipo', 'Producto', 'Importe (€)', 'Forma de pago', 'Descripción', 'Resultado'],
      lista.map((a) => {
        const c = cliente(a.clienteId);
        return [a.fecha, c ? nombreCompleto(c) : '', D.TIPOS_ACTIVIDAD[a.tipo], a.tipo === 'venta' ? tituloActividad(a) : '', a.tipo === 'venta' ? a.importe : '', a.pago || '', a.descripcion || '', a.resultado || ''];
      }));
    toast(`Exportados ${lista.length} registros a CSV.`);
  }

  /* =======================================================================
     Avisos (toast)
     ======================================================================= */
  function toast(msg, tipo, accion) {
    const el = document.createElement('div');
    el.className = 'toast' + (tipo === 'error' ? ' error' : '');
    el.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
    el.innerHTML = `${icon(tipo === 'error' ? 'alert' : 'check')}<span class="toast-msg">${esc(msg)}</span>`;
    let temporizador;
    const quitar = () => { clearTimeout(temporizador); el.remove(); };
    if (accion) {
      // Solo se puede deshacer el último cambio: se retiran los botones «Deshacer» anteriores.
      $$('#toast-root .toast-btn').forEach((viejo) => viejo.closest('.toast').remove());
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-btn';
      b.textContent = accion.etiqueta;
      b.addEventListener('click', () => { quitar(); accion.fn(); });
      el.appendChild(b);
    }
    $('#toast-root').appendChild(el);
    const programar = () => { temporizador = setTimeout(quitar, accion ? 8000 : 3600); };
    el.addEventListener('mouseenter', () => clearTimeout(temporizador));
    el.addEventListener('mouseleave', programar);
    el.addEventListener('focusin', () => clearTimeout(temporizador));
    el.addEventListener('focusout', programar);
    programar();
  }

  /* Deshacer: se guarda una foto de los datos antes del cambio. Solo se puede deshacer
     si no ha habido otro cambio después (así nunca se pierde trabajo posterior). */
  function conDeshacer(msg, mutar, despues) {
    const foto = JSON.stringify({ clientes: db.clientes, actividades: db.actividades, tareas: db.tareas });
    mutar();
    guardar();
    const version = cambios;
    if (despues) despues();
    else render();
    const restaurar = () => {
      if (deshacerPendiente === restaurar) deshacerPendiente = null;
      if (cambios !== version) {
        toast('Ya no se puede deshacer: ha habido otros cambios después.', 'error');
        return;
      }
      Object.assign(db, JSON.parse(foto));
      guardar();
      render();
      toast('Cambio deshecho.');
    };
    deshacerPendiente = restaurar;
    toast(msg, null, { etiqueta: 'Deshacer', fn: restaurar });
  }

  /* =======================================================================
     Búsqueda global (barra superior)
     ======================================================================= */
  function initBusquedaGlobal() {
    const input = $('#global-search');
    const box = $('#global-results');
    if (window.matchMedia('(max-width: 760px)').matches) input.placeholder = 'Buscar cliente…';
    let sel = -1;
    let res = [];
    const cerrar = () => {
      box.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    };
    const pintar = () => {
      const q = input.value.trim();
      if (!q) return cerrar();
      res = filtrarClientes({ q, seg: 'todos', ent: '', origen: '' }).slice(0, 8);
      box.innerHTML = res.length
        ? res.map((c, i) => `<button type="button" role="option" id="gs-op-${i}" tabindex="-1" aria-selected="${i === sel}" class="${i === sel ? 'focus' : ''}" data-go="${c.id}">${avatar(c)}<span class="sr-txt"><strong>${esc(nombreCompleto(c))}</strong><span class="sr-meta">${esc(c.telefono)} · ${esc(c.objetivo)}</span></span>${badgeSeg(c)}</button>`).join('')
        : `<div class="empty" role="option" aria-disabled="true" aria-selected="false">Sin resultados para «${esc(q)}».</div>`;
      box.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      if (sel >= 0 && res.length) input.setAttribute('aria-activedescendant', `gs-op-${sel}`);
      else input.removeAttribute('aria-activedescendant');
    };
    const abrir = (id) => {
      input.value = '';
      cerrar();
      input.blur();
      ir('#/cliente/' + id);
    };
    input.addEventListener('input', () => { sel = -1; pintar(); });
    input.addEventListener('focus', pintar);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { cerrar(); return; }
      if (box.hidden) return;
      if (e.key === 'ArrowDown') { sel = Math.min(res.length - 1, sel + 1); pintar(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); pintar(); e.preventDefault(); }
      else if (e.key === 'Enter' && res.length) { abrir(res[Math.max(0, sel)].id); e.preventDefault(); }
    });
    box.addEventListener('mousedown', (e) => {
      const b = e.target.closest('[data-go]');
      if (b) { e.preventDefault(); abrir(b.getAttribute('data-go')); }
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-global')) cerrar();
    });
  }

  /* =======================================================================
     Eventos (delegación)
     ======================================================================= */
  const ACCIONES = {
    'new-client': () => formCliente(),
    'edit-client': (el) => formCliente(el.dataset.id),
    'delete-client': (el) => {
      const c = cliente(el.dataset.id);
      const nAct = db.actividades.filter((a) => a.clienteId === c.id).length;
      const nTar = db.tareas.filter((t) => t.clienteId === c.id).length;
      confirmar({ titulo: 'Eliminar cliente', mensaje: `Se eliminará la ficha de <strong>${esc(nombreCompleto(c))}</strong> junto con ${plural(nAct, 'registro', 'registros')} de actividad y ${plural(nTar, 'tarea', 'tareas')}. Los ingresos de sus ventas dejarán de contar en los indicadores. Solo podrás deshacerlo durante unos segundos.<br><br>Si solo ha dejado de venir, mejor edita la ficha y marca el estado «Baja».`, ok: 'Eliminar definitivamente' }, () => {
        conDeshacer(`Se ha eliminado la ficha de ${c.nombre}.`, () => {
          db.clientes = db.clientes.filter((x) => x.id !== c.id);
          db.actividades = db.actividades.filter((a) => a.clienteId !== c.id);
          db.tareas = db.tareas.filter((t) => t.clienteId !== c.id);
        }, () => ir('#/clientes'));
      });
    },
    'open-dup': (el) => { cerrarModal(); ir('#/cliente/' + el.dataset.id); },
    'new-activity': (el) => formActividad(el.dataset.id || clienteEnPantalla(), el.dataset.tipo),
    'delete-activity': (el) => {
      const a = db.actividades.find((x) => x.id === el.dataset.id);
      if (!a) return;
      confirmar({ titulo: 'Eliminar registro', mensaje: `¿Eliminar «${esc(tituloActividad(a))}» del ${fmtFecha(a.fecha)}?${a.tipo === 'venta' ? ` Se restarán ${eur(a.importe)} de los ingresos.` : a.tipo === 'sesion' ? ' Se devolverá 1 sesión al bono.' : ''}` }, () => {
        conDeshacer('Registro eliminado.', () => { db.actividades = db.actividades.filter((x) => x.id !== a.id); });
      });
    },
    'new-task': (el) => formTarea(el.dataset.id || clienteEnPantalla()),
    'quick-task': (el) => formTarea(el.dataset.id, el.dataset.tipo),
    'toggle-task': (el) => {
      const t = db.tareas.find((x) => x.id === el.dataset.id);
      if (!t) return;
      if (t.estado === 'pendiente') {
        conDeshacer('Tarea completada.', () => { t.estado = 'hecha'; t.completada = hoyISO(); });
      } else {
        t.estado = 'pendiente';
        t.completada = null;
        guardar();
        render();
        toast('Tarea marcada de nuevo como pendiente.');
      }
    },
    'delete-task': (el) => {
      const t = db.tareas.find((x) => x.id === el.dataset.id);
      if (!t) return;
      // Sin ventana de confirmación: el aviso permite deshacer (más rápido y igual de seguro)
      conDeshacer('Tarea eliminada.', () => { db.tareas = db.tareas.filter((x) => x.id !== t.id); });
    },
    'task-postpone': (el) => {
      const t = db.tareas.find((x) => x.id === el.dataset.id);
      if (!t) return;
      const hoy = hoyISO();
      const nueva = sumarDias(t.vence > hoy ? t.vence : hoy, 1);
      conDeshacer(`Tarea pospuesta al ${fmtFecha(nueva)}.`, () => { t.vence = nueva; });
    },
    'task-edit': (el) => formTarea(null, null, el.dataset.id),
    'lead-discard': (el) => formDescartar(el.dataset.id),
    'leads-import': () => formImportar(),
    'export-marketing': exportarMarketing,
    'export-ics': exportarCalendario,
    'backup-export': () => { cerrarMenuDatos(); exportarCopia(); },
    'backup-import': () => {
      cerrarMenuDatos();
      const input = $('#file-input');
      input.value = '';
      input.onchange = () => { if (input.files[0]) leerArchivo(input.files[0], restaurarCopia); };
      input.click();
    },
    shortcuts: () => ayudaAtajos(),
    'op-mas': () => {
      ui.panel.todo = true;
      const card = $('#oportunidades');
      if (card) card.outerHTML = cardOportunidades();
      const sexta = $$('#oportunidades .list-item .title')[MAX_OP];
      if (sexta) sexta.focus();
    },
    'op-tab': (el) => {
      ui.panel.tab = el.dataset.tab;
      ui.panel.todo = false;
      const card = $('#oportunidades');
      if (card) card.outerHTML = cardOportunidades();
      const b = $(`#op-tab-${ui.panel.tab}`);
      if (b) b.focus();
    },
    'cli-seg': (el) => { ui.cli.seg = el.dataset.seg; refrescarClientes(); },
    'cli-sort': (el) => {
      const k = el.dataset.key;
      ui.cli.dir = ui.cli.sort === k ? -ui.cli.dir : (k === 'gastado' || k === 'ultima' ? -1 : 1);
      ui.cli.sort = k;
      refrescarClientes();
    },
    'cli-clear': () => { Object.assign(ui.cli, { q: '', seg: 'todos', ent: '', origen: '' }); render(); },
    'goto-seg': (el, e) => { e.preventDefault(); Object.assign(ui.cli, { q: '', seg: el.dataset.seg, ent: '', origen: '' }); ir('#/clientes'); },
    'goto-ventas-mes': (el, e) => { e.preventDefault(); Object.assign(ui.act, { q: '', tipo: 'venta', periodo: 'mes' }); ir('#/actividad'); },
    'ficha-filtro': (el) => { ui.ficha.filtro = el.dataset.f; render(); },
    'ficha-todo': () => { ui.ficha.todo = true; render(); },
    'tareas-tab': (el) => { ui.tareas.tab = el.dataset.tab; render(); },
    'act-tipo': (el) => { ui.act.tipo = el.dataset.tipo; render(); },
    'export-clients': exportarClientes,
    'export-activity': exportarActividad,
    'reset-demo': () => { cerrarMenuDatos(); confirmar({ titulo: 'Restaurar datos de demostración', mensaje: 'Se borrarán los cambios que hayas hecho en este navegador y se volverán a cargar los 28 contactos de ejemplo.', ok: 'Restaurar' }, () => {
      db = semilla();
      persistir(db);
      cambios += 1; // invalida cualquier «Deshacer» anterior
      deshacerPendiente = null;
      idx = construirIndice();
      Object.assign(ui.cli, { q: '', seg: 'todos', ent: '', origen: '' });
      toast('Datos de demostración restaurados.');
      ir('#/panel');
    }); },
  };
  function cerrarMenuDatos() {
    const d = $('.data-menu');
    if (d) d.open = false;
  }

  function initEventos() {
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (el && ACCIONES[el.dataset.action]) {
        ACCIONES[el.dataset.action](el, e);
        return;
      }
      // fila de tabla clicable (sin pisar enlaces/botones internos)
      const tr = e.target.closest('tr[data-href]');
      if (tr && !e.target.closest('a, button')) ir(tr.dataset.href);
    });
    document.addEventListener('input', (e) => {
      const f = e.target.dataset && e.target.dataset.filter;
      if (f === 'cli-q') { ui.cli.q = e.target.value; refrescarClientes(); }
      if (f === 'act-q') { ui.act.q = e.target.value; $('#act-results').innerHTML = resultadosActividad(); }
    });
    document.addEventListener('change', (e) => {
      const f = e.target.dataset && e.target.dataset.filter;
      if (!f) return;
      const v = e.target.value;
      if (f === 'cli-ent') { ui.cli.ent = v; refrescarClientes(); }
      if (f === 'cli-origen') { ui.cli.origen = v; refrescarClientes(); }
      if (f === 'tareas-prio') { ui.tareas.prio = v; render(); }
      if (f === 'tareas-tipo') { ui.tareas.tipo = v; render(); }
      if (f === 'tareas-ent') { ui.tareas.ent = v; render(); }
      if (f === 'act-periodo') { ui.act.periodo = v; render(); }
    });
    // Tooltip del gráfico
    document.addEventListener('mouseover', (e) => {
      const g = e.target.closest && e.target.closest('[data-tip]');
      const wrap = g && g.closest('.chart-wrap');
      $$('.chart-tip').forEach((t) => { if (!wrap || !wrap.contains(t)) t.hidden = true; });
      if (!g || !wrap) return;
      const tip = $('.chart-tip', wrap);
      const r = g.querySelector('.bar-hit').getBoundingClientRect();
      const w = wrap.getBoundingClientRect();
      const bar = g.querySelector('.bar').getBoundingClientRect();
      tip.textContent = g.getAttribute('data-tip');
      tip.style.left = `${r.left - w.left + r.width / 2}px`;
      tip.style.top = `${(bar.height ? bar.top : r.bottom - 30) - w.top}px`;
      tip.hidden = false;
    });
    // Pestañas de «Acciones recomendadas»: flechas izquierda/derecha (patrón ARIA de pestañas)
    document.addEventListener('keydown', (e) => {
      const tab = e.target.closest && e.target.closest('[role="tab"][data-action="op-tab"]');
      if (!tab || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      const ids = TABS_OP.map((t) => t.id);
      const i = ids.indexOf(tab.dataset.tab);
      const sig = ids[(i + (e.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length];
      e.preventDefault();
      ACCIONES['op-tab']({ dataset: { tab: sig } });
    });
    // Atajos de teclado (se pueden desactivar en la ayuda, tecla «?»)
    document.addEventListener('keydown', (e) => {
      if ($('#modal-root').children.length) return;
      const el = e.target;
      const escribiendo = el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' && !escribiendo && deshacerPendiente) {
        e.preventDefault();
        $$('.toast .toast-btn').forEach((b) => b.closest('.toast').remove());
        deshacerPendiente();
        return;
      }
      if (escribiendo || e.ctrlKey || e.metaKey || e.altKey || !atajosActivos()) return;
      const k = e.key;
      if (k === '/') { e.preventDefault(); $('#global-search').focus(); }
      else if (k === 'n' || k === 'N') { e.preventDefault(); formCliente(); }
      else if (k === 'a' || k === 'A') { e.preventDefault(); formActividad(clienteEnPantalla()); }
      else if (k === 't' || k === 'T') { e.preventDefault(); formTarea(clienteEnPantalla()); }
      else if (k === '?') { e.preventDefault(); ayudaAtajos(); }
      else if (/^[1-6]$/.test(k)) { e.preventDefault(); ir('#/' + NAV[Number(k) - 1].id); }
    });
    window.addEventListener('hashchange', render);
    // Si otra pestaña cambia los datos, recargamos
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) { db = cargar(); idx = construirIndice(); cambios += 1; deshacerPendiente = null; render(); }
    });
  }

  /* Iconos de la estructura fija del HTML */
  function pintarIconosEstaticos() {
    $$('[data-icon]').forEach((el) => { el.innerHTML = icon(el.getAttribute('data-icon')); });
  }

  /* =======================================================================
     Arranque
     ======================================================================= */
  db = cargar();
  idx = construirIndice();
  pintarIconosEstaticos();
  initEventos();
  initBusquedaGlobal();
  render();
  if (avisoCarga) toast(avisoCarga, 'error');

  // Acceso para pruebas desde la consola del navegador (no se usa en la interfaz)
  window.__crm = {
    get db() { return db; }, calcularKPIs, segmento: (id) => segmento(cliente(id)), stats: (id) => stats(id),
    embudo: () => C.embudo(db, idx, hoyISO()), oportunidades: () => C.oportunidades(db, idx, hoyISO()),
  };
})();
