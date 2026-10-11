---
slug: "solution-02"
challengeSlug: "challenge-02"
content: |
  # TracingPolicy — Detección de acceso al fichero sensible /etc/passwd
  #
  # Esta solución refleja projects/01-tetragon-runtime-security/policies/01-file-access.yaml
  # Engancha la syscall de apertura de ficheros (sys_openat) y filtra por el
  # argumento que contiene el path, igualándolo a /etc/passwd.
  apiVersion: cilium.io/v1alpha1
  kind: TracingPolicy
  metadata:
    name: file-access-etc-passwd
  spec:
    kprobes:
      # sys_openat es la syscall que abre ficheros en Linux moderno.
      - call: "sys_openat"
        syscall: true
        args:
          # Índice 1 de openat: el PATH del fichero a abrir (cadena).
          - index: 1
            type: "string"
        selectors:
          # matchArgs filtra por el argumento capturado (el path).
          - matchArgs:
              - index: 1
                operator: "Equal"
                values:
                  - "/etc/passwd"
  #
  # ---------------------------------------------------------------------------
  # Aplicar y validar
  #
  #   kubectl apply -f 01-file-access.yaml
  #
  # Dispara el evento accediendo al fichero objetivo desde cualquier Pod:
  #   kubectl exec -it <pod> -- cat /etc/passwd
  #   tetra getevents -o compact   # debe aparecer sys_openat con arg /etc/passwd
  #
  # El evento incluye los datos del proceso (binario, PID, Pod) que hizo el acceso.
explanation: |
  La política hace observable un comportamiento que Tetragon NO reporta por
  defecto: el acceso a ficheros. Por defecto solo se emiten eventos de proceso
  (`process_exec`/`process_exit`), así que para ver aperturas de ficheros hay que
  declarar explícitamente un hook. Aquí enganchamos `sys_openat`, la syscall que
  abre ficheros, y declaramos su argumento de índice 1 como `string` porque ese
  argumento contiene la RUTA del fichero. El selector `matchArgs` sobre ese mismo
  índice 1, con operador `Equal` y valor `/etc/passwd`, hace que solo las
  aperturas de ese fichero concreto generen evento. Como `sys_openat` captura el
  contexto del proceso llamante, el evento resultante incluye el binario, el PID y
  el Pod responsables del acceso, que es exactamente la evidencia que pide el reto.
commonErrors:
  - "Usar un índice de argumento equivocado en matchArgs (p. ej. index 0 en vez de 1): en openat el path está en el índice 1, y filtrar por otro índice no coincide con la ruta y no detecta nada."
  - "Esperar ver el evento sin aplicar la policy: sin la TracingPolicy cargada, Tetragon solo reporta exec/exit y nunca el acceso a /etc/passwd."
  - "Declarar el argumento con un tipo incorrecto (no string) o no declararlo: Tetragon no decodifica el path y el matchArgs no puede comparar la ruta."
  - "Enganchar la función equivocada (p. ej. una variante de open distinta a la que usa el sistema): la apertura real pasa por sys_openat y el hook en otro símbolo no se dispara."
  - "Confiar en que una coincidencia por igualdad exacta capture rutas equivalentes (enlaces simbólicos o rutas relativas): Equal /etc/passwd solo compara esa cadena literal."
---
