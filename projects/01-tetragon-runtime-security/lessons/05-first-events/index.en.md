---
slug: "05-first-events"
order: 5
title: "First events"
difficulty: "BEGINNER"
objective: "Observe the process_exec and process_exit events that Tetragon reports by default (without any TracingPolicy) using `tetra getevents`, and identify in each event the process, its parent process, the binary, the arguments, the PID, the Pod, the Namespace, the Container, the node and the rest of the Kubernetes metadata."
prerequisites: []
technologyCategory:
  - "Tetragon"
projectSlug: "01-tetragon-runtime-security"
challengeSlugs: []
lang: "en"
translationKey: "05-first-events"
reviewStatus: "draft"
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
        Objective: observe the process_exec and process_exit events that Tetragon
        reports by default (without any TracingPolicy) with tetra getevents, and
        learn to read in each event the process, the parent process, the binary,
        the arguments, the PID, the Pod, the Namespace, the Container, the node and
        the rest of the Kubernetes metadata.
    - type: techBadge
      category: "Tetragon"
    - type: prose
      text: >-
        In module 04 you installed Tetragon and verified that its DaemonSet was
        running. Now you'll see for the first time what Tetragon observes: the
        process execution and termination events it emits without you having to
        configure anything.
    - type: heading
      level: 2
      text: "Contexto"
    - type: callout
      variant: tip
      text: >-
        Tetragon reports process_exec and process_exit by default, without you
        applying any TracingPolicy.
    - type: prose
      text: >-
        As soon as Tetragon is running (which you achieved in module 04), it is
        already observing every time a process starts (process_exec) and every
        time a process ends (process_exit) on the cluster nodes. TracingPolicy
        (which you'll see starting in module 08) serve to observe additional
        behaviors (file access, network, specific system calls), but process
        execution comes out of the box.
    - type: prose
      text: >-
        Why it matters in production: process execution is the foundation of
        runtime security. An attacker who gets into a container almost always
        ends up executing something (a shell, curl, a binary that shouldn't be
        there). If you can see every process_exec with its Pod, its binary and
        its parent process, you have the most valuable signal to detect anomalous
        behavior, even before writing a single policy.
    - type: heading
      level: 3
      text: "Where tetra getevents fits in (and why we see it here)"
    - type: prose
      text: >-
        The most direct way to read events is the tetra CLI with the getevents
        subcommand. The flow is: Tetragon → tetra getevents. Tetragon generates
        the events on each node and tetra getevents shows them to you in your
        terminal, in real time, in human-readable format or JSON.
    - type: callout
      variant: info
      text: >-
        Pedagogical order: we see tetra getevents now, in module 05, well before
        the observability pipeline. Later on (module 13) you'll set up a complete
        Tetragon → events → Loki → Grafana pipeline to store, query and visualize
        events at scale. But to learn to read an event you need to see it raw,
        field by field. That's why: first tetra getevents (direct observation,
        module 05) and much later the Loki/Grafana pipeline (observability at
        scale, module 13).
    - type: heading
      level: 2
      text: "Concepto"
    - type: prose
      text: >-
        There are two event types in play, and they always appear in this logical
        order for a given process:
    - type: list
      ordered: true
      items:
        - "process_exec — emitted when a process starts (does exec). Contains the identity card of the process at birth: which binary was executed, with which arguments, which PID it received, who was its parent process and in which Pod/Namespace/Container/node it occurred."
        - "process_exit — emitted when that same process ends. References the same process (same binary and PID) and adds the exit code."
    - type: prose
      text: >-
        For a short-lived process you'll see first its process_exec and then its
        process_exit. That is the basic lifecycle that Tetragon reports by
        default. In any event you'll learn to locate these fields (process and
        Kubernetes metadata):
    - type: list
      ordered: false
      items:
        - "binary → process.binary (path of the executable that started)."
        - "arguments → process.arguments."
        - "PID → process.pid."
        - "process → process (the one that generated the event)."
        - "parent process → parent (e.g. parent.binary, parent.pid)."
        - "Pod → process.pod.name."
        - "Namespace → process.pod.namespace."
        - "Container → process.pod.container.name."
        - "node → node_name."
        - "Kubernetes metadata → process.pod.* (labels, workload, container.image)."
    - type: prose
      text: >-
        The core idea (Tetragon + Kubernetes): Tetragon enriches each kernel event
        with the Kubernetes identity. The kernel only knows PIDs and binaries;
        Tetragon adds "this PID runs in Pod X, Namespace Y, Container Z, node N".
        That turns a dump of PIDs into actionable information for security.
    - type: heading
      level: 2
      text: "Observación"
    - type: prose
      text: >-
        This is a sample process_exec event (trimmed). Read it slowly: each # ←
        annotation points to one of the fields you must know how to locate.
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
        Read it as a sentence: on node minikube, inside Pod
        runtime-security-demo-7d9f8 (Namespace default, Container demo, label
        app=runtime-security-demo), the process with PID 185234 executed the
        binary /bin/ls with the argument /etc, launched by its parent process
        /usr/bin/runc (PID 180011).
    - type: prose
      text: >-
        When the ls ends, you'll see a process_exit that references the same
        process and adds the exit code:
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
        Experiment to cement what you learned. In one terminal leave tetra
        getevents -o compact running (see the lab) and in another try changing the
        binary, locating the parent process in JSON and counting the event pair.
    - type: list
      ordered: true
      items:
        - "Change the binary: run kubectl exec -n default deploy/runtime-security-demo -- /bin/cat /etc/hostname. Observe how process.binary (/bin/cat) and process.arguments (/etc/hostname) change, while the Pod, Namespace, Container and node remain the same."
        - "Locate the parent process: switch to JSON and find parent.binary and parent.pid. Who launched your cat?"
        - "Count the pair: for each binary you run, exactly two events appear, a process_exec (🚀) and a process_exit (💥), and both share the same pid."
    - type: heading
      level: 2
      text: "Solución"
    - type: prose
      text: "Walkthrough of the ten fields over the sample event:"
    - type: list
      ordered: false
      items:
        - "binary → process.binary = /bin/ls."
        - "arguments → process.arguments = /etc."
        - "PID → process.pid = 185234."
        - "process → the complete process object (the one that generated the event)."
        - "parent process → parent.binary = /usr/bin/runc, parent.pid = 180011."
        - "Pod → process.pod.name = runtime-security-demo-7d9f8."
        - "Namespace → process.pod.namespace = default."
        - "Container → process.pod.container.name = demo."
        - "node → node_name = minikube."
        - "Kubernetes metadata → process.pod.labels (app=runtime-security-demo), process.pod.workload and process.pod.container.image."
    - type: callout
      variant: warning
      text: >-
        Common mistake: confusing the process with its parent. The binary in
        process.binary is the one that started (e.g. /bin/ls); the one in
        parent.binary is the one that launched it (in a container, often the
        runtime like runc or the entrypoint shell). If you swap the two, you'll
        misinterpret the execution chain.
    - type: heading
      level: 2
      text: "Reflexión"
    - type: prose
      text: "What you learned in this module:"
    - type: list
      ordered: false
      items:
        - "Tetragon reports process_exec and process_exit by default, without any TracingPolicy. As soon as the agent runs, you're already observing the lifecycle of processes."
        - "tetra getevents is the direct way to read those events live (-o compact for quick reading, JSON to dissect). The flow is Tetragon → tetra getevents."
        - "We introduced tetra getevents here (module 05) on purpose, well before the Tetragon → events → Loki → Grafana pipeline (module 13)."
        - "You know how to locate the process, the parent process, the binary, the arguments and the PID (process metadata) and the Pod, Namespace, Container, node and other Kubernetes metadata."
    - type: prose
      text: >-
        Next step: in module 06 — Process Execution Monitoring you'll go deeper
        into process execution: how to chain events, interpret process trees and
        reason about which executions are expected and which are not.
  lab:
    - instruction: >-
        Step 1 — Confirm that Tetragon is running. tetra getevents only has
        something to show if the agent is running generating events.
      commands:
        - command: "kubectl get pods -n kube-system -l app.kubernetes.io/name=tetragon"
          explanation: >-
            Lists the Tetragon Pods in the namespace where you installed it
            (adjust -n if you used another, e.g. tetragon).
          expectedResult: "At least one Tetragon Pod in Running state (on Minikube, a single Pod of the DaemonSet)."
    - instruction: >-
        Step 2 — Open the event stream. In a first terminal, leave this command
        running. It doesn't terminate on its own (it's a stream); you stop it with
        Ctrl+C.
      commands:
        - command: "kubectl exec -n kube-system ds/tetragon -c tetragon -- tetra getevents -o compact"
          explanation: >-
            Runs the tetra CLI inside the tetragon container of the DaemonSet and
            subscribes to the live event stream. -o compact shows one readable
            line per event, ideal for a first read.
          expectedResult: "Lines start appearing as the cluster's processes start and end."
    - instruction: >-
        Step 3 — Generate your own process_exec and process_exit. In a second
        terminal, launch a short-lived process inside a Pod. On start it generates
        a process_exec; on end, a process_exit.
      commands:
        - command: "kubectl exec -n default deploy/runtime-security-demo -- /bin/ls /etc"
          explanation: >-
            Runs /bin/ls with the argument /etc inside the container. The process
            starts, lists the directory and ends almost immediately: the cleanest
            way to see the complete pair.
          expectedResult: >-
            In the step 2 terminal two new lines appear: 🚀 process ... /bin/ls
            /etc and 💥 exit ... /bin/ls /etc 0 (the final 0 is the exit code).
    - instruction: >-
        Step 4 — See the complete event in JSON. Launch getevents again without -o
        compact (JSON by default) filtering by Pod, and repeat the ls from step 3
        to capture the event.
      commands:
        - command: "kubectl exec -n kube-system ds/tetragon -c tetragon -- tetra getevents --pods runtime-security-demo"
          explanation: >-
            Shows the events in full JSON, filtered by the Pods whose name contains
            runtime-security-demo. The JSON is the source of truth where you'll
            identify each field of the Concept table.
          expectedResult: "An object with a process_exec key (and, on end, another with process_exit)."
---

# First events

> **Objective:** observe the `process_exec` and `process_exit` events that
> Tetragon reports **by default** (without any `TracingPolicy`) with
> `tetra getevents`, and learn to read in each event the process, the parent
> process, the binary, the arguments, the PID, the Pod, the Namespace, the
> Container, the node and the other Kubernetes metadata.

- **Concepts:** `process_exec`, `process_exit`, the `tetra` CLI, `tetra getevents`.
- **Technology category:** Tetragon.
- **Prerequisites:** having completed module 04 (Tetragon installed and running
  on your cluster, with the `tetra` CLI available).

In module 04 you installed Tetragon and verified that its DaemonSet was running.
Now you'll **see** for the first time what Tetragon observes: the process
execution and termination events it emits without you having to configure
anything.

## Contexto

Tetragon is a runtime security agent (Tetragon) that uses eBPF to observe what
happens in the kernel of each node. There's a key idea that many people
overlook when getting started:

> **Tetragon reports `process_exec` and `process_exit` by default, without you
> applying any `TracingPolicy`.**

That is, as soon as Tetragon is running (which you achieved in module 04), it is
already observing every time a process **starts** (`process_exec`) and every
time a process **ends** (`process_exit`) on the cluster nodes. You don't need to
write or apply anything yet. The `TracingPolicy` (which you'll see starting in
module 08) serve to observe **additional** behaviors (file access, network,
specific system calls), but process execution comes "out of the box".

**Why it matters in production:** process execution is the foundation of runtime
security. An attacker who gets into a container almost always ends up executing
something (a shell, `curl`, a binary that shouldn't be there). If you can see
every `process_exec` with its Pod, its binary and its parent process, you have
the most valuable signal to detect anomalous behavior, even before writing a
single policy.

### Where `tetra getevents` fits in (and why we see it here)

In this module we introduce the most direct way to read events: the `tetra` CLI
with the `getevents` subcommand. The flow is:

```
Tetragon  →  tetra getevents
```

Tetragon generates the events on each node and `tetra getevents` shows them to
you in your terminal, in real time, in human-readable format or JSON.

**Important — pedagogical order:** we see `tetra getevents` **now**, in module
05, well before the observability pipeline. Later on (module 13) you'll set up a
complete pipeline:

```
Tetragon  →  eventos  →  Loki  →  Grafana
```

That pipeline serves to **store, query and visualize** events at scale. But to
**learn to read an event** you don't need Loki or Grafana: you need to see it
raw, field by field, with your own eyes. That's why the order is deliberate:
first `tetra getevents` (direct observation, module 05) and much later the
Loki/Grafana pipeline (observability at scale, module 13).

## Concepto

There are two event types in play in this module, and they always appear in this
logical order for a given process:

1. **`process_exec`** — emitted when a process **starts** (does `exec`).
   Contains the entire "identity card" of the process at the moment of birth:
   which binary was executed, with which arguments, which PID it received, who
   was its parent process and in which Pod/Namespace/Container/node it occurred.
2. **`process_exit`** — emitted when that same process **ends**. References the
   same process (same binary and PID) and adds the exit code.

That is, for a short-lived process you'll see first its `process_exec` and then
its `process_exit`. That is the basic lifecycle that Tetragon reports by
default.

### The fields you'll learn to identify

In any Tetragon event you'll learn to locate these fields. We group them into
**process metadata** and **Kubernetes metadata**:

| Field | What it is | Where to look (JSON) |
| --- | --- | --- |
| **binary** | Path of the executable that started | `process.binary` |
| **arguments** | Command-line arguments | `process.arguments` |
| **PID** | Process identifier | `process.pid` |
| **process** | The process that generated the event | `process` |
| **parent process** | The process that launched it | `parent` (e.g. `parent.binary`, `parent.pid`) |
| **Pod** | Kubernetes Pod where it runs | `process.pod.name` |
| **Namespace** | Namespace of the Pod | `process.pod.namespace` |
| **Container** | Container inside the Pod | `process.pod.container.name` |
| **node** | Cluster node where it occurred | `node_name` |
| **Kubernetes metadata** | Labels, workload, image, etc. | `process.pod.*` (e.g. `process.pod.labels`, `process.pod.workload`, `process.pod.container.image`) |

The core idea (Tetragon + Kubernetes): Tetragon **enriches** each kernel event
with the Kubernetes identity. The kernel only knows PIDs and binaries; Tetragon
adds "this PID runs in Pod X, Namespace Y, Container Z, node N". That is what
turns a dump of PIDs into actionable information for security.

## Hands-on

You're going to open the event stream and generate a `process_exec` and a
`process_exit` yourself. You need Tetragon running (module 04) and the `tetra`
CLI.

> This hands-on is the basis of the reproducible lab **`01-first-event`**, whose
> expected result is exactly seeing your first pair of `process_exec` /
> `process_exit` events with their Kubernetes metadata.

### Step 1 — Confirm that Tetragon is running

```bash
kubectl get pods -n kube-system -l app.kubernetes.io/name=tetragon
```

- **What it does:** lists the Tetragon Pods in the namespace where you installed
  it (adjust `-n` if you installed it in another namespace, e.g. `kube-system`
  or `tetragon`).
- **Why:** `tetra getevents` only has something to show if the agent is running
  generating events.
- **What to observe:** at least one Tetragon Pod in `Running` state
  (on Minikube, a single node → a single Pod of the DaemonSet).

**Expected result:**

```
NAME             READY   STATUS    RESTARTS   AGE
tetragon-abcde   1/1     Running   0          12m
```

### Step 2 — Open the event stream with `tetra getevents`

Open a **first terminal** and leave this command running:

```bash
kubectl exec -n kube-system ds/tetragon -c tetragon -- \
  tetra getevents -o compact
```

- **What it does:** runs the `tetra` CLI inside the `tetragon` container of the
  DaemonSet and subscribes to the live event stream. `-o compact` shows one
  readable line per event (ideal for a first read).
- **What happens technically:** `tetra getevents` opens a stream against the
  Tetragon gRPC server and receives each `process_exec` / `process_exit` that
  the agent observes on the node, already enriched with the Kubernetes metadata.
- **Why `-o compact`:** for observation you want it summarized; to dissect the
  fields you'll switch to JSON in the next section.
- **What to observe:** lines will start appearing as the cluster's processes
  start and end. Leave it running; in the next step you'll trigger a specific
  event.

> **Note:** `tetra getevents` **doesn't terminate on its own** (it's a stream).
> You stop it with `Ctrl+C` whenever you want.

### Step 3 — Generate your own `process_exec` and `process_exit`

In a **second terminal**, launch a short-lived process inside any Pod (the
Demo_Application Pod works, or any Pod with a shell):

```bash
kubectl exec -n default deploy/runtime-security-demo -- /bin/ls /etc
```

- **What it does:** runs the binary `/bin/ls` with the argument `/etc` inside the
  Pod's container. The process starts, lists the directory and ends almost
  immediately.
- **Why:** on start it generates a `process_exec`; on end it generates a
  `process_exit`. It's the cleanest way to see the complete pair that Tetragon
  reports by default.
- **What to observe:** go back to the first terminal: **two** new lines
  associated with `ls` should appear (one for execution and one for exit).

**Expected result** in the `tetra getevents -o compact` terminal
(sample values):

```
🚀 process default/runtime-security-demo-7d9f8  /bin/ls /etc
💥 exit    default/runtime-security-demo-7d9f8  /bin/ls /etc 0
```

The 🚀 icon marks the `process_exec` and 💥 the `process_exit`; the final `0` is
the exit code.

### Step 4 — See the complete event in JSON

To dissect the fields, launch `getevents` again without `-o compact` (JSON
format by default) and filter to keep a single readable event:

```bash
kubectl exec -n kube-system ds/tetragon -c tetragon -- \
  tetra getevents --pods runtime-security-demo
```

- **What it does:** shows the events in full **JSON**, filtered by the Pods whose
  name contains `runtime-security-demo` (`--pods`). Run the `ls` from step 3
  again to capture the event.
- **Why:** the JSON is the source of truth; this is where you'll identify each
  field we saw in the Concept table.
- **What to observe:** an object with a `process_exec` key (and, on end, another
  with `process_exit`). In the next section we annotate a real example.

## Observación

This is a sample `process_exec` event (trimmed to highlight the fields that
matter to us). Read it slowly: each `# ←` annotation points to one of the fields
you must know how to locate.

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

Read it as a sentence: *"On node `minikube`, inside Pod
`runtime-security-demo-7d9f8` (Namespace `default`, Container `demo`, label
`app=runtime-security-demo`), the process with PID `185234` executed the binary
`/bin/ls` with the argument `/etc`, launched by its parent process `/usr/bin/runc`
(PID `180011`)."*

Note the event pair. When the `ls` ends, you'll see a `process_exit` that
references **the same** process and adds the exit code:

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

That `process_exec` → `process_exit` pairing is the basic lifecycle that
Tetragon reports without any policy.

## Ejercicio

Experiment to cement what you learned. In one terminal leave
`tetra getevents -o compact` running (Step 2) and in another try the following:

1. **Change the binary.** Now run:

   ```bash
   kubectl exec -n default deploy/runtime-security-demo -- /bin/cat /etc/hostname
   ```

   Observe how `process.binary` (`/bin/cat`) and `process.arguments`
   (`/etc/hostname`) change, while the Pod, the Namespace, the Container and the
   node remain the same.

2. **Locate the parent process.** For the previous event, switch to JSON
   (`tetra getevents --pods runtime-security-demo`) and find `parent.binary`
   and `parent.pid`. Who launched your `cat`?

3. **Count the pair.** Confirm that for each binary you run exactly **two**
   events appear: a `process_exec` (🚀) and a `process_exit` (💥), and that both
   share the same `pid`.

For each execution, answer: which process generated the event, in which Pod did
it run, which was its parent process and on which node did it occur?

## Challenge

> This module doesn't have a challenge with a formal associated solution
> (`challengeSlugs: []`); the challenge is self-assessment and sets the stage for
> the challenges with solutions in the following modules.

**Challenge:** without re-reading the field table of the *Concept* section, open
a real `process_exec` event in JSON (from any of your executions) and, just by
looking at the JSON, **identify and name out loud** the ten fields: binary,
arguments, PID, process, parent process, Pod, Namespace, Container, node and at
least one additional Kubernetes metadata (label, workload or image).

Hint: almost everything hangs off `process` (and off `process.pod` for the
Kubernetes part), except the parent process, which hangs off `parent`, and the
node, which is at the root of the event (`node_name`).

## Solución

Walkthrough of the ten fields over the sample event of the *Observation*
section:

- **binary** → `process.binary` = `/bin/ls`.
- **arguments** → `process.arguments` = `/etc`.
- **PID** → `process.pid` = `185234`.
- **process** → the complete `process` object (the one that generated the event).
- **parent process** → `parent` → `parent.binary` = `/usr/bin/runc`,
  `parent.pid` = `180011`.
- **Pod** → `process.pod.name` = `runtime-security-demo-7d9f8`.
- **Namespace** → `process.pod.namespace` = `default`.
- **Container** → `process.pod.container.name` = `demo`.
- **node** → `node_name` = `minikube` (on Minikube always the only node).
- **Kubernetes metadata** → `process.pod.labels`
  (`app=runtime-security-demo`), `process.pod.workload`
  (`runtime-security-demo`) and `process.pod.container.image` (the container's
  image).

**Common mistake:** confusing the process with its parent. The binary you see in
`process.binary` is the one that **started** (e.g. `/bin/ls`); the one in
`parent.binary` is the one that **launched** it (in a container, often the
runtime like `runc` or the entrypoint shell). If you swap the two, you'll
misinterpret the execution chain.

## Reflexión

What you learned in this module:

- Tetragon reports **`process_exec` and `process_exit` by default**, without any
  `TracingPolicy`. As soon as the agent runs, you're already observing the
  lifecycle of processes.
- `tetra getevents` is the direct way to **read those events live**
  (`-o compact` for a quick read, JSON to dissect). The flow is
  `Tetragon → tetra getevents`.
- We introduced `tetra getevents` **here (module 05)** on purpose, well before
  the `Tetragon → events → Loki → Grafana` pipeline (module 13): to learn to
  read an event you need to see it raw, not store it at scale.
- You know how to locate in an event the **process, the parent process, the
  binary, the arguments and the PID** (process metadata) and the **Pod,
  Namespace, Container, node and other Kubernetes metadata** (workload identity
  that Tetragon adds to the kernel event).

**Next step:** in **module 06 — Process Execution Monitoring** you'll go deeper
into process execution: how to chain events, interpret process trees and start
reasoning about which executions are expected and which are not.
