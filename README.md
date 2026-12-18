# CRM de Impulso Estudio

CRM sencillo para **Impulso Estudio**, un estudio de entrenamiento personal ficticio con dos entrenadores y unos 25 clientes que pagan bonos de sesiones. Práctica individual «Construye el CRM de un pequeño negocio».

> Todos los datos son **ficticios**. Los correos usan el dominio reservado `example.com` y los teléfonos no corresponden a nadie.

**URL pública:** https://crm-impulso-estudio.vercel.app · **Versión:** 2.1 (versión 2 tras una auditoría integral, más una ronda de usabilidad contrastada con un informe de buenas prácticas de CRM; la versión 1 está en la rama `version-1-estable`)

## Qué hace

| Requisito de la práctica | Dónde está en el CRM |
|---|---|
| Guardar fichas de cliente y buscarlas | **Clientes**: tabla con búsqueda (nombre, teléfono, email, sin importar tildes), filtros por estado, entrenador y origen, y orden por columnas. Buscador global en la barra superior, también con teclado. Cada ficha empieza con un **resumen automático** (plantilla con sus datos, sin IA) y su **próxima acción**. Al crear un cliente avisa de **duplicados** mientras escribes. |
| Registrar visitas, ventas o contactos | **Registrar actividad**: sesión (descuenta del bono), venta (bonos de 5, 10 y 20 sesiones, sesión suelta, plan nutricional), sesión de prueba, llamada, WhatsApp, email o nota. Historial en cada ficha y en **Actividad**. |
| Mostrar qué hay que hacer | **Tareas**: vencidas (en rojo), hoy, próximos 7 días y más adelante; posponer, editar y deshacer; filtro por prioridad, tipo y entrenador/a. **Panel**: tareas de hoy y **acciones recomendadas** (renovar bono, recuperar clientes, leads por cerrar) con el motivo de cada una. |
| 2 o 3 indicadores | **Panel**: clientes activos, ingresos del mes en € (comparados con el mismo tramo del mes anterior) y clientes que no vuelven. Cada uno muestra su fórmula. |
| Al menos 20 clientes ficticios en el código | 28 fichas en `js/data.js`: 20 clientes (16 activos y 4 que no vuelven), 5 leads y 3 bajas, con 787 actividades y 18 tareas. |

Además: **embudo de leads** (Nuevo, En contacto, Prueba hecha, Ganados) con conversión a 90 días y descartes con motivo; **importar leads** del formulario web en CSV; exportar ventas para la gestoría (CSV), tareas al calendario (.ics) y la lista de marketing solo con quien acepta promociones; WhatsApp con el mensaje ya escrito; copia de seguridad en JSON; mapa de sistemas; diseño para ordenador, tablet y móvil; accesible con teclado y lector de pantalla.

## Indicadores y reglas

| Indicador | Fórmula | Datos de origen |
|---|---|---|
| Clientes activos | Clientes (sin leads ni bajas) cuya última sesión fue hace 30 días o menos. Si aún no han venido, cuenta la fecha de alta. | Actividades «sesión» |
| Ingresos del mes | Suma de las ventas desde el día 1 del mes hasta hoy | Actividades «venta» |
| Clientes que no vuelven | Clientes (sin leads ni bajas) con más de 30 días sin sesión | Actividades «sesión» |

Activos + no vuelven = total de clientes. Nada está escrito a mano: si registras una venta, los ingresos cambian al momento.

Las **acciones recomendadas**, el **embudo** y el **resumen y próxima acción de la ficha** no usan inteligencia artificial: son plantillas y reglas fijas, explicadas en [`docs/01_Negocio_y_diseno.md`](docs/01_Negocio_y_diseno.md) (apartados 1.3, 1.8, 1.9 y 1.10) y en la propia pantalla.

## Tecnología

- **HTML, CSS y JavaScript sin librerías ni servidor.** Nada que instalar ni compilar.
- **Datos iniciales en el código**, generados con fechas relativas al día en que se abre, para que los indicadores tengan sentido cualquier día.
- **localStorage** guarda los cambios en tu navegador. Si no has cambiado nada, la demo se regenera cada día. **No es un almacenamiento seguro ni compartido**: sirve para una demo con datos ficticios, no para datos reales.
- **Vercel** (plan Hobby) publica el repositorio como web estática; `vercel.json` añade cabeceras de seguridad.

```
index.html               Estructura de la página
css/styles.css           Estilos (ordenador, tablet, móvil e impresión)
fonts/                   Fuente Inter (licencia OFL), servida desde el propio sitio
js/data.js               Catálogos y generador de las 28 fichas ficticias
js/core.js               Reglas de negocio: indicadores, embudo, recomendaciones, ficha 360, duplicados, validaciones, CSV, calendario
js/app.js                Pantallas, formularios, guardado y deshacer
ejemplos/                CSV de ejemplo del formulario web, para probar la importación
docs/                    Diseño, mapa de sistemas, registro de IA, pruebas, guion, evaluación e informe de auditoría
tests/                   Pruebas unitarias y funcionales, servidor local, capturas y demo del vídeo
presentacion/            PowerPoint, PDF y el script que lo genera
vercel.json              Cabeceras de seguridad y caché
```

## Probarlo en tu ordenador

Basta con abrir `index.html` en el navegador. Con un servidor local que aplica las mismas cabeceras que Vercel:

```bash
node tests/servidor.js 8770
# abre http://localhost:8770
```

Pruebas:

```bash
node --test tests/unit.test.js                    # 29 pruebas unitarias (solo necesita Node 22)
node tests/funcional.js http://localhost:8770/    # 56 pruebas en Chrome (necesita Playwright)
node tests/demo_guion.js http://localhost:8770/   # la demo del vídeo, paso a paso
```

## Publicación en Vercel

1. Crear una cuenta en [vercel.com](https://vercel.com) con **Continue with GitHub** (plan Hobby).
2. **Add New → Project**, importar `crm-impulso-estudio` y pulsar **Deploy** sin cambiar nada (Framework Preset «Other», sin build).
3. Cada `git push` a `main` vuelve a publicar en la misma URL.

## Documentación

- [Negocio y diseño funcional](docs/01_Negocio_y_diseno.md)
- [Mapa de sistemas y modelo tecnológico](docs/02_Mapa_de_sistemas.md)
- [Registro de iteraciones con IA](docs/03_Registro_iteraciones_IA.md)
- [Pruebas y auditorías](docs/04_Pruebas_y_auditoria.md)
- [Guion del vídeo y defensa](docs/05_Guion_video_y_defensa.md)
- [Evaluación simulada](docs/06_Evaluacion_simulada.md)
- [Informe de auditoría integral (versión 2)](docs/07_Informe_auditoria_v2.md)
- [Comparación con las buenas prácticas de CRM (versión 2.1)](docs/08_Comparacion_buenas_practicas.md)
