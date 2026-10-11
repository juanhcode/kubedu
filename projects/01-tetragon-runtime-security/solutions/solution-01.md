---
slug: "solution-01"
challengeSlug: "challenge-01"
content: |
  # TracingPolicy — Detección de /bin/sh SOLO en Pods app=payment-api
  #
  # Esta solución refleja projects/01-tetragon-runtime-security/policies/03-detect-sh-payment-api.yaml
  # Combina dos filtros: podSelector/matchLabels (acota al workload payment-api)
  # y matchBinaries (exige que el binario ejecutado sea /bin/sh).
  apiVersion: cilium.io/v1alpha1
  kind: TracingPolicy
  metadata:
    name: detect-sh-payment-api
  spec:
    # podSelector acota la policy a los Pods etiquetados app=payment-api.
    podSelector:
      matchLabels:
        app: payment-api
    kprobes:
      # sys_execve es la syscall que ejecuta un nuevo programa.
      - call: "sys_execve"
        syscall: true
        selectors:
          # matchBinaries exige que la ruta del binario ejecutado sea /bin/sh.
          - matchBinaries:
              - operator: "In"
                values:
                  - "/bin/sh"
  #
  # ---------------------------------------------------------------------------
  # Aplicar y validar
  #
  #   kubectl apply -f 03-detect-sh-payment-api.yaml
  #
  # Dispara un evento SOLO dentro de un Pod payment-api:
  #   kubectl exec -it <pod-payment-api> -- /bin/sh -c 'exit'
  #   tetra getevents -o compact        # debe aparecer process_exec /bin/sh
  #
  # El MISMO comando en un Pod sin el label NO genera evento:
  #   kubectl exec -it <pod-sin-label> -- /bin/sh -c 'exit'
  #   tetra getevents -o compact        # no aparece nada de esta policy
explanation: |
  La política funciona porque combina dos filtros complementarios que operan en
  capas distintas. El `podSelector` con `matchLabels: app=payment-api` restringe
  el ÁMBITO de la policy a los Pods del workload payment-api usando metadatos de
  Kubernetes, de modo que ningún otro Pod del clúster queda enganchado. Dentro de
  ese ámbito, el selector `matchBinaries` con operador `In` y valor `/bin/sh`
  filtra por el BINARIO concreto, de forma que solo la ejecución de la shell POSIX
  genera un evento. Al enganchar `sys_execve` capturamos el momento exacto de la
  ejecución del programa. El resultado es que `/bin/sh` dentro de un Pod
  payment-api emite un `process_exec` identificable, mientras que la misma shell
  en cualquier otro workload pasa inadvertida: justo el filtrado por label exigido.
commonErrors:
  - "Filtrar por IP o por namespace en lugar de por el label app=payment-api: el enunciado pide acotar por label, y filtrar de otra forma no restringe correctamente el ámbito al workload payment-api."
  - "Olvidar el selector matchBinaries: sin él se registra cualquier ejecución de proceso (todo process_exec) y no solo /bin/sh, generando ruido y falsos positivos."
  - "Aplicar la policy sin el podSelector: la detección de /bin/sh se extiende a TODO el clúster en vez de limitarse a payment-api, incumpliendo el criterio de que otros Pods no deben generar eventos."
  - "Usar matchBinaries con un operador equivocado (p. ej. Prefix sobre una ruta incompleta) o escribir mal la ruta /bin/sh, de modo que la ejecución real no coincide y no se detecta."
  - "No volver a aplicar la policy tras editarla (kubectl apply): se valida contra la versión antigua ya cargada y parece que los cambios no surten efecto."
---
