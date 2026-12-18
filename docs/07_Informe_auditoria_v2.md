# 7. Informe de auditoría integral y mejoras (versión 2)

**Fecha:** 18 dic 2026 · **Versión auditada:** v1 (commit `c250688`, conservada en la rama `version-1-estable`) · **Versión resultante:** v2, publicada en https://crm-impulso-estudio.vercel.app

**Encargo:** auditoría independiente y exigente de todo el proyecto, con implementación de las mejoras y 15 reglas obligatorias (sin reconstruir desde cero, sin eliminar funciones, sin dependencias innecesarias, sin inventar resultados, sin regresiones, con copia de seguridad y documentando cada cambio).

> Este informe describe la versión 2. Los cambios posteriores (versión 2.1: ficha 360, duplicados al escribir y otras mejoras de usabilidad) están en `03_Registro_iteraciones_IA.md` (iteraciones 25 a 35) y en `08_Comparacion_buenas_practicas.md`.

**Resultado en una línea:** la arquitectura de la v1 era válida y se conservó; se corrigieron los problemas reales encontrados (tabla 7.1), se añadieron 9 capacidades útiles para el negocio y la v2 pasa 49 pruebas funcionales y 25 unitarias, con 100 en las cuatro categorías de PageSpeed en la web publicada.

## 7.1 Tabla de cambios

| Área | Problema detectado | Mejora implementada | Beneficio |
|---|---|---|---|
| Código | Toda la lógica (indicadores, fechas, validaciones, CSV) estaba mezclada con la interfaz en `app.js`, sin forma de probarla aislada | Nuevo `js/core.js` con funciones puras; `app.js` solo pinta y llama a `core.js` | 25 pruebas unitarias sin navegador; una sola fuente de verdad para cada cálculo |
| Código | Los umbrales (30 días, 2 sesiones…) estaban repartidos por el código | Objeto `CONFIG` al principio de `core.js` | Se cambian en un sitio y las pruebas lo vigilan |
| Funcionalidad | El tercer problema del negocio («interesados sin llamar») solo se reflejaba en un estado «lead» | Vista **Leads**: embudo de 4 etapas calculadas solas, conversión a 90 días, días hasta la primera compra y descarte con motivo | El seguimiento comercial se ve y se mide |
| Funcionalidad | El panel tenía dos listas fijas (bonos que se agotan y clientes que no vuelven) sin explicar el orden | **Acciones recomendadas** en pestañas (renovar, recuperar, leads), ordenadas por urgencia y con el motivo en cada fila. Reglas fijas, sin IA | Laura sabe a quién llamar primero y por qué |
| Funcionalidad | Un error (completar o borrar algo por equivocación) no tenía vuelta atrás | **Deshacer** durante unos segundos (botón y Ctrl+Z) en borrados, tareas, importaciones y restauraciones | Menos miedo a usar el CRM; demo más segura |
| Funcionalidad | Las tareas no se podían posponer ni editar | Posponer un día con un clic y editar | Menos tareas vencidas «falsas» |
| UX/UI | En tablet (761–1100 px) la barra lateral ocupaba demasiado | Barra compacta de 76 px con iconos y nombres para lectores de pantalla | Más espacio de trabajo en tablet |
| UX/UI | El panel nuevo desbordaba 56 px en móvil | Rejilla ajustada | 0 px en las 7 pantallas (P28, P46) |
| UX/UI | Del 1 al 5 de cada mes los ingresos del mes salen muy bajos o a 0 € y parece un fallo | La tarjeta añade «Mes recién empezado · diciembre cerró con…» | El indicador no confunde (P48) |
| UX/UI (accesibilidad) | Lighthouse 96/90: contraste 4,4:1 y 3,76:1, botones sin nombre, logo con nombre accesible distinto del visible | Colores AA (5,3:1), etiquetas, foco visible, ventanas que atrapan y devuelven el foco, combobox accesible, «Saltar al contenido», atajos desactivables | Accesibilidad 100 (local y publicada) |
| Rendimiento | Google Fonts y los scripts bloqueaban el primer pintado (móvil: 2,0 s) | Fuente servida desde el propio sitio (48 KB, caché de un año) y scripts con `defer` | Primer pintado en móvil 0,8 s (local) y 1,1 s (PageSpeed); rendimiento 100 |
| Seguridad | Los datos guardados en el navegador se usaban sin validar | `sanitizar()` descarta registros inválidos y guarda aparte una copia si estaban dañados | Un dato manipulado no rompe la aplicación (P40, U17, U18) |
| Seguridad | Sin cabeceras de seguridad | `vercel.json` con política de seguridad de contenido (solo scripts propios), `nosniff`, prohibido incrustar la web, sin cámara ni micrófono | Reduce el impacto de un posible fallo de escapado |
| Seguridad | Google Fonts enviaba la IP de cada visitante a un tercero | Fuente local con su licencia OFL | Ninguna petición a terceros |
| Datos | 7 clientes con alta entre 52 y 301 días antes de su primer registro; 2 tareas creadas antes del alta | El generador completa el historial desde el alta, sin tocar los últimos 186 días | Datos coherentes; indicadores idénticos (comparado en 400 fechas) |
| Datos | Ningún ejemplo de lead que no compra | Nueva ficha ficticia: Noelia Ramos, lead descartado con motivo | El embudo enseña también los descartes |
| Datos | Tras publicar la v2, un navegador que ya había abierto la v1 seguía viendo los datos antiguos | La demo sin cambios de una versión anterior se regenera; si tiene cambios del usuario, se conservan | Profesor y alumna ven lo mismo (P49) |
| Modelo tecnológico | El mapa tenía 2 conexiones reales y no decía frecuencia, método ni herramienta | 8 sistemas con información, sentido, frecuencia, método y herramienta; 5 funcionan hoy (todas con prueba), 3 a mano, 4 mejoras futuras con lo que necesitan | Modelo comprobable y proporcionado |
| Modelo tecnológico | Leads del formulario web solo a mano; tareas fuera del calendario; email marketing sin lista | Importar leads (CSV), exportar tareas (.ics), lista de marketing solo con consentimiento | Tres integraciones reales sin API ni credenciales |
| Presentación | Capturas, cifras y textos de la v1 (27 clientes, 30 pruebas, «bonos a punto de agotarse») | PowerPoint rehecho con capturas de la v2 y cifras verificadas | Lo que se enseña coincide con lo publicado |
| Presentación | Notas en plural («hemos elegido») en una práctica individual | Primera persona del singular | Coherente con la práctica |
| Presentación | Guion sin margen para fallos ni cifras que dependen del día | Guion de 5 min con demo de 2, tabla de fallos posibles y aviso de que las cifras cambian con la fecha | Grabación más segura |

## 7.2 Funcionalidades nuevas

1. **Embudo de leads** (vista Leads) con etapas automáticas, conversión a 90 días, días hasta la primera compra y lista de descartados.
2. **Descartar un lead** con motivo, nota en la ficha y cierre opcional de sus tareas.
3. **Acciones recomendadas** en el panel (renovar, recuperar, leads por cerrar) con su explicación.
4. **Deshacer** (botón y Ctrl+Z) en las acciones destructivas.
5. **Importar leads desde CSV** con vista previa, detección de duplicados y filas inválidas, y tarea de primer contacto.
6. **Exportar tareas al calendario** (.ics para Google Calendar u Outlook).
7. **Lista de marketing** que solo incluye a quien acepta promociones (RGPD).
8. **Copia de seguridad** en JSON (descargar y restaurar, con confirmación y deshacer).
9. **Atajos de teclado** (/, N, A, T, 1–6, ?) que se pueden desactivar.

## 7.3 Funcionalidades existentes mejoradas

- Panel: tarjeta de ingresos con contexto a principios de mes; gráfico con tabla de datos accesible.
- Tareas: posponer y editar; versión compacta en el panel.
- Ficha: aviso específico para leads (etapa, WhatsApp, registrar venta, descartar) y para bajas; un cliente de baja que vuelve a comprar se reactiva solo.
- Formularios: el seguimiento no puede programarse en el pasado; importe máximo; fechas anteriores al alta rechazadas; valores fuera de catálogo conservados al editar.
- Tabla de clientes: cabeceras de orden como botones accesibles; filtros con estado anunciado.
- Buscador global: navegable con teclado y anunciado por lectores de pantalla.
- Mapa de sistemas: tres niveles, tabla completa y lista de mejoras futuras.
- «Restaurar datos de demostración» se movió al menú «Datos y copias», junto a la copia de seguridad, para no pulsarlo por error.

## 7.4 Código eliminado o simplificado

| Qué | Por qué |
|---|---|
| Cálculos duplicados en `app.js` (indicadores, segmentos, fechas, validaciones, CSV) | Pasaron a `core.js`; `app.js` los llama. Una sola implementación de cada regla |
| Tarjetas «Bonos a punto de agotarse» y «Clientes que no vuelven» del panel | Sustituidas por «Acciones recomendadas», que hace lo mismo y además ordena, explica y añade los leads. **No se perdió ninguna función** |
| Enlaces a Google Fonts | Fuente local: sin terceros ni bloqueo del pintado |

El código creció (de unas 2.300 a unas 3.500 líneas entre HTML, CSS y JS) por las funciones nuevas y la accesibilidad, no por relleno: cada función nueva tiene al menos una prueba.

## 7.5 Dependencias

- **Añadidas: ninguna.** El CRM sigue sin librerías. Se añadió un archivo de fuente (Inter, licencia SIL OFL, en `fonts/`).
- **Eliminadas:** Google Fonts (servicio externo).
- **Herramientas de prueba (no forman parte del CRM ni se publican como dependencia):** el ejecutor de pruebas que trae Node 22 y Playwright con Google Chrome. No se añadió `package.json` para que Vercel siga publicando la carpeta tal cual.

## 7.6 Pruebas superadas

- **25/25 unitarias** y **49/49 funcionales** (19 nuevas en esta auditoría), detalle en `04_Pruebas_y_auditoria.md` y resultados en `tests/resultados/`.
- Demo del vídeo reproducida paso a paso (`tests/demo_guion.js`), sin errores.
- Web publicada: archivos idénticos a los locales (SHA-256), cabeceras presentes y flujos clave comprobados en la URL pública.
- Lighthouse 100/100/100/100 en local y **PageSpeed Insights 100/100/100/100 en la web publicada**, móvil y ordenador.

Dos pruebas fallaron durante la auditoría y se documentan: P35 detectó un fallo real del CRM (botones «Deshacer» antiguos) y P41 tenía un error en la propia prueba (espacio no separable en «0 €»).

## 7.7 Lo implementado y lo que requiere configuración posterior

| Funciona ya, sin claves ni servicios externos | Requiere API, credenciales o configuración |
|---|---|
| Importar leads del formulario (CSV), exportar ventas (CSV), WhatsApp con mensaje escrito (enlace), calendario (.ics), lista de marketing (CSV), copia de seguridad (JSON) | Base de datos en la nube con usuarios e inicio de sesión; formulario web conectado por webhook; sincronización con la agenda de reservas; recordatorios automáticos por la API de WhatsApp Business |

## 7.8 Limitaciones

- **`localStorage` no es un almacenamiento seguro ni una base de datos multiusuario.** Los datos están sin cifrar en el navegador, cualquiera con acceso al ordenador puede leerlos y no se comparten entre dispositivos ni entre Laura y Dani. Solo es aceptable porque todos los datos son ficticios.
- **Las recomendaciones no son inteligencia artificial.** Son reglas fijas y explicadas (ver `01_Negocio_y_diseno.md`, apartado 1.9).
- **Ninguna integración es automática.** Las cinco que funcionan hoy usan archivos o enlaces y necesitan una persona.
- **Los datos de ejemplo cambian cada día** (fechas relativas). Es intencionado, pero hace que las cifras del guion solo coincidan el 18 de diciembre.
- **No probado en Safari ni Firefox.**
- **El código publicado es público** (repositorio y archivos de Vercel). No contiene claves ni datos reales.
- **Sin copia de seguridad automática:** si se borran los datos del navegador, se pierden los cambios que no se hayan descargado.

## 7.9 Cumplimiento de las 15 reglas

| Regla | Cómo se respetó |
|---|---|
| 1. No reconstruir desde cero | Misma arquitectura (HTML, CSS y JS sin librerías); se separó la lógica, no se reescribió la app |
| 2. No eliminar funcionalidades | Todas las de la v1 siguen; las tarjetas del panel se integraron en «Acciones recomendadas» |
| 3. No sacrificar capacidades por reducir líneas | El código creció donde hacía falta |
| 4. Sin dependencias innecesarias | Ninguna añadida; una eliminada |
| 5. Sin funciones de relleno | Cada función nueva responde a un problema del negocio y tiene prueba |
| 6. No cambiar decisiones coherentes | Mismo negocio, mismos indicadores, mismo modelo de datos |
| 7. Indicadores coherentes | Corrección de datos sin cambiar los últimos 186 días; recalculados en 400 fechas |
| 8. No inventar resultados | Todo resultado sale de una ejecución guardada en `tests/resultados/` o de PageSpeed |
| 9. Volver a comprobar | Pruebas tras cada cambio; comprobación final en la web publicada |
| 10. Copia de seguridad | Rama `version-1-estable` antes de empezar |
| 11. Compatible con Vercel y GitHub | Sin paso de compilación; `vercel.json` solo añade cabeceras; publicado y verificado |
| 12. Datos ficticios | 28 fichas inventadas, correos `@example.com` |
| 13. Sin regresiones | Las 30 pruebas de la v1 siguen pasando (adaptadas a la nueva interfaz) |
| 14. Distinguir lo implementable | Apartado 7.7 y mapa de sistemas |
| 15. Documentar y justificar | Este informe, el registro de iteraciones y los commits |
