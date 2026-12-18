"""Genera docs/04_Pruebas_y_auditoria.md a partir de los resultados guardados en tests/resultados/.

Uso (desde la carpeta del proyecto):
    node --test --test-reporter=tap tests/unit.test.js > tests/resultados/unitarias.tap
    node tests/funcional.js http://localhost:8770/ tests/resultados/funcional.json
    python3 tests/informe_pruebas.py "18 dic 2026"
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
fecha = sys.argv[1] if len(sys.argv) > 1 else 'sin fecha'
funcional = json.loads((RAIZ / 'tests/resultados/funcional.json').read_text(encoding='utf8'))
tap = (RAIZ / 'tests/resultados/unitarias.tap').read_text(encoding='utf8')
unitarias = re.findall(r'^(ok|not ok) \d+ - (.+)$', tap, flags=re.M)

TIPO = {
    'P01': 'Funcional', 'P02': 'Funcional', 'P03': 'Funcional', 'P04': 'Funcional', 'P05': 'Caso extremo',
    'P06': 'Integración', 'P07': 'Funcional', 'P08': 'Caso extremo', 'P09': 'Funcional', 'P10': 'Funcional',
    'P11': 'Integración', 'P12': 'Integración', 'P13': 'Integración', 'P14': 'Caso extremo', 'P15': 'Funcional',
    'P16': 'Integración', 'P17': 'Funcional', 'P18': 'Integración', 'P19': 'Persistencia', 'P20': 'Funcional',
    'P21': 'Funcional', 'P22': 'Funcional', 'P23': 'Funcional', 'P24': 'Caso extremo', 'P25': 'Seguridad',
    'P26': 'Funcional', 'P27': 'Funcional', 'P28': 'Compatibilidad', 'P29': 'Regresión', 'P30': 'Regresión',
    'P31': 'Integración', 'P32': 'Funcional', 'P33': 'Funcional', 'P34': 'Funcional', 'P35': 'Integración',
    'P36': 'Integración', 'P37': 'Funcional', 'P38': 'Funcional', 'P39': 'Persistencia', 'P40': 'Caso extremo',
    'P41': 'Caso extremo', 'P42': 'Integración', 'P43': 'Integración', 'P44': 'Accesibilidad', 'P45': 'Accesibilidad',
    'P46': 'Compatibilidad', 'P47': 'Rendimiento', 'P48': 'Caso extremo', 'P49': 'Regresión',
    'P50': 'Funcional', 'P51': 'Funcional', 'P52': 'Caso extremo', 'P53': 'Funcional', 'P54': 'Accesibilidad',
    'P55': 'Compatibilidad', 'P56': 'Funcional',
}

def celda(t):
    return str(t).replace('|', '/').replace('\n', ' ')

orden = sorted(funcional, key=lambda r: int(r['id'][1:]))
ok_f = sum(r['ok'] for r in funcional)
ok_u = sum(1 for e, _ in unitarias if e == 'ok')
p47 = next((r['obtenido'] for r in funcional if r['id'] == 'P47'), 'sin ejecutar')
filas_f = '\n'.join(
    f"| {r['id']} | {TIPO.get(r['id'], 'Funcional')} | {celda(r['nombre'])} | {celda(r['esperado'])} | {celda(r['obtenido'])} | {'✅' if r['ok'] else '❌'} |"
    for r in orden)
filas_u = '\n'.join(f"| U{i:02d} | {celda(n)} | {'✅' if e == 'ok' else '❌'} |" for i, (e, n) in enumerate(unitarias, 1))

md = f"""# 4. Pruebas y auditorías

Todas las cifras de este documento salen de ejecuciones reales (resultados en `tests/resultados/`). Nada se ha marcado como superado sin ejecutarlo.

## 4.1 Resumen

| Tipo | Herramienta | Resultado ({fecha}) |
|---|---|---|
| Pruebas unitarias de la lógica (indicadores, embudo, ficha 360, duplicados, validaciones, CSV, calendario, carga segura) | `node --test tests/unit.test.js` (Node 22, sin dependencias) | **{ok_u}/{len(unitarias)} superadas** |
| Pruebas funcionales, de integración, casos extremos, accesibilidad, compatibilidad y rendimiento | `tests/funcional.js` (Playwright + Google Chrome), servidor local con las mismas cabeceras que Vercel (`tests/servidor.js`) | **{ok_f}/{len(funcional)} superadas** |
| Demo del vídeo reproducida clic a clic | `tests/demo_guion.js` | 9 pasos, cifras iguales a las del guion, 0 errores |
| Web publicada | Navegador de la app de Claude sobre https://crm-impulso-estudio.vercel.app | Ver 4.6 |
| Rendimiento, accesibilidad, buenas prácticas y SEO | Lighthouse 12.8 (local) y PageSpeed Insights (web publicada) | 100 en las cuatro categorías, móvil y ordenador. Ver 4.5 |

## 4.2 Pruebas unitarias

Comprueban la lógica de `js/core.js` sin navegador. Las de datos e indicadores recalculan las cifras **con un código independiente** del CRM y las comparan en 400 fechas distintas (un año y un mes de días consecutivos), así que no dependen de que el día de la prueba sea «bueno».

| ID | Qué comprueba | Resultado |
|---|---|:-:|
{filas_u}

## 4.3 Batería funcional y de integración

Un script abre el CRM en Google Chrome, pulsa los botones, rellena los formularios y comprueba el resultado, igual que una persona. Las pruebas P01 a P30 vienen de la versión 1 (adaptadas a la nueva interfaz); P31 a P49 se añadieron en la auditoría y P50 a P56 en la ronda de usabilidad de la versión 2.1 (prueba de uso en el navegador y comparación con el informe de buenas prácticas de CRM).

| ID | Tipo | Prueba | Resultado esperado | Resultado obtenido | ✓ |
|---|---|---|---|---|:-:|
{filas_f}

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
| Teléfono o email duplicado | P08, P52, U14, U29 | Avisado mientras se escribe (aunque el teléfono lleve guiones o el email mayúsculas), con botón para abrir la ficha que ya existe; no se puede guardar |
| Nombre repetido con otro teléfono | P41, P52 | Aviso amarillo con la ficha parecida, pero se puede guardar: dos personas pueden llamarse igual |
| Ficha recién creada, sin ningún registro | U26 | El resumen y la próxima acción no muestran huecos («0 sesiones», «—» ni «undefined») |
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
| Ordenador 1440 × 900 | Toda la batería | {ok_f}/{len(funcional)} |
| Portátil y tableta de 902 a 1366 px | P55 | La tabla de clientes oculta primero Objetivo y Entrenador: sin desplazamiento lateral y con «Total gastado» y «Próximo seguimiento» siempre visibles |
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
| Versión 2.1, panel, móvil (Lighthouse local) | 100 | 100 | 100 | 100 | 0,8 s | 1,6 s | 10 ms |
| Versión 2.1, ficha de un lead, móvil (Lighthouse local) | 100 | 100 | 100 | 100 | 0,8 s | 1,7 s | 0 ms |
| Web publicada v2, móvil (PageSpeed Insights) | 100 | 100 | 100 | 100 | 1,1 s | 1,1 s | 0 ms |
| Web publicada v2, ordenador (PageSpeed Insights) | 100 | 100 | 100 | 100 | 0,2 s | 0,4 s | 0 ms |
| **Web publicada v2.1, móvil (PageSpeed Insights)** | **100** | **100** | **100** | **100** | 1,1 s | 1,1 s | 0 ms |
| **Web publicada v2.1, ordenador (PageSpeed Insights)** | **100** | **100** | **100** | **100** | 0,3 s | 0,3 s | 0 ms |

PageSpeed Insights (Lighthouse 13.8, 18 dic 2026): versión 2 a las 12:17 CET ([informe](https://pagespeed.web.dev/analysis/https-crm-impulso-estudio-vercel-app/8l8m0ivgjgu79yl3bxceed?form_factor=mobile)) y versión 2.1 a las 20:26 CET ([informe](https://pagespeed.web.dev/analysis/https-crm-impulso-estudio-vercel-app/w5tyijyzzh8ca7zdzv64tu?form_factor=mobile)). Los informes de PageSpeed caducan al cabo de unas semanas. Las cifras de Lighthouse cambian algo entre ejecuciones. Sugerencias que quedan y por qué no se aplican: minificar JavaScript (ahorraría unos 9 KB, pero el código debe poder leerse en la evaluación) y «JavaScript sin usar» (cada pantalla usa solo una parte de `app.js`; dividirlo exigiría un empaquetador).

**Con muchos más datos (P47, diez veces la demo):** {p47}. Varía unos milisegundos entre ejecuciones.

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

**Versión 2.1** (18 dic 2026, después de publicarla), en el mismo navegador y con la ventana a 902 px de ancho:

| Comprobación | Resultado |
|---|---|
| Los archivos publicados son los del repositorio | `index.html`, `data.js`, `core.js`, `app.js` y `styles.css` con el mismo SHA-256 que en local |
| Ficha 360 | Marta: resumen «Cliente desde el 1 jun: 48 sesiones y 2070 €…», próxima acción «Ofrecer la renovación del bono» y saldo «2 de 10 · bono del 18 nov» |
| «Registrar actividad» desde una ficha | Se abre con el cliente ya elegido |
| Duplicados al escribir | «marta sanchez» → aviso amarillo con su ficha; su teléfono escrito con guiones → aviso rojo; «Abrir ficha de Marta» cierra el formulario y abre la ficha |
| Próxima acción de un lead | Rocío: «Hecha» → pasa a «Cerrar la venta del primer bono»; «Deshacer» devuelve la tarea |
| Tareas por entrenador/a | Laura 6 + Dani 6 = 12 pendientes |
| Tabla de clientes a 902 px | 6 columnas visibles, 0 px ocultos con desplazamiento lateral |
| Acciones recomendadas | 5 filas y «Ver 3 más» → 8 |
| Indicadores | 16 · 2610 € · 4, sin cambios respecto a la versión 2 |
| Errores en consola | Ninguno |

Al terminar se restauraron otra vez los datos de demostración.

## 4.7 Auditorías de la versión 2

**Datos.** Se recorrieron todas las fichas: 7 clientes tenían el alta entre 52 y 301 días antes de su primer registro y 2 tareas se habían creado antes del alta. Corregido sin alterar los indicadores (comparación en 400 fechas). Hoy: ningún registro antes del alta ni después de hoy, saldos nunca negativos, cada venta cuadra con su producto (U02 a U04).

**Indicadores.** Se recalcularon con un código independiente en 400 fechas (U06) y se fijó un caso conocido: 18 dic 2026 → 16 activos, 2610 €, 4 que no vuelven (U08). El límite de 30 días está probado en el día 30 y el 31 (U09).

**Código.** La lógica de negocio pasó a `core.js` (funciones puras, sin acceso a la pantalla), lo que permite las pruebas unitarias. `app.js` solo pinta y llama a `core.js`. Sin dependencias externas; se quitó Google Fonts.

**Seguridad.** Todo texto del usuario se escapa antes de pintarlo (P25, U25). Política de seguridad de contenido: solo se ejecutan scripts del propio sitio. Los CSV neutralizan fórmulas (U19). Los datos guardados se validan al cargar (U17, U18, P40). **Límite que no se puede resolver sin servidor:** `localStorage` no es un almacenamiento seguro ni compartido; cualquiera con acceso al navegador puede leerlo. Por eso todos los datos son ficticios y la base de datos con usuarios figura como primera mejora futura.

**UX y accesibilidad.** Contraste AA en todos los textos, foco visible, ventanas que atrapan el foco y lo devuelven al cerrar, buscador con lista accesible (combobox), atajos de teclado desactivables, enlace «Saltar al contenido», estados con color y texto, deshacer en las acciones destructivas (P44, P45). Lighthouse: 100.

**Modelo tecnológico.** Mapa con tres niveles (funciona hoy, a mano, futuro) y, por cada sistema, información, sentido, frecuencia, método y herramienta. Las cinco integraciones «funciona hoy» tienen una prueba automática (P23, P32, P35, P37, P38).

## 4.8 Cómo repetir las pruebas

```bash
node --test tests/unit.test.js                       # {len(unitarias)} pruebas unitarias, sin instalar nada
node tests/servidor.js 8770 &                        # servidor local con las cabeceras de vercel.json
node tests/funcional.js http://localhost:8770/       # {len(funcional)} pruebas (necesita Playwright y Chrome)
SOLO=P35,P41 node tests/funcional.js http://localhost:8770/   # repetir solo algunas
node tests/demo_guion.js http://localhost:8770/      # la demo del vídeo, paso a paso
```
"""
(RAIZ / 'docs/04_Pruebas_y_auditoria.md').write_text(md, encoding='utf8')
print('ok', ok_u, len(unitarias), ok_f, len(funcional))
