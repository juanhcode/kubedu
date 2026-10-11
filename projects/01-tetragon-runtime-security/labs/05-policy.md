---
slug: "05-policy"
moduleSlug: "08-tracingpolicy"
title: "Escribir y aplicar una TracingPolicy"
commands: |
  # Lab 05 — Escribir y aplicar una TracingPolicy
  #
  # Objetivo: escribir/aplicar una TracingPolicy básica y COMPROBAR su efecto:
  # pasar de "no se observa el comportamiento" a "sí se observa" tras aplicarla.
  #
  # Usamos la policy de detección de ejecución de /bin/sh restringida al
  # workload payment-api (podSelector/matchLabels app=payment-api). Así el
  # Student ve cómo un selector filtra QUÉ Pods están sujetos a la policy.
  #
  # Requisitos previos: Minikube + Tetragon + `tetra`. Desplegamos el workload
  # payment-api (objetivo de la policy) y la Demo_Application (para contraste,
  # NO lleva el label app=payment-api, así que la policy no debe afectarla).
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/payment-api-deployment.yaml
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/scenarios-configmap.yaml
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/runtime-security-demo.yaml
  kubectl rollout status deploy/payment-api --timeout=120s

  # 1. ANTES de aplicar la policy: abrir el stream y ejecutar /bin/sh en
  #    payment-api. Verás el process_exec por defecto, pero NO una detección
  #    específica de la policy (porque aún no existe).
  kubectl exec -n kube-system ds/tetragon -c tetragon -- \
    tetra getevents -o compact -l app=payment-api

  # 2. APLICAR la TracingPolicy que detecta /bin/sh solo para app=payment-api.
  #    (La policy se crea en la tarea 19, en el directorio policies/.)
  kubectl apply -f projects/01-tetragon-runtime-security/policies/detect-bin-sh-payment-api.yaml

  # 3. Verificar que la TracingPolicy quedó registrada.
  kubectl get tracingpolicy

  # 4. DESPUÉS de aplicar la policy: ejecutar /bin/sh en un Pod payment-api y
  #    observar que la policy la detecta (coincide binary=/bin/sh + label).
  kubectl exec deploy/payment-api -- /bin/sh -c 'echo "soy /bin/sh en payment-api"'

  # 5. CONTRASTE por selector: ejecutar /bin/sh en la Demo_Application, que NO
  #    tiene el label app=payment-api. La policy NO debe reportar esta ejecución.
  kubectl exec deploy/runtime-security-demo -- /opt/demo/scenarios.sh 2
expectedResult: |
  Paso 3: la policy aparece registrada:

    NAME                        ...
    detect-bin-sh-payment-api   ...

  Paso 4 (Pod CON label app=payment-api): en `tetra getevents` aparece el evento
  de la policy coincidiendo con la ejecución de `/bin/sh`, p. ej.:

    🚀 process default/payment-api-xxxxx /bin/sh -c "echo ..."

  asociado a la TracingPolicy `detect-bin-sh-payment-api` (el campo
  `policy_name` del evento en salida JSON lo confirma).

  Paso 5 (Pod SIN el label, la Demo_Application): aunque se ejecuta `/bin/sh`,
  esa ejecución NO queda atribuida a la policy, porque el `podSelector`/
  `matchLabels app=payment-api` restringe su alcance a los Pods de payment-api.

  Resultado observable concreto: el Student comprueba el EFECTO de la policy —
  antes de aplicarla no hay detección específica; después de aplicarla, las
  ejecuciones de `/bin/sh` SOLO en los Pods `app=payment-api` quedan asociadas a
  la TracingPolicy, mientras que el mismo comando en un Pod sin el label no la
  activa. Esto demuestra cómo los selectores filtran a qué workload aplica una
  TracingPolicy.
---

# Lab 05 — Escribir y aplicar una TracingPolicy

Cierra el ciclo: escribir, aplicar y **comprobar el efecto** de una
`TracingPolicy`. Usas la policy que detecta la ejecución de `/bin/sh`
restringida al workload `payment-api` mediante `podSelector`/`matchLabels`
(`app=payment-api`).

El lab contrasta dos cosas: el estado antes/después de aplicar la policy, y el
efecto del selector (un Pod `app=payment-api` activa la detección; la
Demo_Application, sin ese label, no). Verifica cada paso con
`kubectl get tracingpolicy` y `tetra getevents`.
