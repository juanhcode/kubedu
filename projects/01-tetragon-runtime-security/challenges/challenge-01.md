---
slug: "challenge-01"
moduleSlug: "08-tracingpolicy"
title: "Detección de /bin/sh en payment-api"
statement: "Escribe y aplica una TracingPolicy que detecte la ejecución de /bin/sh únicamente en los Pods etiquetados con app=payment-api. La política debe filtrar por ese label de forma que la ejecución de /bin/sh en cualquier otro workload del clúster NO genere eventos. Entrega la TracingPolicy y la evidencia de que, al ejecutar /bin/sh dentro de un Pod payment-api, Tetragon emite el evento correspondiente, mientras que la misma ejecución en un Pod sin ese label pasa inadvertida."
solutionSlug: "solution-01"
---

# Challenge: Detección de `/bin/sh` en `payment-api`

> **Enunciado:** detecta la ejecución de `/bin/sh` **solo** para los Pods
> etiquetados con `app=payment-api`.

## Qué se te pide

Diseña una `TracingPolicy` que:

1. Observe la ejecución de procesos y, en concreto, el binario `/bin/sh`.
2. Restrinja la observación a los Pods con el label `app=payment-api`
   mediante el selector adecuado.
3. No genere eventos cuando `/bin/sh` se ejecute en workloads que no lleven
   ese label.

## Criterios de aceptación

- Ejecutar `/bin/sh` dentro de un Pod `app=payment-api` produce un evento de
  Tetragon identificable.
- Ejecutar `/bin/sh` en un Pod sin el label `app=payment-api` **no** produce
  eventos derivados de esta política.
- La política está correctamente aplicada y es verificable en el clúster.

## Entregables

- El manifiesto de la `TracingPolicy`.
- La evidencia (logs/eventos) que demuestre el filtrado por label.

<!-- La solución NO forma parte del enunciado: se referencia mediante
     `solutionSlug` y vive en la colección `solutions`. -->
