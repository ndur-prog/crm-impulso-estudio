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
  const STORAGE_KEY = 'impulso-crm';
  const VERSION = 1;
  const DIAS_NO_VUELVE = 30; // sin sesión en más de 30 días => "no vuelve"
  const UMBRAL_BONO = 2; // quedan 2 sesiones o menos => avisar para renovar

  /* =======================================================================
     Utilidades
     ======================================================================= */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const digitos = (s) => String(s || '').replace(/\D/g, '');

  const hoyISO = () => D.toISO(new Date());
  function parseISO(s) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const diasEntre = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5); // b - a
  function sumarDias(iso, n) {
    const d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return D.toISO(d);
  }
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function fmtFecha(iso, conAnio = true) {
    if (!iso) return '—';
    const d = parseISO(iso);
    const base = `${d.getDate()} ${MESES[d.getMonth()]}`;
    return conAnio && d.getFullYear() !== new Date().getFullYear() ? `${base} ${d.getFullYear()}` : base;
  }
  function fmtRel(iso) {
    if (!iso) return '—';
    const n = diasEntre(hoyISO(), iso);
    if (n === 0) return 'hoy';
    if (n === -1) return 'ayer';
    if (n === 1) return 'mañana';
    if (n < 0) return `hace ${-n} días`;
    return `en ${n} días`;
  }
  const eurFmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const eur = (n) => eurFmt.format(Number(n) || 0);
  const nFmt = new Intl.NumberFormat('es-ES');
  let seq = 0;
  const uid = (p) => p + Date.now().toString(36) + (++seq).toString(36);
  const nombreCompleto = (c) => `${c.nombre} ${c.apellidos}`.trim();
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
  };
  const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const TIPO_ICONO = { sesion: 'dumbbell', venta: 'euro', prueba: 'star', llamada: 'phone', whatsapp: 'message', email: 'mail', nota: 'note' };
  const CONTACTOS = ['llamada', 'whatsapp', 'email', 'prueba', 'nota'];

  /* =======================================================================
     Datos y persistencia
     ======================================================================= */
  let db;
  let idx; // índice derivado (se recalcula tras cada cambio)

  function semilla() {
    const d = D.generarDatos(new Date());
    return { version: VERSION, anchor: hoyISO(), dirty: false, clientes: d.clientes, actividades: d.actividades, tareas: d.tareas };
  }
  function esValido(s) {
    return s && s.version === VERSION && Array.isArray(s.clientes) && Array.isArray(s.actividades) && Array.isArray(s.tareas);
  }
  function cargar() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        // Si el usuario no ha tocado nada, regeneramos la demo con las fechas de hoy.
        if (esValido(s) && (s.dirty || s.anchor === hoyISO())) return s;
      }
    } catch (e) {
      console.warn('Datos guardados ilegibles; se cargan los de demostración.', e);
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
    db.dirty = true;
    if (!persistir(db)) toast('No se han podido guardar los cambios en este navegador (modo privado o sin espacio).', 'error');
    idx = construirIndice();
  }

  /* ---------- Índice derivado: todo sale de los registros ---------- */
  function construirIndice() {
    const m = new Map();
    db.clientes.forEach((c) => m.set(c.id, { acts: [], sesiones: 0, comprado: 0, gastado: 0, ultimaSesion: null, ultimoContacto: null, pendientes: [], proxima: null }));
    db.actividades.forEach((a) => {
      const s = m.get(a.clienteId);
      if (!s) return;
      s.acts.push(a);
      if (a.tipo === 'sesion') {
        s.sesiones += 1;
        if (!s.ultimaSesion || a.fecha > s.ultimaSesion) s.ultimaSesion = a.fecha;
      } else if (a.tipo === 'venta') {
        s.gastado += Number(a.importe) || 0;
        s.comprado += Number(a.sesiones) || 0;
      }
      if (!s.ultimoContacto || a.fecha > s.ultimoContacto) s.ultimoContacto = a.fecha;
    });
    db.tareas.forEach((t) => {
      const s = m.get(t.clienteId);
      if (!s || t.estado !== 'pendiente') return;
      s.pendientes.push(t);
      if (!s.proxima || t.vence < s.proxima.vence) s.proxima = t;
    });
    m.forEach((s) => {
      s.saldo = s.comprado - s.sesiones;
      s.acts.sort(ordenActividad);
    });
    return m;
  }
  function ordenActividad(a, b) {
    return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : a.id < b.id ? 1 : -1;
  }
  const cliente = (id) => db.clientes.find((c) => c.id === id);
  const stats = (id) => idx.get(id);

  /* Segmento del cliente: lead / activo / no vuelve / baja */
  function diasSinVenir(c) {
    const s = stats(c.id);
    const ref = s.ultimaSesion || c.alta; // si aún no ha venido, se cuenta desde el alta
    return diasEntre(ref, hoyISO());
  }
  function segmento(c) {
    if (c.estado === 'lead') return 'lead';
    if (c.estado === 'baja') return 'baja';
    return diasSinVenir(c) <= DIAS_NO_VUELVE ? 'activo' : 'novuelve';
  }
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
  function mesClave(offset) {
    const h = new Date();
    const d = new Date(h.getFullYear(), h.getMonth() + offset, 1);
    return { clave: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, mes: d.getMonth(), anio: d.getFullYear() };
  }
  function ingresos(filtro) {
    return db.actividades.filter((a) => a.tipo === 'venta' && filtro(a)).reduce((t, a) => t + (Number(a.importe) || 0), 0);
  }
  function calcularKPIs() {
    const hoy = hoyISO();
    const dia = Number(hoy.slice(8));
    const actual = mesClave(0);
    const previo = mesClave(-1);
    const clientes = db.clientes.filter((c) => c.estado === 'cliente');
    const activos = clientes.filter((c) => segmento(c) === 'activo').length;
    const ingMes = ingresos((a) => a.fecha.startsWith(actual.clave) && a.fecha <= hoy);
    const ingPrevMismo = ingresos((a) => a.fecha.startsWith(previo.clave) && Number(a.fecha.slice(8)) <= dia);
    return {
      totalClientes: clientes.length,
      activos,
      noVuelven: clientes.length - activos,
      ingMes,
      ingPrevMismo,
      dia,
      mesNombre: MESES_L[actual.mes],
      mesPrevNombre: MESES_L[previo.mes],
      ventasMes: db.actividades.filter((a) => a.tipo === 'venta' && a.fecha.startsWith(actual.clave) && a.fecha <= hoy).length,
    };
  }
  function serieIngresos(meses) {
    const out = [];
    for (let i = meses - 1; i >= 0; i--) {
      const m = mesClave(-i);
      out.push({ ...m, total: ingresos((a) => a.fecha.startsWith(m.clave)), actual: i === 0 });
    }
    return out;
  }

  /* =======================================================================
     Estado de la interfaz (filtros)
     ======================================================================= */
  const ui = {
    cli: { q: '', seg: 'todos', ent: '', origen: '', sort: 'nombre', dir: 1 },
    tareas: { tab: 'pendientes', prio: '', tipo: '' },
    act: { q: '', tipo: 'todo', periodo: 'mes' },
    ficha: { filtro: 'todo', todo: false, id: '' },
  };

  /* =======================================================================
     Navegación
     ======================================================================= */
  const NAV = [
    { id: 'panel', label: 'Panel', icon: 'grid' },
    { id: 'clientes', label: 'Clientes', icon: 'users' },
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
  const TITULOS = { panel: 'Panel', clientes: 'Clientes', cliente: 'Ficha de cliente', tareas: 'Tareas', actividad: 'Actividad', sistemas: 'Sistemas' };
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
      return `<a href="#/${n.id}" class="${n.id === activa ? 'active' : ''}" ${n.id === activa ? 'aria-current="page"' : ''}>${icon(n.icon)}<span>${n.label}</span>${count}</a>`;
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
    if (k.ingPrevMismo > 0) {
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

      <div class="grid grid-main" style="margin-top:16px">
        <div class="stack">
          ${cardGrafico()}
          ${cardRenovaciones()}
        </div>
        <div class="stack">
          ${cardHoy()}
          ${cardRecuperar()}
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
    return `
      <section class="card">
        <div class="card-head"><h2>Ingresos por mes <span class="sub">· últimos 6 meses</span></h2></div>
        <div class="card-body chart-wrap">
          <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ingresos por mes. ${esc(tabla)}">${grid}${barras}</svg>
          <div class="chart-tip" hidden></div>
        </div>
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

  function cardRenovaciones() {
    const lista = db.clientes
      .filter((c) => c.estado === 'cliente' && segmento(c) === 'activo' && stats(c.id).saldo <= UMBRAL_BONO)
      .sort((a, b) => stats(a.id).saldo - stats(b.id).saldo);
    const items = lista.map((c) => {
      const s = stats(c.id);
      const txt = s.saldo <= 0 ? (s.saldo === 0 ? 'Bono agotado' : `Debe ${-s.saldo} sesión${s.saldo === -1 ? '' : 'es'}`) : s.saldo === 1 ? 'Le queda 1 sesión' : `Le quedan ${s.saldo} sesiones`;
      return `<li class="list-item">
        ${avatar(c)}
        <div class="grow"><a class="title" href="#/cliente/${c.id}">${esc(nombreCompleto(c))}</a>
          <div class="meta"><span class="saldo ${s.saldo <= 0 ? 'neg' : 'low'}">${txt}</span><span>· última sesión ${fmtRel(s.ultimaSesion)}</span></div></div>
        ${botonTareaRapida(c, 'Renovación de bono')}
      </li>`;
    }).join('');
    return `
      <section class="card">
        <div class="card-head"><h2>${icon('ticket')}Bonos a punto de agotarse</h2><span class="sub">${lista.length} clientes · ${UMBRAL_BONO} sesiones o menos</span></div>
        ${lista.length ? `<ul class="list">${items}</ul>` : vacio('Ningún bono está a punto de agotarse.')}
      </section>`;
  }

  function cardHoy() {
    const hoy = hoyISO();
    const lista = db.tareas.filter((t) => t.estado === 'pendiente' && t.vence <= hoy).sort((a, b) => (a.vence < b.vence ? -1 : 1));
    return `
      <section class="card">
        <div class="card-head"><h2>${icon('tasks')}Pendiente para hoy</h2><a class="link" href="#/tareas">Ver todas</a></div>
        ${lista.length ? `<div>${lista.map((t) => itemTarea(t, true)).join('')}</div>` : vacio('No hay tareas para hoy. ¡Todo al día!')}
      </section>`;
  }

  function cardRecuperar() {
    const lista = db.clientes.filter((c) => c.estado === 'cliente' && segmento(c) === 'novuelve').sort((a, b) => diasSinVenir(a) - diasSinVenir(b));
    const items = lista.map((c) => `<li class="list-item">
        ${avatar(c)}
        <div class="grow"><a class="title" href="#/cliente/${c.id}">${esc(nombreCompleto(c))}</a>
          <div class="meta"><span class="saldo low">${diasSinVenir(c)} días sin venir</span><span>· ${esc(c.entrenador)}</span></div></div>
        ${botonTareaRapida(c, 'Recuperar cliente')}
      </li>`).join('');
    return `
      <section class="card">
        <div class="card-head"><h2>${icon('alert')}Clientes que no vuelven</h2><span class="sub">${lista.length}</span></div>
        ${lista.length ? `<ul class="list">${items}</ul>` : vacio('Todos tus clientes han venido en el último mes.')}
      </section>`;
  }

  const vacio = (txt) => `<div class="list-empty">${icon('check')}<div>${esc(txt)}</div></div>`;

  /* =======================================================================
     VISTA: Clientes
     ======================================================================= */
  function filtrarClientes(f) {
    const q = norm(f.q);
    const qd = digitos(f.q);
    return db.clientes.filter((c) => {
      if (f.seg !== 'todos' && segmento(c) !== f.seg) return false;
      if (f.ent && c.entrenador !== f.ent) return false;
      if (f.origen && c.origen !== f.origen) return false;
      if (!q) return true;
      const txt = norm(`${c.nombre} ${c.apellidos} ${c.email} ${c.objetivo}`);
      return q.split(/\s+/).every((p) => txt.includes(p)) || (qd.length >= 3 && digitos(c.telefono).includes(qd));
    });
  }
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
          <button class="btn btn-secondary" type="button" data-action="export-clients">${icon('download')}Exportar CSV</button>
          <button class="btn btn-primary" type="button" data-action="new-client">${icon('user-plus')}Nuevo cliente</button>
        </div>
      </div>
      <section class="card">
        <div class="toolbar">
          <div class="search-input"><span class="search-icon">${icon('search')}</span>
            <input type="search" id="cli-q" data-filter="cli-q" value="${esc(f.q)}" placeholder="Buscar por nombre, teléfono, email…" aria-label="Buscar en clientes" autocomplete="off"></div>
          <div class="seg" role="tablist" aria-label="Estado" id="cli-segs">${segButtons()}</div>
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
    return segs.map(([id, l, n]) => `<button type="button" role="tab" aria-selected="${ui.cli.seg === id}" class="${ui.cli.seg === id ? 'on' : ''}" data-action="cli-seg" data-seg="${id}">${l} <span class="n">${n}</span></button>`).join('');
  }
  function thSort(key, label, cls = '') {
    const on = ui.cli.sort === key;
    const arrow = on ? (ui.cli.dir === 1 ? ' ↑' : ' ↓') : '';
    return `<th class="sortable ${cls}" data-action="cli-sort" data-key="${key}" aria-sort="${on ? (ui.cli.dir === 1 ? 'ascending' : 'descending') : 'none'}">${label}${arrow}</th>`;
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
        <td>${esc(c.objetivo)}</td>
        <td>${esc(c.entrenador)}</td>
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
        <thead><tr>${thSort('nombre', 'Cliente')}${thSort('estado', 'Estado')}<th>Objetivo</th><th>Entrenador</th>${thSort('saldo', 'Bono', 'num')}${thSort('ultima', 'Última sesión', 'num')}${thSort('gastado', 'Total gastado', 'num')}${thSort('proxima', 'Próximo seguimiento')}</tr></thead>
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

    let aviso = '';
    if (seg === 'lead') {
      aviso = `<div class="alert-box blue">${icon('info')}<div class="grow"><strong>Lead:</strong> aún no ha comprado ningún bono. Cuando registres su primera venta pasará a ser cliente automáticamente.</div>
        <button class="btn btn-primary btn-sm" type="button" data-action="new-activity" data-id="${c.id}" data-tipo="venta">Registrar venta</button></div>`;
    } else if (seg === 'novuelve') {
      aviso = `<div class="alert-box amber">${icon('alert')}<div class="grow"><strong>Lleva ${diasSinVenir(c)} días sin venir.</strong> Conviene contactar para recuperarlo.</div>
        <a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="${waLink(c, `Hola ${c.nombre}, ¡te echamos de menos en Impulso! ¿Te reservamos una sesión esta semana?`)}">${icon('message')}WhatsApp</a>
        ${botonTareaRapida(c, 'Recuperar cliente')}</div>`;
    } else if (seg === 'activo' && s.saldo <= UMBRAL_BONO) {
      aviso = `<div class="alert-box amber">${icon('ticket')}<div class="grow"><strong>${s.saldo <= 0 ? 'Bono agotado.' : (s.saldo === 1 ? 'Le queda 1 sesión de bono.' : `Le quedan ${s.saldo} sesiones de bono.`)}</strong> Buen momento para ofrecer la renovación.</div>
        <a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="${waLink(c, `Hola ${c.nombre}, te queda${s.saldo === 1 ? '' : 'n'} ${Math.max(0, s.saldo)} sesión${s.saldo === 1 ? '' : 'es'} de tu bono. ¿Te lo renovamos para no perder ritmo?`)}">${icon('message')}WhatsApp</a>
        ${botonTareaRapida(c, 'Renovación de bono')}</div>`;
    }

    const saldoTxt = c.estado === 'cliente' || s.comprado > 0
      ? `<span class="${s.saldo < 0 ? 'saldo neg' : s.saldo <= UMBRAL_BONO ? 'saldo low' : ''}">${s.saldo}</span> <small>de ${s.comprado} compradas</small>`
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
              <a href="${waLink(c)}" target="_blank" rel="noopener">${icon('message')}WhatsApp</a>
            </div>
          </div>
          <div class="actions">
            <button class="btn btn-primary" type="button" data-action="new-activity" data-id="${c.id}">${icon('plus')}Registrar actividad</button>
            <button class="btn btn-secondary" type="button" data-action="new-task" data-id="${c.id}">${icon('tasks')}Nueva tarea</button>
            <button class="btn btn-secondary" type="button" data-action="edit-client" data-id="${c.id}">${icon('edit')}Editar</button>
          </div>
        </div>
        <div class="stat-row">
          <div class="stat"><div class="lbl">Sesiones de bono restantes</div><div class="val">${saldoTxt}</div></div>
          <div class="stat"><div class="lbl">Total gastado</div><div class="val">${eur(s.gastado)}</div></div>
          <div class="stat"><div class="lbl">Última sesión</div><div class="val">${s.ultimaSesion ? fmtRel(s.ultimaSesion) : '—'} <small>${s.ultimaSesion ? fmtFecha(s.ultimaSesion) : ''}</small></div></div>
          <div class="stat"><div class="lbl">Cliente desde</div><div class="val">${fmtFecha(c.alta)} <small>${s.sesiones} sesiones</small></div></div>
        </div>
      </section>
      ${aviso ? `<div style="margin-top:16px">${aviso}</div>` : ''}

      <div class="grid grid-main" style="margin-top:16px">
        <section class="card" id="historial">
          <div class="card-head"><h2>Historial</h2>
            <div class="seg" role="tablist" aria-label="Filtrar historial">${[['todo', 'Todo'], ['sesion', 'Sesiones'], ['venta', 'Ventas'], ['contacto', 'Contactos']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${ui.ficha.filtro === k}" class="${ui.ficha.filtro === k ? 'on' : ''}" data-action="ficha-filtro" data-f="${k}">${l}</button>`).join('')}</div>
          </div>
          ${timeline(s.acts)}
        </section>
        <div class="stack">
          <section class="card">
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
                <dt>Fecha de alta</dt><dd>${fmtFecha(c.alta)}</dd>
                <dt>Último contacto</dt><dd>${s.ultimoContacto ? `${fmtRel(s.ultimoContacto)}` : '—'}</dd>
                <dt>Comunicaciones</dt><dd>${c.consentimiento ? '<span class="tag green">Acepta promociones</span>' : '<span class="tag">No quiere promociones</span>'}</dd>
              </dl>
              ${c.notas ? `<div style="margin-top:14px"><div class="muted" style="font-size:12px;font-weight:600;margin-bottom:6px;color:var(--muted)">NOTAS</div><div class="notes">${esc(c.notas)}</div></div>` : ''}
            </div>
            <div class="card-foot" style="display:flex;justify-content:flex-end"><button class="btn btn-danger-ghost btn-sm" type="button" data-action="delete-client" data-id="${c.id}">${icon('trash')}Eliminar cliente</button></div>
          </section>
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
        <button class="icon-btn" type="button" title="Eliminar registro" aria-label="Eliminar registro" data-action="delete-activity" data-id="${a.id}">${icon('trash')}</button>
      </li>`).join('');
    const mas = lista.length > MAX
      ? `<div class="card-foot" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Mostrando los ${MAX} registros más recientes de ${lista.length}.</span><button class="btn btn-secondary btn-sm" type="button" data-action="ficha-todo">Ver historial completo</button></div>`
      : '';
    return `<ul class="timeline">${items}</ul>${mas}`;
  }

  /* =======================================================================
     VISTA: Tareas
     ======================================================================= */
  function itemTarea(t, mostrarCliente = true) {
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
        <button type="button" class="check${hecha ? ' on' : ''}" data-action="toggle-task" data-id="${t.id}" aria-pressed="${hecha}" aria-label="${hecha ? 'Marcar como pendiente' : 'Marcar como hecha'}" title="${hecha ? 'Marcar como pendiente' : 'Marcar como hecha'}">${icon('check')}</button>
        <div class="task-body">
          <div class="task-desc">${esc(t.descripcion)}</div>
          <div class="task-meta">
            ${mostrarCliente && c ? `<a class="link" href="#/cliente/${c.id}">${esc(nombreCompleto(c))}</a>` : ''}
            <span class="tag">${esc(t.tipo)}</span>
            ${badgePrio(t.prioridad)}
            ${due}
          </div>
        </div>
        <button class="icon-btn" type="button" title="Eliminar tarea" aria-label="Eliminar tarea" data-action="delete-task" data-id="${t.id}">${icon('trash')}</button>
      </div>`;
  }
  function vistaTareas() {
    const f = ui.tareas;
    const hoy = hoyISO();
    const en7 = sumarDias(hoy, 7);
    const pasa = (t) => (!f.prio || t.prioridad === f.prio) && (!f.tipo || t.tipo === f.tipo);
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
    const nVencidas = grupos[0][1].length;
    return `
      <div class="page-head">
        <div><h1>Seguimientos y tareas</h1><p>${pend.length} pendientes${nVencidas ? ` · <strong style="color:var(--red)">${nVencidas} vencidas</strong>` : ''} · marca la casilla cuando la hayas hecho.</p></div>
        <div class="actions"><button class="btn btn-primary" type="button" data-action="new-task">${icon('plus')}Nueva tarea</button></div>
      </div>
      <section class="card">
        <div class="toolbar">
          <div class="seg" role="tablist">
            <button type="button" role="tab" aria-selected="${f.tab === 'pendientes'}" class="${f.tab === 'pendientes' ? 'on' : ''}" data-action="tareas-tab" data-tab="pendientes">Pendientes <span class="n">${pend.length}</span></button>
            <button type="button" role="tab" aria-selected="${f.tab === 'hechas'}" class="${f.tab === 'hechas' ? 'on' : ''}" data-action="tareas-tab" data-tab="hechas">Completadas <span class="n">${hechas.length}</span></button>
          </div>
          <select class="sel" data-filter="tareas-prio" aria-label="Prioridad">${optP}</select>
          <select class="sel" data-filter="tareas-tipo" aria-label="Tipo de tarea">${optT}</select>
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
          <div class="seg" role="tablist" aria-label="Tipo">${[['todo', 'Todo'], ['sesion', 'Sesiones'], ['venta', 'Ventas'], ['contacto', 'Contactos']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${f.tipo === k}" class="${f.tipo === k ? 'on' : ''}" data-action="act-tipo" data-tipo="${k}">${l}</button>`).join('')}</div>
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
  const SISTEMAS_IN = [
    { t: 'Formulario web e Instagram', s: 'Nuevos interesados (leads)', f: 'leads nuevos', e: 'manual' },
    { t: 'Agenda de reservas', s: 'Sesiones y sesiones de prueba', f: 'sesiones hechas', e: 'manual' },
    { t: 'WhatsApp y email', s: 'Conversaciones con clientes', f: 'contactos', e: 'manual' },
  ];
  const SISTEMAS_OUT = [
    { t: 'Facturación y gestoría', s: 'Ventas, cobros y facturas', f: 'ventas (CSV)', e: 'real' },
    { t: 'Recordatorios WhatsApp', s: 'Renovaciones y recuperación', f: 'avisos', e: 'real' },
    { t: 'Email marketing', s: 'Campañas y novedades', f: 'con permiso', e: 'futuro' },
  ];
  const ESTADO_SIS = {
    real: { label: 'Funciona en el CRM', color: '#059669', dash: '' },
    manual: { label: 'Se registra a mano', color: '#d97706', dash: '7 5' },
    futuro: { label: 'Mejora futura (API)', color: '#94a3b8', dash: '2 5' },
  };
  function mapaSistemas() {
    const W = 1100, H = 480;
    const bw = 250, bh = 96, gap = 30, top = 78;
    const xL = 24, xR = W - 24 - bw;
    const cw = 270, ch = 300, cx = (W - cw) / 2, cy = top + (3 * bh + 2 * gap - ch) / 2;
    const anclaCRM = (i) => cy + 75 + i * 75;
    const box = (x, y, it) => {
      const e = ESTADO_SIS[it.e];
      return `<g>
        <rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="12" fill="#fff" stroke="#e2e8f0" stroke-width="1.5"/>
        <text x="${x + 18}" y="${y + 31}" font-size="16" font-weight="700" fill="#0f172a">${esc(it.t)}</text>
        <text x="${x + 18}" y="${y + 53}" font-size="13" fill="#475569">${esc(it.s)}</text>
        <circle cx="${x + 22}" cy="${y + 74}" r="4.5" fill="${e.color}"/>
        <text x="${x + 33}" y="${y + 78}" font-size="12" font-weight="600" fill="${e.color === '#94a3b8' ? '#64748b' : e.color}">${e.label}</text>
      </g>`;
    };
    const flecha = (x1, y1, x2, y2, it) => {
      const e = ESTADO_SIS[it.e];
      const mx = (x1 + x2) / 2;
      return `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${e.color}" stroke-width="2.4" ${e.dash ? `stroke-dasharray="${e.dash}"` : ''} marker-end="url(#arr-${it.e})"/>`;
    };
    const etiqueta = (x1, y1, x2, y2, it) => {
      const e = ESTADO_SIS[it.e];
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const w = it.f.length * 7 + 18;
      return `<g><rect x="${mx - w / 2}" y="${my - 12}" width="${w}" height="24" rx="12" fill="#fff" stroke="${e.color}" stroke-width="1.2"/>
        <text x="${mx}" y="${my + 4.5}" font-size="12" font-weight="600" fill="#334155" text-anchor="middle">${esc(it.f)}</text></g>`;
    };
    const conexiones = [];
    SISTEMAS_IN.forEach((it, i) => conexiones.push([xL + bw, top + i * (bh + gap) + bh / 2, cx - 6, anclaCRM(i), it]));
    SISTEMAS_OUT.forEach((it, i) => conexiones.push([cx + cw, anclaCRM(i), xR - 6, top + i * (bh + gap) + bh / 2, it]));
    let s = `<svg class="sysmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa de sistemas: tres fuentes alimentan el CRM y el CRM alimenta tres sistemas" font-family="Inter, system-ui, sans-serif">
      <defs>${Object.entries(ESTADO_SIS).map(([k, e]) => `<marker id="arr-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${e.color}"/></marker>`).join('')}</defs>
      <rect x="0" y="0" width="${W}" height="${H}" rx="16" fill="#f8fafc"/>
      <text x="${xL}" y="48" font-size="12.5" font-weight="700" fill="#64748b" letter-spacing="1">FUENTES QUE ALIMENTAN EL CRM</text>
      <text x="${xR + bw}" y="48" font-size="12.5" font-weight="700" fill="#64748b" letter-spacing="1" text-anchor="end">SISTEMAS QUE RECIBEN DATOS</text>`;
    conexiones.forEach((c) => (s += flecha(...c)));
    SISTEMAS_IN.forEach((it, i) => (s += box(xL, top + i * (bh + gap), it)));
    SISTEMAS_OUT.forEach((it, i) => (s += box(xR, top + i * (bh + gap), it)));
    s += `<g>
      <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="18" fill="#0f172a" stroke="#059669" stroke-width="3"/>
      <text x="${cx + cw / 2}" y="${cy + 46}" font-size="25" font-weight="800" fill="#fff" text-anchor="middle">CRM Impulso</text>
      <text x="${cx + cw / 2}" y="${cy + 70}" font-size="13" fill="#94a3b8" text-anchor="middle">el centro de la información</text>
      ${['Fichas de clientes', 'Sesiones y bonos', 'Ventas', 'Tareas y seguimientos', 'Indicadores'].map((m, i) => `
        <rect x="${cx + 30}" y="${cy + 92 + i * 38}" width="${cw - 60}" height="29" rx="8" fill="#1e293b"/>
        <text x="${cx + cw / 2}" y="${cy + 111 + i * 38}" font-size="13" fill="#e2e8f0" text-anchor="middle" font-weight="500">${m}</text>`).join('')}
    </g>`;
    conexiones.forEach((c) => (s += etiqueta(...c)));
    s += '</svg>';
    return s;
  }
  function vistaSistemas() {
    const filas = [
      ['Formulario web e Instagram', 'Entrada', 'Nombre, teléfono, email, objetivo, origen', ESTADO_SIS.manual, 'Hoy: se da de alta el lead con «Nuevo cliente» (origen = Formulario web). Futuro: el formulario enviaría el lead al CRM por webhook.'],
      ['Agenda de reservas', 'Entrada', 'Sesiones realizadas, sesiones de prueba, entrenador', ESTADO_SIS.manual, 'Hoy: se registra la sesión en «Registrar actividad» y descuenta del bono. Futuro: sincronización con la agenda online.'],
      ['WhatsApp y email', 'Entrada', 'Contactos con el cliente y su resultado', ESTADO_SIS.manual, 'Hoy: se anota el contacto (tipo y resultado) y, si hace falta, se crea la tarea de seguimiento.'],
      ['Facturación y gestoría', 'Salida', 'Ventas: fecha, cliente, producto, importe, forma de pago', ESTADO_SIS.real, 'Hoy: Actividad → Ventas → «Exportar CSV» genera el fichero para el programa de facturación o la gestoría.'],
      ['Recordatorios WhatsApp', 'Salida', 'Avisos de renovación de bono y de recuperación', ESTADO_SIS.real, 'Hoy: el botón WhatsApp de la ficha abre el chat con el mensaje ya escrito. El envío lo confirma una persona.'],
      ['Email marketing', 'Salida', 'Clientes que aceptan promociones (RGPD)', ESTADO_SIS.futuro, 'El CRM ya guarda el consentimiento. Futuro: enviar la lista a una herramienta de email marketing.'],
    ];
    return `
      <div class="page-head"><div><h1>Mapa de sistemas</h1><p>Cómo encaja el CRM con el resto de herramientas del estudio y qué parte funciona ya.</p></div></div>
      <section class="card">
        <div class="card-body">${mapaSistemas()}
          <div class="legend-row" style="margin-top:12px">${Object.values(ESTADO_SIS).map((e) => `<span><i style="border-color:${e.color};border-top-style:${e.dash ? (e.dash.startsWith('2') ? 'dotted' : 'dashed') : 'solid'}"></i>${e.label}</span>`).join('')}</div>
        </div>
      </section>
      <section class="card" style="margin-top:16px">
        <div class="card-head"><h2>Detalle de cada conexión</h2></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Sistema</th><th>Sentido</th><th>Datos que circulan</th><th>Estado</th><th>Cómo funciona</th></tr></thead>
          <tbody>${filas.map(([s, dir, d, e, c]) => `<tr><td><strong>${s}</strong></td><td>${dir}</td><td class="muted">${d}</td><td><span class="badge" style="color:${e.color === '#94a3b8' ? '#475569' : e.color};background:${e.color}1a">${e.label}</span></td><td class="muted" style="min-width:260px">${c}</td></tr>`).join('')}</tbody>
        </table></div>
      </section>`;
  }

  const VIEWS = { panel: vistaPanel, clientes: vistaClientes, cliente: vistaCliente, tareas: vistaTareas, actividad: vistaActividad, sistemas: vistaSistemas };

  /* =======================================================================
     Modales y formularios
     ======================================================================= */
  let cerrarModalActual = null;
  function abrirModal(html, alMontar, sm) {
    cerrarModal();
    const root = $('#modal-root');
    const previo = document.activeElement;
    root.innerHTML = `<div class="modal-backdrop" data-backdrop><div class="modal${sm ? ' sm' : ''}" role="dialog" aria-modal="true">${html}</div></div>`;
    const modal = $('.modal', root);
    const onKey = (e) => {
      if (e.key === 'Escape') cerrarModal();
    };
    document.addEventListener('keydown', onKey);
    root.querySelector('[data-backdrop]').addEventListener('mousedown', (e) => {
      if (e.target.hasAttribute('data-backdrop')) cerrarModal();
    });
    $$('[data-close]', root).forEach((b) => b.addEventListener('click', cerrarModal));
    cerrarModalActual = () => {
      document.removeEventListener('keydown', onKey);
      root.innerHTML = '';
      if (previo && previo.focus) previo.focus({ preventScroll: true });
    };
    if (alMontar) alMontar(modal);
    const primero = $('input:not([type=hidden]):not([type=checkbox]), select, textarea, button.btn-primary, button.btn-danger', modal);
    if (primero) primero.focus();
  }
  function cerrarModal() {
    if (cerrarModalActual) {
      const f = cerrarModalActual;
      cerrarModalActual = null;
      f();
    }
  }
  const cabecera = (t) => `<div class="modal-head"><h2>${t}</h2><button class="icon-btn" type="button" data-close aria-label="Cerrar">${icon('x')}</button></div>`;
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
    abrirModal(`${cabecera(esc(titulo))}<div class="modal-body"><p style="margin:0">${mensaje}</p></div>
      <div class="modal-foot"><button class="btn btn-secondary" type="button" data-close>Cancelar</button><button class="btn btn-danger" type="button" data-ok>${esc(ok)}</button></div>`,
    (m) => m.querySelector('[data-ok]').addEventListener('click', () => {
      cerrarModal();
      accion();
    }), true);
  }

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
          <div class="form-row">
            ${campo('estado', 'Estado', `<select id="f-estado" name="estado">${options(estados, v.estado, (o) => o)}</select>`)}
            ${campo('entrenador', 'Entrenador/a', `<select id="f-entrenador" name="entrenador">${options(D.ENTRENADORES, v.entrenador)}</select>`)}
          </div>
          <div class="form-row">
            ${campo('objetivo', 'Objetivo', `<select id="f-objetivo" name="objetivo">${options(D.OBJETIVOS, v.objetivo)}</select>`)}
            ${campo('origen', 'Cómo nos conoció', `<select id="f-origen" name="origen">${options(D.ORIGENES, v.origen)}</select>`)}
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
      form.addEventListener('submit', (e) => {
        e.preventDefault();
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
        let ok = true;
        if (!datos.nombre) { marcarError(form, 'nombre', 'Escribe el nombre.'); ok = false; }
        if (!datos.apellidos) { marcarError(form, 'apellidos', 'Escribe los apellidos.'); ok = false; }
        const tel = digitos(datos.telefono);
        if (!/^[6789]\d{8}$/.test(tel)) { marcarError(form, 'telefono', 'Debe ser un teléfono español de 9 cifras (empieza por 6, 7, 8 o 9).'); ok = false; }
        else if (db.clientes.some((x) => x.id !== (c && c.id) && digitos(x.telefono) === tel)) { marcarError(form, 'telefono', 'Ya hay otro cliente con este teléfono.'); ok = false; }
        if (datos.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(datos.email)) { marcarError(form, 'email', 'El email no tiene un formato válido.'); ok = false; }
        else if (datos.email && db.clientes.some((x) => x.id !== (c && c.id) && x.email === datos.email)) { marcarError(form, 'email', 'Ya hay otro cliente con este email.'); ok = false; }
        if (!datos.alta) { marcarError(form, 'alta', 'Indica la fecha de alta.'); ok = false; }
        else if (datos.alta > hoyISO()) { marcarError(form, 'alta', 'La fecha de alta no puede ser futura.'); ok = false; }
        if (!ok) return enfocarPrimerError(form);
        datos.telefono = tel.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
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
        let ok = true;
        if (!cid) { marcarError(form, 'cliente', 'Elige un cliente.'); ok = false; }
        if (!fecha) { marcarError(form, 'fecha', 'Indica la fecha.'); ok = false; }
        else if (fecha > hoyISO()) { marcarError(form, 'fecha', 'No se pueden registrar actividades futuras. Para algo pendiente, crea una tarea.'); ok = false; }
        const act = { id: uid('A'), clienteId: cid, fecha, tipo, descripcion: desc };
        if (tipo === 'venta') {
          const p = D.PRODUCTOS[fd.get('producto')];
          const imp = Number(fd.get('importe'));
          if (!(imp >= 0) || String(fd.get('importe')).trim() === '') { marcarError(form, 'importe', 'Indica un importe válido (0 o más).'); ok = false; }
          Object.assign(act, { producto: p.id, importe: Math.round(imp * 100) / 100, sesiones: p.sesiones, pago: fd.get('pago'), descripcion: desc || `Compra de ${p.nombre.toLowerCase()}` });
        } else if (tipo === 'sesion') {
          if (!desc) act.descripcion = 'Sesión de entrenamiento';
          const cl = cid && cliente(cid);
          if (cl) act.entrenador = cl.entrenador;
        } else {
          if (!desc) { marcarError(form, 'descripcion', 'Describe brevemente el contacto.'); ok = false; }
          if (tipo !== 'nota') act.resultado = fd.get('resultado');
        }
        let tarea = null;
        if (fd.get('seguir') === 'on') {
          const tdesc = String(fd.get('tdesc')).trim();
          const tvence = fd.get('tvence');
          if (!tdesc) { marcarError(form, 'tdesc', 'Indica qué hay que hacer.'); ok = false; }
          if (!tvence) { marcarError(form, 'tvence', 'Indica la fecha.'); ok = false; }
          tarea = { id: uid('T'), clienteId: cid, tipo: fd.get('ttipo'), descripcion: tdesc, vence: tvence, prioridad: fd.get('tprio'), estado: 'pendiente', completada: null, creada: hoyISO() };
        }
        if (!ok) return enfocarPrimerError(form);

        db.actividades.push(act);
        if (tarea) db.tareas.push(tarea);
        const cl = cliente(cid);
        let msg = `${D.TIPOS_ACTIVIDAD[tipo]} registrada para ${cl.nombre}.`;
        if (tipo === 'venta' && cl.estado === 'lead') {
          cl.estado = 'cliente';
          msg = `Venta registrada: ${cl.nombre} ya es cliente.`;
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
  };
  function formTarea(clienteId, tipoInicial) {
    const c0 = clienteId ? cliente(clienteId) : null;
    const pl = tipoInicial && c0 && PLANTILLAS_TAREA[tipoInicial] ? PLANTILLAS_TAREA[tipoInicial](c0) : { desc: '', prio: 'media', dias: 1 };
    const clientesOrden = db.clientes.filter((c) => c.estado !== 'baja' || c.id === clienteId).slice().sort((a, b) => (norm(nombreCompleto(a)) < norm(nombreCompleto(b)) ? -1 : 1));
    abrirModal(`${cabecera('Nueva tarea')}
      <form novalidate>
        <div class="modal-body">
          ${campo('cliente', 'Cliente', `<select id="f-cliente" name="cliente"><option value="">Elige un cliente…</option>${options(clientesOrden, clienteId, (c) => [c.id, nombreCompleto(c)])}</select>`, { req: true })}
          ${campo('descripcion', 'Qué hay que hacer', `<input id="f-descripcion" name="descripcion" maxlength="140" value="${esc(pl.desc)}" placeholder="Ej.: llamar para ofrecer la renovación">`, { req: true })}
          <div class="form-row">
            ${campo('tipo', 'Tipo', `<select id="f-tipo" name="tipo">${options(D.TIPOS_TAREA, tipoInicial || 'Llamada')}</select>`)}
            ${campo('prioridad', 'Prioridad', `<select id="f-prioridad" name="prioridad">${options(D.PRIORIDADES, pl.prio, (p) => [p, p[0].toUpperCase() + p.slice(1)])}</select>`)}
          </div>
          ${campo('vence', 'Fecha límite', `<input id="f-vence" name="vence" type="date" value="${sumarDias(hoyISO(), pl.dias)}">`, { req: true })}
        </div>
        <div class="modal-foot"><button class="btn btn-secondary" type="button" data-close>Cancelar</button><button class="btn btn-primary" type="submit">Crear tarea</button></div>
      </form>`, (m) => {
      const form = $('form', m);
      if (clienteId) setTimeout(() => $('#f-descripcion', m).focus(), 0);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        limpiarErrores(form);
        const fd = new FormData(form);
        const t = {
          id: uid('T'), clienteId: fd.get('cliente'), tipo: fd.get('tipo'), descripcion: String(fd.get('descripcion')).trim(),
          vence: fd.get('vence'), prioridad: fd.get('prioridad'), estado: 'pendiente', completada: null, creada: hoyISO(),
        };
        let ok = true;
        if (!t.clienteId) { marcarError(form, 'cliente', 'Elige un cliente.'); ok = false; }
        if (!t.descripcion) { marcarError(form, 'descripcion', 'Describe la tarea.'); ok = false; }
        if (!t.vence) { marcarError(form, 'vence', 'Indica la fecha límite.'); ok = false; }
        if (!ok) return enfocarPrimerError(form);
        db.tareas.push(t);
        guardar();
        cerrarModal();
        toast(t.vence < hoyISO() ? 'Tarea creada (ya aparece como vencida).' : 'Tarea creada. La verás en Tareas pendientes.');
        render();
      });
    });
  }

  /* =======================================================================
     Exportación CSV (para facturación / hoja de cálculo)
     ======================================================================= */
  function descargarCSV(nombre, cabeceras, filas) {
    const celda = (v) => {
      let s = String(v == null ? '' : v);
      if (/^[=+\-@]/.test(s)) s = "'" + s; // evita fórmulas al abrir en Excel
      return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = '\ufeff' + [cabeceras, ...filas].map((f) => f.map(celda).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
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
  function toast(msg, tipo) {
    const el = document.createElement('div');
    el.className = 'toast' + (tipo === 'error' ? ' error' : '');
    el.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
    el.innerHTML = `${icon(tipo === 'error' ? 'alert' : 'check')}<span>${esc(msg)}</span>`;
    $('#toast-root').appendChild(el);
    setTimeout(() => el.remove(), 3600);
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
    const pintar = () => {
      const q = input.value.trim();
      if (!q) { box.hidden = true; return; }
      res = filtrarClientes({ q, seg: 'todos', ent: '', origen: '' }).slice(0, 8);
      box.innerHTML = res.length
        ? res.map((c, i) => `<button type="button" role="option" class="${i === sel ? 'focus' : ''}" data-go="${c.id}">${avatar(c)}<span style="flex:1;min-width:0"><strong>${esc(nombreCompleto(c))}</strong><div class="sr-meta">${esc(c.telefono)} · ${esc(c.objetivo)}</div></span>${badgeSeg(c)}</button>`).join('')
        : `<div class="empty">Sin resultados para «${esc(q)}».</div>`;
      box.hidden = false;
    };
    const abrir = (id) => {
      input.value = '';
      box.hidden = true;
      input.blur();
      ir('#/cliente/' + id);
    };
    input.addEventListener('input', () => { sel = -1; pintar(); });
    input.addEventListener('focus', pintar);
    input.addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'ArrowDown') { sel = Math.min(res.length - 1, sel + 1); pintar(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); pintar(); e.preventDefault(); }
      else if (e.key === 'Enter' && res.length) { abrir(res[Math.max(0, sel)].id); e.preventDefault(); }
      else if (e.key === 'Escape') { box.hidden = true; }
    });
    box.addEventListener('mousedown', (e) => {
      const b = e.target.closest('[data-go]');
      if (b) { e.preventDefault(); abrir(b.getAttribute('data-go')); }
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-global')) box.hidden = true;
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
      confirmar({ titulo: 'Eliminar cliente', mensaje: `Se eliminará la ficha de <strong>${esc(nombreCompleto(c))}</strong> junto con ${nAct} registros de actividad y ${nTar} tareas. Los ingresos de sus ventas dejarán de contar en los indicadores. Esta acción no se puede deshacer.<br><br>Si solo ha dejado de venir, mejor edita la ficha y marca el estado «Baja».`, ok: 'Eliminar definitivamente' }, () => {
        db.clientes = db.clientes.filter((x) => x.id !== c.id);
        db.actividades = db.actividades.filter((a) => a.clienteId !== c.id);
        db.tareas = db.tareas.filter((t) => t.clienteId !== c.id);
        guardar();
        toast(`Se ha eliminado la ficha de ${c.nombre}.`);
        ir('#/clientes');
      });
    },
    'new-activity': (el) => formActividad(el.dataset.id, el.dataset.tipo),
    'delete-activity': (el) => {
      const a = db.actividades.find((x) => x.id === el.dataset.id);
      if (!a) return;
      confirmar({ titulo: 'Eliminar registro', mensaje: `¿Eliminar «${esc(tituloActividad(a))}» del ${fmtFecha(a.fecha)}?${a.tipo === 'venta' ? ` Se restarán ${eur(a.importe)} de los ingresos.` : a.tipo === 'sesion' ? ' Se devolverá 1 sesión al bono.' : ''}` }, () => {
        db.actividades = db.actividades.filter((x) => x.id !== a.id);
        guardar();
        toast('Registro eliminado.');
        render();
      });
    },
    'new-task': (el) => formTarea(el.dataset.id),
    'quick-task': (el) => formTarea(el.dataset.id, el.dataset.tipo),
    'toggle-task': (el) => {
      const t = db.tareas.find((x) => x.id === el.dataset.id);
      if (!t) return;
      if (t.estado === 'pendiente') {
        t.estado = 'hecha';
        t.completada = hoyISO();
        toast('Tarea completada.');
      } else {
        t.estado = 'pendiente';
        t.completada = null;
        toast('Tarea marcada de nuevo como pendiente.');
      }
      guardar();
      render();
    },
    'delete-task': (el) => {
      const t = db.tareas.find((x) => x.id === el.dataset.id);
      if (!t) return;
      confirmar({ titulo: 'Eliminar tarea', mensaje: `¿Eliminar la tarea «${esc(t.descripcion)}»?` }, () => {
        db.tareas = db.tareas.filter((x) => x.id !== t.id);
        guardar();
        toast('Tarea eliminada.');
        render();
      });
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
    'reset-demo': () => confirmar({ titulo: 'Restaurar datos de demostración', mensaje: 'Se borrarán los cambios que hayas hecho en este navegador y se volverán a cargar los 27 clientes de ejemplo.', ok: 'Restaurar' }, () => {
      db = semilla();
      persistir(db);
      idx = construirIndice();
      Object.assign(ui.cli, { q: '', seg: 'todos', ent: '', origen: '' });
      toast('Datos de demostración restaurados.');
      ir('#/panel');
    }),
  };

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
    window.addEventListener('hashchange', render);
    // Si otra pestaña cambia los datos, recargamos
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) { db = cargar(); idx = construirIndice(); render(); }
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

  // Acceso para pruebas desde la consola del navegador (no se usa en la interfaz)
  window.__crm = { get db() { return db; }, calcularKPIs, segmento: (id) => segmento(cliente(id)), stats: (id) => stats(id) };
})();
