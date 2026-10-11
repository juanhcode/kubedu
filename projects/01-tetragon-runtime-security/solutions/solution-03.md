---
slug: "solution-03"
challengeSlug: "challenge-03"
content: |
  # TracingPolicy — Detección Y enforcement de actividad de red (bloqueo)
  #
  # Parte de la observación de red de policies/02-network.yaml (hook tcp_connect)
  # pero AÑADE una acción de enforcement en el selector para pasar de observar a
  # BLOQUEAR. El salto clave es incluir matchActions con una acción que impida que
  # la conexión se complete (Sigkill mata el proceso que la inicia; Override la
  # rechaza devolviendo un código de error a la syscall).
  apiVersion: cilium.io/v1alpha1
  kind: TracingPolicy
  metadata:
    name: network-enforce-block
  spec:
    kprobes:
      # tcp_connect es la función del kernel que inicia una conexión TCP.
      # Es función interna del kernel, no una syscall directa (syscall: false).
      - call: "tcp_connect"
        syscall: false
        args:
          # Índice 0: puntero al socket (struct sock *). Tetragon lo decodifica
          # a datos de red legibles (IP y puerto de destino, protocolo).
          - index: 0
            type: "sock"
        selectors:
          - matchArgs:
              # Filtramos por el puerto de destino de la conexión objetivo.
              - index: 0
                operator: "DPort"
                values:
                  - "443"
            # matchActions convierte la OBSERVACIÓN en ENFORCEMENT: en cuanto se
            # detecta la conexión objetivo, se ejecuta la acción de bloqueo.
            matchActions:
              # Sigkill termina el proceso que intenta abrir la conexión, de modo
              # que la conexión TCP no llega a completarse.
              - action: Sigkill
  #
  # ---------------------------------------------------------------------------
  # Aplicar y validar
  #
  #   kubectl apply -f network-enforce-block.yaml
  #
  # Observación del bloqueo:
  #   kubectl exec -it <pod> -- curl https://<destino>:443   # debe FALLAR
  #   tetra getevents -o compact    # evento tcp_connect + acción Sigkill
  #
  # Alternativa de enforcement a nivel de syscall (en vez de matar el proceso),
  # usando Override para devolver un error a la llamada:
  #   matchActions:
  #     - action: Override
  #       argError: -1   # EPERM: la syscall de red devuelve "operación no permitida"
explanation: |
  La política funciona porque distingue y encadena las dos fases del ciclo de
  seguridad en runtime: observación y acción. Primero engancha `tcp_connect` para
  OBSERVAR las conexiones TCP salientes (igual que la policy de red base), y el
  `matchArgs` con `DPort` acota la detección a la conexión objetivo (aquí, el
  puerto 443). La diferencia esencial frente a una policy de solo observación es
  el bloque `matchActions`: al declarar una acción `Sigkill`, Tetragon no se
  limita a emitir un evento, sino que TERMINA el proceso que inicia la conexión en
  el mismo instante en que coincide el selector, de modo que la conexión nunca se
  completa (enforcement). Como alternativa, `Override` con un `argError` rechaza la
  operación devolviendo un error a la syscall sin matar el proceso. En ambos casos
  el salto de observar a actuar vive en `matchActions`, que es lo que convierte la
  política en una respuesta de bloqueo verificable.
commonErrors:
  - "Confundir observación con enforcement: una policy sin matchActions solo EMITE eventos; verás la conexión en los logs pero no quedará bloqueada."
  - "Olvidar la acción de enforcement (matchActions con Sigkill u Override): sin ella el criterio de 'conexión efectivamente bloqueada' no se cumple."
  - "Colocar matchActions fuera del selector o al nivel equivocado del YAML: la acción debe ir dentro del mismo bloque de selectors que la coincidencia que la dispara."
  - "No acotar la conexión objetivo (p. ej. filtrar por DPort) y aplicar Sigkill a toda conexión TCP: se bloquea tráfico legítimo y se mata procesos que no deberían verse afectados."
  - "Esperar que Override mate el proceso o que Sigkill devuelva un código de error: son acciones distintas (Sigkill termina el proceso; Override rechaza la syscall) y elegir la equivocada no produce el bloqueo esperado."
  - "No validar el bloqueo tras aplicar la policy: hay que comprobar que la conexión objetivo falla de verdad, no solo que aparece el evento."
---
