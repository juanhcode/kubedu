---
slug: "05-first-events"
order: 5
title: "Primeros eventos"
difficulty: "BEGINNER"
objective: "Observar los eventos process_exec y process_exit que Tetragon reporta por defecto (sin TracingPolicy) usando `tetra getevents`, e identificar en cada evento el proceso, su proceso padre, el binario, los argumentos, el PID, el Pod, el Namespace, el Container, el nodo y el resto de metadatos de Kubernetes."
prerequisites: []
technologyCategory:
  - "Tetragon"
projectSlug: "01-tetragon-runtime-security"
challengeSlugs: []
sections:
  - "Contexto"
  - "Concepto"
  - "Hands-on"
  - "Observación"
  - "Ejercicio"
  - "Challenge"
  - "Solución"
  - "Reflexión"
body:
  theory:
    - type: prose
      text: >-
        Objetivo: observar los eventos process_exec y process_exit que Tetragon
        reporta por defecto (sin ninguna TracingPolicy) con tetra getevents, y
        aprender a leer en cada evento el proceso, el proceso padre, el binario,
        los argumentos, el PID, el Pod, el Namespace, el Container, el nodo y los
        demás metadatos de Kubernetes.
    - type: techBadge
      category: "Tetragon"
    - type: prose
      text: >-
        En el módulo 04 instalaste Tetragon y comprobaste que su DaemonSet estaba
        corriendo. Ahora vas a ver por primera vez lo que Tetragon observa: los
        eventos de ejecución y finalización de procesos que emite sin que tengas
        que configurar nada.
    - type: heading
      level: 2
      text: "Contexto"
    - type: callout
      variant: tip
      text: >-
        Tetragon reporta process_exec y process_exit por defecto, sin que
        apliques ninguna TracingPolicy.
    - type: prose
      text: >-
        En cuanto Tetragon está corriendo (lo que lograste en el módulo 04), ya
        está observando cada vez que un proceso arranca (process_exec) y cada vez
        que un proceso termina (process_exit) en los nodos del clúster. Las
        TracingPolicy (que verás a partir del módulo 08) sirven para observar
        comportamientos adicionales (acceso a ficheros, red, llamadas al sistema
        concretas), pero la ejecución de procesos viene de serie.
    - type: prose
      text: >-
        Por qué importa en producción: la ejecución de procesos es la base de la
        seguridad en tiempo de ejecución. Un atacante que entra en un contenedor
        casi siempre acaba ejecutando algo (una shell, curl, un binario que no
        debería estar ahí). Si puedes ver cada process_exec con su Pod, su
        binario y su proceso padre, tienes la señal más valiosa para detectar
        comportamiento anómalo, incluso antes de escribir una sola política.
    - type: heading
      level: 3
      text: "Dónde encaja tetra getevents (y por qué lo vemos aquí)"
    - type: prose
      text: >-
        La forma más directa de leer eventos es la CLI tetra con el subcomando
        getevents. El flujo es: Tetragon → tetra getevents. Tetragon genera los
        eventos en cada nodo y tetra getevents te los muestra en tu terminal, en
        tiempo real, en formato legible o JSON.
    - type: callout
      variant: info
      text: >-
        Orden pedagógico: vemos tetra getevents ahora, en el módulo 05, mucho
        antes del pipeline de observabilidad. Más adelante (módulo 13) montarás
        un pipeline completo Tetragon → eventos → Loki → Grafana para almacenar,
        consultar y visualizar eventos a escala. Pero para aprender a leer un
        evento necesitas verlo crudo, campo a campo. Por eso: primero tetra
        getevents (observación directa, módulo 05) y mucho después el pipeline
        Loki/Grafana (observabilidad a escala, módulo 13).
    - type: heading
      level: 2
      text: "Concepto"
    - type: prose
      text: >-
        Hay dos tipos de evento en juego, y siempre aparecen en este orden lógico
        para un proceso dado:
    - type: list
      ordered: true
      items:
        - "process_exec — se emite cuando un proceso arranca (hace exec). Contiene la ficha de identidad del proceso al nacer: qué binario se ejecutó, con qué argumentos, qué PID recibió, quién fue su proceso padre y en qué Pod/Namespace/Container/nodo ocurrió."
        - "process_exit — se emite cuando ese mismo proceso termina. Referencia al mismo proceso (mismo binario y PID) y añade el código de salida."
    - type: prose
      text: >-
        Para un proceso de vida corta verás primero su process_exec y después su
        process_exit. Ese es el ciclo de vida básico que Tetragon reporta por
        defecto. En cualquier evento aprenderás a localizar estos campos
        (metadatos de proceso y de Kubernetes):
    - type: list
      ordered: false
      items:
        - "binario → process.binary (ruta del ejecutable que arrancó)."
        - "argumentos → process.arguments."
        - "PID → process.pid."
        - "proceso → process (el que generó el evento)."
        - "proceso padre → parent (p. ej. parent.binary, parent.pid)."
        - "Pod → process.pod.name."
        - "Namespace → process.pod.namespace."
        - "Container → process.pod.container.name."
        - "nodo → node_name."
        - "metadatos de Kubernetes → process.pod.* (labels, workload, container.image)."
    - type: prose
      text: >-
        La idea central (Tetragon + Kubernetes): Tetragon enriquece cada evento
        del kernel con la identidad de Kubernetes. El kernel solo conoce PIDs y
        binarios; Tetragon le añade "este PID corre en el Pod X, Namespace Y,
        Container Z, nodo N". Eso convierte un volcado de PIDs en información
        accionable para seguridad.
    - type: heading
      level: 2
      text: "Observación"
    - type: prose
      text: >-
        Este es un evento process_exec de ejemplo (recortado). Léelo despacio:
        cada anotación # ← señala uno de los campos que debes saber localizar.
    - type: code
      lang: "jsonc"
      code: |-
        {
          "process_exec": {
            "process": {
              "pid": 185234,                         // ← PID del proceso
              "binary": "/bin/ls",                   // ← binario ejecutado
              "arguments": "/etc",                   // ← argumentos
              "pod": {
                "namespace": "default",              // ← Namespace de Kubernetes
                "name": "runtime-security-demo-7d9f8", // ← Pod
                "container": {
                  "name": "demo",                    // ← Container dentro del Pod
                  "image": {
                    "name": "ghcr.io/example/runtime-security-demo:latest" // ← metadato K8s (imagen)
                  }
                },
                "labels": [ "app=runtime-security-demo" ], // ← metadatos de Kubernetes (labels)
                "workload": "runtime-security-demo"  // ← metadato K8s (workload)
              }
            },
            "parent": {
              "pid": 180011,                         // ← PID del proceso padre
              "binary": "/usr/bin/runc"              // ← binario del proceso padre
            }
          },
          "node_name": "minikube",                   // ← nodo del clúster
          "time": "2024-01-01T12:00:00.000Z"
        }
    - type: prose
      text: >-
        Léelo como una frase: en el nodo minikube, dentro del Pod
        runtime-security-demo-7d9f8 (Namespace default, Container demo, label
        app=runtime-security-demo), el proceso con PID 185234 ejecutó el binario
        /bin/ls con el argumento /etc, lanzado por su proceso padre /usr/bin/runc
        (PID 180011).
    - type: prose
      text: >-
        Cuando el ls termina, verás un process_exit que referencia el mismo
        proceso y añade el código de salida:
    - type: code
      lang: "jsonc"
      code: |-
        {
          "process_exit": {
            "process": {
              "pid": 185234,          // ← mismo PID que el process_exec
              "binary": "/bin/ls",    // ← mismo binario
              "arguments": "/etc"
            },
            "status": 0,              // ← código de salida (0 = terminó sin error)
            "signal": ""
          },
          "node_name": "minikube"
        }
    - type: heading
      level: 2
      text: "Ejercicio"
    - type: prose
      text: >-
        Experimenta para fijar lo aprendido. En una terminal deja corriendo
        tetra getevents -o compact (ver el lab) y en otra prueba cambiar el
        binario, localizar el proceso padre en JSON y contar el par de eventos.
    - type: list
      ordered: true
      items:
        - "Cambia el binario: ejecuta kubectl exec -n default deploy/runtime-security-demo -- /bin/cat /etc/hostname. Observa cómo cambian process.binary (/bin/cat) y process.arguments (/etc/hostname), mientras que el Pod, Namespace, Container y nodo siguen siendo los mismos."
        - "Localiza el proceso padre: pasa a JSON y encuentra parent.binary y parent.pid. ¿Quién lanzó tu cat?"
        - "Cuenta el par: por cada binario que ejecutas aparecen exactamente dos eventos, un process_exec (🚀) y un process_exit (💥), y ambos comparten el mismo pid."
    - type: heading
      level: 2
      text: "Solución"
    - type: prose
      text: "Recorrido de los diez campos sobre el evento de ejemplo:"
    - type: list
      ordered: false
      items:
        - "binario → process.binary = /bin/ls."
        - "argumentos → process.arguments = /etc."
        - "PID → process.pid = 185234."
        - "proceso → el objeto process completo (el que generó el evento)."
        - "proceso padre → parent.binary = /usr/bin/runc, parent.pid = 180011."
        - "Pod → process.pod.name = runtime-security-demo-7d9f8."
        - "Namespace → process.pod.namespace = default."
        - "Container → process.pod.container.name = demo."
        - "nodo → node_name = minikube."
        - "metadatos de Kubernetes → process.pod.labels (app=runtime-security-demo), process.pod.workload y process.pod.container.image."
    - type: callout
      variant: warning
      text: >-
        Error común: confundir el proceso con su padre. El binario de
        process.binary es el que arrancó (p. ej. /bin/ls); el de parent.binary es
        el que lo lanzó (en un contenedor, a menudo el runtime como runc o la
        shell del entrypoint). Si inviertes los dos, interpretarás mal la cadena
        de ejecución.
    - type: heading
      level: 2
      text: "Reflexión"
    - type: prose
      text: "Qué aprendiste en este módulo:"
    - type: list
      ordered: false
      items:
        - "Tetragon reporta process_exec y process_exit por defecto, sin ninguna TracingPolicy. En cuanto el agente corre, ya estás observando el ciclo de vida de los procesos."
        - "tetra getevents es la vía directa para leer esos eventos en vivo (-o compact para lectura rápida, JSON para diseccionar). El flujo es Tetragon → tetra getevents."
        - "Introdujimos tetra getevents aquí (módulo 05) a propósito, mucho antes del pipeline Tetragon → eventos → Loki → Grafana (módulo 13)."
        - "Sabes localizar el proceso, el proceso padre, el binario, los argumentos y el PID (metadatos de proceso) y el Pod, Namespace, Container, nodo y demás metadatos de Kubernetes."
    - type: prose
      text: >-
        Siguiente paso: en el módulo 06 — Process Execution Monitoring
        profundizarás en la ejecución de procesos: cómo encadenar eventos,
        interpretar árboles de proceso y razonar sobre qué ejecuciones son
        esperables y cuáles no.
  lab:
    - instruction: >-
        Paso 1 — Confirmar que Tetragon está corriendo. tetra getevents solo
        tiene algo que mostrar si el agente está en ejecución generando eventos.
      commands:
        - command: "kubectl get pods -n kube-system -l app.kubernetes.io/name=tetragon"
          explanation: >-
            Lista los Pods de Tetragon en el namespace donde lo instalaste
            (ajusta -n si usaste otro, p. ej. tetragon).
          expectedResult: "Al menos un Pod de Tetragon en estado Running (en Minikube, un solo Pod del DaemonSet)."
    - instruction: >-
        Paso 2 — Abrir el flujo de eventos. En una primera terminal, deja este
        comando corriendo. No termina solo (es un stream); lo detienes con
        Ctrl+C.
      commands:
        - command: "kubectl exec -n kube-system ds/tetragon -c tetragon -- tetra getevents -o compact"
          explanation: >-
            Ejecuta la CLI tetra dentro del contenedor tetragon del DaemonSet y
            se suscribe al flujo de eventos en vivo. -o compact muestra una línea
            legible por evento, ideal para una primera lectura.
          expectedResult: "Empiezan a aparecer líneas conforme los procesos del clúster arrancan y terminan."
    - instruction: >-
        Paso 3 — Generar tu propio process_exec y process_exit. En una segunda
        terminal, lanza un proceso de vida corta dentro de un Pod. Al arrancar
        genera un process_exec; al terminar, un process_exit.
      commands:
        - command: "kubectl exec -n default deploy/runtime-security-demo -- /bin/ls /etc"
          explanation: >-
            Ejecuta /bin/ls con el argumento /etc dentro del contenedor. El
            proceso arranca, lista el directorio y termina casi de inmediato: la
            forma más limpia de ver el par completo.
          expectedResult: >-
            En la terminal del paso 2 aparecen dos líneas nuevas: 🚀 process ...
            /bin/ls /etc y 💥 exit ... /bin/ls /etc 0 (el 0 final es el código de
            salida).
    - instruction: >-
        Paso 4 — Ver el evento completo en JSON. Vuelve a lanzar getevents sin -o
        compact (JSON por defecto) filtrando por Pod, y repite el ls del paso 3
        para capturar el evento.
      commands:
        - command: "kubectl exec -n kube-system ds/tetragon -c tetragon -- tetra getevents --pods runtime-security-demo"
          explanation: >-
            Muestra los eventos en JSON completo, filtrados por los Pods cuyo
            nombre contiene runtime-security-demo. El JSON es la fuente de verdad
            donde identificarás cada campo de la tabla del Concepto.
          expectedResult: "Un objeto con una clave process_exec (y al terminar, otro con process_exit)."
---

# Primeros eventos

> **Objetivo:** observar los eventos `process_exec` y `process_exit` que
> Tetragon reporta **por defecto** (sin ninguna `TracingPolicy`) con
> `tetra getevents`, y aprender a leer en cada evento el proceso, el proceso
> padre, el binario, los argumentos, el PID, el Pod, el Namespace, el
> Container, el nodo y los demás metadatos de Kubernetes.

- **Conceptos:** `process_exec`, `process_exit`, la CLI `tetra`, `tetra getevents`.
- **Categoría tecnológica:** Tetragon.
- **Prerrequisitos:** haber completado el módulo 04 (Tetragon instalado y en
  ejecución en tu clúster, con la CLI `tetra` disponible).

En el módulo 04 instalaste Tetragon y comprobaste que su DaemonSet estaba
corriendo. Ahora vas a **ver** por primera vez lo que Tetragon observa: los
eventos de ejecución y finalización de procesos que emite sin que tengas que
configurar nada.

## Contexto

Tetragon es un agente de seguridad en tiempo de ejecución (Tetragon) que usa
eBPF para observar lo que ocurre en el kernel de cada nodo. Hay una idea clave
que mucha gente pasa por alto cuando empieza:

> **Tetragon reporta `process_exec` y `process_exit` por defecto, sin que
> apliques ninguna `TracingPolicy`.**

Es decir, en cuanto Tetragon está corriendo (lo que lograste en el módulo 04),
ya está observando cada vez que un proceso **arranca** (`process_exec`) y cada
vez que un proceso **termina** (`process_exit`) en los nodos del clúster. No
necesitas escribir ni aplicar nada todavía. Las `TracingPolicy` (que verás a
partir del módulo 08) sirven para observar comportamientos **adicionales**
(acceso a ficheros, red, llamadas al sistema concretas), pero la ejecución de
procesos viene "de serie".

**Por qué importa en producción:** la ejecución de procesos es la base de la
seguridad en tiempo de ejecución. Un atacante que entra en un contenedor casi
siempre acaba ejecutando algo (una shell, `curl`, un binario que no debería
estar ahí). Si puedes ver cada `process_exec` con su Pod, su binario y su
proceso padre, tienes la señal más valiosa para detectar comportamiento
anómalo, incluso antes de escribir una sola política.

### Dónde encaja `tetra getevents` (y por qué lo vemos aquí)

En este módulo introducimos la forma más directa de leer eventos: la CLI
`tetra` con el subcomando `getevents`. El flujo es:

```
Tetragon  →  tetra getevents
```

Tetragon genera los eventos en cada nodo y `tetra getevents` te los muestra en
tu terminal, en tiempo real, en formato legible o JSON.

**Importante — orden pedagógico:** vemos `tetra getevents` **ahora**, en el
módulo 05, mucho antes del pipeline de observabilidad. Más adelante (módulo 13)
montarás un pipeline completo:

```
Tetragon  →  eventos  →  Loki  →  Grafana
```

Ese pipeline sirve para **almacenar, consultar y visualizar** eventos a escala.
Pero para **aprender a leer un evento** no necesitas Loki ni Grafana: necesitas
verlo crudo, campo a campo, con tus propios ojos. Por eso el orden es
deliberado: primero `tetra getevents` (observación directa, módulo 05) y mucho
después el pipeline Loki/Grafana (observabilidad a escala, módulo 13).

## Concepto

Hay dos tipos de evento en juego en este módulo, y siempre aparecen en este
orden lógico para un proceso dado:

1. **`process_exec`** — se emite cuando un proceso **arranca** (hace `exec`).
   Contiene toda la "ficha de identidad" del proceso en el momento de nacer:
   qué binario se ejecutó, con qué argumentos, qué PID recibió, quién fue su
   proceso padre y en qué Pod/Namespace/Container/nodo ocurrió.
2. **`process_exit`** — se emite cuando ese mismo proceso **termina**. Referencia
   al mismo proceso (mismo binario y PID) y añade el código de salida.

Es decir, para un proceso de vida corta verás primero su `process_exec` y
después su `process_exit`. Ese es el ciclo de vida básico que Tetragon reporta
por defecto.

### Los campos que vas a aprender a identificar

En cualquier evento de Tetragon aprenderás a localizar estos campos. Los
agrupamos en **metadatos de proceso** y **metadatos de Kubernetes**:

| Campo | Qué es | Dónde mirar (JSON) |
| --- | --- | --- |
| **binario** | Ruta del ejecutable que arrancó | `process.binary` |
| **argumentos** | Argumentos de línea de comandos | `process.arguments` |
| **PID** | Identificador del proceso | `process.pid` |
| **proceso** | El proceso que generó el evento | `process` |
| **proceso padre** | El proceso que lo lanzó | `parent` (p. ej. `parent.binary`, `parent.pid`) |
| **Pod** | Pod de Kubernetes donde corre | `process.pod.name` |
| **Namespace** | Namespace del Pod | `process.pod.namespace` |
| **Container** | Contenedor dentro del Pod | `process.pod.container.name` |
| **nodo** | Nodo del clúster donde ocurrió | `node_name` |
| **metadatos de Kubernetes** | Labels, workload, imagen, etc. | `process.pod.*` (p. ej. `process.pod.labels`, `process.pod.workload`, `process.pod.container.image`) |

La idea central (Tetragon + Kubernetes): Tetragon **enriquece** cada evento del
kernel con la identidad de Kubernetes. El kernel solo conoce PIDs y binarios;
Tetragon le añade "este PID corre en el Pod X, Namespace Y, Container Z, nodo
N". Eso es lo que convierte un volcado de PIDs en información accionable para
seguridad.

## Hands-on

Vas a abrir el flujo de eventos y generar tú mismo un `process_exec` y un
`process_exit`. Necesitas Tetragon corriendo (módulo 04) y la CLI `tetra`.

> Este hands-on es la base del lab reproducible **`01-first-event`**, cuyo
> resultado esperado es exactamente ver tu primer par de eventos
> `process_exec` / `process_exit` con sus metadatos de Kubernetes.

### Paso 1 — Confirmar que Tetragon está corriendo

```bash
kubectl get pods -n kube-system -l app.kubernetes.io/name=tetragon
```

- **Qué hace:** lista los Pods de Tetragon en el namespace donde lo instalaste
  (ajusta `-n` si lo instalaste en otro namespace, p. ej. `kube-system` o
  `tetragon`).
- **Por qué:** `tetra getevents` solo tiene algo que mostrar si el agente está
  en ejecución generando eventos.
- **Qué observar:** al menos un Pod de Tetragon en estado `Running`
  (en Minikube, un solo nodo → un solo Pod del DaemonSet).

**Resultado esperado:**

```
NAME             READY   STATUS    RESTARTS   AGE
tetragon-abcde   1/1     Running   0          12m
```

### Paso 2 — Abrir el flujo de eventos con `tetra getevents`

Abre una **primera terminal** y deja este comando corriendo:

```bash
kubectl exec -n kube-system ds/tetragon -c tetragon -- \
  tetra getevents -o compact
```

- **Qué hace:** ejecuta la CLI `tetra` dentro del contenedor `tetragon` del
  DaemonSet y se suscribe al flujo de eventos en vivo. `-o compact` muestra una
  línea legible por evento (ideal para una primera lectura).
- **Qué ocurre técnicamente:** `tetra getevents` abre un stream contra el
  servidor gRPC de Tetragon y recibe cada `process_exec` / `process_exit` que el
  agente observa en el nodo, ya enriquecido con los metadatos de Kubernetes.
- **Por qué `-o compact`:** para la observación lo quieres resumido; para
  diseccionar los campos cambiarás a JSON en la sección siguiente.
- **Qué observar:** empezarán a aparecer líneas conforme los procesos del
  clúster arrancan y terminan. Déjalo corriendo; en el siguiente paso vas a
  provocar un evento concreto.

> **Nota:** `tetra getevents` **no termina solo** (es un stream). Lo detienes
> con `Ctrl+C` cuando quieras.

### Paso 3 — Generar tu propio `process_exec` y `process_exit`

En una **segunda terminal**, lanza un proceso de vida corta dentro de un Pod
cualquiera (sirve el Pod de la Demo_Application o cualquier Pod con una shell):

```bash
kubectl exec -n default deploy/runtime-security-demo -- /bin/ls /etc
```

- **Qué hace:** ejecuta el binario `/bin/ls` con el argumento `/etc` dentro del
  contenedor del Pod. El proceso arranca, lista el directorio y termina casi de
  inmediato.
- **Por qué:** al arrancar genera un `process_exec`; al terminar genera un
  `process_exit`. Es la forma más limpia de ver el par completo que Tetragon
  reporta por defecto.
- **Qué observar:** vuelve a la primera terminal: deberían aparecer **dos**
  líneas nuevas asociadas a `ls` (una de ejecución y una de salida).

**Resultado esperado** en la terminal de `tetra getevents -o compact`
(valores de ejemplo):

```
🚀 process default/runtime-security-demo-7d9f8  /bin/ls /etc
💥 exit    default/runtime-security-demo-7d9f8  /bin/ls /etc 0
```

El icono 🚀 marca el `process_exec` y 💥 el `process_exit`; el `0` final es el
código de salida.

### Paso 4 — Ver el evento completo en JSON

Para diseccionar los campos, vuelve a lanzar `getevents` sin `-o compact`
(formato JSON por defecto) y filtra para quedarte con un solo evento legible:

```bash
kubectl exec -n kube-system ds/tetragon -c tetragon -- \
  tetra getevents --pods runtime-security-demo
```

- **Qué hace:** muestra los eventos en **JSON** completo, filtrados por los Pods
  cuyo nombre contiene `runtime-security-demo` (`--pods`). Vuelve a ejecutar el
  `ls` del paso 3 para capturar el evento.
- **Por qué:** el JSON es la fuente de verdad; aquí es donde identificarás cada
  campo que vimos en la tabla del Concepto.
- **Qué observar:** un objeto con una clave `process_exec` (y, al terminar,
  otro con `process_exit`). En la siguiente sección anotamos un ejemplo real.

## Observación

Este es un evento `process_exec` de ejemplo (recortado para resaltar los campos
que nos importan). Léelo despacio: cada anotación `# ←` señala uno de los campos
que debes saber localizar.

```jsonc
{
  "process_exec": {
    "process": {
      "pid": 185234,                         // ← PID del proceso
      "binary": "/bin/ls",                   // ← binario ejecutado
      "arguments": "/etc",                   // ← argumentos
      "pod": {
        "namespace": "default",              // ← Namespace de Kubernetes
        "name": "runtime-security-demo-7d9f8", // ← Pod
        "container": {
          "name": "demo",                    // ← Container dentro del Pod
          "image": {
            "name": "ghcr.io/example/runtime-security-demo:latest" // ← metadato K8s (imagen)
          }
        },
        "labels": [ "app=runtime-security-demo" ], // ← metadatos de Kubernetes (labels)
        "workload": "runtime-security-demo"  // ← metadato K8s (workload)
      }
    },
    "parent": {
      "pid": 180011,                         // ← PID del proceso padre
      "binary": "/usr/bin/runc"              // ← binario del proceso padre
    }
  },
  "node_name": "minikube",                   // ← nodo del clúster
  "time": "2024-01-01T12:00:00.000Z"
}
```

Léelo como una frase: *"En el nodo `minikube`, dentro del Pod
`runtime-security-demo-7d9f8` (Namespace `default`, Container `demo`, label
`app=runtime-security-demo`), el proceso con PID `185234` ejecutó el binario
`/bin/ls` con el argumento `/etc`, lanzado por su proceso padre `/usr/bin/runc`
(PID `180011`)."*

Fíjate en el par de eventos. Cuando el `ls` termina, verás un `process_exit`
que referencia **el mismo** proceso y añade el código de salida:

```jsonc
{
  "process_exit": {
    "process": {
      "pid": 185234,          // ← mismo PID que el process_exec
      "binary": "/bin/ls",    // ← mismo binario
      "arguments": "/etc"
    },
    "status": 0,              // ← código de salida (0 = terminó sin error)
    "signal": ""
  },
  "node_name": "minikube"
}
```

Ese emparejamiento `process_exec` → `process_exit` es el ciclo de vida básico
que Tetragon reporta sin ninguna política.

## Ejercicio

Experimenta para fijar lo aprendido. En una terminal deja corriendo
`tetra getevents -o compact` (Paso 2) y en otra prueba lo siguiente:

1. **Cambia el binario.** Ejecuta ahora:

   ```bash
   kubectl exec -n default deploy/runtime-security-demo -- /bin/cat /etc/hostname
   ```

   Observa cómo cambian `process.binary` (`/bin/cat`) y `process.arguments`
   (`/etc/hostname`), mientras que el Pod, el Namespace, el Container y el nodo
   siguen siendo los mismos.

2. **Localiza el proceso padre.** Para el evento anterior, pasa a JSON
   (`tetra getevents --pods runtime-security-demo`) y encuentra `parent.binary`
   y `parent.pid`. ¿Quién lanzó tu `cat`?

3. **Cuenta el par.** Confirma que por cada binario que ejecutas aparecen
   exactamente **dos** eventos: un `process_exec` (🚀) y un `process_exit` (💥),
   y que ambos comparten el mismo `pid`.

Para cada ejecución, responde: ¿qué proceso generó el evento, en qué Pod corrió,
cuál fue su proceso padre y en qué nodo ocurrió?

## Challenge

> Este módulo no tiene un challenge con solución formal asociada
> (`challengeSlugs: []`); el reto es de autoevaluación y prepara el terreno para
> los challenges con solución de los módulos siguientes.

**Reto:** sin volver a leer la tabla de campos de la sección *Concepto*, abre un
evento `process_exec` real en JSON (de cualquiera de tus ejecuciones) y, solo
mirando el JSON, **identifica y nombra en voz alta** los diez campos: binario,
argumentos, PID, proceso, proceso padre, Pod, Namespace, Container, nodo y al
menos un metadato de Kubernetes adicional (label, workload o imagen).

Pista: casi todo cuelga de `process` (y de `process.pod` para la parte de
Kubernetes), salvo el proceso padre, que cuelga de `parent`, y el nodo, que está
en la raíz del evento (`node_name`).

## Solución

Recorrido de los diez campos sobre el evento de ejemplo de la sección
*Observación*:

- **binario** → `process.binary` = `/bin/ls`.
- **argumentos** → `process.arguments` = `/etc`.
- **PID** → `process.pid` = `185234`.
- **proceso** → el objeto `process` completo (el que generó el evento).
- **proceso padre** → `parent` → `parent.binary` = `/usr/bin/runc`,
  `parent.pid` = `180011`.
- **Pod** → `process.pod.name` = `runtime-security-demo-7d9f8`.
- **Namespace** → `process.pod.namespace` = `default`.
- **Container** → `process.pod.container.name` = `demo`.
- **nodo** → `node_name` = `minikube` (en Minikube siempre el único nodo).
- **metadatos de Kubernetes** → `process.pod.labels`
  (`app=runtime-security-demo`), `process.pod.workload`
  (`runtime-security-demo`) y `process.pod.container.image` (la imagen del
  contenedor).

**Error común:** confundir el proceso con su padre. El binario que ves en
`process.binary` es el que **arrancó** (p. ej. `/bin/ls`); el de `parent.binary`
es el que lo **lanzó** (en un contenedor, a menudo el runtime como `runc` o la
shell del entrypoint). Si inviertes los dos, interpretarás mal la cadena de
ejecución.

## Reflexión

Qué aprendiste en este módulo:

- Tetragon reporta **`process_exec` y `process_exit` por defecto**, sin ninguna
  `TracingPolicy`. En cuanto el agente corre, ya estás observando el ciclo de
  vida de los procesos.
- `tetra getevents` es la vía directa para **leer esos eventos en vivo**
  (`-o compact` para una lectura rápida, JSON para diseccionar). El flujo es
  `Tetragon → tetra getevents`.
- Introdujimos `tetra getevents` **aquí (módulo 05)** a propósito, mucho antes
  del pipeline `Tetragon → eventos → Loki → Grafana` (módulo 13): para aprender
  a leer un evento necesitas verlo crudo, no almacenarlo a escala.
- Sabes localizar en un evento el **proceso, el proceso padre, el binario, los
  argumentos y el PID** (metadatos de proceso) y el **Pod, Namespace, Container,
  nodo y demás metadatos de Kubernetes** (identidad de workload que Tetragon
  añade al evento del kernel).

**Siguiente paso:** en el **módulo 06 — Process Execution Monitoring**
profundizarás en la ejecución de procesos: cómo encadenar eventos, interpretar
árboles de proceso y empezar a razonar sobre qué ejecuciones son esperables y
cuáles no.
