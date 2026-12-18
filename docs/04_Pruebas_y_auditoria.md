# 4. Pruebas y auditorías

Todas las cifras de este documento salen de ejecuciones reales (resultados en `tests/resultados/`). Nada se ha marcado como superado sin ejecutarlo.

## 4.1 Resumen

| Tipo | Herramienta | Resultado (18 dic 2026) |
|---|---|---|
| Pruebas unitarias de la lógica (indicadores, embudo, validaciones, CSV, calendario, carga segura) | `node --test tests/unit.test.js` (Node 22, sin dependencias) | **25/25 superadas** |
| Pruebas funcionales, de integración, casos extremos, accesibilidad, compatibilidad y rendimiento | `tests/funcional.js` (Playwright + Google Chrome), servidor local con las mismas cabeceras que Vercel (`tests/servidor.js`) | **49/49 superadas** |
| Demo del vídeo reproducida clic a clic | `tests/demo_guion.js` | 9 pasos, cifras iguales a las del guion, 0 errores |
| Web publicada | Navegador de la app de Claude sobre https://crm-impulso-estudio.vercel.app | Ver 4.6 |
| Rendimiento, accesibilidad, buenas prácticas y SEO | Lighthouse 12.8 (local) y PageSpeed Insights (web publicada) | 100 en las cuatro categorías, móvil y ordenador. Ver 4.5 |

## 4.2 Pruebas unitarias

Comprueban la lógica de `js/core.js` sin navegador. Las de datos e indicadores recalculan las cifras **con un código independiente** del CRM y las comparan en 400 fechas distintas (un año y un mes de días consecutivos), así que no dependen de que el día de la prueba sea «bueno».

| ID | Qué comprueba | Resultado |
|---|---|:-:|
| U01 | Datos: al menos 20 clientes ficticios, con ids, teléfonos y emails únicos | ✅ |
| U02 | Datos: ningún registro anterior al alta ni posterior a hoy (400 fechas) | ✅ |
| U03 | Datos: el saldo de bono nunca es negativo y cada venta cuadra con su producto | ✅ |
| U04 | Datos: el historial de cada cliente empieza en su alta (máximo 10 días de diferencia) | ✅ |
| U05 | Datos: la carga segura conserva íntegros los datos de demostración | ✅ |
| U06 | KPI: activos, no vuelven e ingresos coinciden con un cálculo independiente en 400 fechas | ✅ |
| U07 | KPI: el gráfico de 6 meses suma exactamente las ventas de esos meses | ✅ |
| U08 | KPI: el día 18 de diciembre de 2026 da 16 activos, 2.610 € y 4 que no vuelven | ✅ |
| U09 | Segmento: 30 días sin venir sigue activo; 31 ya "no vuelve" | ✅ |
| U10 | Embudo: etapas y conversión a 90 días con los datos de demostración | ✅ |
| U11 | Embudo: un lead que compra pasa a "ganados" y sube la conversión | ✅ |
| U12 | Acciones recomendadas: cumplen sus reglas y vienen ordenadas | ✅ |
| U13 | Ritmo semanal: sesiones de las últimas 4 semanas / 4 | ✅ |
| U14 | Validación de cliente | ✅ |
| U15 | Validación de actividad: fechas, importes y descripción | ✅ |
| U16 | Validación de tarea: no se crean con fecha pasada, pero se puede editar una ya vencida | ✅ |
| U17 | Carga segura: estructuras inválidas se rechazan | ✅ |
| U18 | Carga segura: registros dañados o maliciosos se descartan sin romper nada | ✅ |
| U19 | CSV: se neutralizan fórmulas y se escapan comillas y separadores | ✅ |
| U20 | CSV: lo que se exporta se vuelve a leer igual (ida y vuelta) | ✅ |
| U21 | Importar leads: el archivo de ejemplo crea 3 leads, detecta 1 duplicado y 1 fila inválida | ✅ |
| U22 | Importar leads: archivos vacíos, sin columnas o con duplicados dentro del propio archivo | ✅ |
| U23 | Calendario .ics: formato válido, caracteres escapados y líneas de 75 bytes como máximo | ✅ |
| U24 | Fechas: lectura de formatos habituales y fechas imposibles | ✅ |
| U25 | Escapado HTML: el texto del usuario nunca se interpreta como código | ✅ |

## 4.3 Batería funcional y de integración

Un script abre el CRM en Google Chrome, pulsa los botones, rellena los formularios y comprueba el resultado, igual que una persona. Las pruebas P01 a P30 vienen de la versión 1 (adaptadas a la nueva interfaz); P31 a P49 se añadieron en la auditoría.

| ID | Tipo | Prueba | Resultado esperado | Resultado obtenido | ✓ |
|---|---|---|---|---|:-:|
| P01 | Funcional | Abrir el CRM | Carga sin errores y muestra el panel | Panel cargado («Buenos días, Laura»), 3 indicadores, 0 errores en consola | ✅ |
| P02 | Funcional | Consultar clientes | Aparecen al menos 20 | 28 clientes en la tabla | ✅ |
| P03 | Funcional | Buscar un cliente por nombre | Devuelve solo los que coinciden | «marta» → 1 resultado: Marta Sánchez Vidal | ✅ |
| P04 | Funcional | Buscar sin tildes y por teléfono | Encuentra «Óscar» escribiendo «oscar» y a Marta por «611 204» | «oscar» → Óscar Guerrero; «611 204» → Marta Sánchez | ✅ |
| P05 | Caso extremo | Búsqueda sin resultados | Mensaje claro y botón para quitar filtros | Muestra «No hay clientes…» y «Quitar filtros» devuelve los 28 | ✅ |
| P06 | Integración | Filtros por estado y entrenador | Los recuentos cuadran con los indicadores | Activos 16 (=KPI), No vuelven 4 (=KPI), Leads 5, Dani 13 | ✅ |
| P07 | Funcional | Ordenar la tabla | Al pulsar «Total gastado» el primero es el que más ha gastado | Primero: 5040 € (máximo real 5040 €) | ✅ |
| P08 | Caso extremo | Añadir cliente: validaciones | Formulario vacío muestra errores y no guarda | Vacío: 3 campos en rojo; teléfono corto, email mal y teléfono duplicado rechazados | ✅ |
| P09 | Funcional | Añadir cliente | Se crea, abre su ficha y aparece en la lista (29) | Ficha «Prueba Demo Test» creada; aviso «Prueba se ha añadido a tus clientes.»; lista con 29 | ✅ |
| P10 | Funcional | Editar cliente | Los cambios se guardan y se ven en la ficha | Objetivo → «Preparar una carrera» y nota visibles en la ficha | ✅ |
| P11 | Integración | Registrar una venta a un lead | El lead pasa a cliente, sube el saldo y los ingresos del mes | Ingresos del mes 2610 € → 2820 € (+210); estado Lead → activo; saldo 5 sesiones | ✅ |
| P12 | Integración | Registrar una sesión | Aparece en el historial y descuenta 1 del bono | Aviso previo: «Se descontará 1 sesión de su bono (le quedan 5).». Historial muestra la sesión; saldo 5 → 4 | ✅ |
| P13 | Integración | Registrar contacto con seguimiento | Crea la actividad y la tarea a la vez | Sin descripción: «Describe brevemente el contacto.». Con ella: llamada en historial + tarea en la ficha | ✅ |
| P14 | Caso extremo | Fecha futura en actividad | Se rechaza con un mensaje | «No se pueden registrar actividades futuras. Para algo pendiente, crea una tarea.» | ✅ |
| P15 | Funcional | Crear una tarea | Aparece en pendientes con su fecha | Pendientes 13 → 14; aparece en «Próximos 7 días» | ✅ |
| P16 | Integración | Completar una tarea | Pasa a completadas y se puede deshacer | Pendientes 14 → 13; aparece tachada en «Completadas» | ✅ |
| P17 | Funcional | Tareas vencidas en rojo | Las vencidas se agrupan arriba y se marcan en rojo | 4 tareas vencidas, grupo «Vencidas · 4», color rgb(185, 28, 28) | ✅ |
| P18 | Integración | Indicadores coherentes con los datos | Activos + no vuelven = clientes; ingresos = suma de ventas del mes en Actividad | Panel: 17 / 2820 € / 4. 17+4=21. Actividad → Ventas este mes: 9 registros · 9 ventas = 2820 € | ✅ |
| P19 | Persistencia | Recargar la página | Se conservan los cambios | Tras recargar siguen 29 clientes (incluido el creado en P09) | ✅ |
| P20 | Funcional | Crear tarea rápida desde el panel | El botón «Crear tarea» abre la tarea ya rellena y luego indica «Tarea creada» | Prellenado: «Ofrecer a Raúl la renovación del bono»; la fila muestra «Tarea creada» | ✅ |
| P21 | Funcional | Buscador global | Escribir y pulsar Enter abre la ficha | 1 resultado(s); Enter abre la ficha de Carmen Navarro Soler | ✅ |
| P22 | Funcional | Navegación y botón Atrás | Las secciones cambian y Atrás vuelve a la anterior | Panel → Clientes → Tareas → Actividad → Sistemas → Panel; Atrás vuelve a Sistemas | ✅ |
| P23 | Funcional | Exportar CSV | Descarga un fichero con todos los clientes | clientes-2026-12-18.csv: cabecera + 29 clientes; actividad-2026-12-18.csv: 9 ventas del mes | ✅ |
| P24 | Caso extremo | Acción peligrosa pide confirmación | Cancelar no borra; confirmar borra el cliente y su historial | Cancelar: siguen 29. Confirmar: 28 clientes y 0 actividades huérfanas | ✅ |
| P25 | Seguridad | Seguridad: texto con código HTML | Se muestra como texto, no se ejecuta | El nombre aparece literalmente; 0 diálogos ejecutados | ✅ |
| P26 | Funcional | Restaurar datos de demostración | Pide confirmación y vuelve a los 28 clientes | 28 clientes de nuevo, cambios descartados | ✅ |
| P27 | Funcional | Ficha de cliente completa | Muestra saldo, gasto, historial filtrable y tareas | Marta: 12 registros visibles (de 55), filtro Ventas → 7; «Ver historial completo» funciona | ✅ |
| P28 | Compatibilidad | Abrir en móvil (390×844) | Menú inferior, sin desplazamiento horizontal | Desbordamiento horizontal: 0,0,0,0,0,0,0 px en 7 pantallas; menú fixed 844; clientes en 28 tarjetas | ✅ |
| P29 | Regresión | Sin errores en consola | 0 errores durante toda la batería | 0 errores | ✅ |
| P30 | Regresión | El formulario muestra solo los campos del tipo elegido | Sesión: sin campos de venta; Venta: con producto; seguimiento oculto hasta marcarlo | Sesión → producto oculto; Venta → producto visible; bloque de seguimiento aparece solo al marcar la casilla | ✅ |
| P31 | Integración | Embudo de leads | Etapas 2/1/2/7, conversión 54 %; una venta mueve al lead a «Ganados» | Etapas 2/1/2/7 y conversión 54 % → tras la venta a Rocío: 2/1/1/8 y 62 % | ✅ |
| P32 | Funcional | Acciones recomendadas | Pestañas con ratón y flechas; «Recuperar» = KPI no vuelven; reglas explicadas | Renovar 8, Recuperar 4 (= KPI 4); flecha → pasa a «Leads por cerrar» con el foco; WhatsApp con texto prellenado | ✅ |
| P33 | Funcional | Deshacer | Completar y eliminar tareas se pueden deshacer con el botón o con Ctrl+Z | Pendientes 12 → 11 → Deshacer → 12; eliminar → 17 tareas → Ctrl+Z → 18 | ✅ |
| P34 | Funcional | Posponer y editar tareas | Una vencida pospuesta pasa a mañana; editar guarda los cambios | «Último intento de contacto por teléfono» vencida → 2026-12-19 (mañana); descripción editada y visible | ✅ |
| P35 | Integración | Importar leads desde CSV | El ejemplo crea 3 leads con su tarea, omite 1 duplicado y 1 fila inválida; se puede deshacer | Vista previa: «leads_formulario_web.csv: 5 filas · 3 leads nuevos · 2 filas omitidas»; 28 → 31 fichas y 3 tareas; Deshacer → 28 | ✅ |
| P36 | Integración | Descartar un lead | Sale del embudo, pasa a Baja y cierra sus tareas si se marca | Sara Lozano → Baja, 0 tareas pendientes, aparece en «Descartados» con el motivo | ✅ |
| P37 | Funcional | Exportar tareas al calendario (.ics) | Un evento por tarea pendiente, formato iCalendar | seguimientos-impulso-2026-12-18.ics: 11 eventos = 11 tareas pendientes | ✅ |
| P38 | Funcional | Lista de marketing (RGPD) | Solo exporta contactos que aceptan promociones | 21 contactos con permiso; 0 de los 5 que no lo dieron | ✅ |
| P39 | Persistencia | Copia de seguridad | Descargar copia, hacer cambios y restaurarla deja los datos como estaban | impulso-crm-copia-2026-12-18.json restaurada: 28 fichas (confirmación previa con el resumen) | ✅ |
| P40 | Caso extremo | Datos dañados en el navegador | JSON roto → carga la demo y avisa; registros manipulados → se ignoran sin romper la app | «Los datos guardados estaban dañados y se han cargado los de demostración. Hay una copia del original en el navegador.» (copia guardada aparte); después: «Se han ignorado 3 registros dañados de los datos guardados.» | ✅ |
| P41 | Caso extremo | Casos extremos en formularios | Importe 0 vale; 3.001 € no; fecha anterior al alta no; tarea en el pasado no; nombre repetido sí (con otro teléfono) | «Revisa el importe: el máximo permitido es 3000 € (el bono más caro cuesta 720 €).» · «Es anterior a su fecha de alta (28 nov).» · venta de 0 € aceptada · «La fecha límite no puede ser anterior a hoy.» · 2 «Marta Sánchez» con distinto teléfono; ficha sin actividad muestra 0 € y «—» | ✅ |
| P42 | Integración | Integración: crear cliente → panel; cambiar estado → filtros | Un cliente nuevo suma en activos; pasarlo a Baja lo saca de los indicadores y lo muestra en «Bajas» | Activos 16 → 17 (panel muestra 17); al pasar a Baja: clientes 20, Bajas 3 → 4 | ✅ |
| P43 | Integración | Integración: un cliente de baja que vuelve a comprar se reactiva | Pasa de «Baja» a cliente y su venta suma en los ingresos | «Venta registrada: Manuel vuelve a ser cliente.»; ingresos 2610 € → 2820 € | ✅ |
| P44 | Accesibilidad | Accesibilidad con teclado | Foco atrapado en la ventana, Escape devuelve el foco, ordenar con Enter, búsqueda como combobox | Ventana con título asociado y fondo inerte; Tab no sale; Escape devuelve el foco al botón; Enter ordena; combobox con aria-expanded y aria-activedescendant; enlace «Saltar al contenido» | ✅ |
| P45 | Accesibilidad | Atajos de teclado | «/» busca, «N» abre nuevo cliente, «2» va a Clientes; se pueden desactivar | «/» → buscador; «N» → «Nuevo cliente»; «2» → Clientes; desactivados, «3» ya no navega | ✅ |
| P46 | Compatibilidad | Tablet (900×1200) | Barra lateral de iconos con nombres accesibles y sin desplazamiento horizontal | Barra de 76 px; nombres para lectores: Panel,Clientes,Leads,Tareas7,Actividad,Sistemas; desbordamiento 0,0,0,0,0,0,0 px | ✅ |
| P47 | Rendimiento | Rendimiento con 10 veces más datos | 280 fichas y ~8.000 actividades: panel, clientes y embudo en menos de 300 ms | 300 fichas y 7890 actividades → panel 19 ms, clientes 18 ms, leads 35 ms, actividad 8 ms | ✅ |
| P48 | Caso extremo | Primeros días del mes | El KPI de ingresos da contexto en vez de un porcentaje engañoso | 2 de enero: 60 € · «Mes recién empezado · diciembre cerró con 4770 €» | ✅ |
| P49 | Regresión | Datos guardados por la versión anterior | La demo sin tocar de la v1 se sustituye por la actual; si la v1 tenía cambios del usuario, se conservan | Demo v1 sin tocar (27 fichas) → se carga la v2 con 28; v1 con cambios del usuario → se conservan sus 27 fichas | ✅ |

### Integración pedida en la auditoría

| Flujo | Prueba | Qué se comprueba |
|---|---|---|
| Crear cliente → panel | P42, P09 | Un cliente nuevo suma en «Clientes activos» y en el total |
| Registrar venta → ingresos | P11, P43, P31 | Los ingresos del mes suben exactamente el importe; el lead pasa a cliente y a «Ganados» |
| Completar tarea → pendientes | P16, P33 | El contador baja y «Deshacer» lo devuelve |
| Registrar actividad → historial | P12, P13 | La sesión aparece en la ficha y descuenta del bono; el contacto crea su tarea |
| Cambiar estado → filtros | P42, P06 | Al pasar a Baja sale de los indicadores y aparece en el filtro «Bajas»; los filtros cuadran con los KPI |
| Indicadores = datos | P18, U06 | Panel = suma de ventas de Actividad; activos + no vuelven = clientes |

### Casos extremos

| Caso | Prueba | Comportamiento |
|---|---|---|
| Campos vacíos | P08 | No guarda y marca en rojo los obligatorios |
| Valores erróneos (teléfono corto, email mal escrito) | P08, U14 | Rechazados con un mensaje junto al campo |
| Teléfono o email duplicado | P08, U14 | Rechazado: el teléfono identifica al cliente |
| Nombre repetido con otro teléfono | P41 | Permitido: dos personas pueden llamarse igual |
| Fecha futura en una actividad | P14 | Rechazada: lo pendiente es una tarea |
| Fecha anterior al alta del cliente | P41, U15 | Rechazada |
| Tarea con fecha pasada | P41, U16 | Rechazada al crearla; una tarea ya vencida sí se puede editar |
| Importe 0 € | P41 | Aceptado (por ejemplo, una sesión regalada) |
| Importe muy alto (más de 3000 €) | P41, U15 | Rechazado: el bono más caro cuesta 720 € |
| Cliente sin actividades | P41 | La ficha muestra 0 € y «—», sin errores |
| Cliente sin email | P41 | Permitido; no entra en la lista de marketing |
| Cliente sin teléfono | P08 | No permitido: es el dato de contacto del negocio |
| Búsqueda sin resultados | P05 | Mensaje claro y botón «Quitar filtros» |
| Archivo CSV vacío, sin columnas o con duplicados | U22 | Mensaje de error o filas omitidas con el motivo |
| Recargar la página | P19 | Los cambios siguen ahí |
| Datos del navegador dañados | P40, U17, U18 | Se cargan los de demostración y se guarda aparte una copia del original |
| Datos guardados por la versión 1 | P49 | Si no tienen cambios, se renuevan; si los tienen, se conservan |
| Primeros días del mes | P48 | La tarjeta de ingresos explica el mes recién empezado |
| Texto con código HTML | P25, U25 | Se muestra como texto, no se ejecuta |

## 4.4 Compatibilidad

| Entorno | Cómo | Resultado |
|---|---|---|
| Ordenador 1440 × 900 | Toda la batería | 49/49 |
| Portátil 1024 px | Web publicada, 7 pantallas | 0 px de desplazamiento horizontal |
| Tablet 900 × 1200 | P46 | Barra lateral compacta de 76 px con nombres para lectores de pantalla; 0 px de desbordamiento en 7 pantallas |
| Móvil 390 × 844 | P28 | Menú inferior, tablas convertidas en tarjetas, 0 px de desbordamiento en 7 pantallas |
| Móvil 375 × 812 | Web publicada | Panel y embudo revisados con captura |
| Navegadores | Google Chrome y el navegador de la app de Claude (Chromium) | Correcto. **No se ha probado en Safari ni Firefox**: el código usa solo funciones estándar, pero queda como comprobación pendiente |

## 4.5 Rendimiento y Lighthouse

| Medición | Rendimiento | Accesibilidad | Buenas prácticas | SEO | Primer pintado | Mayor elemento | Bloqueo total |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Versión 1, móvil (Lighthouse local) | 95 | 90 | 100 | 100 | 2,0 s | 2,5 s | 90 ms |
| Versión 1, ordenador (Lighthouse local) | 99 | 96 | 100 | 100 | 0,6 s | 0,9 s | 0 ms |
| Versión 2, móvil (Lighthouse local) | 100 | 100 | 100 | 100 | 0,8 s | 1,5 s | 10 ms |
| Versión 2, ordenador (Lighthouse local) | 100 | 100 | 100 | 100 | 0,2 s | 0,4 s | 0 ms |
| **Web publicada, móvil (PageSpeed Insights)** | **100** | **100** | **100** | **100** | 1,1 s | 1,1 s | 0 ms |
| **Web publicada, ordenador (PageSpeed Insights)** | **100** | **100** | **100** | **100** | 0,2 s | 0,4 s | 0 ms |

PageSpeed Insights (Lighthouse 13.8, 18 dic 2026, 12:17 CET): [informe](https://pagespeed.web.dev/analysis/https-crm-impulso-estudio-vercel-app/8l8m0ivgjgu79yl3bxceed?form_factor=mobile). Las cifras de Lighthouse cambian algo entre ejecuciones. Sugerencias que quedan y por qué no se aplican: minificar JavaScript (ahorraría unos 9 KB, pero el código debe poder leerse en la evaluación) y «JavaScript sin usar» (cada pantalla usa solo una parte de `app.js`; dividirlo exigiría un empaquetador).

**Con muchos más datos (P47, diez veces la demo):** 300 fichas y 7890 actividades → panel 19 ms, clientes 18 ms, leads 35 ms, actividad 8 ms. Varía unos milisegundos entre ejecuciones.

## 4.6 Comprobación de la web publicada

Desde el navegador de la app de Claude, sobre https://crm-impulso-estudio.vercel.app, después de publicar la versión 2:

| Comprobación | Resultado |
|---|---|
| Los archivos publicados son los del repositorio | `index.html`, `data.js`, `core.js`, `app.js`, `styles.css` y la fuente: mismo tamaño y mismo SHA-256 que en local |
| Cabeceras de seguridad | Content-Security-Policy, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy y Cross-Origin-Opener-Policy presentes; la fuente con caché de un año |
| Datos e indicadores | 28 fichas, 787 actividades, 18 tareas; panel 16 · 2610 € · 4; embudo 2/1/2/7 y 54 %, igual que en local |
| Crear cliente → panel | Activos 16 → 17, clientes 20 → 21 |
| Venta a un lead → ingresos y embudo | Bono 10 sesiones: ingresos 2610 € → 3000 €; embudo 2/1/2/7 → 2/1/1/8; aviso «Rocío ya es cliente» |
| Completar tarea y deshacer | Pendientes 12 → 11 → 12 |
| Filtro «Activos» = indicador | 18 filas = 18 activos |
| Recargar | Los cambios se conservan (29 fichas, 3000 €) |
| Móvil y portátil | 0 px de desbordamiento en las 7 pantallas a 1024 px; panel y embudo revisados a 375 px |
| Errores en consola | Ninguno del CRM |
| Datos de la v1 en un navegador que ya la había abierto | Detectado aquí y corregido (iteración 23, prueba P49) |

Al terminar se restauraron los datos de demostración en ese navegador.

## 4.7 Auditorías de la versión 2

**Datos.** Se recorrieron todas las fichas: 7 clientes tenían el alta entre 52 y 301 días antes de su primer registro y 2 tareas se habían creado antes del alta. Corregido sin alterar los indicadores (comparación en 400 fechas). Hoy: ningún registro antes del alta ni después de hoy, saldos nunca negativos, cada venta cuadra con su producto (U02 a U04).

**Indicadores.** Se recalcularon con un código independiente en 400 fechas (U06) y se fijó un caso conocido: 18 dic 2026 → 16 activos, 2610 €, 4 que no vuelven (U08). El límite de 30 días está probado en el día 30 y el 31 (U09).

**Código.** La lógica de negocio pasó a `core.js` (funciones puras, sin acceso a la pantalla), lo que permite las pruebas unitarias. `app.js` solo pinta y llama a `core.js`. Sin dependencias externas; se quitó Google Fonts.

**Seguridad.** Todo texto del usuario se escapa antes de pintarlo (P25, U25). Política de seguridad de contenido: solo se ejecutan scripts del propio sitio. Los CSV neutralizan fórmulas (U19). Los datos guardados se validan al cargar (U17, U18, P40). **Límite que no se puede resolver sin servidor:** `localStorage` no es un almacenamiento seguro ni compartido; cualquiera con acceso al navegador puede leerlo. Por eso todos los datos son ficticios y la base de datos con usuarios figura como primera mejora futura.

**UX y accesibilidad.** Contraste AA en todos los textos, foco visible, ventanas que atrapan el foco y lo devuelven al cerrar, buscador con lista accesible (combobox), atajos de teclado desactivables, enlace «Saltar al contenido», estados con color y texto, deshacer en las acciones destructivas (P44, P45). Lighthouse: 100.

**Modelo tecnológico.** Mapa con tres niveles (funciona hoy, a mano, futuro) y, por cada sistema, información, sentido, frecuencia, método y herramienta. Las cinco integraciones «funciona hoy» tienen una prueba automática (P23, P32, P35, P37, P38).

## 4.8 Cómo repetir las pruebas

```bash
node --test tests/unit.test.js                       # 25 pruebas unitarias, sin instalar nada
node tests/servidor.js 8770 &                        # servidor local con las cabeceras de vercel.json
node tests/funcional.js http://localhost:8770/       # 49 pruebas (necesita Playwright y Chrome)
SOLO=P35,P41 node tests/funcional.js http://localhost:8770/   # repetir solo algunas
node tests/demo_guion.js http://localhost:8770/      # la demo del vídeo, paso a paso
```
