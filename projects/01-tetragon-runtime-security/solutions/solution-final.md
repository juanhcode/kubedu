---
slug: "solution-final"
challengeSlug: "final-challenge"
content: |
  # Solución de extremo a extremo — payment-api (detección + enforcement)
  #
  # Esta solución integra todo el proyecto: parte de la detección de /bin/sh
  # acotada a app=payment-api (policies/03-detect-sh-payment-api.yaml) y la lleva
  # hasta el ENFORCEMENT, bloqueando la ejecución sospechosa. El comportamiento
  # objetivo del escenario es que un Pod de payment-api lanza una shell /bin/sh,
  # algo que una API de pagos nunca debería hacer.
  #
  # ---------------------------------------------------------------------------
  # Los 10 pasos (resumen operativo)
  # ---------------------------------------------------------------------------
  # 1. Identificar el Pod implicado dentro del workload payment-api:
  #      kubectl get pods -l app=payment-api -o wide
  # 2. Analizar los eventos observados para ese Pod (exec/exit por defecto):
  #      tetra getevents -o compact --pods <pod-sospechoso>
  # 3. Identificar el proceso responsable: en los eventos aparece la ejecución
  #    de /bin/sh (un process_exec inesperado para una API de pagos).
  # 4. Determinar el comportamiento: lanzar una shell interactiva en un servicio
  #    de pagos es una señal clásica de intrusión o abuso; es lo que vamos a cubrir.
  # 5-7. Crear la TracingPolicy que, filtrando por el label app=payment-api,
  #      DETECTA la ejecución de /bin/sh (pasos 5, 6 y 7 combinados abajo).
  # 8. Configurar enforcement para BLOQUEARLO (matchActions: Sigkill).
  # 9. Validar detección + bloqueo (ver sección "Validar" al final).
  # 10. Documentar proceso y resultados (eventos de tetra + resultado del exec).
  # ---------------------------------------------------------------------------
  apiVersion: cilium.io/v1alpha1
  kind: TracingPolicy
  metadata:
    name: payment-api-block-shell
  spec:
    # Paso 6 — acotar el alcance al workload payment-api por su label.
    podSelector:
      matchLabels:
        app: payment-api
    kprobes:
      # Paso 7 — detectar la ejecución de un programa (sys_execve).
      - call: "sys_execve"
        syscall: true
        selectors:
          # Detección: el binario ejecutado es /bin/sh.
          - matchBinaries:
              - operator: "In"
                values:
                  - "/bin/sh"
            # Paso 8 — enforcement: matar el proceso que lanza la shell, de modo
            # que la ejecución sospechosa queda efectivamente bloqueada.
            matchActions:
              - action: Sigkill
  #
  # ---------------------------------------------------------------------------
  # Validar (paso 9) y documentar (paso 10)
  #
  #   kubectl apply -f payment-api-block-shell.yaml
  #
  # En un Pod payment-api la shell debe quedar BLOQUEADA:
  #   kubectl exec -it <pod-payment-api> -- /bin/sh   # el proceso muere (Sigkill)
  #   tetra getevents -o compact                      # process_exec /bin/sh + Sigkill
  #
  # En un Pod sin el label app=payment-api NO debe pasar nada:
  #   kubectl exec -it <pod-sin-label> -- /bin/sh     # funciona con normalidad
  #
  # Documenta: comando ejecutado, evento de Tetragon, acción de enforcement y el
  # hecho de que el alcance quedó acotado a payment-api.
explanation: |
  El enfoque funciona de extremo a extremo porque recorre el ciclo completo de
  respuesta en runtime y lo cierra con una política precisa. La investigación
  (pasos 1-4) parte de la telemetría que Tetragon ya emite por defecto
  (`process_exec`/`process_exit`) para localizar el Pod y el proceso responsables,
  y concluir que el comportamiento relevante es la ejecución de `/bin/sh` en un
  servicio de pagos. La política (pasos 5-7) acota el alcance con
  `podSelector/matchLabels: app=payment-api` —de modo que ningún otro workload se
  ve afectado— y detecta el binario con `matchBinaries` sobre `/bin/sh` enganchando
  `sys_execve`. El enforcement (paso 8) añade `matchActions: Sigkill`, que
  convierte la detección en bloqueo: el proceso que lanza la shell se termina en el
  acto. Finalmente la validación (paso 9) confirma dos cosas complementarias —que
  en payment-api la shell se bloquea y que fuera de payment-api todo sigue
  funcionando— y la documentación (paso 10) deja trazable el razonamiento. Juntar
  identificación precisa, acotación por label y una acción de enforcement es lo que
  hace que la respuesta sea correcta y segura de principio a fin.
commonErrors:
  - "Identificar el Pod equivocado: aplicar la policy a partir de un Pod que no es el que exhibe el comportamiento lleva a bloquear donde no toca y a dejar sin cubrir el Pod realmente afectado."
  - "Acotar demasiado ampliamente (sin podSelector o por un label genérico): el enforcement se extiende más allá de payment-api y puede matar procesos legítimos de otros workloads."
  - "Habilitar enforcement sin validar antes la detección: si el selector no coincide con el comportamiento real, se bloquea lo que no se debe o no se bloquea nada, y no hay evidencia de que funcione."
  - "Confundir observación con enforcement y entregar una policy sin matchActions: detecta pero no bloquea, incumpliendo el criterio de respuesta de extremo a extremo."
  - "Saltarse la validación cruzada (comprobar que fuera de payment-api no se bloquea): sin ella no se demuestra que el filtrado por label acota realmente el alcance."
  - "No documentar el proceso ni los resultados: el challenge exige dejar constancia del razonamiento, los eventos y la evidencia de detección y bloqueo."
---
