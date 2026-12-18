# CRM de Impulso Estudio

CRM sencillo para **Impulso Estudio**, un estudio de entrenamiento personal ficticio con dos entrenadores y unos 25 clientes que pagan bonos de sesiones. Práctica individual «Construye el CRM de un pequeño negocio».

> Todos los datos son **ficticios**. Los correos usan el dominio reservado `example.com` y los teléfonos no corresponden a nadie.

**URL pública:** ver la sección [Publicación](#publicación-en-vercel)

## Qué hace

| Requisito de la práctica | Dónde está en el CRM |
|---|---|
| Guardar fichas de cliente y buscarlas | **Clientes**: tabla con búsqueda (nombre, teléfono, email, sin importar tildes), filtros por estado, entrenador y origen, y orden por columnas. Buscador global en la barra superior. |
| Registrar visitas, ventas o contactos | **Registrar actividad**: sesión (descuenta del bono), venta (bonos de 5, 10 y 20 sesiones, sesión suelta, plan nutricional), sesión de prueba, llamada, WhatsApp, email o nota. Historial en cada ficha y en **Actividad**. |
| Mostrar qué hay que hacer | **Tareas**: pendientes agrupadas en vencidas (en rojo), hoy, próximos 7 días y más adelante; completadas. El **Panel** avisa de bonos a punto de agotarse y de clientes que no vuelven, con botón para crear la tarea. |
| 2 o 3 indicadores | **Panel**: clientes activos, ingresos del mes en € (con comparación con el mismo periodo del mes anterior) y clientes que no vuelven. Cada uno muestra su fórmula. |
| Al menos 20 clientes ficticios en el código | 27 clientes en `js/data.js` (16 activos, 4 que no vuelven, 5 leads, 2 bajas), con 500+ actividades y 18 tareas. |

Además: ficha con saldo del bono y gasto acumulado, enlace a WhatsApp con mensaje ya escrito, exportación a CSV (clientes y ventas para la gestoría), mapa de sistemas, diseño adaptado a móvil, confirmación antes de borrar y botón para restaurar los datos de demostración.

## Indicadores

| Indicador | Fórmula | Datos de origen |
|---|---|---|
| Clientes activos | Clientes (sin leads ni bajas) cuya última sesión fue hace 30 días o menos. Si aún no han venido, cuenta la fecha de alta. | Actividades de tipo «sesión» |
| Ingresos del mes | Suma de los importes de las ventas con fecha del día 1 del mes hasta hoy | Actividades de tipo «venta» |
| Clientes que no vuelven | Clientes (sin leads ni bajas) con más de 30 días sin sesión | Actividades de tipo «sesión» |

Activos + no vuelven = total de clientes. Nada está escrito a mano: si registras una venta, los ingresos del mes cambian al momento.

## Tecnología

- **HTML, CSS y JavaScript sin librerías ni servidor.** Tres ficheros de código, nada que instalar ni compilar.
- **Datos iniciales en el código** (`js/data.js`). Se generan con fechas relativas al día en que se abre, para que los indicadores tengan sentido abras el CRM cuando lo abras.
- **localStorage** guarda los cambios que hagas en tu navegador. Si no has cambiado nada, cada día se regeneran los datos de demostración. El botón «Restaurar datos de demo» vuelve al estado inicial.
- **Vercel** (plan Hobby gratuito) publica el repositorio de GitHub como web estática.

```
index.html          Estructura de la página
css/styles.css      Estilos (escritorio y móvil)
js/data.js          Catálogos y los 27 clientes ficticios
js/app.js           Lógica: datos, indicadores, pantallas, formularios
docs/               Diseño, mapa de sistemas, registro de iteraciones con IA, pruebas, guion
tests/              Pruebas automáticas (Playwright)
```

## Probarlo en tu ordenador

Basta con abrir `index.html` en el navegador. O, con un servidor local:

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

Pruebas automáticas (necesitan Node.js y Playwright):

```bash
npx playwright install chromium
node tests/funcional.js http://localhost:8000/ resultados.json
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
