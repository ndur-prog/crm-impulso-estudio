# 6. Evaluación simulada: un profesor muy exigente

Hecha el 18 dic 2026 sobre la versión 2 publicada y actualizada con la versión 2.1 (misma fecha), con el criterio de un profesor de ESIC que no regala puntos: solo cuenta lo que puede comprobar él mismo (la URL, el repositorio, el PowerPoint y el vídeo), y cualquier exageración resta.

| Criterio | Peso | Nota | Lo que convence | Lo que resta |
|---|---:|---:|---|---|
| El CRM funciona, está publicado y cumple los mínimos | 40 % | **9,3** | Abre sin usuario; los cuatro mínimos se ven en segundos; 28 fichas ficticias en el código; la ficha dice en una frase quién es y qué toca hacer; 56 pruebas funcionales y 29 unitarias superadas; PageSpeed 100 en la web publicada; código publicado idéntico al del repositorio | Los cambios viven en el navegador de cada uno (está explicado, pero un CRM real sin datos compartidos es un prototipo). No se ha probado en Safari ni Firefox. Hay tantas funciones que el profesor puede no llegar a verlas todas |
| Uso de la IA: cómo la has dirigido, qué has corregido y por qué | 30 % | **8,2** | Tres encargos de la alumna (el inicial, la auditoría con 15 reglas y la prueba de uso contrastada con un informe externo de Perplexity), 35 iteraciones documentadas con fallos reales, una comparación punto por punto con lo que valoran los CRM del mercado (documento 08), pruebas que demuestran cada corrección, historial de GitHub | Los fallos de uso los encontró la IA en su navegador, no tú. Las decisiones de qué descartar del informe también las propuso la IA. Un profesor exigente preguntará «¿qué decidiste tú?» y la respuesta tiene que ser concreta |
| El negocio y el modelo tecnológico tienen sentido | 15 % | **9,0** | Siete negocios comparados con criterios; ficha sin datos innecesarios; indicadores con fórmula; mapa con tres niveles, frecuencia, método y herramienta; proporcionalidad justificada | El negocio y sus precios son inventados y no se han contrastado con nadie del sector. La importación del formulario supone que la herramienta de la web exporta CSV con esas columnas |
| Presentación y demo | 15 % | **8,0** (provisional) | PowerPoint de 5 diapositivas con capturas de la versión final y notas; guion de 5 minutos con demo de 2, reproducido clic a clic; plan para cada fallo posible | El vídeo aún no existe y es lo que se evalúa. Las diapositivas 3 y 4 tienen bastante texto: si se leen, aburren |

**Nota ponderada: 9,3 × 0,40 + 8,2 × 0,30 + 9,0 × 0,15 + 8,0 × 0,15 = 8,7** (con la versión 2 era 8,6)

Es más baja que la autoevaluación de la versión 1 (9,2) a propósito: este profesor no da por buena la dirección de la IA solo porque el registro sea largo, y no puntúa un vídeo que todavía no se ha grabado.

## Qué haría subir la nota (por orden de impacto)

1. **Pide tú un cambio real y documéntalo (sube el 30 %).** Usa el CRM diez minutos como si fueras Laura. Cuando algo te moleste o eches algo en falta, pídeselo a la IA con tus palabras, revisa el resultado y, si no te convence, pide que lo corrija. Añádelo al registro de iteraciones con tu petición literal y por qué la hiciste. Un solo cambio propio pesa más que diez detectados por la IA. Estimación: 8,2 → 8,8 o más.
1. **Repasa el documento 08 y toma tú una decisión.** Si no estás de acuerdo con algo que la IA descartó del informe de Perplexity (o con algo que añadió), dilo y pide el cambio. En el vídeo, cuenta que contrastaste a la IA con otra fuente: es justo lo que pide el enunciado («no te quedes con la primera respuesta»).
2. **Graba con el guion y ensaya una vez antes (15 %).** Que se vean claros los pasos 4 y 5 (venta a Rocío y los indicadores subiendo solos), sin leer las diapositivas y en unos 5 minutos.
3. **Di en el vídeo qué decidiste tú:** elegir el negocio, presentar en vídeo, exigir que no se inventaran integraciones, mantener `localStorage` y explicar sus límites, auditar la versión 1.
4. **Abre el CRM en Safari** si tienes Mac y comprueba el panel y una venta. Si funciona, se puede añadir a las pruebas.

## Qué podría penalizarse

- Leer las diapositivas o pasar de 5 minutos.
- Decir que algo es automático o que «la IA recomienda»: las integraciones funcionan con archivos o enlaces y las recomendaciones son reglas fijas.
- Pulsar el botón de WhatsApp en el vídeo (abre un chat con un número inventado).
- Grabar con datos cambiados: restaura la demo antes.
- Leer cifras del guion que no coinciden con las de la pantalla (cambian según el día).

## Defectos conocidos

Ninguno que afecte a los requisitos. Limitaciones asumidas y documentadas en `07_Informe_auditoria_v2.md`: sin usuarios ni base de datos compartida, `localStorage` no es seguro para datos reales, las entradas se registran a mano o por CSV, no probado en Safari ni Firefox.
