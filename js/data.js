/* =========================================================================
   Impulso Estudio · CRM
   data.js · Catálogos y datos de demostración (100 % ficticios)

   Los clientes, teléfonos y correos son inventados. Los correos usan el
   dominio reservado example.com y los teléfonos no corresponden a nadie.

   Las fechas se generan RELATIVAS AL DÍA DE HOY. Así, abras el CRM cuando lo
   abras, los indicadores (ingresos del mes, clientes activos...) muestran
   datos con sentido, y las ventas salen del mismo historial que ves en las
   fichas: no hay ninguna cifra escrita a mano en el panel.
   ========================================================================= */
(function () {
  'use strict';

  /* ---------- Catálogos del negocio ---------- */
  const PRODUCTOS = {
    suelta: { id: 'suelta', nombre: 'Sesión suelta', precio: 45, sesiones: 1 },
    b5: { id: 'b5', nombre: 'Bono 5 sesiones', precio: 210, sesiones: 5 },
    b10: { id: 'b10', nombre: 'Bono 10 sesiones', precio: 390, sesiones: 10 },
    b20: { id: 'b20', nombre: 'Bono 20 sesiones', precio: 720, sesiones: 20 },
    nutri: { id: 'nutri', nombre: 'Plan nutricional', precio: 60, sesiones: 0 },
  };

  const ENTRENADORES = ['Laura', 'Dani'];
  const ORIGENES = ['Formulario web', 'Instagram', 'Recomendación', 'Google Maps', 'Paso por el estudio'];
  const OBJETIVOS = [
    'Pérdida de peso',
    'Ganar fuerza',
    'Dolor de espalda / postura',
    'Preparar una carrera',
    'Rendimiento deportivo',
    'Salud y movilidad (+60)',
    'Postparto',
  ];
  const TIPOS_ACTIVIDAD = {
    sesion: 'Sesión',
    venta: 'Venta',
    prueba: 'Sesión de prueba',
    llamada: 'Llamada',
    whatsapp: 'WhatsApp',
    email: 'Email',
    nota: 'Nota',
  };
  const RESULTADOS = ['Positivo', 'Neutro', 'Sin respuesta', 'Negativo'];
  const METODOS_PAGO = ['Tarjeta', 'Bizum', 'Efectivo'];
  const TIPOS_TAREA = ['Llamada', 'WhatsApp', 'Renovación de bono', 'Seguimiento de lead', 'Recuperar cliente', 'Revisión de objetivos'];
  const PRIORIDADES = ['alta', 'media', 'baja'];

  /* Descripciones de sesión según el objetivo del cliente */
  const RUTINAS = {
    'Pérdida de peso': ['Circuito metabólico', 'Fuerza full body', 'Intervalos en bici + core', 'Fuerza tren inferior'],
    'Ganar fuerza': ['Fuerza: sentadilla y press banca', 'Fuerza: peso muerto y dominadas', 'Hipertrofia tren superior', 'Fuerza tren inferior'],
    'Dolor de espalda / postura': ['Movilidad y core', 'Fuerza de espalda y glúteo', 'Control postural', 'Core antiextensión'],
    'Preparar una carrera': ['Fuerza para corredores', 'Técnica de carrera + pliometría', 'Prevención de lesiones', 'Core y estabilidad'],
    'Rendimiento deportivo': ['Potencia y velocidad', 'Fuerza específica', 'Agilidad y cambios de dirección', 'Prevención de lesiones'],
    'Salud y movilidad (+60)': ['Movilidad y equilibrio', 'Fuerza funcional', 'Equilibrio y marcha', 'Fuerza suave + estiramientos'],
    Postparto: ['Suelo pélvico y core', 'Fuerza progresiva', 'Core hipopresivo', 'Fuerza full body suave'],
  };

  /* ---------- Clientes ficticios ----------
     alta: días que hace que se dio de alta
     bono: producto que suele comprar
     ses:  [desde, hasta, cada]  -> entrena cada N días entre hace "desde" y hace "hasta" días
     extra: otras interacciones (d = hace cuántos días)
     tareas: en = días hasta el vencimiento (negativo = vencida); hecha = hace cuántos días se completó */
  const PERFILES = [
    // ---- Clientes que entrenan con regularidad ----
    { id: 'C01', nombre: 'Marta', apellidos: 'Sánchez Vidal', telefono: '611 204 318', origen: 'Instagram', objetivo: 'Pérdida de peso', entrenador: 'Laura', alta: 200, bono: 'b10', ses: [190, 2, 4], consentimiento: true,
      notas: 'Prefiere entrenar a primera hora (7:30). Muy constante.',
      extra: [{ tipo: 'venta', d: 40, producto: 'nutri', pago: 'Bizum' }, { tipo: 'venta', d: 10, producto: 'nutri', pago: 'Bizum' }] },
    { id: 'C02', nombre: 'Javier', apellidos: 'Molina Ruiz', telefono: '622 418 907', origen: 'Recomendación', objetivo: 'Ganar fuerza', entrenador: 'Dani', alta: 358, bono: 'b20', ses: [170, 1, 3.5], consentimiento: true,
      notas: 'Vino recomendado por Tomás Iglesias. Quiere competir en powerlifting amateur.',
      tareas: [{ tipo: 'Revisión de objetivos', en: 3, prioridad: 'media', desc: 'Planificar el bloque de preparación para su primera competición' }] },
    { id: 'C03', nombre: 'Lucía', apellidos: 'Herrero Campos', telefono: '633 517 240', origen: 'Formulario web', objetivo: 'Dolor de espalda / postura', entrenador: 'Laura', alta: 150, bono: 'b10', ses: [140, 3, 7], consentimiento: true,
      notas: 'Trabaja sentada muchas horas. Ha mejorado mucho el dolor lumbar.',
      extra: [{ tipo: 'venta', d: 2, producto: 'nutri', pago: 'Efectivo' }],
      tareas: [{ tipo: 'Revisión de objetivos', hecha: 15, prioridad: 'baja', desc: 'Revisión trimestral de objetivos y fotos de postura' }] },
    { id: 'C04', nombre: 'Andrés', apellidos: 'Pastor Gil', telefono: '644 902 115', origen: 'Google Maps', objetivo: 'Preparar una carrera', entrenador: 'Dani', alta: 120, bono: 'b10', ses: [110, 5, 5], consentimiento: false,
      notas: 'Prepara la media maratón de primavera. No quiere recibir promociones.',
      tareas: [{ tipo: 'Revisión de objetivos', en: 5, prioridad: 'baja', desc: 'Ajustar el plan de fuerza al calendario de la media maratón' }] },
    { id: 'C05', nombre: 'Carmen', apellidos: 'Navarro Soler', telefono: '655 731 486', origen: 'Recomendación', objetivo: 'Salud y movilidad (+60)', entrenador: 'Laura', alta: 430, bono: 'b20', ses: [175, 0, 3.5], consentimiento: true,
      notas: 'Clienta desde hace más de un año. Ha recomendado a dos amigas.',
      extra: [{ tipo: 'llamada', d: 6, desc: 'Llamada para felicitarla por el progreso en equilibrio. Encantada.', resultado: 'Positivo' }],
      tareas: [{ tipo: 'Llamada', hecha: 6, prioridad: 'baja', desc: 'Llamada de satisfacción trimestral' }] },
    { id: 'C06', nombre: 'Pablo', apellidos: 'Ortiz Medina', telefono: '666 145 802', origen: 'Instagram', objetivo: 'Ganar fuerza', entrenador: 'Dani', alta: 90, bono: 'b5', ses: [85, 4, 6], consentimiento: true,
      notas: 'Estudiante. Compra bonos de 5 por presupuesto.' },
    { id: 'C07', nombre: 'Elena', apellidos: 'Romero Prieto', telefono: '677 380 954', origen: 'Formulario web', objetivo: 'Postparto', entrenador: 'Laura', alta: 75, bono: 'b10', ses: [70, 2, 4], consentimiento: true,
      notas: 'Bebé de 6 meses. Viene a las 11:00.',
      tareas: [{ tipo: 'WhatsApp', en: 0, prioridad: 'media', desc: 'Enviar vídeo con los ejercicios de suelo pélvico para casa' }] },
    { id: 'C08', nombre: 'Sergio', apellidos: 'Delgado Marín', telefono: '688 263 417', origen: 'Paso por el estudio', objetivo: 'Pérdida de peso', entrenador: 'Dani', alta: 60, bono: 'b10', ses: [55, 1, 3.5], consentimiento: true,
      notas: 'Objetivo: bajar 8 kg antes del verano.',
      extra: [{ tipo: 'venta', d: 30, producto: 'nutri', pago: 'Tarjeta' }, { tipo: 'venta', d: 1, producto: 'nutri', pago: 'Tarjeta' }] },
    { id: 'C09', nombre: 'Irene', apellidos: 'Castro Aguilar', telefono: '699 504 621', origen: 'Recomendación', objetivo: 'Dolor de espalda / postura', entrenador: 'Laura', alta: 281, bono: 'b10', ses: [180, 6, 7], consentimiento: true,
      notas: 'Cambia de turno en el trabajo cada mes.',
      extra: [{ tipo: 'whatsapp', d: 2, desc: 'Pide cambiar su sesión semanal al martes por la tarde.', resultado: 'Neutro' }],
      tareas: [{ tipo: 'Llamada', en: -1, prioridad: 'media', desc: 'Confirmar el cambio de horario a martes 18:00' }] },
    { id: 'C10', nombre: 'Raúl', apellidos: 'Vega Domínguez', telefono: '610 872 339', origen: 'Google Maps', objetivo: 'Rendimiento deportivo', entrenador: 'Dani', alta: 45, bono: 'b10', ses: [40, 3, 4], consentimiento: true,
      notas: 'Juega al pádel en competición. Molestias leves en el codo.',
      extra: [{ tipo: 'email', d: 20, desc: 'Envío del informe de la valoración inicial y del plan de 8 semanas.', resultado: 'Positivo' }],
      tareas: [{ tipo: 'Renovación de bono', hecha: 20, prioridad: 'media', desc: 'Proponer bono 10 tras el primer mes' }] },
    { id: 'C11', nombre: 'Nuria', apellidos: 'Gallego Peña', telefono: '621 345 780', origen: 'Instagram', objetivo: 'Pérdida de peso', entrenador: 'Laura', alta: 30, bono: 'b10', ses: [25, 1, 3], consentimiento: true,
      notas: 'Llegó por la campaña de Instagram de septiembre.',
      extra: [{ tipo: 'whatsapp', d: 24, desc: 'Mensaje de bienvenida con horarios y normas del estudio.', resultado: 'Positivo' }],
      tareas: [{ tipo: 'WhatsApp', hecha: 24, prioridad: 'baja', desc: 'Mensaje de bienvenida' }] },
    { id: 'C12', nombre: 'Tomás', apellidos: 'Iglesias Rubio', telefono: '632 908 154', origen: 'Recomendación', objetivo: 'Salud y movilidad (+60)', entrenador: 'Dani', alta: 482, bono: 'b20', ses: [178, 8, 7], consentimiento: true,
      notas: 'Jubilado. Prótesis de cadera (2023): evitar impacto.',
      tareas: [{ tipo: 'Revisión de objetivos', en: 10, prioridad: 'baja', desc: 'Repetir test de equilibrio y comparar con el de junio' }] },
    { id: 'C13', nombre: 'Alba', apellidos: 'Fuentes Cano', telefono: '643 671 205', origen: 'Formulario web', objetivo: 'Ganar fuerza', entrenador: 'Laura', alta: 20, bono: 'b5', ses: [16, 2, 4], consentimiento: true,
      notas: 'Primera vez que entrena con pesas.',
      extra: [{ tipo: 'prueba', d: 20, desc: 'Sesión de prueba gratuita y valoración inicial.', resultado: 'Positivo' }],
      tareas: [{ tipo: 'Seguimiento de lead', hecha: 18, prioridad: 'alta', desc: 'Llamar tras la sesión de prueba para cerrar el bono' }] },
    { id: 'C14', nombre: 'Hugo', apellidos: 'Méndez Lorenzo', telefono: '654 129 863', origen: 'Paso por el estudio', objetivo: 'Preparar una carrera', entrenador: 'Dani', alta: 180, bono: 'b10', ses: [170, 12, 7], consentimiento: false,
      notas: 'Corre 10K. Viene una vez por semana.' },
    { id: 'C15', nombre: 'Silvia', apellidos: 'Morales Crespo', telefono: '665 482 017', origen: 'Recomendación', objetivo: 'Postparto', entrenador: 'Laura', alta: 100, bono: 'b5', ses: [95, 10, 10], consentimiento: true,
      notas: 'Viene cada 10 días aprox. según disponibilidad.' },
    { id: 'C16', nombre: 'Mario', apellidos: 'Cabrera Santos', telefono: '676 350 948', origen: 'Google Maps', objetivo: 'Ganar fuerza', entrenador: 'Dani', alta: 14, bono: 'b10', ses: [12, 1, 3], consentimiento: true,
      notas: 'Nuevo cliente. Muy motivado.',
      extra: [{ tipo: 'prueba', d: 14, desc: 'Sesión de prueba gratuita y valoración inicial.', resultado: 'Positivo' }] },

    // ---- Clientes que han dejado de venir (más de 30 días sin sesión) ----
    { id: 'C17', nombre: 'Cristina', apellidos: 'León Vargas', telefono: '687 214 593', origen: 'Instagram', objetivo: 'Pérdida de peso', entrenador: 'Laura', alta: 220, bono: 'b10', ses: [200, 38, 5], consentimiento: true,
      notas: 'Dejó de venir tras cambiar de trabajo.',
      extra: [{ tipo: 'whatsapp', d: 20, desc: 'Responde que está con mucho trabajo y que volverá en unas semanas.', resultado: 'Neutro' }],
      tareas: [{ tipo: 'Recuperar cliente', en: -3, prioridad: 'alta', desc: 'Llamar para ofrecer horario de mediodía' }] },
    { id: 'C18', nombre: 'Óscar', apellidos: 'Guerrero Núñez', telefono: '698 563 120', origen: 'Formulario web', objetivo: 'Ganar fuerza', entrenador: 'Dani', alta: 330, bono: 'b10', ses: [180, 52, 7], consentimiento: true,
      notas: 'Lesión de hombro jugando al fútbol (no relacionada con el estudio).',
      tareas: [{ tipo: 'Recuperar cliente', en: 2, prioridad: 'media', desc: 'Preguntar por la lesión de hombro y proponer sesión de readaptación' }] },
    { id: 'C19', nombre: 'Patricia', apellidos: 'Calvo Herrera', telefono: '612 795 436', origen: 'Recomendación', objetivo: 'Dolor de espalda / postura', entrenador: 'Laura', alta: 160, bono: 'b5', ses: [150, 45, 9], consentimiento: true,
      notas: '',
      extra: [{ tipo: 'llamada', d: 30, desc: 'Llamada para saber por qué no viene. No contesta.', resultado: 'Sin respuesta' }],
      tareas: [{ tipo: 'Llamada', hecha: 30, prioridad: 'media', desc: 'Llamar para saber por qué no viene' }] },
    { id: 'C20', nombre: 'Iván', apellidos: 'Moreno Ibáñez', telefono: '623 486 071', origen: 'Google Maps', objetivo: 'Rendimiento deportivo', entrenador: 'Dani', alta: 130, bono: 'b10', ses: [125, 70, 6], consentimiento: false,
      notas: 'Temporada de baloncesto: dice que entrena con su equipo.' },

    // ---- Leads: personas interesadas que aún no han comprado ----
    { id: 'C21', nombre: 'Rocío', apellidos: 'Benítez Pardo', telefono: '634 158 724', origen: 'Formulario web', objetivo: 'Pérdida de peso', entrenador: 'Laura', alta: 6, estado: 'lead', consentimiento: true,
      notas: 'Pidió información desde la web. Disponible por las tardes.',
      extra: [
        { tipo: 'email', d: 6, desc: 'Solicitud recibida desde el formulario web.', resultado: 'Positivo' },
        { tipo: 'llamada', d: 5, desc: 'Llamada de primer contacto. Agenda sesión de prueba.', resultado: 'Positivo' },
        { tipo: 'prueba', d: 2, desc: 'Sesión de prueba y valoración inicial. Le gustó mucho.', resultado: 'Positivo' },
      ],
      tareas: [{ tipo: 'Seguimiento de lead', en: 0, prioridad: 'alta', desc: 'Llamar para cerrar bono tras la sesión de prueba' }] },
    { id: 'C22', nombre: 'Adrián', apellidos: 'Soto Rojas', telefono: '645 207 389', origen: 'Instagram', objetivo: 'Ganar fuerza', entrenador: 'Dani', alta: 3, estado: 'lead', consentimiento: true,
      notas: '',
      extra: [{ tipo: 'whatsapp', d: 3, desc: 'Escribe por Instagram/WhatsApp preguntando precios.', resultado: 'Neutro' }],
      tareas: [{ tipo: 'Llamada', en: 1, prioridad: 'media', desc: 'Llamar para explicar bonos y ofrecer sesión de prueba' }] },
    { id: 'C23', nombre: 'Teresa', apellidos: 'Marín Cortés', telefono: '656 813 042', origen: 'Recomendación', objetivo: 'Salud y movilidad (+60)', entrenador: 'Laura', alta: 10, estado: 'lead', consentimiento: true,
      notas: 'Amiga de Carmen Navarro.',
      extra: [
        { tipo: 'llamada', d: 10, desc: 'Llama recomendada por Carmen. Agenda sesión de prueba.', resultado: 'Positivo' },
        { tipo: 'prueba', d: 7, desc: 'Sesión de prueba. Tiene dudas por el precio.', resultado: 'Neutro' },
        { tipo: 'whatsapp', d: 4, desc: 'Dice que se lo está pensando.', resultado: 'Neutro' },
      ],
      tareas: [{ tipo: 'Seguimiento de lead', en: -2, prioridad: 'alta', desc: 'Ofrecer bono 5 para empezar' }] },
    { id: 'C24', nombre: 'Gonzalo', apellidos: 'Pascual Reyes', telefono: '667 940 516', origen: 'Google Maps', objetivo: 'Preparar una carrera', entrenador: 'Dani', alta: 1, estado: 'lead', consentimiento: true,
      notas: 'Quiere preparar su primer maratón.',
      extra: [{ tipo: 'email', d: 1, desc: 'Solicitud recibida desde el formulario web.', resultado: 'Positivo' }],
      tareas: [{ tipo: 'Llamada', en: 0, prioridad: 'alta', desc: 'Primer contacto: llamar en menos de 24 h' }] },
    { id: 'C25', nombre: 'Sara', apellidos: 'Lozano Espinosa', telefono: '678 426 193', origen: 'Formulario web', objetivo: 'Postparto', entrenador: 'Laura', alta: 15, estado: 'lead', consentimiento: true,
      notas: '',
      extra: [
        { tipo: 'email', d: 15, desc: 'Solicitud recibida desde el formulario web.', resultado: 'Positivo' },
        { tipo: 'llamada', d: 14, desc: 'Primer intento de llamada. No contesta.', resultado: 'Sin respuesta' },
        { tipo: 'whatsapp', d: 12, desc: 'Mensaje con información y precios. Sin respuesta.', resultado: 'Sin respuesta' },
      ],
      tareas: [{ tipo: 'Seguimiento de lead', en: -5, prioridad: 'media', desc: 'Último intento de contacto por teléfono' }] },

    // ---- Bajas ----
    { id: 'C26', nombre: 'Manuel', apellidos: 'Herrera Blanco', telefono: '689 371 628', origen: 'Paso por el estudio', objetivo: 'Ganar fuerza', entrenador: 'Dani', alta: 356, bono: 'b10', ses: [178, 95, 7], estado: 'baja', consentimiento: false,
      notas: 'Baja: se ha mudado a otra ciudad.',
      extra: [{ tipo: 'llamada', d: 90, desc: 'Comunica la baja porque se muda de ciudad.', resultado: 'Negativo' }] },
    { id: 'C27', nombre: 'Lorena', apellidos: 'Díez Serrano', telefono: '613 529 847', origen: 'Instagram', objetivo: 'Pérdida de peso', entrenador: 'Laura', alta: 277, bono: 'b5', ses: [170, 120, 8], estado: 'baja', consentimiento: true,
      notas: 'Baja: su nuevo horario de trabajo no le permite venir.',
      extra: [{ tipo: 'whatsapp', d: 115, desc: 'Avisa de que deja de venir por cambio de horario laboral.', resultado: 'Negativo' }] },

    // ---- Lead descartado (no llegó a comprar) ----
    { id: 'C28', nombre: 'Noelia', apellidos: 'Ramos Ferrer', telefono: '624 731 058', origen: 'Instagram', objetivo: 'Pérdida de peso', entrenador: 'Laura', alta: 40, estado: 'baja', consentimiento: false,
      notas: 'Lead descartado: prefiere un gimnasio low cost cerca de casa.',
      extra: [
        { tipo: 'whatsapp', d: 40, desc: 'Escribe por Instagram preguntando precios de los bonos.', resultado: 'Neutro' },
        { tipo: 'llamada', d: 38, desc: 'Llamada para explicar el método. Agenda sesión de prueba.', resultado: 'Positivo' },
        { tipo: 'prueba', d: 35, desc: 'Sesión de prueba. Le gusta el método, pero le parece caro.', resultado: 'Neutro' },
        { tipo: 'whatsapp', d: 30, desc: 'Responde que se ha apuntado a un gimnasio low cost cerca de casa.', resultado: 'Negativo' },
      ] },
  ];

  /* ---------- Utilidades de fecha (hora local) ---------- */
  function toISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  function haceDias(hoy, n) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    d.setDate(d.getDate() - Math.round(n));
    return toISO(d);
  }
  function quitarAcentos(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function emailDe(p) {
    const ap = quitarAcentos(p.apellidos.split(' ')[0]).toLowerCase();
    return `${quitarAcentos(p.nombre).toLowerCase()}.${ap}@example.com`;
  }
  const metodoPago = (i) => METODOS_PAGO[i % METODOS_PAGO.length];

  /* ---------- Generador del conjunto de datos de demostración ----------
     Recorre el calendario de sesiones de cada cliente y, cada vez que se le
     acaba el bono, registra la venta de uno nuevo ese mismo día. Así los
     ingresos y el saldo de sesiones cuadran siempre con el historial. */
  function generarDatos(hoy) {
    hoy = hoy || new Date();
    const clientes = [];
    const actividades = [];
    const tareas = [];
    let a = 0;
    let t = 0;
    const nuevaActividad = (obj) => actividades.push(Object.assign({ id: 'A' + String(++a).padStart(4, '0') }, obj));

    PERFILES.forEach((p, idx) => {
      clientes.push({
        id: p.id,
        nombre: p.nombre,
        apellidos: p.apellidos,
        telefono: p.telefono,
        email: emailDe(p),
        alta: haceDias(hoy, p.alta),
        estado: p.estado || 'cliente',
        origen: p.origen,
        objetivo: p.objetivo,
        entrenador: p.entrenador,
        consentimiento: !!p.consentimiento,
        notas: p.notas || '',
      });

      // Sesiones + ventas de bonos
      if (p.ses) {
        const [desdeBase, hasta, cada] = p.ses;
        // Los clientes antiguos empiezan su historial unos días antes o después
        // según su posición. Así las renovaciones de bono no caen todas en las
        // mismas fechas (sin esto, algunos días de mes salían sin ninguna venta).
        const tam = PRODUCTOS[p.bono].sesiones;
        const desfase = ((idx * 13) % tam) * cada;
        const desde = p.alta > desdeBase + 5 ? Math.min(p.alta - 1, desdeBase + desfase) : desdeBase;
        // Historial completo desde el alta: se anteponen bonos enteros antes de
        // "desde". Como son bonos completos, el ciclo de compras de los últimos
        // meses (y por tanto los indicadores) no cambia.
        const bloque = tam * cada;
        const previos = Math.max(0, Math.floor((p.alta - 1 - desde) / bloque));
        const inicio = desde + previos * bloque;
        const nPrevias = previos * tam;
        const rutinas = RUTINAS[p.objetivo];
        const mod = (x, m) => ((x % m) + m) % m;
        let saldo = 0;
        for (let j = 0; ; j++) {
          const d = inicio - j * cada;
          if (d < hasta - 0.01) break;
          const n = j - nPrevias; // 0 = primera sesión del periodo reciente
          // pequeña variación determinista para que no parezca un patrón perfecto
          const jitter = j === 0 || n === 0 ? 0 : mod(n * 7 + idx * 3, 3) - 1;
          const dia = Math.max(hasta, Math.min(inicio, Math.round(d + jitter)));
          const fecha = haceDias(hoy, dia);
          if (saldo <= 0) {
            const prod = PRODUCTOS[p.bono];
            nuevaActividad({
              clienteId: p.id, fecha, tipo: 'venta', producto: prod.id, importe: prod.precio,
              sesiones: prod.sesiones, pago: metodoPago(mod(idx + n, METODOS_PAGO.length)), descripcion: `Compra de ${prod.nombre.toLowerCase()}`,
            });
            saldo += prod.sesiones;
          }
          nuevaActividad({ clienteId: p.id, fecha, tipo: 'sesion', descripcion: rutinas[mod(n, rutinas.length)], entrenador: p.entrenador });
          saldo -= 1;
        }
      }

      // Otras interacciones
      (p.extra || []).forEach((e) => {
        if (e.tipo === 'venta') {
          const prod = PRODUCTOS[e.producto];
          nuevaActividad({
            clienteId: p.id, fecha: haceDias(hoy, e.d), tipo: 'venta', producto: prod.id, importe: prod.precio,
            sesiones: prod.sesiones, pago: e.pago || 'Tarjeta', descripcion: `Compra de ${prod.nombre.toLowerCase()}`,
          });
        } else {
          nuevaActividad({ clienteId: p.id, fecha: haceDias(hoy, e.d), tipo: e.tipo, descripcion: e.desc, resultado: e.resultado || '' });
        }
      });

      // Tareas
      (p.tareas || []).forEach((x) => {
        const hecha = x.hecha !== undefined;
        tareas.push({
          id: 'T' + String(++t).padStart(3, '0'),
          clienteId: p.id,
          tipo: x.tipo,
          descripcion: x.desc,
          vence: hecha ? haceDias(hoy, x.hecha + 1) : haceDias(hoy, -x.en),
          prioridad: x.prioridad,
          estado: hecha ? 'hecha' : 'pendiente',
          completada: hecha ? haceDias(hoy, x.hecha) : null,
          creada: haceDias(hoy, Math.min(p.alta, hecha ? x.hecha + 3 : Math.max(1, x.en < 0 ? -x.en + 2 : 2))),
        });
      });
    });

    return { clientes, actividades, tareas };
  }

  const API = {
    PRODUCTOS, ENTRENADORES, ORIGENES, OBJETIVOS, TIPOS_ACTIVIDAD, RESULTADOS, METODOS_PAGO, TIPOS_TAREA, PRIORIDADES,
    generarDatos, toISO,
  };
  if (typeof window !== 'undefined') window.CRM_DATA = API; // navegador
  if (typeof module === 'object' && module.exports) module.exports = API; // Node (pruebas)
})();
