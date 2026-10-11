---
slug: "04-network"
moduleSlug: "10-network-monitoring"
title: "Detección de actividad de red"
commands: |
  # Lab 04 — Detección de actividad de red
  #
  # Objetivo: observar un evento de RED (connect) al abrir una conexión TCP
  # desde el Pod de la demo hacia un host externo.
  #
  # CORRECCIÓN TÉCNICA IMPORTANTE: Tetragon NO reporta conexiones de red por
  # defecto. Para observar el connect() HAY QUE APLICAR PRIMERO una TracingPolicy
  # de red. Sin la policy, la conexión se establece pero NO verás el evento de
  # tipo network.
  #
  # Requisitos previos: Demo_Application desplegada (ver Lab 01) y conectividad
  # saliente desde el Pod.
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/scenarios-configmap.yaml
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/runtime-security-demo.yaml
  kubectl rollout status deploy/runtime-security-demo --timeout=120s

  # 1. APLICAR la TracingPolicy de red.
  #    (La policy se crea en la tarea 19, en el directorio policies/.)
  kubectl apply -f projects/01-tetragon-runtime-security/policies/network.yaml

  # 2. Verificar que la TracingPolicy quedó registrada.
  kubectl get tracingpolicy

  # 3. En UNA terminal: abrir el stream de eventos filtrado por el Pod.
  kubectl exec -n kube-system ds/tetragon -c tetragon -- \
    tetra getevents -o compact --pod runtime-security-demo

  # 4. En OTRA terminal: disparar el escenario 7, que abre un socket TCP
  #    (connect) a un host externo (example.com:80 por defecto).
  kubectl exec deploy/runtime-security-demo -- /opt/demo/scenarios.sh 7
expectedResult: |
  PRIMERO, el paso 2 confirma que la policy está activa:

    NAME            ...
    network-connect ...

  Tras disparar el escenario (paso 4), en la terminal de `tetra getevents`
  aparece —además del process_exec de `nc`/`curl`— un evento de tipo RED que
  refleja el intento de conexión saliente, p. ej. en vista compacta:

    🚀 process default/runtime-security-demo /usr/bin/nc -w 5 -z example.com 80
    🔌 connect default/runtime-security-demo /usr/bin/nc tcp <IP_origen>:<puerto> -> <IP_destino>:80

  El evento de red incluye el proceso que inició la conexión, el protocolo (TCP)
  y la dirección/puerto de destino (puerto 80). El valor exacto del `expected`
  depende del escenario; lo observable es que SE REGISTRA una conexión saliente
  del Pod.

  Prueba de contraste (clave del lab): si BORRAS la policy
  (`kubectl delete -f .../policies/network.yaml`) y repites el escenario 7, la
  conexión seguirá produciéndose pero YA NO verás el evento de red. Esto
  demuestra que la actividad de red solo es observable con la TracingPolicy
  aplicada.
---

# Lab 04 — Detección de actividad de red

Observa una conexión de red saliente desde el Pod. Como el acceso a ficheros, la
red **no** se reporta por defecto: primero aplicas la `TracingPolicy` de red
(`policies/network.yaml`), confirmas que está activa con
`kubectl get tracingpolicy`, y luego disparas el escenario 7 de la
Demo_Application (socket TCP a un host externo).

El contraste con/sin policy vuelve a ser el aprendizaje central: sin policy no
hay evento de red.
