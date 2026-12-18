# 4. Pruebas y auditorías

## 4.1 Batería de pruebas funcionales

Las pruebas son **automáticas y reales**: un script (`tests/funcional.js`) abre el CRM en Google Chrome con Playwright, pulsa los botones, rellena los formularios y comprueba el resultado, igual que lo haría una persona. Se pueden repetir en cualquier momento.

**Última ejecución:** 18 dic 2026. **30/30 superadas en local.** **Versión publicada (https://crm-impulso-estudio.vercel.app): 20/20 superadas.** En la URL pública se repitieron, desde el navegador de la app de Claude, las pruebas que tocan datos, indicadores, navegación, persistencia y móvil; se comprobó además que el código publicado es idéntico al del repositorio (mismo hash SHA-256 de los tres ficheros). Las marcadas con «—» solo se ejecutaron en local con el mismo código.

| ID | Prueba | Resultado esperado | Resultado obtenido | Local | Publicado |
|---|---|---|---|:-:|:-:|
| P01 | Abrir el CRM | Carga sin errores y muestra el panel | Panel cargado («Buenos días, Laura»), 3 indicadores, 0 errores en consola | ✅ | ✅ |
| P02 | Consultar clientes | Aparecen al menos 20 | 27 clientes en la tabla | ✅ | ✅ |
| P03 | Buscar un cliente por nombre | Devuelve solo los que coinciden | «marta» → 1 resultado: Marta Sánchez Vidal | ✅ | ✅ |
| P04 | Buscar sin tildes y por teléfono | Encuentra «Óscar» escribiendo «oscar» y a Marta por «611 204» | «oscar» → Óscar Guerrero; «611 204» → Marta Sánchez | ✅ | — |
| P05 | Búsqueda sin resultados | Mensaje claro y botón para quitar filtros | Muestra «No hay clientes…» y «Quitar filtros» devuelve los 27 | ✅ | — |
| P06 | Filtros por estado y entrenador | Los recuentos cuadran con los indicadores | Activos 16 (=KPI), No vuelven 4 (=KPI), Leads 5, Dani 13 | ✅ | ✅ |
| P07 | Ordenar la tabla | Al pulsar «Total gastado» el primero es el que más ha gastado | Primero: 2880 € (máximo real 2880 €) | ✅ | — |
| P08 | Añadir cliente: validaciones | Formulario vacío muestra errores y no guarda | Vacío: 3 campos en rojo; teléfono corto, email mal y teléfono duplicado rechazados | ✅ | ✅ |
| P09 | Añadir cliente | Se crea, abre su ficha y aparece en la lista (28) | Ficha «Prueba Demo Test» creada; aviso «Prueba se ha añadido a tus clientes.»; lista con 28 | ✅ | ✅ |
| P10 | Editar cliente | Los cambios se guardan y se ven en la ficha | Objetivo → «Preparar una carrera» y nota visibles en la ficha | ✅ | ✅ |
| P11 | Registrar una venta a un lead | El lead pasa a cliente, sube el saldo y los ingresos del mes | Ingresos del mes 2610 € → 2820 € (+210); estado Lead → activo; saldo 5 sesiones | ✅ | ✅ |
| P12 | Registrar una sesión | Aparece en el historial y descuenta 1 del bono | Aviso previo: «Se descontará 1 sesión de su bono (le quedan 5).». Historial muestra la sesión; saldo 5 → 4 | ✅ | ✅ |
| P13 | Registrar contacto con seguimiento | Crea la actividad y la tarea a la vez | Sin descripción: «Describe brevemente el contacto.». Con ella: llamada en historial + tarea en la ficha | ✅ | — |
| P14 | Fecha futura en actividad | Se rechaza con un mensaje | «No se pueden registrar actividades futuras. Para algo pendiente, crea una tarea.» | ✅ | — |
| P15 | Crear una tarea | Aparece en pendientes con su fecha | Pendientes 13 → 14; aparece en «Próximos 7 días» | ✅ | ✅ |
| P16 | Completar una tarea | Pasa a completadas y se puede deshacer | Pendientes 14 → 13; aparece tachada en «Completadas» | ✅ | ✅ |
| P17 | Tareas vencidas en rojo | Las vencidas se agrupan arriba y se marcan en rojo | 4 tareas vencidas, grupo «Vencidas · 4», color rgb(185, 28, 28) | ✅ | ✅ |
| P18 | Indicadores coherentes con los datos | Activos + no vuelven = clientes; ingresos = suma de ventas del mes en Actividad | Panel: 17 / 2820 € / 4. 17+4=21. Actividad → Ventas este mes: 9 registros · 9 ventas = 2820 € | ✅ | ✅ |
| P19 | Recargar la página | Se conservan los cambios | Tras recargar siguen 28 clientes (incluido el creado en P09) | ✅ | ✅ |
| P20 | Crear tarea rápida desde el panel | El botón «Crear tarea» abre la tarea ya rellena y luego indica «Tarea creada» | Prellenado: «Ofrecer a Raúl la renovación del bono»; la fila muestra «Tarea creada» | ✅ | — |
| P21 | Buscador global | Escribir y pulsar Enter abre la ficha | 1 resultado(s); Enter abre la ficha de Carmen Navarro Soler | ✅ | — |
| P22 | Navegación y botón Atrás | Las secciones cambian y Atrás vuelve a la anterior | Panel → Clientes → Tareas → Actividad → Sistemas → Panel; Atrás vuelve a Sistemas | ✅ | ✅ |
| P23 | Exportar CSV | Descarga un fichero con todos los clientes | clientes-2026-12-18.csv: cabecera + 28 clientes; actividad-2026-12-18.csv: 9 ventas del mes | ✅ | — |
| P24 | Acción peligrosa pide confirmación | Cancelar no borra; confirmar borra el cliente y su historial | Cancelar: siguen 28. Confirmar: 27 clientes y 0 actividades huérfanas | ✅ | ✅ |
| P25 | Seguridad: texto con código HTML | Se muestra como texto, no se ejecuta | El nombre aparece literalmente; 0 diálogos ejecutados | ✅ | — |
| P26 | Restaurar datos de demostración | Pide confirmación y vuelve a los 27 clientes | 27 clientes de nuevo, cambios descartados | ✅ | ✅ |
| P27 | Ficha de cliente completa | Muestra saldo, gasto, historial filtrable y tareas | Marta: 12 registros visibles (de 55), filtro Ventas → 7; «Ver historial completo» funciona | ✅ | — |
| P28 | Abrir en móvil (390×844) | Menú inferior, sin desplazamiento horizontal | Desbordamiento horizontal: 0,0,0,0,0,0 px en 6 pantallas; menú fixed 844; clientes en 27 tarjetas | ✅ | ✅ |
| P29 | Sin errores en consola | 0 errores durante toda la batería | 0 errores | ✅ | ✅ |
| P30 | El formulario muestra solo los campos del tipo elegido | Sesión: sin campos de venta; Venta: con producto; seguimiento oculto hasta marcarlo | Sesión → producto oculto; Venta → producto visible; bloque de seguimiento aparece solo al marcar la casilla | ✅ | ✅ |

Las pruebas P01 a P19 cubren la tabla mínima del enunciado (abrir, consultar, buscar, añadir, editar, registrar actividad, crear y completar tarea, panel, recargar, móvil y filtros). Las demás son específicas del negocio (venta que convierte un lead en cliente, saldo del bono, tarea rápida de renovación) o de calidad (validaciones, confirmación antes de borrar, seguridad frente a código HTML, CSV).

**Prueba de regresión:** P30 se escribió tras detectar el fallo de los campos ocultos. Ejecutada sobre la versión 1 del código **falla** (los campos de venta se ven al registrar una sesión); sobre la versión 2 **pasa**.

## 4.2 Auditorías

### Auditoría 1 · Negocio y diseño
- ¿Necesita un CRM? Sí: clientes recurrentes, ventas repetidas (bonos) y seguimientos con fecha.
- Campos: se quitaron los que no aportan a la gestión (DNI, dirección, nacimiento). Se añadió el consentimiento de comunicaciones (RGPD) porque lo necesita el email marketing.
- Indicadores: los tres salen de registros. Se comprobó que activos + no vuelven = total y que los ingresos del panel coinciden con la suma de ventas de la pestaña Actividad (P18).
- Decisión débil corregida: datos con fechas fijas → fechas relativas (iteración 2).

### Auditoría 2 · Código
- Sin librerías externas: no hay dependencias que puedan fallar. Solo la fuente Inter se carga de Google Fonts, con fuente del sistema como respaldo.
- Todo texto introducido por el usuario se escapa antes de pintarlo (P25: un nombre con `<img onerror>` se muestra como texto).
- El CSV protege contra fórmulas incrustadas al abrirlo en Excel.
- Persistencia: si `localStorage` falla (modo privado, sin espacio) se avisa con un mensaje; si los datos guardados están dañados, se cargan los de demostración.
- Borrar un cliente borra también sus actividades y tareas: 0 registros huérfanos (P24).
- Estado derivado (saldo, última sesión, indicadores) recalculado tras cada cambio desde una sola función (`construirIndice`): no hay cifras duplicadas que puedan desincronizarse.

### Auditoría 3 · Pruebas funcionales
Ver 4.1.

### Auditoría 4 · Visual y UX
- Revisadas capturas de las 6 pantallas en escritorio (1440 px) y móvil (390 px). Defectos corregidos: iteraciones 6 a 12.
- Sin desplazamiento horizontal en móvil en ninguna pantalla (P28). En móvil el menú pasa a la parte inferior y las tablas a tarjetas.
- Estados con color **y** texto (Activo, No vuelve, Lead, Baja); tareas vencidas con color, icono y grupo propio.
- Formularios con validación, mensajes junto al campo y aviso de confirmación tras cada acción.
- Acciones peligrosas (eliminar cliente, registro o tarea, restaurar demo) piden confirmación y explican la consecuencia.

### Auditoría 5 · Académica
Ver `06_Evaluacion_simulada.md`.

### Auditoría 6 · Revisión final crítica
| Riesgo | Medida |
|---|---|
| Que la demo enseñe datos cambiados en otra prueba | Botón «Restaurar datos de demo» antes de grabar |
| Que el profesor no vea mis cambios | Correcto y explicado: los cambios se guardan solo en el navegador; los 27 clientes vienen en el código |
| «¿Las integraciones son reales?» | El mapa distingue lo que funciona, lo manual y lo futuro |
| WhatsApp abre un chat con un número ficticio | Es el comportamiento esperado: los teléfonos son inventados. Se explica en el vídeo |
| Fechas: datos de ejemplo cambian cada día | Diseño intencionado (iteración 2), explicado en el README |
