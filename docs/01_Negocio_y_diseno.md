# 1. Negocio y diseño funcional

## 1.1 Alternativas consideradas

Puntuación de 1 (poco) a 5 (mucho) en los criterios que más pesan en la práctica.

| Negocio | Clientes que repiten | Ventas / visitas | Seguimientos | Indicadores interesantes | Fácil de explicar y enseñar | Total |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| **Entrenador personal / estudio** | 5 | 5 (bonos + sesiones) | 5 (renovar bono, recuperar) | 5 | 5 | **25** |
| Clínica de fisioterapia | 4 | 5 | 4 | 4 | 4 | 21 (y es el ejemplo del profesor) |
| Academia de formación | 4 | 4 (matrículas) | 4 | 4 | 4 | 20 |
| Peluquería / estética | 5 | 4 | 2 (poco seguimiento) | 3 | 5 | 19 |
| Asesoría / despacho | 4 | 3 (cuotas fijas) | 3 | 3 | 3 | 16 |
| Empresa de reformas | 1 | 4 (presupuestos) | 4 | 3 | 3 | 15 |
| Fotógrafo de bodas | 1 | 3 (un solo encargo) | 3 | 2 | 4 | 13 |

**Elección: estudio de entrenamiento personal.** Es el único que reúne las tres cosas que pide el enunciado con la misma fuerza: clientes que vienen cada semana (visitas), compras repetidas de bonos (ventas) y acciones claras que hacer (renovar un bono que se acaba, recuperar a quien deja de venir, cerrar a un interesado tras su sesión de prueba). Además, los tres indicadores salen de forma natural de sus datos. Se descartó la fisioterapia para no repetir el ejemplo del profesor, y el fotógrafo y las reformas porque casi no repiten clientes.

## 1.2 El negocio

| | |
|---|---|
| **Nombre** | Impulso Estudio (ficticio) |
| **Actividad** | Entrenamiento personal 1 a 1: fuerza, pérdida de peso, dolor de espalda, preparación de carreras, salud +60 y postparto. Plan nutricional opcional. |
| **Tamaño** | Microempresa: la dueña (Laura) y un entrenador (Dani). Unos 20 clientes activos. |
| **Clientes** | Adultos de 25 a 70 años del barrio. Vienen 1 o 2 veces por semana. |
| **Captación** | Formulario web, Instagram, recomendaciones de otros clientes, Google Maps y gente que pasa por delante. |
| **Venta** | Sesión de prueba gratuita → compra de un bono (5 sesiones 210 €, 10 sesiones 390 €, 20 sesiones 720 €) o sesión suelta (45 €). |
| **Relación posterior** | Cada sesión gasta una del bono. Al acabarse hay que renovarlo. Si el cliente deja de venir, hay que llamarle. |

**Problemas de hoy (sin CRM):** agenda en papel, un Excel con los bonos y conversaciones sueltas en el WhatsApp del móvil. Nadie avisa cuando a un cliente le quedan pocas sesiones, quien deja de venir se detecta tarde y los interesados que escriben por la web a veces no reciben respuesta.

## 1.3 Ficha de cliente

| Campo | Para qué sirve |
|---|---|
| Nombre y apellidos, teléfono, email | Contacto (teléfono obligatorio y único; email opcional y único). Desde la versión 2.1, el formulario avisa **mientras se escribe** si el teléfono o el email ya son de otra ficha (no deja guardar) o si ya hay alguien con el mismo nombre y primer apellido (solo avisa), con un botón para abrir esa ficha |
| Estado: lead / cliente / baja | Lead = interesado que aún no ha comprado. Pasa a cliente solo al registrar su primera venta. |
| Objetivo | Personaliza el entrenamiento y la conversación comercial |
| Entrenador/a | Reparte la cartera y los seguimientos |
| Cómo nos conoció | Mide qué canal de captación funciona |
| Fecha de alta | Antigüedad |
| Acepta promociones | Consentimiento para email marketing (RGPD) |
| Notas | Horarios, lesiones a tener en cuenta |
| **Calculado:** saldo del bono, total gastado, última sesión, último contacto, próximo seguimiento, «activo / no vuelve» | Sale de las actividades y tareas; no se escribe a mano |

Se descartaron a propósito la fecha de nacimiento, el DNI y la dirección: no aportan nada a la gestión comercial y serían datos personales innecesarios.

**Cabecera de la ficha (versión 2.1, «ficha 360»).** Para saber en menos de cinco segundos quién es, qué ha comprado y qué toca hacer, la ficha empieza con dos recuadros:

- **Resumen** (etiquetado «automático, sin IA»): una frase hecha con plantillas y los datos de la ficha. Por ejemplo: «Cliente desde el 1 jun: 48 sesiones y 2070 € en total. Entrena 1,8 veces por semana con Laura; última sesión hace 3 días. Le quedan 2 sesiones: a su ritmo, para unos 8 días». Con los mismos datos sale siempre el mismo texto (`resumenCliente()` en `core.js`).
- **Próxima acción**: la tarea pendiente que vence antes, con los botones «Hecha» y «Posponer»; si no hay ninguna, lo que dicen las mismas reglas de «Acciones recomendadas» (ver 1.9), con su motivo y sus botones (WhatsApp con el mensaje escrito, crear la tarea, registrar la venta o descartar el lead). Sustituye al recuadro de aviso de la versión 2, sin perder ninguno de sus botones (`proximaAccion()` en `core.js`).

El saldo del bono se explica con la **última compra** («2 de 10 · bono del 18 nov») y no con el total histórico («2 de 50 compradas», que confundía en la prueba de uso). En pantallas de una columna, las tareas y los datos del cliente van antes que el historial.

## 1.4 Actividades

Cada interacción es una actividad con: **cliente, fecha, tipo, descripción** y, según el tipo:

| Tipo | Datos propios | Efecto |
|---|---|---|
| Sesión | entrenador | Resta 1 al saldo del bono |
| Venta | producto, importe, forma de pago, sesiones incluidas | Suma al saldo y a los ingresos. Si el cliente era lead, pasa a cliente. |
| Sesión de prueba | resultado | Paso del embudo de venta (no gasta bono) |
| Llamada, WhatsApp, email | resultado (positivo, neutro, sin respuesta, negativo) | Actualiza el último contacto |
| Nota | — | Información interna |

Al registrar cualquier actividad se puede marcar **«Programar un seguimiento»**, que crea la tarea siguiente a la vez (qué acción debe realizarse después).

## 1.5 Tareas

Cliente, tipo (llamada, WhatsApp, renovación de bono, seguimiento de lead, recuperar cliente, revisión de objetivos), descripción, fecha límite, prioridad (alta, media, baja) y estado (pendiente o hecha, con fecha de cierre). Las vencidas se ven en rojo y arriba del todo.

En la versión 2 las tareas se pueden **posponer un día** con un clic, **editar** y **deshacer** (completar o borrar por error se revierte durante unos segundos con el botón «Deshacer» o Ctrl+Z). Las pendientes se exportan a un archivo **.ics** para Google Calendar u Outlook. El panel propone tareas desde las «Acciones recomendadas» con un clic.

En la versión 2.1 la lista de tareas se puede filtrar también **por entrenador/a** (las tareas de los clientes de Laura o de Dani), y «Registrar actividad» y «Nueva tarea» (botón superior y teclas A y T) traen ya elegido el cliente si hay una ficha abierta. Cada casilla y botón de tarea tiene un nombre propio para lectores de pantalla («Marcar como hecha: Llamar a Rocío…») en lugar de doce botones iguales.

## 1.6 Indicadores

| Indicador | Por qué este | Fórmula |
|---|---|---|
| **Clientes activos** | Es la cartera que de verdad genera ingresos | Clientes con sesión en los últimos 30 días (o alta en los últimos 30 días si aún no han venido) |
| **Ingresos del mes (€)** | Salud económica inmediata | Σ importes de ventas del 1 del mes a hoy; se compara con el mismo tramo del mes anterior |
| **Clientes que no vuelven** | Detecta el abandono antes de que sea definitivo | Clientes con más de 30 días sin sesión |

Se descartaron otros (sesiones por semana, ticket medio) para no decorar el panel: los tres elegidos responden a las tres preguntas que se hace la dueña cada mañana (¿cuántos clientes tengo?, ¿cuánto estoy facturando?, ¿a quién estoy perdiendo?).

La **conversión de leads** no está en el panel, pero sí en la vista **Leads** (ver 1.8): el tercer problema del negocio, «interesados de la web sin llamar», necesitaba algo más que un estado «lead» en la ficha. El panel sigue teniendo tres indicadores, como pide la práctica.

**Primeros días del mes.** Del 1 al 5 de cada mes, los ingresos del mes son lógicamente bajos (el día 1 pueden ser 0 €). Para que no parezca un error, la tarjeta añade el cierre del mes anterior: «Mes recién empezado · diciembre cerró con 4770 €» (comprobado con el reloj del navegador puesto en el 2 de enero, prueba P48).

## 1.7 Arquitectura funcional

```
          ┌────────────┐   1 ── n   ┌──────────────────────────┐
          │  CLIENTE   │───────────▶│ ACTIVIDAD                │
          │ (ficha)    │            │ sesión · venta · contacto│
          └─────┬──────┘            └────────────┬─────────────┘
                │ 1 ── n                         │
                ▼                                ▼
          ┌────────────┐            ┌──────────────────────────┐
          │   TAREA    │            │ CÁLCULOS                 │
          │ seguimiento│◀── avisos ─│ saldo, última sesión,    │
          └────────────┘            │ estado, 3 indicadores    │
                                    └──────────────────────────┘
```

- **Clientes** comparte con todos los módulos el identificador del cliente.
- **Actividades** alimenta el saldo del bono, el último contacto, los ingresos y el estado activo / no vuelve.
- **Tareas** usa el cliente y se crea desde la ficha, desde una actividad o desde los avisos del panel.
- **Indicadores** solo lee: nunca guarda cifras propias.

### Capas del código (versión 2)

| Fichero | Qué contiene | Por qué separado |
|---|---|---|
| `js/data.js` | Catálogos (productos, precios, orígenes) y el generador de los 28 contactos ficticios | Los datos se pueden revisar sin tocar la lógica |
| `js/core.js` | Reglas de negocio puras: fechas, indicadores, segmentos, embudo, acciones recomendadas, validaciones, CSV, importación, calendario y saneado de datos guardados | Se prueba sin navegador con 25 pruebas unitarias (`node --test tests/unit.test.js`) |
| `js/app.js` | Pantallas, formularios, eventos, guardado en el navegador y deshacer | Solo pinta y llama a `core.js`; no recalcula nada por su cuenta |

## 1.8 Embudo de leads (vista Leads)

Cada lead cambia de etapa **solo**, según lo que se ha registrado en su historial. No hay que mover tarjetas a mano, así que el embudo no puede contradecir a las fichas.

| Etapa | Regla |
|---|---|
| Nuevo | Lead sin sesión de prueba y con 0 o 1 contactos |
| En contacto | Lead sin sesión de prueba y con 2 o más contactos |
| Prueba hecha | Lead que ya ha hecho la sesión de prueba gratuita |
| Ganados (90 días) | Altas de los últimos 90 días que ya han comprado algo |
| Descartados (90 días) | Altas de los últimos 90 días dadas de baja sin comprar, con el motivo |

**Conversión (90 días)** = ganados ÷ todas las altas de los últimos 90 días. Con los datos de ejemplo: 7 de 13 = 54 %. **Días hasta la primera compra** = media de días entre el alta y la primera venta de los ganados (4,4).

Un lead se **descarta** con un motivo (precio, horario, no contesta, eligió otro centro…), que queda como nota en su ficha; si se marca la casilla, sus tareas pendientes se cierran. Si un cliente dado de baja vuelve a comprar, se reactiva solo («vuelve a ser cliente»).

## 1.9 Acciones recomendadas (panel)

**No es inteligencia artificial.** Son tres reglas fijas, escritas en `core.js` (`oportunidades()`), y cada fila explica por qué aparece:

| Pestaña | Quién aparece | Orden |
|---|---|---|
| Renovar bono | Clientes activos con 2 sesiones de bono o menos | Primero quien antes lo agotará: sesiones que le quedan ÷ su ritmo de las últimas 4 semanas |
| Recuperar | Clientes que no vuelven (más de 30 días sin sesión) | Primero quien más ha gastado en el estudio |
| Leads por cerrar | Leads que ya hicieron la prueba o que llevan 7 días o más sin contacto | Primero los que hicieron la prueba |

Cada pestaña muestra las 5 primeras filas y un botón «Ver N más» (versión 2.1), para que el panel no se haga largo. Desde cada fila se puede crear la tarea con un clic o abrir WhatsApp con el mensaje ya escrito (enlace `wa.me`: una persona lo revisa y lo envía; el CRM no envía nada solo). Los umbrales (30 días, 2 sesiones, 7 días, 90 días) están juntos en `CONFIG`, al principio de `core.js`.

## 1.10 Próxima acción de la ficha (versión 2.1)

Mismas reglas y umbrales que 1.9, aplicadas a una sola ficha. Si el cliente tiene tareas pendientes, manda la que vence antes; si no:

| Situación | Próxima acción | Motivo que se muestra |
|---|---|---|
| Lead que ya hizo la prueba | Cerrar la venta del primer bono | Cuándo hizo la prueba |
| Lead con 7 días o más sin contacto | Retomar el contacto | Días sin contacto |
| Otro lead | Proponer la sesión de prueba gratuita | Es el siguiente paso del embudo |
| Cliente activo con 2 sesiones o menos | Ofrecer la renovación del bono | Sesiones que le quedan y días que le durarán a su ritmo |
| Cliente con más de 30 días sin venir | Contactar para que vuelva | Días sin venir |
| Cliente activo con bono suficiente | Nada urgente | Sesiones que le quedan |
| Baja | Nada pendiente | Si vuelve, al registrar su compra se reactiva |

Una prueba unitaria comprueba en 400 fechas que la ficha y el panel nunca se contradicen: quien sale en «Renovar bono» tiene como próxima acción renovar, y así con cada pestaña (U27).
