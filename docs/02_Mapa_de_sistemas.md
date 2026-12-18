# 2. Mapa de sistemas y modelo tecnológico

![Mapa de sistemas](mapa_sistemas.png)

El mismo diagrama está dentro del CRM, en la pestaña **Sistemas** (lo dibuja el propio código, `mapaSistemas()` en `js/app.js`), y en `mapa_sistemas.svg` para editarlo.

## Conexiones

| Sistema | Sentido | Datos que circulan | Estado en esta versión | Cómo funciona hoy | Cómo sería en producción |
|---|---|---|---|---|---|
| Formulario web e Instagram | Entrada | Nombre, teléfono, email, objetivo, origen | Se registra a mano | «Nuevo cliente» con estado *lead* y origen *Formulario web* o *Instagram* | El formulario envía el lead al CRM por webhook |
| Agenda de reservas | Entrada | Sesiones realizadas, sesiones de prueba, entrenador | Se registra a mano | «Registrar actividad → Sesión» descuenta del bono | Sincronización con la agenda online (Google Calendar o similar) |
| WhatsApp y email | Entrada | Contactos y su resultado | Se registra a mano | «Registrar actividad → Llamada / WhatsApp / Email» con resultado y tarea de seguimiento | Integración con WhatsApp Business API |
| Facturación y gestoría | Salida | Ventas: fecha, cliente, producto, importe, forma de pago | **Funciona** | Actividad → Ventas → «Exportar CSV» (abre en Excel; protege contra fórmulas incrustadas) | Envío directo al programa de facturación |
| Recordatorios por WhatsApp | Salida | Aviso de renovación de bono o de recuperación | **Funciona** (con un clic humano) | El botón WhatsApp de la ficha abre el chat con el mensaje ya escrito | Envío automático por plantillas de WhatsApp Business |
| Email marketing | Salida | Clientes que aceptan promociones | Mejora futura | El CRM ya guarda el consentimiento y lo exporta en el CSV de clientes | Sincronización con Mailchimp o Brevo |

**No se afirma ninguna integración automática que no exista.** Las dos conexiones marcadas como «funciona» se pueden comprobar en la demo.

## Cómo se ha construido y publicado

```
 Claude (IA)  ──▶  código HTML/CSS/JS  ──▶  GitHub (ndur-prog/crm-impulso-estudio)  ──▶  Vercel  ──▶  URL pública
   diseño,            3 ficheros,              historial de versiones                    plan Hobby,
   código y           sin dependencias         = registro de iteraciones                 se publica solo
   pruebas                                                                                 en cada push
```

| Decisión | Alternativa descartada | Por qué |
|---|---|---|
| HTML, CSS y JS sin librerías | React / Next.js | No hace falta compilar ni instalar nada; Vercel lo sirve como web estática; cualquier profesor puede leer el código |
| Datos iniciales en el código, fechas relativas a hoy | Fechas fijas | Con fechas fijas, al abrirlo semanas después los ingresos del mes saldrían a 0 € |
| localStorage | Base de datos (Supabase, Firebase) | La práctica no necesita usuarios ni datos reales; evita claves y servidores. Limitación: los cambios solo se ven en el navegador donde se hacen |
| Gráfico SVG propio | Librería de gráficos | Un solo gráfico de barras no justifica una dependencia |
