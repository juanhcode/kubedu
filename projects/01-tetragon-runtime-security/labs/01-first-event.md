---
slug: "01-first-event"
moduleSlug: "05-first-events"
title: "Primer evento"
commands: |
  # Lab 01 — Primer evento (process_exec / process_exit)
  #
  # Objetivo: observar el PRIMER evento que Tetragon reporta POR DEFECTO
  # (sin ninguna TracingPolicy): process_exec y process_exit, usando la
  # Demo_Application runtime-security-demo.
  #
  # Requisitos previos: Minikube arrancado, Tetragon instalado y la CLI `tetra`
  # disponible (ver prerequisites/). Tetragon reporta process_exec/process_exit
  # por defecto, así que NO hace falta aplicar ninguna TracingPolicy.

  # 1. Desplegar la Demo_Application (ConfigMap de escenarios + Deployment).
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/scenarios-configmap.yaml
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/runtime-security-demo.yaml

  # 2. Esperar a que el Pod esté listo.
  kubectl rollout status deploy/runtime-security-demo --timeout=120s
  kubectl get pods -l app=runtime-security-demo

  # 3. En UNA terminal: abrir el stream de eventos de Tetragon filtrado por el
  #    Pod de la demo. Déjalo corriendo mientras disparas el escenario.
  kubectl exec -n kube-system ds/tetragon -c tetragon -- \
    tetra getevents -o compact --pod runtime-security-demo

  # 4. En OTRA terminal: disparar el escenario 1 (ejecuta `ls -la /` dentro del
  #    Pod), que genera un process_exec y su process_exit.
  kubectl exec deploy/runtime-security-demo -- /opt/demo/scenarios.sh 1
expectedResult: |
  En la terminal del paso 3 (tetra getevents) aparecen, para el Pod
  `runtime-security-demo`, al menos dos eventos en formato compacto:

    🚀 process default/runtime-security-demo /bin/ls -la /
    💥 exit    default/runtime-security-demo /bin/ls -la / 0

  El primer evento (🚀 process = process_exec) muestra el binario ejecutado
  (`/bin/ls`) con sus argumentos; el segundo (💥 exit = process_exit) muestra el
  mismo proceso terminando con código de salida 0. Verás además el process_exec
  de `/opt/demo/scenarios.sh` que lanzó el escenario.

  Esto confirma el comportamiento POR DEFECTO de Tetragon: observa el ciclo de
  vida de los procesos (exec/exit) sin necesidad de aplicar ninguna
  TracingPolicy. (Si no ves eventos, revisa que el nombre del Pod coincide con
  el filtro `--pod` y que el escenario del paso 4 se ejecutó.)
---

# Lab 01 — Primer evento

Primer contacto con Tetragon: observar el ciclo de vida de un proceso
(`process_exec` → `process_exit`) que Tetragon reporta **por defecto**, sin
aplicar ninguna `TracingPolicy`. Usa la Demo_Application `runtime-security-demo`
y su escenario 1 (`ls -la /`).

Sigue los comandos de la ficha y compara lo que ves con el **resultado
esperado**: dos eventos (🚀 `process` y 💥 `exit`) asociados al Pod
`runtime-security-demo`.
