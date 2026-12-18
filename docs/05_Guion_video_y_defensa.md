# 5. Guion del vídeo y defensa oral

La presentación se entrega como **vídeo grabado de la pantalla** (unos 5 minutos): primero las diapositivas con tu voz y, en medio, el CRM funcionando durante **2 minutos como máximo**.

Cada paso de la demo se ha reproducido con un script (`tests/demo_guion.js`) sobre la versión publicada del código. Las cifras de abajo son las del **18 de diciembre de 2026**.

> **Importante: las cifras cambian según el día.** Los datos de ejemplo se generan respecto a la fecha de hoy, así que el día que grabes verás otros números en los indicadores (sobre todo en «Ingresos del mes» a principios de mes). Lo que **no cambia** y es lo que tienes que señalar: al vender el bono a Rocío los ingresos suben **exactamente 390 €**, hay **un cliente activo más** y Rocío pasa a **«Ganados»**. Di las cifras que veas en pantalla, no las de este guion.

## 5.1 Antes de grabar (3 minutos)

1. Abre https://crm-impulso-estudio.vercel.app en Chrome, en una ventana grande. Zoom al 100 % (Cmd + 0).
2. Abajo a la izquierda, pulsa **«Datos y copias» → «Restaurar datos de demostración»** y confirma. Así empiezas con las 28 fichas de ejemplo, sin restos de pruebas.
3. Si vas a enseñar la importación (paso opcional 8): ve a **Leads → «Importar leads (CSV)» → «Descargar archivo de ejemplo»**, cierra la ventana y mueve el archivo a una carpeta vacía (por ejemplo, «Demo»). Así el selector de archivos del vídeo no enseña tus carpetas personales.
4. Cierra las demás pestañas y activa «No molestar» para que no salgan notificaciones.
5. Abre el PowerPoint en otra ventana, en modo presentación.
6. Para grabar en Mac: **Cmd + Mayús + 5 → Grabar pantalla completa**, con el micrófono activado en «Opciones».

## 5.2 Estructura del vídeo (≈ 5 min)

| Tiempo | Qué se ve | Mensaje clave |
|---|---|---|
| 0:00 – 0:40 | Diapositiva 1 · Negocio | Por qué este negocio y qué problema tiene |
| 0:40 – 1:20 | Diapositiva 2 · Diseño y mapa | Qué guarda el CRM, con qué sistemas habla y qué es real |
| 1:20 – 2:10 | Diapositiva 3 · IA | Cómo dirigí a la IA, qué falló y cómo se corrigió |
| 2:10 – 4:10 | **Demo en el navegador (2 min)** | Que todo funciona de verdad y los indicadores salen de los datos |
| 4:10 – 4:20 | Diapositiva 4 · Capturas | Solo de paso: la demo ya lo ha enseñado |
| 4:20 – 5:00 | Diapositiva 5 · Publicación | URL, GitHub + Vercel, valor, límites y próximos pasos |

## 5.3 Texto para cada diapositiva

Está también en las notas del orador del PowerPoint. Léelo un par de veces y dilo con tus palabras.

**Diapositiva 1.** «He elegido Impulso Estudio, un estudio de entrenamiento personal inventado, con dos entrenadores y unos veinticinco clientes. Lo elegí tras comparar siete negocios: aquí los clientes vuelven cada semana, pagan bonos de sesiones y hay que hacerles seguimiento, que es justo lo que pide un CRM. Hoy el estudio trabaja con agenda en papel, Excel y WhatsApp, y eso provoca tres problemas: nadie avisa cuando se acaba un bono, no se detecta a quien deja de venir y los interesados de la web se quedan sin llamar.»

**Diapositiva 2.** «El CRM guarda tres cosas: el cliente, cada actividad (sesión, venta o contacto) y las tareas. Todo lo demás se calcula: el saldo del bono, si alguien ha dejado de venir, la etapa de cada lead y los indicadores, así que nunca se contradicen. En el mapa, a la izquierda, lo que alimenta el CRM; a la derecha, lo que sale. He sido honesta con los colores: en verde, cinco conexiones que funcionan hoy con archivos o enlaces; en naranja, lo que se registra a mano, y en gris, lo que necesitaría una API o una base de datos.»

**Diapositiva 3.** «Lo construí con Claude, pero no le pedí "hazme un CRM": le di un encargo con los requisitos, los criterios de evaluación y seis auditorías. Hizo una primera versión y la probé con treinta pruebas automáticas; salieron fallos reales, como que con fechas fijas el profesor vería cero euros de ingresos. Después le pedí una auditoría integral con quince reglas, como no inventar integraciones ni resultados. Encontró, por ejemplo, siete clientes dados de alta meses antes de su primer registro y problemas de contraste. Por último, no me fié solo de la IA: le hice usar el CRM en su navegador y lo comparé con un informe de Perplexity sobre lo que valoran los mejores CRM. De ahí salió la ficha que dice en una frase quién es cada cliente y qué toca hacer, y el aviso de duplicados; y descarté lo que no tiene sentido para un estudio pequeño, como facturas o una campana de avisos. Hoy pasa 56 pruebas funcionales y 29 unitarias, y la web publicada saca 100 en PageSpeed.»

**Diapositiva 5.** «Está hecho con HTML, CSS y JavaScript, sin servidor. El código está en GitHub y Vercel lo publica gratis; cada cambio aparece solo en esta dirección. Para el negocio supone no olvidar ninguna renovación, detectar a tiempo a quien deja de venir y saber qué interesados se enfrían. Un límite que quiero decir: los datos se guardan en cada navegador, así que no es una base de datos compartida ni un sitio seguro para datos reales. El primer paso sería una base de datos en la nube con usuarios; después, conectar el formulario web y WhatsApp Business. Gracias.»

## 5.4 La demo, paso a paso (2 min)

Mueve el ratón despacio y señala con el cursor lo que nombras.

| # | Seg. | Qué haces | Qué dices | Qué resaltar (puntúa) |
|---|:-:|---|---|---|
| 1 | 15 | Estás en el **Panel** | «Este es el panel que ve Laura cada mañana: clientes activos, ingresos del mes y clientes que no vuelven.» | Señala la línea **«Cálculo:»** de una tarjeta: los indicadores salen de los datos |
| 2 | 20 | Baja a **«Acciones recomendadas»**. En «Renovar bono», pulsa **Crear tarea** en la primera fila (el 18 dic, Raúl) y luego **Crear tarea** | «El CRM me dice a quién ofrecer la renovación y por qué: a Raúl se le ha acabado el bono y entrena casi dos veces por semana. No es inteligencia artificial: son reglas fijas, y cada fila explica su motivo.» | La línea gris de la fila (el porqué) y la etiqueta **«Reglas fijas, sin IA»** |
| 3 | 20 | Escribe **marta** en el buscador de arriba y pulsa Enter | «Busco a cualquier cliente por nombre, teléfono o email. Arriba de la ficha, una frase me dice quién es: cliente desde junio, 48 sesiones, más de 2.000 euros. Y al lado, qué toca hacer: le quedan 2 sesiones de su bono de 10, unos 8 días a su ritmo, así que toca ofrecerle la renovación. Es una frase hecha con sus datos, no inteligencia artificial.» | Los recuadros **«Resumen» (con la etiqueta «automático, sin IA»)** y **«Próxima acción»**, y el saldo «2 de 10 · bono del 18 nov» |
| 4 | 30 | Menú **Leads**. En la tarjeta de **Rocío Benítez** (columna «Prueba hecha») pulsa **Venta**, deja «Bono 10 sesiones · 390 €» y pulsa **Guardar** | «Este es el embudo de interesados: cada uno cambia de etapa solo, según su historial. Rocío hizo la sesión de prueba; le registro la venta de un bono…» | El aviso **«Rocío ya es cliente»**, Rocío pasa a **Ganados** y la **conversión sube** (el 18 dic, de 54 % a 62 %) |
| 5 | 15 | Menú **Panel** | «…y los ingresos del mes han subido 390 euros y hay un cliente activo más. Nadie ha escrito esas cifras: se recalculan solas.» | **El momento clave**: datos e indicadores conectados |
| 6 | 10 | Menú **Tareas**, marca la casilla de «Llamar para cerrar bono tras la sesión de prueba» (Rocío) | «Marco como hecha la llamada pendiente. Si me equivoco, puedo deshacerlo.» | Señala el botón **Deshacer** del aviso (no hace falta pulsarlo) |
| 7 | 15 | Menú **Sistemas** | «Y aquí, dentro del propio CRM, el mapa de sistemas: qué funciona hoy, qué se registra a mano y qué sería futuro.» | Modelo tecnológico honesto |
| 8 | (opc.) | Menú **Leads → Importar leads (CSV)** → **Elegir archivo CSV** → el archivo de ejemplo → **Importar 3 leads** | «Las solicitudes del formulario web entran con un CSV. Detecta que Lucía ya existe y que un email está mal escrito.» | Integración real con el formulario web |
| 9 | (opc.) | Recarga con Cmd + R | «Si recargo, los cambios siguen ahí.» | Persistencia |

Pasos 1 a 7: unos 2 minutos. Si vas justa de tiempo, quita el 7 (el mapa ya sale en la diapositiva 2); si vas holgada, añade el 8.

## 5.5 Qué puede fallar y qué hacer

| Qué puede pasar | Cómo evitarlo o qué hacer |
|---|---|
| El vídeo empieza con datos cambiados por pruebas anteriores | Restaurar datos de demostración justo antes de grabar (5.1, paso 2) |
| Las cifras no coinciden con este guion | Es normal: dependen del día. Di las que veas; lo que no cambia es +390 €, +1 activo y Rocío en «Ganados» |
| Rocío no aparece en «Prueba hecha» | Ya le registraste la venta antes: restaura los datos de demostración |
| Te equivocas en un paso (completas otra tarea, borras algo) | Pulsa **Deshacer** en el aviso o Ctrl + Z. Si no, restaura la demo y repite esa parte: es un vídeo, puedes cortar |
| Se abre una ventana al pulsar una letra fuera de un campo | Son los atajos de teclado (por ejemplo, N abre «Nuevo cliente»). Pulsa Esc. Se pueden desactivar en «Atajos de teclado», abajo a la izquierda |
| Pulsas el botón de WhatsApp | Abre WhatsApp con un número inventado. Mejor no pulsarlo; si lo haces, explica que el mensaje sale escrito y que una persona lo envía |
| El selector de archivos enseña tus carpetas | Usa la carpeta vacía preparada en 5.1, o salta el paso 8 |
| Falla la conexión a internet | Abre `index.html` desde la carpeta del proyecto: funciona sin conexión, con la tipografía del sistema en lugar de Inter (comprobado). Mejor grabar desde la URL publicada |
| Sale una notificación | Activa «No molestar» antes de grabar |

## 5.6 Lo que más puntúa: que se vea claramente

- **CRM (40 %):** los cuatro mínimos, uno por uno: fichas + búsqueda (paso 3), registro de ventas o visitas (paso 4), pendientes (pasos 2 y 6), indicadores (pasos 1 y 5). Menciona que hay **28 fichas ficticias cargadas en el código** (20 clientes, 5 leads y 3 bajas).
- **Uso de IA (30 %):** que diste un encargo detallado y, después, una auditoría con reglas; que hubo **fallos reales** y cómo se corrigieron; que hay **56 + 29 pruebas automáticas**; y que en la última ronda **contrastaste a la IA con otra fuente** (Perplexity) y decidiste qué aplicar (documento 08). Que no parezca que la IA lo hizo sola: tú definiste los criterios, revisaste y decidiste.
- **Negocio y modelo (15 %):** por qué este negocio (frente a 6 alternativas) y el mapa con lo real, lo manual y lo futuro.
- **Presentación (15 %):** ritmo tranquilo, sin leer, y los pasos 4 y 5 bien explicados.

## 5.7 Preguntas que puede hacer el profesor

**1. «Si abro el CRM en mi ordenador, ¿veré los clientes que has añadido tú?»**
No, y es intencionado. Las 28 fichas de ejemplo vienen dentro del código, así que las ves siempre. Los cambios que hace cada persona se guardan en su navegador (localStorage), sin servidor. Para un negocio real haría falta una base de datos en la nube con usuarios.

**2. «¿Es seguro guardar clientes en el navegador?»**
No para datos reales, y no lo presento así: cualquiera con acceso al ordenador podría leerlos y no se comparten entre Laura y Dani. Por eso todos los datos son inventados, hay copia de seguridad en un archivo y la base de datos con usuarios es la primera mejora futura.

**3. «Las "acciones recomendadas" y el resumen de la ficha, ¿son inteligencia artificial?»**
No. Son tres reglas fijas: renovar a quien le quedan dos sesiones o menos, recuperar a quien lleva más de 30 días sin venir y cerrar a los leads que hicieron la prueba o llevan una semana sin contacto. Cada fila dice por qué aparece. El resumen de la ficha es una frase con huecos que se rellenan con sus datos: con los mismos datos sale siempre lo mismo, y en pantalla pone «automático, sin IA». No usé un modelo de IA porque, sin servidor, la clave quedaría a la vista en el navegador, y porque el informe de buenas prácticas recomienda empezar por reglas.

**4. «¿Por qué no has usado una base de datos o React?»**
Porque la práctica no lo necesita: sin servidor no hay claves que proteger ni nada que se pueda caer, y Vercel lo publica gratis tal cual. Con cuatro ficheros de código, cualquiera puede leerlo. Añadir complejidad no habría mejorado el CRM.

**5. «¿Las integraciones del mapa existen?»**
Las cinco en verde sí, y cada una tiene una prueba automática: importar leads del formulario en CSV, exportar ventas para la gestoría, WhatsApp con el mensaje escrito, tareas al calendario y lista de marketing solo con quien da permiso. No son automáticas: funcionan con archivos o enlaces. Lo naranja se registra a mano y lo gris necesitaría una API.

**6. «¿Cómo sé que los indicadores son correctos?»**
Porque no hay ninguna cifra escrita a mano: se calculan de las actividades. Una prueba los recalcula con un código independiente en 400 fechas distintas, y otra comprueba que los ingresos del panel coinciden con la suma de ventas de la pestaña Actividad. En la demo se ve cómo suben al registrar una venta.

**7. «¿Qué hiciste tú y qué hizo la IA?»**
La IA escribió el código y las pruebas. Yo definí el encargo (requisitos, criterios y auditorías), escribí la auditoría integral con sus quince reglas, revisé cada fase, decidí cómo publicarlo y comprobé el resultado. Los fallos y sus correcciones están en el registro de iteraciones y en el historial de GitHub.

**8. «¿Por qué la conversión es del 54 %?»**
De las 13 personas que se dieron de alta en los últimos 90 días, 7 ya han comprado. Es un cálculo sobre los datos de ejemplo, no un dato de mercado.

**9. «¿Y la protección de datos?»**
Todos los datos son inventados (correos `@example.com`). La ficha no pide datos innecesarios como DNI o dirección, guarda si el cliente acepta promociones y la lista de marketing solo exporta a quien lo ha aceptado.

**10. «¿Por qué no tiene facturas, calendario o notificaciones, como los CRM grandes?»**
Lo comparé con un informe sobre los CRM más usados (documento 08). Tenía casi todo lo que el informe considera imprescindible para una microempresa y añadí lo que faltaba (la ficha con la próxima acción y el aviso de duplicados). Lo demás lo descarté con motivo: la facturación la hace la gestoría, las tareas ya se pasan a Google Calendar y el contador de tareas ya avisa de lo pendiente. Más funciones no lo harían mejor para un estudio de dos entrenadores.
