---
slug: "final-challenge"
moduleSlug: "15-final-challenge"
title: "Challenge final: payment-api de extremo a extremo"
statement: "Escenario integrador sobre el workload payment-api (compuesto por al menos 3 Pods). Partiendo de un comportamiento sospechoso en payment-api, debes recorrer el ciclo completo de seguridad en runtime con Tetragon: 1) identificar el Pod implicado; 2) analizar los eventos observados; 3) identificar el proceso responsable; 4) determinar el comportamiento (qué está haciendo y por qué es relevante); 5) crear una TracingPolicy que lo cubra; 6) filtrar el workload por su label para acotar el alcance a payment-api; 7) detectar el comportamiento objetivo; 8) configurar enforcement para bloquearlo; 9) validar que la detección y el bloqueo funcionan; y 10) documentar el proceso y los resultados. El challenge integra todo lo aprendido en el proyecto y no incluye la solución: debes razonar y construirla tú mismo."
solutionSlug: "solution-final"
---

# Challenge final: `payment-api` de extremo a extremo

> **Enunciado:** escenario integrador sobre `payment-api` (≥ 3 Pods). Debes
> recorrer el ciclo completo de seguridad en runtime con Tetragon, desde la
> identificación del problema hasta el enforcement, la validación y la
> documentación.

## Contexto

El workload `payment-api` está formado por **al menos 3 Pods** y presenta un
comportamiento sospechoso en runtime. Tu misión es investigarlo y responder
con Tetragon, aplicando todo lo aprendido durante el proyecto.

## Pasos a completar

1. **Identificar el Pod** implicado dentro de `payment-api`.
2. **Analizar los eventos** observados para ese Pod.
3. **Identificar el proceso** responsable del comportamiento.
4. **Determinar el comportamiento**: qué hace y por qué es relevante desde el
   punto de vista de seguridad.
5. **Crear una `TracingPolicy`** que cubra ese comportamiento.
6. **Filtrar el workload por su label** para acotar el alcance a `payment-api`.
7. **Detectar** el comportamiento objetivo.
8. **Configurar enforcement** para bloquearlo.
9. **Validar** que tanto la detección como el bloqueo funcionan.
10. **Documentar** el proceso seguido y los resultados obtenidos.

## Criterios de aceptación

- La `TracingPolicy` acota su alcance a `payment-api` mediante el label.
- El comportamiento objetivo se detecta y se bloquea (enforcement).
- La validación demuestra que la respuesta funciona de extremo a extremo.
- Existe documentación del razonamiento y de los resultados.

## Entregables

- El manifiesto de la `TracingPolicy` con enforcement.
- La evidencia de detección, bloqueo y validación.
- La documentación del proceso completo.

<!-- La solución NO forma parte del enunciado: se referencia mediante
     `solutionSlug` y vive en la colección `solutions`. -->
