---
slug: "03-file-access"
moduleSlug: "09-file-access"
title: "Detección de acceso a ficheros"
commands: |
  # Lab 03 — Detección de acceso a ficheros
  #
  # Objetivo: observar un evento de ACCESO A FICHERO al leer /etc/passwd.
  #
  # CORRECCIÓN TÉCNICA IMPORTANTE: Tetragon NO reporta accesos a fichero por
  # defecto. Para observar este evento HAY QUE APLICAR PRIMERO una TracingPolicy
  # de fichero (con matchArgs apuntando a /etc/passwd). Sin la policy, el `cat`
  # se ejecuta pero NO verás ningún evento de tipo file.
  #
  # Requisitos previos: Demo_Application desplegada (ver Lab 01).
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/scenarios-configmap.yaml
  kubectl apply -f projects/01-tetragon-runtime-security/manifests/runtime-security-demo.yaml
  kubectl rollout status deploy/runtime-security-demo --timeout=120s

  # 1. APLICAR la TracingPolicy de acceso a fichero (observa /etc/passwd).
  #    (La policy se crea en la tarea 19, en el directorio policies/.)
  kubectl apply -f projects/01-tetragon-runtime-security/policies/file-access.yaml

  # 2. Verificar que la TracingPolicy quedó registrada.
  kubectl get tracingpolicy

  # 3. En UNA terminal: abrir el stream de eventos filtrado por el Pod.
  kubectl exec -n kube-system ds/tetragon -c tetragon -- \
    tetra getevents -o compact --pod runtime-security-demo

  # 4. En OTRA terminal: disparar el escenario 5, que hace `cat /etc/passwd`
  #    dentro del Pod y debe producir el evento de fichero.
  kubectl exec deploy/runtime-security-demo -- /opt/demo/scenarios.sh 5
expectedResult: |
  PRIMERO, el paso 2 confirma que la policy está activa:

    NAME                 ...
    file-access-passwd   ...

  Tras disparar el escenario (paso 4), en la terminal de `tetra getevents`
  aparece —además del process_exec de `cat`— un evento de tipo FICHERO que
  señala la apertura/lectura de `/etc/passwd`, p. ej. en vista compacta:

    🚀 process default/runtime-security-demo /bin/cat /etc/passwd
    📝 file    default/runtime-security-demo /bin/cat /etc/passwd

  El evento de fichero incluye el proceso que accedió (`/bin/cat`) y la ruta
  observada (`/etc/passwd`), que coincide con el `matchArgs` de la policy.

  Prueba de contraste (clave del lab): si BORRAS la policy
  (`kubectl delete -f .../policies/file-access.yaml`) y repites el escenario 5,
  el `cat` seguirá funcionando pero YA NO verás el evento de fichero. Esto
  demuestra que el acceso a ficheros solo es observable con la TracingPolicy
  aplicada.
---

# Lab 03 — Detección de acceso a ficheros

Observa un acceso a un fichero sensible (`/etc/passwd`). A diferencia de los
eventos de proceso, el acceso a ficheros **no** se reporta por defecto: primero
aplicas la `TracingPolicy` de fichero (`policies/file-access.yaml`), confirmas
que está activa con `kubectl get tracingpolicy`, y luego disparas el escenario 5
de la Demo_Application (`cat /etc/passwd`).

El contraste con/sin policy es el aprendizaje central: sin policy no hay evento
de fichero.
