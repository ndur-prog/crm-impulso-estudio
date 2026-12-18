# 6. Evaluación simulada (como si fuera el profesor)

Hecha el 18 dic 2026, con el CRM ya publicado y verificado. Las notas se basan en evidencias que el profesor puede comprobar, no en haber completado tareas.

| Criterio | Peso | Nota | Evidencia | Qué le falta para el 10 |
|---|---:|---:|---|---|
| CRM funcional, publicado y mínimos | 40 % | 9,5 | URL pública que abre sin usuario; los 4 mínimos visibles en el panel y la ficha; 27 clientes en el código; 30/30 pruebas en local y 20/20 en la URL pública; código publicado idéntico al del repositorio | Los cambios solo se guardan en el navegador de cada uno (decisión consciente, explicada; no es un requisito) |
| Uso de la IA: dirección, correcciones y justificación | 30 % | 9 | Encargo detallado con criterios y auditorías; 13 iteraciones reales documentadas; prueba de regresión que falla en v1 y pasa en v2; historial de commits | Que en el vídeo se note que **tú** dirigiste y decidiste. Ver la recomendación de abajo |
| Negocio y modelo tecnológico | 15 % | 9,5 | 7 negocios comparados con criterios; ficha sin datos innecesarios; 3 indicadores con fórmula; mapa que distingue lo real, lo manual y lo futuro | Ninguna integración es automática (por diseño, y así se dice) |
| Presentación y demo | 15 % | 8,5 | PowerPoint de 5 diapositivas con capturas reales y notas del orador; guion de vídeo probado clic a clic (`tests/demo_guion.js`) | Depende de la grabación: ritmo, voz y que el paso 9 (los indicadores suben al registrar una venta) se vea claro |

**Nota ponderada: 9,5 × 0,40 + 9 × 0,30 + 9,5 × 0,15 + 8,5 × 0,15 = 9,2**

## Revisión crítica

**¿Qué impide el 10?**
1. **El 30 % de IA se evalúa sobre cómo la diriges tú.** El registro muestra fallos reales, pero muchos los detectó la propia IA en sus auditorías. Lo que más sube esta nota con poco esfuerzo: **usa el CRM 10 minutos y pide tú un cambio concreto** (por ejemplo, algo que eches en falta al grabar la demo). Ese cambio, con tu petición literal, se añade al registro de iteraciones como iteración propia.
2. **La demo es un vídeo, no en directo.** Conviene confirmar que el profesor lo acepta. Si pide demo en directo, el mismo guion sirve tal cual.
3. **La calidad de la grabación** (15 %) solo depende de ti: ensaya una vez con el guion antes de grabar.

**¿Qué podría penalizarse?**
- Que se lean las diapositivas. Las notas del orador son una guía; dilo con tus palabras.
- Pulsar el botón de WhatsApp en la demo: abre WhatsApp con un número inventado. El guion avisa de no pulsarlo.
- Grabar con datos cambiados de otra prueba: pulsa «Restaurar datos de demo» antes.

**Defectos conocidos pendientes:** ninguno que afecte a los requisitos. Limitaciones asumidas y documentadas: sin usuarios ni base de datos compartida; integraciones de entrada manuales.

**Mejoras con más impacto si hubiera más tiempo:** una iteración pedida por ti (ver punto 1); conectar un formulario web real que cree leads.
