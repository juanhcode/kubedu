---
slug: "01-introduction"
order: 1
title: "Introduction to Runtime Security"
difficulty: "BEGINNER"
objective: "Explain what runtime security is and why it matters in Kubernetes, and describe at a high level what Tetragon brings to the table."
prerequisites:
  - "An interest in security and observability in Kubernetes."
  - "No prior knowledge required: every term is defined before it is used."
technologyCategory:
  - "Kubernetes"
  - "Tetragon"
projectSlug: "01-tetragon-runtime-security"
challengeSlugs: []
lang: "en"
translationKey: "01-introduction"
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
        This is a conceptual module: you don't install anything yet. You build
        the mental map you'll use across the next 14 modules. By the end you'll
        be able to explain in your own words what runtime security is and why it
        matters specifically in Kubernetes, and you'll describe at a high level
        what role Tetragon plays.
    - type: heading
      level: 2
      text: "Concepts"
    - type: prose
      text: >-
        Three concepts appear in this module. Each concept belongs to exactly
        one technology category; keeping them separate from the start avoids
        confusing responsibilities later on.
    - type: list
      ordered: false
      items:
        - "Runtime security (Kubernetes): watching what actually happens while your workloads run in the cluster."
        - "Workload — Pod/container (Kubernetes): the unit Kubernetes runs and that we want to observe at runtime."
        - "Tetragon (Tetragon): the tool that observes (and optionally blocks) that behavior at runtime."
    - type: callout
      variant: info
      text: >-
        runtime security and workload are Kubernetes concepts (the what and the
        where). Tetragon is the tool that solves the problem (the with what).
        eBPF —the kernel mechanism Tetragon uses underneath— is covered in
        module 03, not here, so we don't mix layers.
    - type: techBadge
      category: "Kubernetes"
    - type: techBadge
      category: "Tetragon"
    - type: heading
      level: 2
      text: "Context"
    - type: prose
      text: >-
        Imagine you deploy an application to Kubernetes. It passes the upfront
        checks: the image was scanned, the manifests reviewed, the permissions
        scoped. All of that is security before running: useful, but incomplete.
    - type: prose
      text: >-
        The problem shows up afterward, when the container is already alive. A
        compromised dependency opens a shell. A process reads /etc/passwd. A
        binary nobody expected opens an outbound network connection. None of
        this violates the manifest you reviewed: it happens at runtime, and most
        upfront controls simply don't see it.
    - type: prose
      text: "In Kubernetes this is made worse by three concrete reasons:"
    - type: list
      ordered: false
      items:
        - "Pods are ephemeral. A Pod (the smallest unit Kubernetes runs) is born, dies, and is recreated constantly. When you investigate an incident, the offending Pod may no longer exist."
        - "There are many nodes. A node is a machine in the cluster. What runs on it is not obvious from kubectl without the right tools."
        - "Identity is not the IP. A Pod's IP changes when it's recreated, so who did what cannot be anchored to a network address (you'll prove this in module 07)."
    - type: prose
      text: >-
        That's why we need to look at what truly happens inside the cluster
        while it runs. That is runtime security.
    - type: heading
      level: 2
      text: "Concept"
    - type: prose
      text: >-
        Runtime security is the discipline that observes the real behavior of
        workloads while they run —which processes start, which files are
        touched, which network connections are opened— to detect unexpected
        activity and, optionally, block it.
    - type: prose
      text: "It helps to distinguish two layers that are often confused:"
    - type: list
      ordered: false
      items:
        - "Pre-deployment security (shift-left): image scanning, admission policies, RBAC. It answers 'should this be allowed to deploy?'."
        - "Runtime security (this project): answers 'what is this doing NOW that it's already running?'."
    - type: prose
      text: >-
        The two are complementary. Pre-deployment security reduces the attack
        surface; runtime security is your last line of defense when something
        slips through anyway. In a real cluster, runtime security answers
        questions that would otherwise go unanswered during an incident: which
        process ran, in which Pod, on which node, who launched it (parent
        process) and with what arguments.
    - type: callout
      variant: tip
      text: >-
        Tetragon is a runtime security and observability tool for Kubernetes.
        It observes system events (process execution, file access, network)
        directly from the kernel and enriches them with Kubernetes identity
        —Pod, Namespace, Container, node— so an event isn't a loose PID but
        "this process, in this Pod, on this node".
    - type: prose
      text: "Two ideas about Tetragon verifiable against its official documentation:"
    - type: list
      ordered: true
      items:
        - "It observes the life of processes by default. Without configuring any policy, Tetragon already reports process_exec (a process starts) and process_exit (a process ends). Observing files or network does require an explicit TracingPolicy, which you'll see later."
        - "It does not replace Kubernetes: it complements it. Kubernetes orchestrates the workloads; Tetragon observes their behavior. They are different categories and in this project we never mix them."
    - type: heading
      level: 2
      text: "Hands-on"
    - type: prose
      text: >-
        This module is conceptual, so the hands-on is about reading and
        recognition, not installation (that comes in module 02). Your practical
        task is to learn to read the shape of a Tetragon event, so that when you
        actually generate one in module 05 it already feels familiar.
    - type: callout
      variant: warning
      text: >-
        DO NOT run this command yet: Tetragon is installed in module 04. Later
        on, the command to watch live events will be the following.
    - type: command
      command: "kubectl exec -n kube-system ds/tetragon -c tetragon -- tetra getevents -o compact"
      explanation: >-
        It connects to the Tetragon agent and streams the runtime events it
        observes on the node, already enriched with Kubernetes metadata. With no
        policy applied you'll see only process_exec and process_exit lines: that
        is the default behavior.
    - type: prose
      text: >-
        With that output in mind, read this example process_exec event
        (simplified) and notice what information it carries.
    - type: code
      lang: "text"
      code: |-
        🚀 process_exec  default/runtime-security-demo-7c9  /bin/sh -c "cat /etc/passwd"
           node:        minikube
           namespace:   default
           pod:         runtime-security-demo-7c9
           container:   demo
           binary:      /bin/sh
           args:        -c "cat /etc/passwd"
           pid:         40127
           parent:      /usr/bin/containerd-shim (pid 980)
    - type: heading
      level: 2
      text: "Observation"
    - type: prose
      text: >-
        Look at the example event above and name each field out loud. This is
        exactly what you'll do with real events in module 05.
    - type: list
      ordered: false
      items:
        - "Which process ran → binary: /bin/sh with args: -c \"cat /etc/passwd\"."
        - "Where it happened → pod: runtime-security-demo-7c9, namespace: default, container: demo, node: minikube."
        - "Who launched it → the parent process (parent: /usr/bin/containerd-shim)."
        - "PID identity → pid: 40127."
    - type: prose
      text: >-
        In one sentence: a container of the demo application ran a shell that
        read the system's users file. An isolated event may be legitimate; the
        value of runtime security is being able to see it, attribute it to a
        specific Pod and node, and decide whether it's expected or not. Unlike a
        traditional log, the event doesn't just say "/bin/sh ran": it says in
        which Pod, on which node, and who its parent was.
    - type: heading
      level: 2
      text: "Exercise"
    - type: prose
      text: >-
        Without installing anything, work through these comprehension questions.
        They are the conceptual "experiment" of this module. Write your answers
        before opening the solution.
    - type: list
      ordered: true
      items:
        - "Classify each statement as pre-deployment security or runtime security: (a) 'We reject images with known critical vulnerabilities.' (b) 'We detected that a Pod opened an unexpected network connection while running.'"
        - "Categorize each concept into a single category (Kubernetes, Tetragon or eBPF): Pod, Tetragon, runtime security."
        - "Predict: if you install Tetragon and apply no TracingPolicy, which event types do you expect to see, and which not?"
    - type: heading
      level: 2
      text: "Solution"
    - type: prose
      text: "Exercise solutions:"
    - type: list
      ordered: true
      items:
        - "(a) pre-deployment security (shift-left). (b) runtime security."
        - "Pod → Kubernetes. Tetragon → Tetragon. runtime security → Kubernetes. (Each concept, exactly one category.)"
        - "With Tetragon installed and no TracingPolicy you'll see process_exec and process_exit (default behavior). You won't see file access or network events: those require an explicit TracingPolicy."
    - type: prose
      text: >-
        Conceptual challenge guide: a Pod's IP is dynamic. When the Pod is
        recreated (routine in Kubernetes), the IP can change, so an IP-based
        rule stops applying exactly to whoever you wanted to protect. The right
        property to identify the workload is labels (e.g. app=payment-api),
        which stay stable across recreation. You'll prove it experimentally in
        module 07.
    - type: heading
      level: 2
      text: "Reflection"
    - type: prose
      text: "What you learned:"
    - type: list
      ordered: false
      items:
        - "What runtime security is and how it differs from pre-deployment security."
        - "Why it matters in Kubernetes: ephemeral Pods, multiple nodes, and identity that is not the IP."
        - "What Tetragon is at a high level and that, by default, it observes process_exec and process_exit; files and network require a TracingPolicy."
        - "To separate concepts by category: runtime security and Pod are Kubernetes; Tetragon is Tetragon; eBPF arrives in module 03."
    - type: prose
      text: >-
        Next step: in module 02 — Environment setup you'll install and verify,
        in order, Docker, kubectl, Minikube and Helm, to have a local cluster
        where, starting in module 04, Tetragon will run and you'll see these
        events for real.
  lab: []
  challenge:
    objective: >-
      Argue why securing the payments app by blocking solely on the Pod's IP is
      a fragile approach in Kubernetes, and identify which Pod property would be
      more suitable to identify the workload.
    acceptanceCriteria:
      - "You explain in 2–3 sentences why a rule based on the Pod's IP is fragile (the IP is dynamic and changes when the Pod is recreated)."
      - "You identify labels (e.g. app=payment-api) as the stable property to identify the workload."
      - "You relate the argument to what was seen in the Context section (ephemeral Pods, identity that is not the IP)."
    deliverables:
      - "A short paragraph (2–3 sentences) with the reasoning and the recommended property."
---

# Introduction to Runtime Security

> **Module 01 · Difficulty: BEGINNER**

**Objective:** by the end of this module you'll be able to explain in your own
words what runtime security is and why it matters specifically in Kubernetes,
and you'll describe at a high level what role **Tetragon** plays in that
problem. This is a **conceptual** module: you don't install anything yet: you
build the mental map you'll use across the next 14 modules.

## Concepts

Three concepts appear in this module. Each concept belongs to **exactly one**
technology category; keeping them separate from the start avoids confusing
responsibilities later on.

| Concept | Category | What it is (in one sentence) |
| --- | --- | --- |
| **Runtime security** | `Kubernetes` | Watching what *actually* happens while your workloads run in the cluster. |
| **Workload** (Pod/container) | `Kubernetes` | The unit Kubernetes runs and that we want to observe at runtime. |
| **Tetragon** | `Tetragon` | The tool that observes (and optionally blocks) that behavior at runtime. |

> **Note on categories:** `runtime security` and `workload` are **Kubernetes**
> concepts (the *what* and the *where*). `Tetragon` is the **tool** that solves
> the problem (the *with what*). eBPF —the kernel mechanism Tetragon uses
> underneath— is covered in **module 03**, not here, so we don't mix layers.

## Prerequisites

- An interest in security and observability in Kubernetes.
- You **don't** need to have used Kubernetes before. Every term is defined the
  first time it appears.
- You don't need any tool installed yet. Environment setup is **module 02**.

---

## Context

> *Pedagogical_Structure → section 1 of 8: **Context***

Imagine you deploy an application to Kubernetes. It passes the upfront checks:
the image was scanned, the manifests reviewed, the permissions scoped. All of
that is security **before** running: useful, but incomplete.

The problem shows up **afterward**, when the container is already alive. A
compromised dependency opens a *shell*. A process reads `/etc/passwd`. A binary
nobody expected opens an outbound network connection. None of this violates the
manifest you reviewed: it happens at **runtime**, and most upfront controls
simply don't see it.

In Kubernetes this is made worse by three concrete reasons:

- **Pods are ephemeral.** A **Pod** (the smallest unit Kubernetes runs, one or
  more containers together) is born, dies, and is recreated constantly. When you
  investigate an incident, the offending Pod may no longer exist.
- **There are many nodes.** A **node** is a machine in the cluster. What runs on
  it is not obvious from `kubectl` without the right tools.
- **Identity is not the IP.** A Pod's IP changes when it's recreated, so "who
  did what" cannot be anchored to a network address (you'll prove this in
  module 07).

That's why we need to look at what truly happens *inside* the cluster while it
runs. That is **runtime security**.

## Concept

> *Pedagogical_Structure → section 2 of 8: **Concept** · (Lesson: Concepts / What are you learning?)*

**Runtime security** is the discipline that observes the real behavior of
workloads *while they run* —which processes start, which files are touched,
which network connections are opened— to **detect** unexpected activity and,
optionally, **block** it.

It helps to distinguish two layers that are often confused:

- **Pre-deployment security** (*shift-left*): image scanning, admission
  policies, RBAC. It answers *"should this be allowed to deploy?"*.
- **Runtime security** (this project): answers *"what is this doing NOW that
  it's already running?"*.

The two are complementary. Pre-deployment security reduces the attack surface;
runtime security is your last line of defense when something slips through
anyway.

**How is it applied in production?** In a real cluster, runtime security gives
you the answer to questions that, without it, go unanswered during an incident:
*which process ran, in which Pod, on which node, who launched it (parent
process) and with what arguments?* Platform and security teams use it to detect
live intrusions, audit behavior and apply enforcement on sensitive workloads
(for example, preventing a payments service from opening a *shell*).

Here's where **Tetragon** comes in. At a high level:

> **Tetragon** is a runtime security and observability tool for Kubernetes. It
> observes system events (process execution, file access, network) directly
> from the kernel and enriches them with Kubernetes identity —Pod, Namespace,
> Container, node— so an event isn't a loose PID but *"this process, in this
> Pod, on this node"*.

Two ideas about Tetragon worth fixing from the start, which are **technically
verifiable** against its official documentation:

1. **It observes the life of processes by default.** Without configuring any
   policy, Tetragon already reports the events **`process_exec`** (a process
   starts) and **`process_exit`** (a process ends). Observing files or network
   does require explicit configuration (a *TracingPolicy*), which you'll see
   later.
2. **It does not replace Kubernetes: it complements it.** Kubernetes
   orchestrates the workloads; Tetragon observes their behavior. They are
   different categories and in this project we never mix them.

## Hands-on

> *Pedagogical_Structure → section 3 of 8: **Hands-on** · (Lesson: Steps)*

This module is conceptual, so the *hands-on* is about **reading and
recognition**, not installation (that comes in module 02). Your practical task
is to learn to read the **shape** of a Tetragon event, so that when you actually
generate one in module 05 it already feels familiar.

Later on, once Tetragon is installed, the command to watch live events will be:

```bash
# (DO NOT run this yet: Tetragon is installed in module 04)
# Streams the runtime events observed by Tetragon.
kubectl exec -n kube-system ds/tetragon -c tetragon -- tetra getevents -o compact
```

- **What it does:** it connects to the Tetragon agent and streams (*stream*) the
  runtime events it observes on the node.
- **What happens technically:** Tetragon reads process-execution events from the
  kernel and emits them already enriched with Kubernetes metadata.
- **Why it's done:** it's the most direct way to *see with your own eyes* which
  processes are born and die in your workloads.
- **What to observe:** with no policy applied you'll see **`process_exec`** and
  **`process_exit`** lines and nothing else: that is the default behavior.

With that output in mind, read this example `process_exec` event (simplified)
and notice what information it carries:

```text
🚀 process_exec  default/runtime-security-demo-7c9  /bin/sh -c "cat /etc/passwd"
   node:        minikube
   namespace:   default
   pod:         runtime-security-demo-7c9
   container:   demo
   binary:      /bin/sh
   args:        -c "cat /etc/passwd"
   pid:         40127
   parent:      /usr/bin/containerd-shim (pid 980)
```

## Observation

> *Pedagogical_Structure → section 4 of 8: **Observation** · (Lesson: Observe / What is happening?)*

Look at the example event above and name each field out loud. This is exactly
what you'll do with real events in module 05:

- **Which process** ran → `binary: /bin/sh` with `args: -c "cat /etc/passwd"`.
- **Where** it happened → `pod: runtime-security-demo-7c9`, `namespace: default`,
  `container: demo`, `node: minikube`.
- **Who launched it** → the parent process (`parent: /usr/bin/containerd-shim`).
- **PID identity** → `pid: 40127`.

**What is happening here, in one sentence?** A container of the demo application
ran a *shell* that read the system's users file. An isolated event may be
legitimate; the value of runtime security is being able to **see it**, attribute
it to a specific Pod and node, and decide whether it's expected or not.

Notice the key difference from a traditional log: the event doesn't just say
*"/bin/sh ran"*; it says *in which Pod, on which node, and who its parent was*.
That correlation with Kubernetes identity is Tetragon's central contribution.

## Exercise

> *Pedagogical_Structure → section 5 of 8: **Exercise** · (Lesson: Experiment)*

Without installing anything, work through these comprehension questions. They
are the conceptual "experiment" of this module:

1. **Classify each statement** as *pre-deployment* or *runtime* security:
   - a) "We reject images with known critical vulnerabilities."
   - b) "We detected that a Pod opened an unexpected network connection while
     running."
2. **Categorize each concept** into a single category (`Kubernetes`, `Tetragon`
   or `eBPF`): *Pod*, *Tetragon*, *runtime security*.
3. **Predict:** if you install Tetragon and apply **no** TracingPolicy, which
   event types do you expect to see, and which **not**?

Take a minute and write your answers before opening the solution.

## Challenge

> *Pedagogical_Structure → section 6 of 8: **Challenge***

**Conceptual challenge (no tools):**

> A colleague proposes: *"To secure the payments app, it's enough to block on
> the Pod's IP in the firewall."*
>
> Argue in 2–3 sentences **why this approach is fragile in Kubernetes** and
> which Pod property would be more suitable to identify the workload. (You don't
> need to know the exact mechanics yet; lean on what you saw in the *Context*.)

This challenge does not yet have a formal solution published on the platform (it
will be built alongside the practical challenges of the following modules), so
compare it against the guide in the *Solution* section.

## Solution

> *Pedagogical_Structure → section 7 of 8: **Solution***

**Exercise solutions:**

1. a) **pre-deployment** security (shift-left). · b) **runtime** security.
2. *Pod* → `Kubernetes`. · *Tetragon* → `Tetragon`. · *runtime security* →
   `Kubernetes`. (Each concept, **exactly one** category.)
3. With Tetragon installed and **no** TracingPolicy you'll see **`process_exec`**
   and **`process_exit`** (default behavior). You **won't** see file access or
   network events: those require an explicit TracingPolicy.

**Conceptual Challenge guide:**

A Pod's IP is **dynamic**: when the Pod is recreated (routine in Kubernetes),
the IP can change, so an IP-based rule stops applying exactly to whoever you
wanted to protect. The right property to identify the workload is **labels**
(e.g. `app=payment-api`), which stay stable across recreation. You'll prove it
experimentally in **module 07** and use it to write label-based policies in the
TracingPolicy modules.

## Reflection

> *Pedagogical_Structure → section 8 of 8: **Reflection** · (Lesson: What you learned / Next step)*

**What you learned:**

- What **runtime security** is and how it differs from pre-deployment security.
- **Why it matters in Kubernetes**: ephemeral Pods, multiple nodes, and identity
  that is not the IP.
- What **Tetragon** is at a high level and that, by default, it observes
  `process_exec` and `process_exit`; files and network require a TracingPolicy.
- To separate concepts by category: *runtime security* and *Pod* are
  `Kubernetes`; *Tetragon* is `Tetragon`; eBPF arrives in module 03.

**Next step:**

You already have the mental map. In **module 02 — Environment setup** you'll
install and verify, in order, Docker, kubectl, Minikube and Helm, to have a
local cluster where, starting in module 04, Tetragon will run and you'll see
these events for real.
