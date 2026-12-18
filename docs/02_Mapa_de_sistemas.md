# 2. Mapa de sistemas y modelo tecnológico

![Mapa de sistemas](mapa_sistemas.png)

El mismo diagrama está dentro del CRM, en la pestaña **Sistemas** (lo dibuja el propio código, `mapaSistemas()` en `js/app.js`, con título y descripción para lectores de pantalla), y en `mapa_sistemas.svg` para editarlo. Debajo del mapa, el CRM muestra la misma tabla que aparece aquí.

## 2.1 Tres niveles, sin exagerar

| Nivel | Qué significa | Cuántas |
|---|---|---|
| **Funciona hoy** (verde, línea continua) | Implementada en el CRM y comprobada con una prueba automática: se exporta o importa un archivo, o se abre un enlace | 5 |
| **Se registra a mano** (naranja, discontinua) | Diseñada: una persona introduce el dato en el CRM con un formulario que lo valida | 3 |
| **Mejora futura** (gris, punteada) | Recomendada si el negocio crece: necesita una API, un servidor o una base de datos | 4 |

**Ninguna integración automática se presenta como real.** «Funciona hoy» no significa «automático»: significa que el CRM ya genera o lee el archivo, o abre el enlace, y que se puede comprobar en la demo.

## 2.2 Conexiones

| Sistema | Sentido | Información | Frecuencia | Método de integración | Herramienta | Estado | Prueba |
|---|---|---|---|---|---|---|---|
| Formulario web | Entrada | Nombre, teléfono, email, objetivo, mensaje y consentimiento | Cada día | Se exporta el CSV del formulario y se sube en Leads → «Importar leads (CSV)». Detecta duplicados, filas sin teléfono o con email mal escrito, y crea la tarea de primer contacto | Formulario de la web | Funciona hoy | P35 |
| Instagram y WhatsApp | Entrada | Quién escribe, qué pide y con qué resultado | Cada día | Se anota como contacto en «Registrar actividad» y, si hace falta, con su tarea de seguimiento | Móvil del estudio | A mano | P13 |
| Agenda de reservas | Entrada | Fecha, cliente, entrenador y qué se trabajó | Tras cada sesión | Se registra la sesión y el CRM la descuenta del bono | Agenda de Laura y Dani | A mano | P12 |
| Cobros en el estudio | Entrada | Producto, importe y forma de pago | En cada venta | Se registra la venta: suma sesiones al bono y entra en los ingresos del mes. Importe máximo 3000 € para evitar errores de tecleo | Datáfono, Bizum y efectivo | A mano | P11, P41 |
| Facturación y gestoría | Salida | Fecha, cliente, producto, importe y forma de pago | Cada mes | Actividad → Ventas → «Exportar CSV». Se abre en Excel y está protegido contra fórmulas maliciosas (celdas que empiezan por `=`, `+`, `-`, `@`) | Gestoría o programa de facturación | Funciona hoy | P23 |
| WhatsApp | Salida | Mensaje ya redactado con el nombre y el saldo de bono | Cuando el CRM lo recomienda | Botón «WhatsApp» (enlace `wa.me`): abre el chat con el texto escrito y **una persona lo revisa y lo envía** | WhatsApp del estudio | Funciona hoy | P32 |
| Calendario del equipo | Salida | Tipo de tarea, cliente, qué hacer y fecha | Cada semana | Tareas → «Exportar al calendario» genera un archivo `.ics` estándar | Google Calendar u Outlook | Funciona hoy | P37 |
| Email marketing | Salida | Nombre, email y objetivo de quien **acepta promociones** | Antes de cada campaña | Clientes → «Lista de marketing» exporta solo a quien dio su consentimiento y no está de baja | Herramienta de email marketing | Funciona hoy | P38 |

## 2.3 Mejoras futuras (requieren configuración posterior)

| Mejora | Por qué | Qué necesita |
|---|---|---|
| Base de datos en la nube con usuarios | Hoy cada navegador guarda sus propios datos, así que Laura y Dani no comparten la misma información. Es la primera mejora si el CRM se usa de verdad | Servicio gestionado (por ejemplo Supabase), inicio de sesión y contrato de encargado del tratamiento (RGPD) |
| Formulario web conectado directamente | Los leads entrarían solos, sin exportar ni importar archivos | Webhook del formulario y una función en Vercel que escriba en la base de datos |
| Sincronización con la agenda de reservas | Las sesiones se registrarían solas al marcarlas como hechas | API de la herramienta de reservas |
| Recordatorios automáticos por WhatsApp | Avisos de renovación sin intervención manual | API de WhatsApp Business (coste por conversación) y consentimiento expreso |

**Proporcionalidad.** Para un estudio con dos entrenadores y unos 25 clientes, conectar todo por API costaría más (cuotas, mantenimiento, datos personales en más sitios) de lo que ahorra. Por eso la versión actual usa archivos estándar (CSV e iCalendar) que cualquier herramienta acepta, y deja las API para cuando haya volumen.

## 2.4 Cómo se ha construido y publicado

```
 Claude (IA)  ──▶  HTML/CSS/JS  ──▶  GitHub (ndur-prog/crm-impulso-estudio)  ──▶  Vercel  ──▶  URL pública
 diseño, código    4 ficheros,       historial de versiones                        plan Hobby,
 y pruebas         sin dependencias  = registro de iteraciones                     se publica solo en cada push
```

| Decisión | Alternativa descartada | Por qué |
|---|---|---|
| HTML, CSS y JS sin librerías | React / Next.js | No hace falta compilar ni instalar nada; Vercel lo sirve como web estática; cualquier profesor puede leer el código |
| Lógica de negocio separada (`core.js`) | Todo en un fichero | Los cálculos se prueban sin navegador (25 pruebas unitarias) y la interfaz no puede contradecirlos |
| Datos iniciales en el código, fechas relativas a hoy | Fechas fijas | Con fechas fijas, al abrirlo semanas después los ingresos del mes saldrían a 0 € |
| localStorage del navegador | Base de datos (Supabase, Firebase) | La práctica no necesita usuarios ni datos reales; evita claves y servidores. **No es un almacenamiento seguro para datos sensibles ni una base de datos multiusuario** (ver limitaciones en el informe de auditoría) |
| Fuente Inter servida desde el propio sitio | Google Fonts | Quita una petición a un tercero (privacidad) y un recurso que bloqueaba el primer pintado; licencia OFL incluida en `fonts/` |
| Cabeceras de seguridad en `vercel.json` | Ninguna | Política de seguridad de contenido (solo scripts propios), sin incrustar la web en otras páginas, sin acceso a cámara, micrófono ni ubicación |
| Gráfico SVG propio | Librería de gráficos | Un solo gráfico de barras no justifica una dependencia |
