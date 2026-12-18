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
| Nombre y apellidos, teléfono, email | Contacto (teléfono obligatorio y único; email opcional y único) |
| Estado: lead / cliente / baja | Lead = interesado que aún no ha comprado. Pasa a cliente solo al registrar su primera venta. |
| Objetivo | Personaliza el entrenamiento y la conversación comercial |
| Entrenador/a | Reparte la cartera y los seguimientos |
| Cómo nos conoció | Mide qué canal de captación funciona |
| Fecha de alta | Antigüedad |
| Acepta promociones | Consentimiento para email marketing (RGPD) |
| Notas | Horarios, lesiones a tener en cuenta |
| **Calculado:** saldo del bono, total gastado, última sesión, último contacto, próximo seguimiento, «activo / no vuelve» | Sale de las actividades y tareas; no se escribe a mano |

Se descartaron a propósito la fecha de nacimiento, el DNI y la dirección: no aportan nada a la gestión comercial y serían datos personales innecesarios.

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

Cliente, tipo (llamada, WhatsApp, renovación de bono, seguimiento de lead, recuperar cliente, revisión de objetivos), descripción, fecha límite, prioridad (alta, media, baja) y estado (pendiente o hecha, con fecha de cierre). Las vencidas se ven en rojo y arriba del todo. El panel propone tareas de renovación y de recuperación con un clic.

## 1.6 Indicadores

| Indicador | Por qué este | Fórmula |
|---|---|---|
| **Clientes activos** | Es la cartera que de verdad genera ingresos | Clientes con sesión en los últimos 30 días (o alta en los últimos 30 días si aún no han venido) |
| **Ingresos del mes (€)** | Salud económica inmediata | Σ importes de ventas del 1 del mes a hoy; se compara con el mismo tramo del mes anterior |
| **Clientes que no vuelven** | Detecta el abandono antes de que sea definitivo | Clientes con más de 30 días sin sesión |

Se descartaron otros (sesiones por semana, ticket medio, conversión de leads) para no decorar el panel: los tres elegidos responden a las tres preguntas que se hace la dueña cada mañana (¿cuántos clientes tengo?, ¿cuánto estoy facturando?, ¿a quién estoy perdiendo?).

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
