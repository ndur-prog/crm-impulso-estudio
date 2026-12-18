# 8. Comparación con las buenas prácticas de CRM (versión 2.1)

**De dónde sale.** Beatriz buscó con Perplexity qué valoran las webs especializadas en los CRM más usados (Salesforce, HubSpot, Microsoft Dynamics, Zoho, Pipedrive, monday, Freshsales, SAP, Oracle y Odoo) y qué recomiendan para una microempresa. La IA comparó ese informe con el CRM, después de usarlo a fondo en el navegador. Aquí está la decisión sobre cada punto, con su motivo.

**Criterio.** Un estudio con dos entrenadores y unos 30 contactos necesita saber rápido a quién llamar y qué vender; no necesita la complejidad de un CRM de empresa grande. El propio informe advierte de ese riesgo (automatizaciones, agentes autónomos y predicciones que una microempresa no usa).

Leyenda: ✅ ya lo tenía · ➕ añadido en la versión 2.1 · ➖ no se hace, con el motivo.

## Lo que el informe considera imprescindible

| Buena práctica | En el CRM | |
|---|---|:-:|
| Ficha que en menos de 5 segundos diga quién es, qué ha comprado, último contacto y qué toca hacer | Resumen de la relación y «Próxima acción» en la cabecera de la ficha | ➕ |
| Historial unificado de interacciones | Sesiones, ventas, llamadas, WhatsApp, emails, pruebas y notas en una sola línea de tiempo, con filtros | ✅ |
| Pipeline visual con etapas | Vista Leads en columnas (Nuevo, En contacto, Prueba hecha, Ganados) con conversión a 90 días | ✅ |
| Tarjetas con próxima acción y días sin contacto | Cada tarjeta de lead muestra días sin contacto y botones de WhatsApp, venta y descarte | ✅ |
| Siguiente acción sugerida por reglas | «Acciones recomendadas» en el panel y, desde la 2.1, también en cada ficha; las reglas se explican en pantalla | ✅ ➕ |
| Detección de duplicados antes de guardar | Aviso mientras se escribe (teléfono, email y nombre parecido) con botón para abrir la ficha existente | ➕ |
| Importación con previsualización | Importar CSV muestra qué filas entran y cuáles se omiten, y por qué, antes de confirmar | ✅ |
| Vista de lo que toca hoy | Tarjeta «Pendiente para hoy» en el panel y tareas agrupadas en Vencidas, Hoy y Próximos 7 días | ✅ |
| Alertas de inactividad | Indicador «Clientes que no vuelven» (más de 30 días) y pestaña «Recuperar» | ✅ |
| Renovaciones con cuenta atrás | «Renovar bono» calcula en cuántos días se acabará el bono según el ritmo de cada cliente | ✅ |
| Panel con indicadores que lleven a la acción | Cada indicador explica su cálculo y lleva a la lista filtrada | ✅ |
| WhatsApp con mensaje preparado | Enlaces `wa.me` con el texto escrito según el caso; una persona lo revisa y lo envía | ✅ |
| Funciona en móvil y es accesible | Menú inferior y tarjetas en móvil, tabla adaptada en portátil, Lighthouse 100 en accesibilidad | ✅ ➕ |
| Filtros útiles | Clientes por estado, entrenador y origen; tareas por prioridad, tipo y, desde la 2.1, entrenador/a | ✅ ➕ |

## Lo que el informe propone y aquí no se hace

| Propuesta | Decisión y motivo | |
|---|---|:-:|
| Campana de notificaciones | Repetiría el contador rojo de Tareas en el menú y la tarjeta «Pendiente para hoy» | ➖ |
| Calendario propio dentro del CRM | Las tareas se exportan a Google Calendar u Outlook (.ics). Un segundo calendario competiría con la agenda real del estudio | ➖ |
| Presupuestos y facturas | Los bonos tienen precio fijo y la facturación la hace la gestoría, que recibe el CSV de ventas (mapa de sistemas) | ➖ |
| Formularios web conectados | Necesitan un servidor. Hoy los leads del formulario entran por CSV; la conexión directa figura como mejora futura | ➖ |
| Vistas guardadas y columnas a medida | Con 28 fichas, la búsqueda y los filtros resuelven lo mismo con menos complejidad | ➖ |
| Fusionar fichas duplicadas | El CRM no deja crear duplicados (teléfono único), así que no hay nada que fusionar. Tendría sentido al importar de varias fuentes | ➖ |
| IA generativa: resúmenes y mensajes escritos por un modelo de lenguaje | El informe recomienda empezar por plantillas y reglas. Además, sin servidor la clave de la API quedaría visible en el navegador. El resumen de la ficha se hace con plantillas y lo dice en pantalla («automático, sin IA») | ➖ |
| Predicción de abandono, puntuación de leads con IA, agentes autónomos | Con tan pocos datos una predicción no sería fiable, y nadie podría explicar por qué la da. Las reglas fijas sí se explican | ➖ |

## Resultado

De los 14 puntos que el informe considera imprescindibles, el CRM ya cumplía 12 (3 de ellos se han mejorado) y 2 se han añadido en la versión 2.1 (ficha 360 y duplicados al escribir). Los 8 descartados lo están por duplicar algo que ya existe o por pedir un servidor o una escala que el negocio no tiene. Las mejoras están cubiertas por pruebas automáticas (P50 a P56 y U26 a U29) y comprobadas en la web publicada (ver `04_Pruebas_y_auditoria.md`).
