/* =========================================================================
   Impulso Estudio · CRM
   core.js · Lógica de negocio SIN interfaz

   Aquí está todo lo que se puede comprobar con pruebas automáticas:
   fechas, validaciones, saneado de los datos guardados, índice derivado,
   segmentos, indicadores (KPI), embudo de leads, acciones recomendadas,
   CSV (exportar e importar) y calendario (.ics).

   Ninguna función toca la página: reciben los datos y la fecha de "hoy"
   como parámetros. Por eso las pruebas pueden simular cualquier día.

   Funciona igual en el navegador (window.CRMCore) y en Node (require),
   sin librerías externas.
   ========================================================================= */
(function (root, factory) {
  const D = (root && root.CRM_DATA) || (typeof require === 'function' ? require('./data.js') : null);
  const Core = factory(D);
  if (typeof module === 'object' && module.exports) module.exports = Core;
  if (root) root.CRMCore = Core;
})(typeof window !== 'undefined' ? window : null, function (D) {
  'use strict';

  /* ---------------------------------------------------------------------
     Reglas del negocio (un único sitio para cambiarlas)
     --------------------------------------------------------------------- */
  const CONFIG = Object.freeze({
    STORAGE_KEY: 'impulso-crm',
    VERSION: 2,
    DIAS_NO_VUELVE: 30, // sin sesión en más de 30 días => "no vuelve"
    UMBRAL_BONO: 2, // quedan 2 sesiones o menos => avisar para renovar
    VENTANA_CONVERSION: 90, // días que mira la tasa de conversión de leads
    DIAS_LEAD_FRIO: 7, // un lead sin contacto en 7 días o más "se enfría"
    IMPORTE_MAX: 3000, // el producto más caro cuesta 720 €: más de 3.000 € es casi seguro un error
  });
  const ESTADOS_CLIENTE = ['lead', 'cliente', 'baja'];
  const ESTADOS_TAREA = ['pendiente', 'hecha'];
  const CONTACTOS = ['llamada', 'whatsapp', 'email', 'prueba', 'nota'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  /* ---------------------------------------------------------------------
     Fechas (siempre "AAAA-MM-DD" en hora local)
     --------------------------------------------------------------------- */
  const toISO = D.toISO;
  function parseISO(s) {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  function esFechaISO(s) {
    return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toISO(parseISO(s)) === s;
  }
  const diasEntre = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5); // b - a
  function sumarDias(iso, n) {
    const d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return toISO(d);
  }
  function mesClave(hoy, offset) {
    const h = parseISO(hoy);
    const d = new Date(h.getFullYear(), h.getMonth() + offset, 1);
    return { clave: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, mes: d.getMonth(), anio: d.getFullYear() };
  }
  /* Acepta 2026-12-18, 18/12/2026, 18-12-2026 y 18/12/26 */
  function leerFecha(txt) {
    const s = String(txt || '').trim().slice(0, 10);
    if (esFechaISO(s)) return s;
    const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(s);
    if (!m) return null;
    const anio = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const iso = `${anio}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return esFechaISO(iso) ? iso : null;
  }

  /* ---------------------------------------------------------------------
     Texto y formato
     --------------------------------------------------------------------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const digitos = (s) => String(s || '').replace(/\D/g, '');
  const formatearTelefono = (tel) => digitos(tel).replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3');
  const nombreCompleto = (c) => `${c.nombre} ${c.apellidos}`.trim();
  const RE_TEL = /^[6789]\d{8}$/;
  const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const eurFmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const eur = (n) => eurFmt.format(Number(n) || 0);
  function fmtFecha(iso, hoy) {
    if (!iso) return '—';
    const d = parseISO(iso);
    const base = `${d.getDate()} ${MESES[d.getMonth()]}`;
    return hoy && d.getFullYear() === parseISO(hoy).getFullYear() ? base : `${base} ${d.getFullYear()}`;
  }
  function fmtRel(iso, hoy) {
    if (!iso) return '—';
    const n = diasEntre(hoy, iso);
    if (n === 0) return 'hoy';
    if (n === -1) return 'ayer';
    if (n === 1) return 'mañana';
    if (n < 0) return `hace ${-n} días`;
    return `en ${n} días`;
  }
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  /* ---------------------------------------------------------------------
     Saneado de los datos guardados en el navegador
     localStorage lo puede modificar cualquiera desde la consola o una
     extensión: antes de usar nada se comprueba forma, tipos y referencias.
     Lo que no cumple se descarta (y se avisa) en lugar de romper la app.
     --------------------------------------------------------------------- */
  const RE_ID = /^[A-Za-z0-9_-]{1,40}$/;
  const txt = (v, max) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, max);
  function sanitizar(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.clientes) || !Array.isArray(raw.actividades) || !Array.isArray(raw.tareas)) {
      return { ok: false, descartados: 0 };
    }
    let descartados = 0;
    const idsC = new Set();
    const clientes = [];
    raw.clientes.forEach((c) => {
      if (!c || typeof c !== 'object' || !RE_ID.test(c.id) || idsC.has(c.id) || !txt(c.nombre, 40).trim() || !esFechaISO(c.alta) || !ESTADOS_CLIENTE.includes(c.estado)) {
        descartados += 1;
        return;
      }
      idsC.add(c.id);
      clientes.push({
        id: c.id, nombre: txt(c.nombre, 40).trim(), apellidos: txt(c.apellidos, 60).trim(), telefono: txt(c.telefono, 20), email: txt(c.email, 80),
        alta: c.alta, estado: c.estado, origen: txt(c.origen, 40), objetivo: txt(c.objetivo, 60), entrenador: txt(c.entrenador, 40),
        consentimiento: c.consentimiento === true, notas: txt(c.notas, 500),
      });
    });
    const idsA = new Set();
    const actividades = [];
    raw.actividades.forEach((a) => {
      if (!a || typeof a !== 'object' || !RE_ID.test(a.id) || idsA.has(a.id) || !idsC.has(a.clienteId) || !esFechaISO(a.fecha) || !Object.prototype.hasOwnProperty.call(D.TIPOS_ACTIVIDAD, a.tipo)) {
        descartados += 1;
        return;
      }
      const n = { id: a.id, clienteId: a.clienteId, fecha: a.fecha, tipo: a.tipo };
      if (a.tipo === 'venta') {
        const imp = Number(a.importe);
        const ses = Number(a.sesiones || 0);
        if (!Object.prototype.hasOwnProperty.call(D.PRODUCTOS, a.producto) || !Number.isFinite(imp) || imp < 0 || !Number.isInteger(ses) || ses < 0 || ses > 100) {
          descartados += 1;
          return;
        }
        Object.assign(n, { producto: a.producto, importe: imp, sesiones: ses, pago: txt(a.pago, 20) });
      }
      n.descripcion = txt(a.descripcion, 300);
      if ('resultado' in a) n.resultado = D.RESULTADOS.includes(a.resultado) ? a.resultado : '';
      if (a.entrenador) n.entrenador = txt(a.entrenador, 40);
      idsA.add(a.id);
      actividades.push(n);
    });
    const idsT = new Set();
    const tareas = [];
    raw.tareas.forEach((t) => {
      if (!t || typeof t !== 'object' || !RE_ID.test(t.id) || idsT.has(t.id) || !idsC.has(t.clienteId) || !esFechaISO(t.vence) || !D.PRIORIDADES.includes(t.prioridad) || !ESTADOS_TAREA.includes(t.estado) || !txt(t.descripcion, 140).trim()) {
        descartados += 1;
        return;
      }
      idsT.add(t.id);
      tareas.push({
        id: t.id, clienteId: t.clienteId, tipo: txt(t.tipo, 40), descripcion: txt(t.descripcion, 140), vence: t.vence, prioridad: t.prioridad, estado: t.estado,
        completada: t.estado === 'hecha' ? (esFechaISO(t.completada) ? t.completada : t.vence) : null,
        creada: esFechaISO(t.creada) ? t.creada : null,
      });
    });
    return {
      ok: true,
      descartados,
      db: { version: CONFIG.VERSION, anchor: esFechaISO(raw.anchor) ? raw.anchor : null, dirty: raw.dirty === true, clientes, actividades, tareas },
    };
  }

  /* ---------------------------------------------------------------------
     Índice derivado: TODO sale de los registros (nada se escribe a mano)
     --------------------------------------------------------------------- */
  function ordenActividad(a, b) {
    return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : a.id < b.id ? 1 : -1;
  }
  function construirIndice(db) {
    const m = new Map();
    db.clientes.forEach((c) => m.set(c.id, {
      acts: [], sesiones: 0, comprado: 0, gastado: 0, ventas: 0, contactos: 0,
      ultimaSesion: null, ultimoContacto: null, primeraActividad: null, primeraVenta: null, prueba: null, pendientes: [], proxima: null,
    }));
    db.actividades.forEach((a) => {
      const s = m.get(a.clienteId);
      if (!s) return;
      s.acts.push(a);
      if (a.tipo === 'sesion') {
        s.sesiones += 1;
        if (!s.ultimaSesion || a.fecha > s.ultimaSesion) s.ultimaSesion = a.fecha;
      } else if (a.tipo === 'venta') {
        s.ventas += 1;
        s.gastado += Number(a.importe) || 0;
        s.comprado += Number(a.sesiones) || 0;
        if (!s.primeraVenta || a.fecha < s.primeraVenta) s.primeraVenta = a.fecha;
      } else {
        s.contactos += 1;
        if (a.tipo === 'prueba' && (!s.prueba || a.fecha > s.prueba.fecha)) s.prueba = a;
      }
      if (!s.ultimoContacto || a.fecha > s.ultimoContacto) s.ultimoContacto = a.fecha;
      if (!s.primeraActividad || a.fecha < s.primeraActividad) s.primeraActividad = a.fecha;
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

  /* Segmento: lead / activo / no vuelve / baja */
  function diasSinVenir(c, s, hoy) {
    return diasEntre(s.ultimaSesion || c.alta, hoy); // si aún no ha venido, desde el alta
  }
  function segmento(c, s, hoy) {
    if (c.estado === 'lead') return 'lead';
    if (c.estado === 'baja') return 'baja';
    return diasSinVenir(c, s, hoy) <= CONFIG.DIAS_NO_VUELVE ? 'activo' : 'novuelve';
  }

  /* ---------------------------------------------------------------------
     Indicadores
     --------------------------------------------------------------------- */
  function sumaVentas(db, filtro) {
    return db.actividades.filter((a) => a.tipo === 'venta' && filtro(a)).reduce((t, a) => t + (Number(a.importe) || 0), 0);
  }
  function calcularKPIs(db, idx, hoy) {
    const dia = Number(hoy.slice(8));
    const actual = mesClave(hoy, 0);
    const previo = mesClave(hoy, -1);
    const clientes = db.clientes.filter((c) => c.estado === 'cliente');
    const activos = clientes.filter((c) => segmento(c, idx.get(c.id), hoy) === 'activo').length;
    const delMes = (a) => a.fecha.startsWith(actual.clave) && a.fecha <= hoy;
    return {
      totalClientes: clientes.length,
      activos,
      noVuelven: clientes.length - activos,
      ingMes: sumaVentas(db, delMes),
      ingPrevMismo: sumaVentas(db, (a) => a.fecha.startsWith(previo.clave) && Number(a.fecha.slice(8)) <= dia),
      ventasMes: db.actividades.filter((a) => a.tipo === 'venta' && delMes(a)).length,
      dia,
      mesNombre: MESES_L[actual.mes],
      mesPrevNombre: MESES_L[previo.mes],
    };
  }
  function serieIngresos(db, hoy, meses) {
    const out = [];
    for (let i = meses - 1; i >= 0; i--) {
      const m = mesClave(hoy, -i);
      out.push(Object.assign({}, m, { total: sumaVentas(db, (a) => a.fecha.startsWith(m.clave) && a.fecha <= hoy), actual: i === 0 }));
    }
    return out;
  }

  /* ---------------------------------------------------------------------
     Búsqueda y filtros de clientes
     --------------------------------------------------------------------- */
  function filtrarClientes(db, idx, f, hoy) {
    const q = norm(f.q);
    const qd = digitos(f.q);
    return db.clientes.filter((c) => {
      if (f.seg && f.seg !== 'todos' && segmento(c, idx.get(c.id), hoy) !== f.seg) return false;
      if (f.ent && c.entrenador !== f.ent) return false;
      if (f.origen && c.origen !== f.origen) return false;
      if (!q) return true;
      const texto = norm(`${c.nombre} ${c.apellidos} ${c.email} ${c.objetivo}`);
      return q.split(/\s+/).every((p) => texto.includes(p)) || (qd.length >= 3 && digitos(c.telefono).includes(qd));
    });
  }

  /* ---------------------------------------------------------------------
     Embudo de leads (reglas fijas, sin inteligencia artificial)
       Nuevo        = lead sin sesión de prueba y con 0-1 contactos
       En contacto  = lead sin sesión de prueba y con 2 o más contactos
       Prueba hecha = lead que ya ha hecho la sesión de prueba
       Ganados      = altas de los últimos 90 días que ya han comprado
       Descartados  = altas de los últimos 90 días que pasaron a baja sin comprar
     Conversión = ganados / todas las altas de los últimos 90 días
     --------------------------------------------------------------------- */
  const ETAPAS = [
    { id: 'nuevo', label: 'Nuevo', regla: 'Sin sesión de prueba y con 0-1 contactos' },
    { id: 'contacto', label: 'En contacto', regla: 'Sin sesión de prueba y con 2 o más contactos' },
    { id: 'prueba', label: 'Prueba hecha', regla: 'Ya ha hecho la sesión de prueba gratuita' },
    { id: 'ganado', label: 'Ganados (90 días)', regla: `Altas de los últimos ${CONFIG.VENTANA_CONVERSION} días que ya han comprado` },
  ];
  function etapaLead(s) {
    if (s.prueba) return 'prueba';
    return s.contactos >= 2 ? 'contacto' : 'nuevo';
  }
  function embudo(db, idx, hoy) {
    const desde = sumarDias(hoy, -CONFIG.VENTANA_CONVERSION);
    const etapas = { nuevo: [], contacto: [], prueba: [], ganado: [], descartado: [] };
    let cohorte = 0;
    const diasCierre = [];
    db.clientes.forEach((c) => {
      const s = idx.get(c.id);
      if (c.estado === 'lead') etapas[etapaLead(s)].push(c);
      if (c.alta < desde || c.alta > hoy) return;
      cohorte += 1;
      if (s.ventas > 0) {
        etapas.ganado.push(c);
        diasCierre.push(Math.max(0, diasEntre(c.alta, s.primeraVenta)));
      } else if (c.estado === 'baja') {
        etapas.descartado.push(c);
      }
    });
    const ordenAlta = (a, b) => (a.alta < b.alta ? 1 : a.alta > b.alta ? -1 : 0);
    Object.values(etapas).forEach((l) => l.sort(ordenAlta));
    return {
      etapas,
      cohorte,
      ganados: etapas.ganado.length,
      abiertos: etapas.nuevo.length + etapas.contacto.length + etapas.prueba.length,
      conversion: cohorte ? etapas.ganado.length / cohorte : 0,
      diasMediosCierre: diasCierre.length ? diasCierre.reduce((a, b) => a + b, 0) / diasCierre.length : null,
    };
  }

  /* ---------------------------------------------------------------------
     Acciones recomendadas (reglas programadas y explicadas, no IA)
       Renovar   : cliente activo con 2 sesiones o menos. Se ordena por los días
                   que tardará en gastarlas según su ritmo de las últimas 4 semanas.
       Recuperar : cliente que lleva más de 30 días sin venir. Se ordena por lo
                   que ha invertido en el estudio (más valor en juego primero).
       Leads     : lead que ya hizo la prueba o lleva 7 días o más sin contacto.
     --------------------------------------------------------------------- */
  function ritmoSemanal(s, hoy) {
    const desde = sumarDias(hoy, -28);
    const n = s.acts.filter((a) => a.tipo === 'sesion' && a.fecha > desde && a.fecha <= hoy).length;
    return n / 4;
  }
  function oportunidades(db, idx, hoy) {
    const renovar = [];
    const recuperar = [];
    const leads = [];
    db.clientes.forEach((c) => {
      const s = idx.get(c.id);
      const seg = segmento(c, s, hoy);
      if (c.estado === 'cliente' && seg === 'activo' && s.saldo <= CONFIG.UMBRAL_BONO) {
        const ritmo = ritmoSemanal(s, hoy);
        const dias = s.saldo <= 0 ? 0 : ritmo > 0 ? Math.max(1, Math.round((s.saldo / ritmo) * 7)) : null;
        renovar.push({ c, saldo: s.saldo, ritmo, dias });
      } else if (c.estado === 'cliente' && seg === 'novuelve') {
        recuperar.push({ c, diasSin: diasSinVenir(c, s, hoy), gastado: s.gastado, saldo: s.saldo });
      } else if (c.estado === 'lead') {
        const diasSinContacto = diasEntre(s.ultimoContacto || c.alta, hoy);
        if (s.prueba || diasSinContacto >= CONFIG.DIAS_LEAD_FRIO) {
          leads.push({ c, prueba: s.prueba, diasSinContacto, etapa: etapaLead(s) });
        }
      }
    });
    const nulos = (x) => (x == null ? 9999 : x);
    renovar.sort((a, b) => nulos(a.dias) - nulos(b.dias) || a.saldo - b.saldo || b.ritmo - a.ritmo);
    recuperar.sort((a, b) => b.gastado - a.gastado || a.diasSin - b.diasSin);
    leads.sort((a, b) => (a.prueba ? 0 : 1) - (b.prueba ? 0 : 1) || (a.prueba && b.prueba ? (a.prueba.fecha < b.prueba.fecha ? 1 : -1) : b.diasSinContacto - a.diasSinContacto));
    return { renovar, recuperar, leads };
  }

  /* ---------------------------------------------------------------------
     Ficha 360: resumen de la relación y próxima acción.
     Son frases hechas que se rellenan con los datos de la ficha y las
     MISMAS reglas fijas de «Acciones recomendadas». No hay IA: con los
     mismos datos sale siempre el mismo texto.
       Próxima acción = la tarea pendiente que vence antes; si no hay,
       la regla que aplica a su situación:
         lead con prueba hecha       → cerrar la venta del primer bono
         lead 7+ días sin contacto   → retomar el contacto
         otro lead                   → proponer la sesión de prueba
         activo con 2 sesiones o -   → ofrecer la renovación del bono
         30+ días sin venir          → contactar para que vuelva
         activo con bono suficiente  → nada urgente
         baja                        → nada pendiente
     --------------------------------------------------------------------- */
  const num1 = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
  function ultimoBono(s) {
    return s.acts.filter((a) => a.tipo === 'venta' && Number(a.sesiones) > 0).sort(ordenActividad)[0] || null;
  }
  function duracionBono(saldo, ritmo) {
    if (saldo <= 0) return 0;
    return ritmo > 0 ? Math.max(1, Math.round((saldo / ritmo) * 7)) : null;
  }
  const VIA = { 'Formulario web': 'por el formulario web', Instagram: 'por Instagram', 'Recomendación': 'por recomendación', 'Google Maps': 'por Google Maps', 'Paso por el estudio': 'pasando por el estudio' };
  const via = (origen) => VIA[origen] || `por «${origen}»`; // orígenes importados: se citan tal cual
  function resumenCliente(c, s, hoy) {
    const seg = segmento(c, s, hoy);
    const f = [];
    if (c.estado === 'lead') {
      f.push(`Lead desde el ${fmtFecha(c.alta, hoy)}: llegó ${via(c.origen)} con el objetivo «${String(c.objetivo).toLowerCase()}»`);
      f.push(s.prueba
        ? `Hizo la sesión de prueba ${fmtRel(s.prueba.fecha, hoy)}${s.prueba.resultado ? ` con resultado ${s.prueba.resultado.toLowerCase()}` : ''} y aún no ha comprado`
        : `${s.contactos ? `${plural(s.contactos, 'contacto', 'contactos')} hasta ahora` : 'Sin contactos todavía'}; aún no ha hecho la sesión de prueba`);
      f.push(s.ultimoContacto ? `Último contacto ${fmtRel(s.ultimoContacto, hoy)}` : `Dio sus datos ${fmtRel(c.alta, hoy)}`);
      return f.join('. ') + '.';
    }
    const ultima = s.ultimaSesion ? `última sesión ${fmtRel(s.ultimaSesion, hoy)}` : 'aún no ha venido a ninguna sesión';
    if (seg === 'baja' && !s.ventas) {
      f.push(`Lead descartado: llegó ${via(c.origen)} el ${fmtFecha(c.alta, hoy)} y no compró`);
      f.push(s.ultimoContacto ? `${plural(s.contactos, 'contacto', 'contactos')}; el último, ${fmtRel(s.ultimoContacto, hoy)}` : 'No hubo contactos registrados');
      return f.join('. ') + '.';
    }
    f.push(`${seg === 'baja' ? 'Fue cliente' : 'Cliente'} desde el ${fmtFecha(c.alta, hoy)}: ${plural(s.sesiones, 'sesión', 'sesiones')} y ${eur(s.gastado)} en total`);
    if (seg === 'baja') {
      f.push(`Está de baja; ${ultima}`);
    } else if (seg === 'novuelve') {
      f.push(`Lleva ${diasSinVenir(c, s, hoy)} días sin venir${s.ultimoContacto ? ` y el último contacto fue ${fmtRel(s.ultimoContacto, hoy)}` : ''}`);
      if (s.saldo > 0) f.push(`Tiene ${plural(s.saldo, 'sesión pagada', 'sesiones pagadas')} sin usar`);
    } else {
      const ritmo = ritmoSemanal(s, hoy);
      f.push(ritmo > 0
        ? `Entrena ${num1(ritmo)} ${ritmo === 1 ? 'vez' : 'veces'} por semana con ${c.entrenador}; ${ultima}`
        : `Entrena con ${c.entrenador}; ${ultima}`);
      const dias = duracionBono(s.saldo, ritmo);
      if (!s.comprado) f.push('Aún no ha comprado ningún bono');
      else if (s.saldo < 0) f.push(`Debe ${plural(-s.saldo, 'sesión', 'sesiones')} del bono`);
      else if (s.saldo === 0) f.push('Ha agotado el bono');
      else f.push(`Le ${s.saldo === 1 ? 'queda' : 'quedan'} ${plural(s.saldo, 'sesión', 'sesiones')}${dias ? `: a su ritmo, para unos ${plural(dias, 'día', 'días')}` : ''}`);
    }
    return f.join('. ') + '.';
  }
  function proximaAccion(c, s, hoy) {
    const seg = segmento(c, s, hoy);
    let regla;
    if (seg === 'baja') {
      regla = { id: 'baja', texto: 'Nada pendiente', motivo: s.ventas ? 'Ya no entrena en el estudio.' : 'Se descartó como lead.' };
    } else if (seg === 'lead') {
      const sinContacto = diasEntre(s.ultimoContacto || c.alta, hoy);
      if (s.prueba) regla = { id: 'cerrar', texto: 'Cerrar la venta del primer bono', motivo: `Hizo la sesión de prueba ${fmtRel(s.prueba.fecha, hoy)}: buen momento para cerrar.`, tipoTarea: 'Seguimiento de lead' };
      else if (sinContacto >= CONFIG.DIAS_LEAD_FRIO) regla = { id: 'retomar', texto: 'Retomar el contacto', motivo: `Lleva ${sinContacto} días sin contacto: se está enfriando.`, tipoTarea: 'Seguimiento de lead' };
      else regla = { id: 'prueba', texto: 'Proponer la sesión de prueba gratuita', motivo: 'Es el siguiente paso del embudo y aún no la ha hecho.', tipoTarea: 'Seguimiento de lead' };
    } else if (seg === 'novuelve') {
      regla = { id: 'recuperar', texto: 'Contactar para que vuelva', motivo: `Lleva ${diasSinVenir(c, s, hoy)} días sin venir.`, tipoTarea: 'Recuperar cliente' };
    } else if (s.saldo <= CONFIG.UMBRAL_BONO) {
      const dias = duracionBono(s.saldo, ritmoSemanal(s, hoy));
      const queda = !s.comprado ? 'Aún no ha comprado ningún bono.' : s.saldo < 0 ? `Debe ${plural(-s.saldo, 'sesión', 'sesiones')}.` : s.saldo === 0 ? 'Bono agotado.' : `Le ${s.saldo === 1 ? 'queda' : 'quedan'} ${plural(s.saldo, 'sesión', 'sesiones')}${dias ? ` (unos ${plural(dias, 'día', 'días')} a su ritmo)` : ''}.`;
      regla = { id: 'renovar', texto: s.comprado ? 'Ofrecer la renovación del bono' : 'Ofrecerle su primer bono', motivo: queda, tipoTarea: 'Renovación de bono' };
    } else {
      regla = { id: 'nada', texto: 'Nada urgente', motivo: `Viene con regularidad y le quedan ${plural(s.saldo, 'sesión', 'sesiones')} de bono.` };
    }
    const t = s.proxima;
    if (!t) return Object.assign({ origen: 'regla', tarea: null, pendientes: 0 }, regla);
    return {
      origen: 'tarea', id: regla.id, tarea: t, pendientes: s.pendientes.length, tipoTarea: regla.tipoTarea,
      texto: t.descripcion,
      estado: t.vence < hoy ? 'vencida' : t.vence === hoy ? 'hoy' : 'futura',
      motivo: regla.id === 'nada' || regla.id === 'baja' ? '' : regla.motivo,
    };
  }

  /* Posibles duplicados al dar de alta: teléfono o email iguales (bloquean
     el guardado) o el mismo nombre y primer apellido (solo un aviso: puede
     haber dos personas que se llamen igual). */
  function buscarDuplicados(datos, db, idActual) {
    const otros = db.clientes.filter((x) => x.id !== idActual);
    const tel = digitos(datos.telefono);
    const email = String(datos.email || '').trim().toLowerCase();
    const n = norm(datos.nombre);
    const ap = norm(datos.apellidos).split(/\s+/)[0];
    return {
      telefono: RE_TEL.test(tel) ? otros.find((x) => digitos(x.telefono) === tel) || null : null,
      email: RE_EMAIL.test(email) ? otros.find((x) => String(x.email).toLowerCase() === email) || null : null,
      nombre: n && ap ? otros.filter((x) => norm(x.nombre) === n && norm(x.apellidos).split(/\s+/)[0] === ap) : [],
    };
  }

  /* ---------------------------------------------------------------------
     Validaciones (devuelven { campo: 'mensaje' }; vacío = todo correcto)
     --------------------------------------------------------------------- */
  function validarCliente(datos, db, idActual, hoy, s) {
    const e = {};
    if (!datos.nombre) e.nombre = 'Escribe el nombre.';
    if (!datos.apellidos) e.apellidos = 'Escribe los apellidos.';
    const tel = digitos(datos.telefono);
    const dup = buscarDuplicados(datos, db, idActual);
    if (!RE_TEL.test(tel)) e.telefono = 'Debe ser un teléfono español de 9 cifras (empieza por 6, 7, 8 o 9).';
    else if (dup.telefono) e.telefono = `Este teléfono ya es de ${nombreCompleto(dup.telefono)}.`;
    if (datos.email && !RE_EMAIL.test(datos.email)) e.email = 'El email no tiene un formato válido.';
    else if (dup.email) e.email = `Este email ya es de ${nombreCompleto(dup.email)}.`;
    if (!esFechaISO(datos.alta)) e.alta = 'Indica la fecha de alta.';
    else if (datos.alta > hoy) e.alta = 'La fecha de alta no puede ser futura.';
    else if (s && s.primeraActividad && datos.alta > s.primeraActividad) e.alta = `Su primer registro es del ${fmtFecha(s.primeraActividad, hoy)}: el alta no puede ser posterior.`;
    if (!ESTADOS_CLIENTE.includes(datos.estado)) e.estado = 'Elige un estado.';
    else if (datos.estado === 'lead' && s && s.ventas > 0) e.estado = 'Ya tiene compras registradas: no puede volver a ser lead.';
    return e;
  }
  function validarActividad(act, cliente, hoy) {
    const e = {};
    if (!cliente) e.cliente = 'Elige un cliente.';
    if (!esFechaISO(act.fecha)) e.fecha = 'Indica la fecha.';
    else if (act.fecha > hoy) e.fecha = 'No se pueden registrar actividades futuras. Para algo pendiente, crea una tarea.';
    else if (cliente && act.fecha < cliente.alta) e.fecha = `Es anterior a su fecha de alta (${fmtFecha(cliente.alta, hoy)}).`;
    if (act.tipo === 'venta') {
      const imp = act.importe;
      if (!Number.isFinite(imp) || imp < 0) e.importe = 'Indica un importe válido (0 o más).';
      else if (imp > CONFIG.IMPORTE_MAX) e.importe = `Revisa el importe: el máximo permitido es ${eur(CONFIG.IMPORTE_MAX)} (el bono más caro cuesta ${eur(720)}).`;
    } else if (act.tipo !== 'sesion' && !String(act.descripcion || '').trim()) {
      e.descripcion = 'Describe brevemente el contacto.';
    }
    return e;
  }
  function validarTarea(t, hoy, venceOriginal) {
    const e = {};
    if (!t.clienteId) e.cliente = 'Elige un cliente.';
    if (!String(t.descripcion || '').trim()) e.descripcion = 'Describe la tarea.';
    if (!esFechaISO(t.vence)) e.vence = 'Indica la fecha límite.';
    else if (t.vence < hoy && t.vence !== venceOriginal) e.vence = 'La fecha límite no puede ser anterior a hoy.';
    return e;
  }

  /* ---------------------------------------------------------------------
     CSV: exportar (punto y coma, para Excel en español) e importar
     --------------------------------------------------------------------- */
  function celdaCSV(v) {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // evita que Excel lo ejecute como fórmula
    return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  const generarCSV = (cabeceras, filas) => '\ufeff' + [cabeceras].concat(filas).map((f) => f.map(celdaCSV).join(';')).join('\r\n');

  function parsearCSV(texto) {
    const s = String(texto || '').replace(/^\ufeff/, '');
    const primera = s.split(/\r?\n/, 1)[0] || '';
    const cuenta = (ch) => primera.split(ch).length - 1;
    const sep = [';', ',', '\t'].sort((a, b) => cuenta(b) - cuenta(a))[0];
    const filas = [];
    let fila = [];
    let celda = '';
    let comillas = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (comillas) {
        if (ch === '"' && s[i + 1] === '"') { celda += '"'; i += 1; } else if (ch === '"') comillas = false; else celda += ch;
      } else if (ch === '"') comillas = true;
      else if (ch === sep) { fila.push(celda); celda = ''; } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && s[i + 1] === '\n') i += 1;
        fila.push(celda);
        filas.push(fila);
        fila = [];
        celda = '';
      } else celda += ch;
    }
    if (celda !== '' || fila.length) { fila.push(celda); filas.push(fila); }
    return filas.map((f) => f.map((x) => x.trim())).filter((f) => f.some((x) => x !== ''));
  }

  /* Importación de leads exportados del formulario web (u hoja de cálculo) */
  const COLUMNAS = {
    nombre: ['nombre', 'name', 'nombre completo', 'first name'],
    apellidos: ['apellidos', 'apellido', 'last name'],
    telefono: ['telefono', 'movil', 'phone', 'tel'],
    email: ['email', 'correo', 'e-mail', 'correo electronico'],
    objetivo: ['objetivo', 'interes', 'que buscas'],
    fecha: ['fecha', 'date', 'fecha de envio', 'enviado'],
    mensaje: ['mensaje', 'comentario', 'message', 'comentarios'],
    origen: ['origen', 'fuente', 'source'],
    consentimiento: ['acepta promociones', 'consentimiento', 'acepta comunicaciones', 'promociones'],
  };
  const MAX_FILAS_IMPORT = 500;
  const PALABRAS_OBJETIVO = [
    [['peso', 'adelgaz'], 'Pérdida de peso'],
    [['fuerza', 'musculo', 'pesas'], 'Ganar fuerza'],
    [['espalda', 'postura', 'lumbar'], 'Dolor de espalda / postura'],
    [['carrera', 'maraton', 'correr', 'running'], 'Preparar una carrera'],
    [['rendimiento', 'deporte', 'competi'], 'Rendimiento deportivo'],
    [['movilidad', 'salud', 'mayor', '+60'], 'Salud y movilidad (+60)'],
    [['postparto', 'embarazo', 'parto'], 'Postparto'],
  ];
  function prepararImportacion(texto, db, hoy) {
    const filas = parsearCSV(texto);
    if (filas.length < 2) return { error: 'El archivo no tiene filas de datos (solo cabecera o está vacío).' };
    if (filas.length - 1 > MAX_FILAS_IMPORT) return { error: `El archivo tiene ${filas.length - 1} filas: el máximo por importación es ${MAX_FILAS_IMPORT}.` };
    const cab = filas[0].map(norm);
    const col = {};
    Object.entries(COLUMNAS).forEach(([k, alias]) => {
      const i = cab.findIndex((h) => alias.includes(h));
      if (i >= 0) col[k] = i;
    });
    if (col.nombre === undefined || (col.telefono === undefined && col.email === undefined)) {
      return { error: 'No encuentro las columnas necesarias: «Nombre» y «Teléfono» o «Email».' };
    }
    const telsUsados = new Map(db.clientes.map((c) => [digitos(c.telefono), c]));
    const emailsUsados = new Map(db.clientes.filter((c) => c.email).map((c) => [c.email.toLowerCase(), c]));
    const nuevos = [];
    const omitidas = [];
    const objetivoDe = (v) => {
      const n = norm(v);
      const exacto = D.OBJETIVOS.find((o) => norm(o) === n);
      if (exacto) return exacto;
      const clave = PALABRAS_OBJETIVO.find(([palabras]) => palabras.some((p) => n.includes(p)));
      return clave ? clave[1] : D.OBJETIVOS[0];
    };
    filas.slice(1).forEach((f, i) => {
      const fila = i + 2; // número de fila tal y como se ve en Excel
      const val = (k) => (col[k] === undefined ? '' : String(f[col[k]] || '').trim());
      let nombre = val('nombre').slice(0, 40);
      let apellidos = val('apellidos').slice(0, 60);
      if (!apellidos && nombre.includes(' ')) {
        const partes = val('nombre').split(/\s+/);
        nombre = partes.shift().slice(0, 40);
        apellidos = partes.join(' ').slice(0, 60);
      }
      let tel = digitos(val('telefono'));
      if (tel.length === 11 && tel.startsWith('34')) tel = tel.slice(2);
      const email = val('email').toLowerCase().slice(0, 80);
      if (!nombre) return omitidas.push({ fila, motivo: 'Falta el nombre.' });
      if (tel && !RE_TEL.test(tel)) return omitidas.push({ fila, motivo: `Teléfono no válido (${val('telefono')}).` });
      if (email && !RE_EMAIL.test(email)) return omitidas.push({ fila, motivo: `Email no válido (${email}).` });
      if (!tel) return omitidas.push({ fila, motivo: 'Falta el teléfono: el CRM lo necesita para poder llamar o escribir por WhatsApp.' });
      const dup = telsUsados.get(tel) || (email && emailsUsados.get(email));
      if (dup) return omitidas.push({ fila, motivo: `Ya existe: ${nombreCompleto(dup)}.` });
      let fecha = leerFecha(val('fecha')) || hoy;
      if (fecha > hoy) fecha = hoy;
      const cons = norm(val('consentimiento'));
      const c = {
        id: '', nombre, apellidos, telefono: formatearTelefono(tel), email, alta: fecha, estado: 'lead',
        origen: D.ORIGENES.find((o) => norm(o) === norm(val('origen'))) || 'Formulario web', objetivo: objetivoDe(val('objetivo')),
        entrenador: D.ENTRENADORES[nuevos.length % D.ENTRENADORES.length], consentimiento: ['si', 'sí', 'yes', 'true', '1', 'x'].includes(cons),
        notas: '',
      };
      const mensaje = val('mensaje').slice(0, 220);
      nuevos.push({ fila, cliente: c, mensaje });
      telsUsados.set(tel, c);
      if (email) emailsUsados.set(email, c);
    });
    return { nuevos, omitidas, total: filas.length - 1 };
  }

  /* ---------------------------------------------------------------------
     Calendario (.ics) con las tareas pendientes → Google Calendar, Outlook...
     Solo viaja lo imprescindible: tipo de tarea, nombre y qué hay que hacer.
     --------------------------------------------------------------------- */
  function escICS(s) {
    return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }
  /* Las líneas de un .ics no deben pasar de 75 bytes: se parten con "CRLF + espacio" */
  function plegar(linea) {
    const bytes = (ch) => { const c = ch.codePointAt(0); return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; };
    const trozos = [];
    let actual = '';
    let n = 0;
    for (const ch of linea) {
      const b = bytes(ch);
      if (n + b > 75) {
        trozos.push(actual);
        actual = ' ';
        n = 1;
      }
      actual += ch;
      n += b;
    }
    trozos.push(actual);
    return trozos.join('\r\n');
  }
  function generarICS(tareas, db, sello) {
    const compacta = (iso) => iso.replace(/-/g, '');
    const lineas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Impulso Estudio//CRM//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Seguimientos Impulso'];
    tareas.forEach((t) => {
      const c = db.clientes.find((x) => x.id === t.clienteId);
      lineas.push(
        'BEGIN:VEVENT',
        `UID:${t.id}@impulso-crm`,
        `DTSTAMP:${sello}`,
        `DTSTART;VALUE=DATE:${compacta(t.vence)}`,
        `DTEND;VALUE=DATE:${compacta(sumarDias(t.vence, 1))}`,
        plegar(`SUMMARY:${escICS(`${t.tipo}: ${c ? nombreCompleto(c) : 'cliente'}`)}`),
        plegar(`DESCRIPTION:${escICS(`${t.descripcion} (prioridad ${t.prioridad})`)}`),
        'END:VEVENT'
      );
    });
    lineas.push('END:VCALENDAR');
    return lineas.join('\r\n') + '\r\n';
  }

  return {
    CONFIG, CONTACTOS, MESES, MESES_L, ETAPAS,
    toISO, parseISO, esFechaISO, diasEntre, sumarDias, mesClave, leerFecha,
    esc, norm, digitos, formatearTelefono, nombreCompleto, eur, fmtFecha, fmtRel, plural,
    sanitizar, construirIndice, ordenActividad, segmento, diasSinVenir,
    calcularKPIs, serieIngresos, filtrarClientes, etapaLead, embudo, ritmoSemanal, oportunidades,
    ultimoBono, resumenCliente, proximaAccion, buscarDuplicados,
    validarCliente, validarActividad, validarTarea,
    celdaCSV, generarCSV, parsearCSV, prepararImportacion, generarICS,
  };
});
