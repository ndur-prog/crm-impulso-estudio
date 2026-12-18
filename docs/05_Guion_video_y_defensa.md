# 5. Guion del vídeo y defensa oral

La presentación se entrega como **vídeo grabado de la pantalla** (unos 5 minutos): primero las diapositivas con tu voz y, en medio, el CRM funcionando.

## 5.1 Antes de grabar (2 minutos)

1. Abre la URL del CRM en Chrome, en una ventana grande. Zoom al 100 % (Cmd + 0).
2. Pulsa **«Restaurar datos de demo»** (abajo a la izquierda) y confirma. Así el vídeo empieza con los 27 clientes de ejemplo, sin restos de pruebas.
3. Cierra las demás pestañas y activa «No molestar» para que no salgan notificaciones.
4. Abre el PowerPoint en otra ventana, en modo presentación.
5. Para grabar en Mac: **Cmd + Mayús + 5 → Grabar pantalla completa**, con micrófono activado en «Opciones».

## 5.2 Estructura del vídeo (≈ 5 min)

| Tiempo | Qué se ve | Mensaje clave |
|---|---|---|
| 0:00 – 0:45 | Diapositiva 1 · Negocio | Por qué este negocio y qué problema tiene |
| 0:45 – 1:30 | Diapositiva 2 · Diseño y mapa | Qué guarda el CRM y con qué sistemas habla (y qué es real) |
| 1:30 – 2:20 | Diapositiva 3 · IA | Cómo dirigí a la IA, qué falló y cómo se corrigió |
| 2:20 – 4:20 | **Demo en el navegador** | Que todo funciona de verdad y los indicadores salen de los datos |
| 4:20 – 5:00 | Diapositiva 5 · Publicación | URL, GitHub + Vercel, valor y próximos pasos |

La diapositiva 4 (capturas) puedes pasarla rápido o saltarla en el vídeo, porque la demo la sustituye. Déjala en el PowerPoint que entregas.

## 5.3 Texto para cada diapositiva

Está también en las notas del orador del PowerPoint. Léelo un par de veces y dilo con tus palabras.

**Diapositiva 1.** «Hemos elegido Impulso Estudio, un estudio de entrenamiento personal inventado, con dos entrenadores y unos veinticinco clientes. Lo elegimos tras comparar siete negocios: aquí los clientes vuelven cada semana, pagan bonos de sesiones y hay que hacerles seguimiento, que es justo lo que pide un CRM. Hoy el estudio trabaja con agenda en papel, Excel y WhatsApp, y eso provoca tres problemas: nadie avisa cuando se acaba un bono, no se detecta a quien deja de venir y los interesados de la web se quedan sin llamar.»

**Diapositiva 2.** «El CRM guarda tres cosas: el cliente, cada actividad (sesión, venta o contacto) y las tareas. Todo lo demás se calcula: el saldo del bono, si alguien ha dejado de venir y los indicadores, así que nunca se contradicen. En el mapa, a la izquierda, lo que alimenta el CRM: la web, la agenda y WhatsApp. A la derecha, lo que sale: las ventas para la gestoría, los recordatorios y, en el futuro, el email marketing. He sido honesta con los colores: en verde lo que funciona ya, en naranja lo que se registra a mano y en gris lo que sería una mejora con API.»

**Diapositiva 3.** «Lo construí con Claude, pero no le pedí "hazme un CRM": le di un encargo con los requisitos, los criterios de evaluación y seis auditorías obligatorias. Hicimos una primera versión y la probamos de verdad, con treinta pruebas automáticas en Chrome. Salieron fallos reales. Por ejemplo, con fechas fijas, el profesor habría visto cero euros de ingresos al abrirlo semanas después, así que los datos se generan relativos al día de hoy. Y al registrar una sesión aparecían los campos de una venta: se corrigió y se añadió una prueba que falla en la versión uno y pasa en la dos.»

**Diapositiva 5.** «Está hecho con HTML, CSS y JavaScript, sin servidor. El código está en GitHub y Vercel lo publica gratis; cada cambio aparece solo en esta dirección. Para el negocio supone no olvidar ninguna renovación, detectar a tiempo a quien deja de venir y tener los ingresos al día. Como siguientes pasos, conectaría el formulario web y WhatsApp Business para que los datos entren solos, y añadiría usuarios con una base de datos en la nube. Gracias.»

## 5.4 La demo, paso a paso (≈ 2 min)

Mueve el ratón despacio y señala con el cursor lo que nombras.

| # | Qué haces | Qué dices | Qué resaltar (puntúa) |
|---|---|---|---|
| 1 | Estás en el **Panel** | «Este es el panel que ve Laura cada mañana. Tres indicadores: clientes activos, ingresos de este mes y clientes que no vuelven.» | Señala la línea **«Cálculo:»** de cada tarjeta: los indicadores salen de los datos |
| 2 | Señala «Pendiente para hoy» | «Aquí están las tareas de hoy; las vencidas salen en rojo.» | Tareas vencidas en rojo |
| 3 | Escribe **marta** en el buscador de arriba y pulsa Enter | «Puedo buscar a cualquier cliente por nombre, teléfono o email.» | Búsqueda |
| 4 | En la ficha de Marta, señala las 4 cifras de arriba | «Le quedan 2 sesiones de bono, lleva gastados más de 2.000 euros y vino hace 3 días.» | Saldo del bono calculado |
| 5 | Pulsa el filtro **Ventas** del historial y luego **Todo** | «Este es su historial: cada sesión, cada bono y cada contacto.» | Historial por cliente |
| 6 | En el aviso amarillo pulsa **Crear tarea** → **Crear tarea** | «El CRM me avisa de que se le acaba el bono. Creo la tarea de renovación con un clic.» | Seguimientos automáticos (no pulses el botón WhatsApp: abre WhatsApp con un número inventado) |
| 7 | Menú **Clientes** → filtro **No vuelven** | «Estos cuatro clientes llevan más de un mes sin venir. Son los que hay que recuperar.» | Filtros |
| 8 | Escribe **rocío** en el buscador → Enter. Pulsa **Registrar venta** en el aviso azul, deja Bono 10 sesiones y pulsa **Guardar** | «Rocío vino a una sesión de prueba. Le registro la venta de un bono de 10 sesiones…» | El aviso dice **«ya es cliente»**: el lead se convierte solo |
| 9 | Menú **Panel** | «…y fijaos: los ingresos del mes han subido 390 euros y hay un cliente activo más. Los indicadores se actualizan solos.» | **El momento clave**: datos e indicadores conectados |
| 10 | Menú **Tareas**, marca la casilla de «Llamar para cerrar bono tras la sesión de prueba» (Rocío) | «Y marco como hecha la llamada que tenía pendiente.» | Completar tarea |
| 11 | Menú **Sistemas** | «Y aquí, dentro del propio CRM, el mapa de sistemas.» | Modelo tecnológico |
| 12 | (Opcional) Recarga la página con Cmd + R | «Si recargo, los cambios siguen ahí.» | Persistencia |

**Si algo sale mal grabando:** pulsa «Restaurar datos de demo» y vuelve a empezar. Al ser un vídeo, puedes repetirlo las veces que quieras.

## 5.5 Lo que más puntúa: que se vea claramente

- **CRM (40 %):** los cuatro mínimos, uno por uno: fichas + búsqueda (pasos 3-4), registro de ventas o visitas (paso 8), pendientes (pasos 2, 6 y 10), indicadores (pasos 1 y 9). Menciona que hay **27 clientes ficticios cargados en el código**.
- **Uso de IA (30 %):** di que diste un encargo detallado, que hubo **fallos reales** y cómo se corrigieron, y que hay **30 pruebas automáticas**. Que no parezca que la IA lo hizo sola: tú definiste los criterios y revisaste.
- **Negocio y modelo (15 %):** por qué este negocio (frente a 6 alternativas) y el mapa con lo real, lo manual y lo futuro.
- **Presentación (15 %):** ritmo tranquilo, sin leer, y el paso 9 bien explicado.

## 5.6 Preguntas que puede hacer el profesor

**1. «Si abro el CRM en mi ordenador, ¿veré los clientes que has añadido tú?»**
No, y es intencionado. Los 27 clientes de ejemplo vienen dentro del código, así que los ves siempre. Los cambios que hace cada persona se guardan en su navegador (localStorage), sin servidor. Para un negocio real, el siguiente paso sería una base de datos en la nube con usuarios.

**2. «¿Por qué no has usado una base de datos o React?»**
Porque la práctica no lo necesita: sin servidor no hay claves que proteger ni nada que se pueda caer, y Vercel lo publica gratis tal cual. Con tres ficheros, cualquiera puede leer el código. Añadir complejidad no habría mejorado la nota ni el CRM.

**3. «¿Las integraciones del mapa existen?»**
Dos sí, y se pueden probar: exportar las ventas a CSV para la gestoría y el botón de WhatsApp con el mensaje escrito. El resto se registra a mano y está marcado en naranja; lo gris es mejora futura. No he querido decir que algo es automático si no lo es.

**4. «¿Cómo sé que los indicadores son correctos?»**
Porque no hay ninguna cifra escrita a mano: se calculan de las actividades. Hay una prueba que comprueba que los ingresos del panel coinciden con la suma de ventas de la pestaña Actividad, y en la demo se ve cómo suben al registrar una venta.

**5. «¿Qué hiciste tú y qué hizo la IA?»**
La IA escribió el código y las pruebas. Yo definí el encargo (requisitos, criterios, auditorías y reglas como no inventar integraciones), revisé cada fase, decidí cómo publicarlo y comprobé el resultado. Los fallos que encontramos y sus correcciones están en el registro de iteraciones y en el historial de GitHub.

**6. «¿Por qué cambian las fechas de los datos de ejemplo?»**
Porque se generan respecto al día de hoy. Si fueran fijas, al abrir el CRM semanas después los ingresos del mes saldrían a cero y todos parecerían clientes perdidos.

**7. «¿Y la protección de datos?»**
Todos los datos son inventados (correos `@example.com`). La ficha no pide datos innecesarios como DNI o dirección y guarda si el cliente acepta promociones, que es lo que exige el RGPD para enviarle publicidad.
