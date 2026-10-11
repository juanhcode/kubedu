---
slug: "challenge-03"
moduleSlug: "12-enforcement"
title: "Red y enforcement"
statement: "Escribe y aplica una TracingPolicy que detecte actividad de red (por ejemplo una conexión saliente a un destino concreto) y, además de observarla, la bloquee mediante enforcement. La política debe pasar de la mera observación a la acción, impidiendo que la conexión se complete. Entrega la TracingPolicy con enforcement activado y la evidencia de que la actividad de red objetivo es detectada y efectivamente bloqueada."
solutionSlug: "solution-03"
---

# Challenge: Red y enforcement

> **Enunciado:** detecta actividad de red y bloquéala (enforcement).

## Qué se te pide

Diseña una `TracingPolicy` que:

1. Observe actividad de red (por ejemplo, una conexión saliente hacia un
   destino concreto).
2. Aplique **enforcement**, de modo que la conexión objetivo no llegue a
   completarse.
3. Deje constancia tanto de la detección como de la acción de bloqueo.

## Criterios de aceptación

- La actividad de red objetivo es detectada por Tetragon.
- La conexión queda efectivamente bloqueada (enforcement), no solo observada.
- La política está correctamente aplicada y es verificable en el clúster.

## Entregables

- El manifiesto de la `TracingPolicy` con enforcement.
- La evidencia (logs/eventos) de la detección y del bloqueo.

<!-- La solución NO forma parte del enunciado: se referencia mediante
     `solutionSlug` y vive en la colección `solutions`. -->
