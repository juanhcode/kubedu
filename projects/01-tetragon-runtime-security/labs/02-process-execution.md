---
slug: "02-process-execution"
moduleSlug: "06-process-execution"
title: "Monitorización de ejecución de procesos"
commands: |
  # Lab 02 — Monitorización de ejecución de procesos
  #
  # Objetivo: aprender a INTERPRETAR los campos de un evento process_exec:
  # el binario ejecutado, sus argumentos, el PID y el proceso padre (parent).
  # Al igual que el Lab 01, esto NO requiere ninguna TracingPolicy
  # (process_exec/process_exit son el comportamiento por defecto de Tetragon).
  #
  # Requisitos previos: Demo_Application ya desplegada (ver Lab 01). Si no lo
  # está, aplícala primero:
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/scenarios-configmap.yaml
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/runtime-security-demo.yaml
  kubectl rollout status deploy/runtime-security-demo --timeout=120s

  # 1. En UNA terminal: abrir el stream de eventos en formato JSON para ver
  #    TODOS los campos (binary, arguments, pid, parent). `-o json` es clave
  #    para interpretar la estructura completa del process_exec.
  kubectl exec -n kube-system ds/tetragon -c tetragon -- \
    tetra getevents -o json --pod runtime-security-demo

  # 2. En OTRA terminal: disparar el escenario 2, que lanza una shell /bin/sh
  #    con un argumento (un buen caso para ver binary + args + parent).
  kubectl exec deploy/runtime-security-demo -- /opt/demo/scenarios.sh 2

  # 3. (Opcional) Vista compacta para localizar rápido el evento antes de
  #    inspeccionar el JSON completo del paso 1.
  kubectl exec -n kube-system ds/tetragon -c tetragon -- \
    tetra getevents -o compact --pod runtime-security-demo
expectedResult: |
  En la salida JSON del paso 1 aparece un evento `process_exec` cuyo objeto
  `process` permite identificar, campo a campo:

    - `binary`:    "/bin/sh"            (el binario ejecutado)
    - `arguments`: "-c echo ..."         (los argumentos pasados al binario)
    - `pid`:       <un entero, p. ej. 4213>  (el PID del proceso)
    - `parent`:    objeto con el proceso padre (p. ej. el `scenarios.sh` o el
                   runtime del contenedor que lanzó la shell), con su propio
                   `binary` y `pid`.

  En la vista compacta (paso 3) el mismo evento se resume como:

    🚀 process default/runtime-security-demo /bin/sh -c "echo ..."

  Resultado observable concreto: el Student es capaz de leer del evento QUÉ
  binario se ejecutó, CON QUÉ argumentos, con QUÉ PID y QUIÉN fue su proceso
  padre, confirmando la relación padre→hijo entre procesos. Todo ello sin
  aplicar ninguna TracingPolicy.
---

# Lab 02 — Monitorización de ejecución de procesos

Profundiza en el evento `process_exec`: no solo verlo, sino **interpretarlo**.
Dispara el escenario 2 de la Demo_Application (una shell `/bin/sh`) y usa
`tetra getevents -o json` para identificar el binario, sus argumentos, el PID y
el proceso padre (`parent`).

Como en el Lab 01, no hace falta `TracingPolicy`: `process_exec`/`process_exit`
son el comportamiento por defecto de Tetragon.
