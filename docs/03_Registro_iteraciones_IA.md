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

## Evidencias

- Historial de commits: `git log` en el repositorio (cada versión con su descripción).
- Pruebas: `tests/funcional.js` y resultados en `docs/04_Pruebas_y_auditoria.md`.
- Capturas de cada pantalla usadas en la revisión visual: `docs/capturas/`.
