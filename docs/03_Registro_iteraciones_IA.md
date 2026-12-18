# 3. Registro de iteraciones con IA

**Herramienta:** Claude (Anthropic), trabajando en un entorno con navegador Chrome real para probar el CRM y con acceso al repositorio de GitHub.

**Cómo se dirigió a la IA.** No se pidió «hazme un CRM». El encargo inicial (18 dic 2026) fijaba:

1. Los requisitos del profesor y los pesos de la evaluación (40 / 30 / 15 / 15).
2. Comparar al menos 7 negocios antes de elegir y no copiar el ejemplo de fisioterapia.
3. Diseñar antes de programar: campos, actividades, tareas, indicadores con fórmula y mapa de sistemas.
4. Reglas: no inventar integraciones ni pruebas, indicadores conectados a los datos, ningún botón sin función, datos 100 % ficticios.
5. **Seis auditorías obligatorias** (negocio, código, pruebas funcionales, visual, académica y revisión final crítica) repitiendo pruebas tras cada cambio.

Durante el trabajo se añadieron indicaciones: informar del avance por fases, y que la demo será un **vídeo grabado de la pantalla**, así que el guion debe decir qué pulsar y qué resaltar.

## Iteraciones reales

Todo lo que aparece aquí ocurrió de verdad y se puede comprobar en el historial de GitHub y en las pruebas (`tests/`).

| # | Etapa | Problema detectado | Cómo se detectó | Corrección pedida a la IA | Resultado |
|---|---|---|---|---|---|
| 1 | Elección del negocio | La primera idea obvia era fisioterapia (el ejemplo del profesor) | Revisión del enunciado | Comparar 7 negocios con criterios puntuados | Estudio de entrenamiento personal (25/25). Ver `01_Negocio_y_diseno.md` |
| 2 | Diseño de datos | Con datos de fechas fijas, el profesor abriría el CRM semanas después y vería «0 € este mes» y a todos como «no vuelve» | Auditoría del diseño | Generar los datos de ejemplo con fechas relativas al día en que se abre | Los indicadores tienen sentido cualquier día. Si el usuario no ha tocado nada, los datos se regeneran cada día |
| 3 | Datos de ejemplo | Comprando el bono solo cuando se acaba, **del día 1 al 8 del mes los ingresos salían a 0 €** | Simulación del panel en 27 fechas distintas (dic, ene, feb) | Escalonar las renovaciones de cada cliente | Primer intento: «saldo arrastrado» de un bono anterior. **Falló**: dejaba saldos negativos sin venta que los explicara. Segundo intento: adelantar el inicio del historial de cada cliente. Ingresos > 0 € cualquier día y saldos coherentes |
| 4 | Datos de ejemplo | Javier Molina tenía una tarea «renovar bono» con 18 sesiones por gastar | Auditoría de coherencia entre tareas y saldos | Cambiar la tarea por una que tenga sentido | Tarea de revisión de objetivos |
| 5 | Diseño de indicadores | Un cliente recién dado de alta, sin sesiones aún, contaba como «no vuelve» | Revisión de casos límite | Si nunca ha venido, contar los 30 días desde el alta | Activos + no vuelven = total, también con clientes nuevos |
| 6 | Primera versión (v1) | El icono de la lupa del buscador superior salía fuera de la caja | Captura de pantalla | Pintar los iconos dentro de su contenedor sin reemplazarlo | Corregido |
| 7 | v1 | «Le quedan 1 sesión» (concordancia) | Revisión de textos | Singular y plural correctos en todos los avisos | Corregido |
| 8 | v1 | La ficha mostraba 40 registros seguidos: demasiado larga | Revisión de UX | Mostrar 12 y un botón «Ver historial completo» | Corregido |
| 9 | v1 | En el mapa de sistemas las etiquetas de las flechas quedaban tapadas por las cajas | Revisión visual | Rediseñar el diagrama con más separación y etiquetas encima | Diagrama legible (es el que va en el PowerPoint) |
| 10 | v1 | **Al registrar una sesión aparecían los campos de venta, y el bloque de seguimiento salía siempre abierto** | Captura en móvil (auditoría visual) | Corregir la regla CSS que anulaba el atributo `hidden` y **añadir una prueba automática** que lo vigile | La prueba P30 **falla en la v1 y pasa en la v2** (comprobado ejecutando las pruebas sobre las dos versiones) |
| 11 | v1 en móvil | El gráfico de ingresos se deformaba (texto aplastado) | Captura en móvil | Mantener la proporción del gráfico | Corregido |
| 12 | v1 en móvil | Los avisos de la ficha estrechaban el texto a una columna | Captura en móvil | Que los botones bajen a otra línea | Corregido |
| 13 | Publicación | La IA no tenía permiso para crear el repositorio en GitHub | Error de la API | Crear el repositorio a mano y dar acceso a la app | Repositorio creado por Beatriz; la IA subió el código |

**Lo que no se cambió y por qué:** se mantuvo `localStorage` en lugar de una base de datos porque la práctica no pide usuarios y añadiría claves y servidores. Se documenta como limitación y mejora futura.

## Segunda ronda: auditoría integral (versión 2)

Tras publicar la versión 1, Beatriz pidió una **auditoría integral y exigente** de todo el proyecto (código, datos, indicadores recalculados de forma independiente, UX/UI, adaptación a tablet y móvil, accesibilidad, rendimiento, seguridad, mapa de sistemas, pruebas, PowerPoint y guion) con **15 reglas obligatorias**. Las que más condicionaron el trabajo:

- No reconstruir desde cero ni eliminar funciones; sin regresiones y con copia de seguridad antes de cambios importantes (se creó la rama `version-1-estable`).
- No inventar pruebas, resultados, integraciones ni despliegues; distinguir lo implementado de lo que necesita API o configuración.
- No modificar los datos de forma que los indicadores pierdan coherencia.
- No presentar `localStorage` como almacenamiento seguro ni multiusuario, y no llamar «inteligencia artificial» a reglas programadas.

| # | Etapa | Problema detectado | Cómo se detectó | Corrección | Resultado |
|---|---|---|---|---|---|
| 14 | Datos | **7 clientes estaban dados de alta entre 52 y 301 días antes de su primer registro**, y 2 tareas se habían creado antes del alta del cliente | Script de auditoría que recorre todas las fichas | El generador añade los bonos completos que faltaban entre el alta y el historial | Huecos de 10 días como máximo. Para no alterar los indicadores, los últimos 186 días quedan idénticos: comparado en 400 fechas, 0 diferencias |
| 15 | Diseño | El embudo no tenía ningún caso de «lead que no compra» con el que comprobar los descartes | Diseño del embudo | Nueva ficha ficticia (Noelia Ramos, lead descartado con motivo) | 28 contactos; prueba unitaria del embudo 2/1/2/7 y conversión 54 % |
| 16 | Accesibilidad | Lighthouse daba **96 (ordenador) y 90 (móvil)**: texto gris con contraste 4,4:1, blanco sobre verde 3,76:1, botones del móvil sin nombre para lectores de pantalla, logo con nombre accesible distinto de su texto | Lighthouse antes de tocar nada | Colores con contraste AA (5,3:1), etiquetas en los botones, ventanas modales con foco atrapado, enlace «Saltar al contenido» | 100 en accesibilidad, también en la web publicada |
| 17 | Seguridad | Los datos guardados en el navegador se cargaban sin validar: un registro incompleto o manipulado podía llegar a las pantallas | Revisión del código | Función `sanitizar()` que descarta registros inválidos y guarda aparte una copia de los datos dañados | Pruebas P40 y unitaria con 10 registros maliciosos descartados |
| 18 | Rendimiento | Google Fonts y los scripts bloqueaban el primer pintado | Lighthouse | Fuente Inter servida desde el propio sitio y scripts con `defer` | Primer pintado en móvil (Lighthouse local): 2,0 s en la v1 → 0,8 s |
| 19 | Móvil | El panel nuevo desbordaba 56 px en horizontal (las pestañas de «Acciones recomendadas») | Script de capturas que mide el desbordamiento de cada pantalla | Ajuste de la rejilla | 0 px en las 7 pantallas (prueba P28) y en tablet (P46) |
| 20 | Indicadores | El día 1 de cada mes los ingresos del mes salen a 0 €, lo que puede parecer un error | Recalcular los indicadores en 400 fechas | La tarjeta añade el cierre del mes anterior del día 1 al 5 | Prueba P48 con el reloj del navegador en el 2 de enero |
| 21 | Deshacer | Con dos avisos «Deshacer» en pantalla, pulsar el más antiguo no hacía nada útil | Prueba P35 (falló) | Solo se ofrece deshacer el último cambio | P35 superada |
| 22 | Pruebas | La prueba P41 fallaba porque esperaba «0 €» con un espacio normal y el CRM usa un espacio que no se parte | Prueba P41 (falló) | **Se corrigió la prueba, no el CRM**: el formato era correcto | P41 superada |
| 23 | Publicación | **Al comprobar la web publicada**, un navegador que ya había abierto la v1 ese día seguía viendo los 27 clientes antiguos | Comprobación en el navegador sobre la URL pública | Si los datos de demo son de una versión anterior y no tienen cambios del usuario, se regeneran; si tienen cambios, se conservan | Prueba nueva P49 |
| 24 | Presentación | Las notas del PowerPoint hablaban en plural («hemos elegido») en una práctica individual | Revisión del guion | Primera persona del singular en notas y guion | Corregido |

**Lo que no se cambió y por qué (segunda ronda):**

- **Sin frameworks ni dependencias.** La auditoría no encontró ningún problema que lo justificara.
- **Tres indicadores en el panel**, como pide la práctica. La conversión de leads va en su propia vista.
- **Sin minificar el código.** Ahorraría unos 9 KB, pero el profesor tiene que poder leerlo, y PageSpeed ya da 100 en rendimiento.
- **Sin `package.json`.** Las pruebas no necesitan instalar nada del proyecto y así Vercel sigue publicando la carpeta tal cual, sin paso de compilación.
- **`localStorage` se mantiene**, pero ahora se valida al cargar y hay copia de seguridad en JSON. Sigue sin ser seguro ni multiusuario (ver limitaciones en `07_Informe_auditoria_v2.md`).

## Tercera ronda: prueba de uso y contraste con otra fuente (versión 2.1)

Con la versión 2 publicada, Beatriz dirigió una ronda distinta: **no aceptar que el CRM está bien porque lo diga la IA que lo ha hecho**. Lo hizo en dos pasos:

1. Pidió a la IA que abriera el CRM publicado en su propio navegador y **lo usara a fondo como una persona** (buscar, abrir fichas, registrar, completar tareas, deshacer, cambiar el tamaño de la ventana) antes de tocar nada.
2. Buscó por su cuenta, con **Perplexity**, qué valoran las webs especializadas en los CRM más usados (Salesforce, HubSpot, Dynamics, Zoho, Pipedrive, monday, Freshsales, Odoo…) y pegó el informe para que la IA comparara el CRM con esas buenas prácticas y decidiera qué tenía sentido para un estudio de dos entrenadores.

La comparación completa, punto por punto, está en `08_Comparacion_buenas_practicas.md`.

| # | Etapa | Problema detectado | Cómo se detectó | Corrección | Resultado |
|---|---|---|---|---|---|
| 25 | Ficha | El saldo decía «2 de 50 compradas»: 50 era el total de toda su historia, no su bono actual | Prueba de uso | Explicarlo con la última compra | «2 de 10 · bono del 18 nov» |
| 26 | Ficha | En portátil y tableta lo que toca hacer (tareas) quedaba debajo de 12 registros de historial, y el último contacto al final de la página | Prueba de uso a 900 px | **Ficha 360**: resumen de la relación y «Próxima acción» arriba (idea del informe: saber quién es y qué toca en menos de 5 s) | Resumen con plantillas, etiquetado «sin IA»; la próxima acción usa las mismas reglas que el panel (U27) |
| 27 | Clientes | A 900-1366 px la tabla medía 1086 px y escondía «Total gastado» y «Próximo seguimiento» con scroll lateral | Prueba de uso y medición de anchos | Ocultar primero Objetivo y Entrenador según el ancho disponible. **Primer intento falló**: a 1366 px aún sobraban 18 px; se ajustó el corte midiendo | 0 px ocultos a 902, 1024, 1280 y 1366 px (P55) |
| 28 | Formularios | «Registrar actividad» de la barra superior, con una ficha abierta, obligaba a buscar otra vez al cliente | Prueba de uso | Traer el cliente ya elegido (botón y teclas A y T) | P51 |
| 29 | Duplicados | El teléfono repetido solo se detectaba al pulsar «Crear» y sin decir de quién era | Prueba de uso + informe (detección proactiva) | Aviso mientras se escribe, con botón para abrir la ficha existente; el nombre igual solo avisa | P52, U29 |
| 30 | Tareas | No se podían ver las tareas de los clientes de cada entrenador | Prueba de uso | Filtro por entrenador/a | P53 (6 + 6 = 12) |
| 31 | Accesibilidad | Doce casillas se llamaban igual, «Marcar como hecha», para un lector de pantalla | Revisión del árbol de accesibilidad | Nombre con la tarea: «Marcar como hecha: Llamar a…» | P54: 48 botones, 48 nombres distintos |
| 32 | Panel | «Renovar bono» listaba 8 filas seguidas | Prueba de uso | 5 filas y «Ver 3 más» | P56 |
| 33 | Ficha 360 | **La prueba unitaria nueva encontró un error del propio resumen**: un lead descartado salía como «Fue cliente desde…: 0 sesiones y 0 €… última sesión —» | Prueba U26 (falló) | Frase propia para leads descartados y fichas sin registros | U26 recorre 28 fichas en 400 fechas y 3 fichas vacías |
| 34 | Ficha 360 | El resumen decía «Cliente desde el 11 jun» (primera compra) y la cifra de al lado «1 jun» (alta) | Revisión de capturas | Usar la misma fecha en los dos sitios | Corregido |
| 35 | Accesibilidad | Lighthouse bajó de 100 en la ficha: el botón «Mañana» se anunciaba como «Posponer un día» | Lighthouse | El texto visible pasa a «Posponer» | 100 de nuevo |

**Lo que el informe proponía y no se hizo, y por qué** (detalle en el documento 08):

- **Campana de notificaciones:** repetiría el contador rojo de Tareas y la tarjeta «Pendiente para hoy».
- **Calendario propio:** las tareas ya se exportan a Google Calendar u Outlook (.ics); un calendario interno duplicaría la agenda real del estudio.
- **Presupuestos y facturas:** los bonos tienen precio fijo y la facturación la lleva la gestoría (está en el mapa de sistemas).
- **IA generativa (resúmenes o mensajes con un modelo de lenguaje):** el propio informe recomienda empezar por plantillas y reglas; además, sin servidor la clave de una API quedaría a la vista en el navegador. Se hizo el resumen con plantillas y se dice en pantalla.
- **Vistas guardadas y columnas configurables:** con 28 fichas, la búsqueda y los filtros bastan.
- **Fusionar duplicados:** el CRM no deja crearlos (teléfono único), así que no hay nada que fusionar. Haría falta si en el futuro se importan contactos de varias fuentes.

## Evidencias

- Historial de commits: `git log` en el repositorio (cada versión con su descripción).
- Pruebas: `tests/unit.test.js`, `tests/funcional.js` y resultados en `docs/04_Pruebas_y_auditoria.md`.
- Informe de la segunda ronda: `docs/07_Informe_auditoria_v2.md`.
- Comparación con las buenas prácticas de CRM (tercera ronda): `docs/08_Comparacion_buenas_practicas.md`.
- Capturas de cada pantalla usadas en la revisión visual: `docs/capturas/`.
