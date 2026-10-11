---
slug: "02-environment-setup"
order: 2
title: "Environment setup"
difficulty: "BEGINNER"
objective: "Install and verify Docker, kubectl, Minikube and Helm, leaving a local cluster ready for the following modules."
prerequisites: []
technologyCategory:
  - "Kubernetes"
projectSlug: "01-tetragon-runtime-security"
challengeSlugs: []
lang: "en"
translationKey: "02-environment-setup"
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
        Objective: install and verify, in sequential order, the four base tools
        you'll need throughout the project —Docker, kubectl, Minikube and Helm—
        and leave a local Kubernetes cluster started and ready. By the end you
        should be able to run kubectl get nodes and see your node in Ready
        state.
    - type: prose
      text: >-
        All of these tools belong to the Kubernetes ecosystem. We don't install
        Tetragon or the tetra CLI yet: that comes in module 04, once the
        environment is verified.
    - type: techBadge
      category: "Kubernetes"
    - type: heading
      level: 2
      text: "Context"
    - type: prose
      text: >-
        In module 01 we saw why runtime security matters in Kubernetes. Before
        observing a single kernel event we need a place to run things: a real
        Kubernetes cluster to work against. We won't use the cloud yet: we'll
        set up a local cluster with Minikube, which runs inside your machine and
        costs nothing. Each tool depends on the previous one, so the install
        order matters.
    - type: list
      ordered: true
      items:
        - "Docker — the container engine. Minikube will use it as the driver to run the Kubernetes node inside a container."
        - "kubectl — the command-line client to talk to any Kubernetes cluster."
        - "Minikube — creates and manages the single-node local cluster."
        - "Helm — the Kubernetes package manager; in module 04 we'll use it to install Tetragon."
    - type: callout
      variant: warning
      text: >-
        If a tool doesn't pass its verification, don't move on: fix that step
        before installing the next one. A half-finished environment produces
        confusing errors later.
    - type: heading
      level: 3
      text: "Kubernetes terms we'll use here"
    - type: list
      ordered: false
      items:
        - "Cluster: the set of machines (nodes) that run your applications in Kubernetes. In Minikube the cluster has a single node."
        - "Node: a machine (physical or virtual) that is part of the cluster and where containers run."
        - "Context: the configuration that tells kubectl which cluster to connect to and with what credentials. Minikube creates and selects its own automatically."
    - type: heading
      level: 2
      text: "Concept"
    - type: prose
      text: >-
        The key idea is the dependency chain: Minikube needs a driver to create
        its node, and the recommended driver is Docker. kubectl is the client
        you use to give orders to the cluster, and Helm relies on that same
        client to deploy packages. Seen as layers, from the bottom up.
    - type: code
      lang: "text"
      code: |-
        Helm        → despliega paquetes (charts) en el clúster
        kubectl     → cliente que habla con el clúster
        Minikube    → crea el clúster local (un nodo)
        Docker      → motor de contenedores donde corre el nodo
    - type: prose
      text: >-
        Each tool comes with its own verification command. The rule we'll follow
        throughout the module is: install → verify → only then continue.
        Verification is not optional; it's how you know the layer below is solid
        before mounting the next one on top.
    - type: heading
      level: 2
      text: "Observation"
    - type: prose
      text: >-
        If you walk through the four verifications from the bottom up you'll see
        the dependency chain working: docker version confirms the container
        engine is alive; minikube status and kubectl get nodes confirm that
        Minikube created a node inside a Docker container and that kubectl
        already knows how to talk to that cluster; helm version confirms the
        package manager is ready. The important point: kubectl get nodes only
        returns Ready because the three layers below are correct.
    - type: heading
      level: 2
      text: "Exercise"
    - type: prose
      text: >-
        Experiment to internalize the relationship between the tools: check the
        active context, pause the cluster and observe the connection error, and
        start it again. How the state of kubectl get nodes depends directly on
        Minikube being running.
    - type: command
      command: "kubectl config current-context"
      explanation: >-
        Shows which context is active. You should see minikube: it's proof that
        minikube start configured it for you.
    - type: command
      command: "minikube stop"
      explanation: "Pauses the cluster. After this, kubectl get nodes will give a connection error: with no cluster started, the client has nobody to talk to."
    - type: command
      command: "minikube start --driver=docker"
      explanation: "Starts the cluster again; kubectl get nodes will show the node Ready again."
    - type: heading
      level: 2
      text: "Challenge"
    - type: prose
      text: >-
        Leave your environment fully verified and prove it with a single
        sequence: starting from a stopped cluster, start it and check, in order,
        that the four tools respond correctly. The final result must be a
        minikube node in Ready state and Helm v3 available. You need one
        verification per tool plus the cluster check. Don't continue until all
        of them pass.
    - type: heading
      level: 2
      text: "Solution"
    - type: prose
      text: "End-to-end verification sequence, from the lowest layer to the highest:"
    - type: code
      lang: "bash"
      code: |-
        # 1. Docker: el motor de contenedores responde (Client + Server)
        docker version
        # 2. kubectl: el cliente está instalado
        kubectl version --client
        # 3. Minikube: arranca el clúster local de un nodo
        minikube start --driver=docker
        # 4. Minikube: todos los componentes en Running
        minikube status
        # 5. Clúster: el nodo único aparece en Ready
        kubectl get nodes
        # 6. Helm: versión 3 disponible
        helm version
    - type: prose
      text: "Common mistakes:"
    - type: list
      ordered: false
      items:
        - "Forgetting to start Docker before minikube start → minikube fails because it can't find the driver."
        - "Running kubectl version without --client when there's still no cluster → a connection error that looks like an install failure but isn't."
        - "Installing Helm 2 instead of Helm 3 → the helm version output doesn't start with v3."
    - type: heading
      level: 2
      text: "Reflection"
    - type: prose
      text: >-
        What you learned: you installed and verified, in order, the four base
        tools of the project and started a single-node local cluster. You
        internalized the dependency chain Docker → Minikube → kubectl → Helm and
        the discipline of verifying each layer before mounting the next one.
    - type: prose
      text: >-
        Next step: with the environment ready, in module 03 — Introduction to
        eBPF we'll take a conceptual step to understand how the Linux kernel can
        be observed without modifying it.
  lab:
    - instruction: >-
        Step 1 — Docker. Install Docker Desktop (macOS/Windows) or Docker Engine
        (Linux) from the official documentation and make sure the service is
        running. Verify that the client and the daemon respond.
      commands:
        - command: "docker version"
          explanation: >-
            Queries the version of the Docker client and, above all, of the
            daemon (server). If only the Client block appears and the Server
            errors out, Docker is installed but not started.
          expectedResult: "Two blocks, Client and Server, each with its version (e.g. 24.0.x)."
      expectedResult: >-
        If you see 'Cannot connect to the Docker daemon', start Docker (open
        Docker Desktop or run sudo systemctl start docker on Linux) and retry.
    - instruction: >-
        Step 2 — kubectl. Install kubectl from the official Kubernetes
        documentation and verify the client binary (there's no cluster yet,
        which is why we use --client).
      commands:
        - command: "kubectl version --client"
          explanation: >-
            Prints the kubectl client version without trying to contact any
            cluster. The --client flag avoids the connection error you'd see if
            there's no cluster started.
          expectedResult: "A line with the client version, e.g. Client Version: v1.30.x."
    - instruction: >-
        Step 3 — Minikube. Install Minikube from the official documentation and
        start the local cluster using Docker as the driver. Then confirm the
        cluster and node status.
      commands:
        - command: "minikube start --driver=docker"
          explanation: >-
            Downloads the node image (only the first time), creates a single-node
            cluster inside a Docker container and automatically configures the
            kubectl context.
          expectedResult: "Ends with a message like '🏄 Done! kubectl is now configured to use the minikube cluster'."
        - command: "minikube status"
          explanation: "Shows the status of the Minikube components. host, kubelet and apiserver must be Running and kubeconfig Configured."
          expectedResult: "host: Running, kubelet: Running, apiserver: Running, kubeconfig: Configured."
        - command: "kubectl get nodes"
          explanation: "Lists the cluster nodes. In Minikube exactly one node named minikube must appear in Ready state."
          expectedResult: "One row: minikube Ready control-plane. If it shows NotReady, wait a few seconds and retry."
    - instruction: >-
        Step 4 — Helm. Install Helm 3 from the official documentation and verify
        the installation. Check that it starts with v3.
      commands:
        - command: "helm version"
          explanation: "Prints the Helm version. In this project we use Helm 3, which doesn't require the tiller component of older versions."
          expectedResult: "A line like version.BuildInfo{Version:\"v3.x.x\", ...}."
---

# Environment setup

**Objective:** install and verify, in sequential order, the four base tools
you'll need throughout the project — **Docker**, **kubectl**, **Minikube** and
**Helm** — and leave a local Kubernetes cluster started and ready. By the end
you should be able to run `kubectl get nodes` and see your node in `Ready`
state.

All of these tools belong to the **Kubernetes** ecosystem (technology category:
`Kubernetes`). We don't install Tetragon or the `tetra` CLI yet: that comes in
module 04, once the environment is verified.

## Context

In module 01 we saw *why* runtime security matters in Kubernetes. Before
observing a single kernel event we need a place to run things: a real Kubernetes
cluster to work against.

We're not going to use the cloud yet. We'll set up a **local** cluster with
Minikube, which runs inside your machine and costs nothing. For it to work, each
tool depends on the previous one, so the install order matters:

1. **Docker** — the container engine. Minikube will use it as a *driver* to run
   the Kubernetes node inside a container.
2. **kubectl** — the command-line client to talk to any Kubernetes cluster.
3. **Minikube** — creates and manages the single-node local cluster.
4. **Helm** — the Kubernetes package manager; in module 04 we'll use it to
   install Tetragon.

If a tool doesn't pass its verification, don't move on: fix that step before
installing the next one. A half-finished environment produces confusing errors
later.

### Kubernetes terms we'll use here

- **Cluster:** the set of machines (nodes) that run your applications in
  Kubernetes. In Minikube the cluster has a single node.
- **Node:** a machine (physical or virtual) that is part of the cluster and
  where containers run.
- **Context:** the configuration that tells `kubectl` which cluster to connect
  to and with what credentials. Minikube creates and selects its own
  automatically.

## Concept

The key idea is the **dependency chain**: Minikube needs a *driver* to create
its node, and the recommended driver is Docker. `kubectl` is the client you use
to give orders to the cluster, and Helm relies on that same client to deploy
packages.

Seen as layers, from the bottom up:

```text
Helm        → despliega paquetes (charts) en el clúster
kubectl     → cliente que habla con el clúster
Minikube    → crea el clúster local (un nodo)
Docker      → motor de contenedores donde corre el nodo
```

Each tool comes with its own verification command. The rule we'll follow
throughout the module is: **install → verify → only then continue**.
Verification is not optional; it's how you know the layer below is solid before
mounting the next one on top.

## Hands-on

Install and verify the tools **in this order**. After each block, compare your
output with the expected result before moving to the next one.

### Step 1 — Docker

Install Docker Desktop (macOS/Windows) or Docker Engine (Linux) following the
[official Docker documentation](https://docs.docker.com/engine/install/). Make
sure the service is **running** before verifying.

Verify that the client and the *daemon* respond:

```bash
docker version
```

**What it does / what to observe:** queries the version of the Docker client
and, above all, of the *daemon* (server). If only the `Client` block appears and
the `Server` errors out, Docker is installed but not started.

**Expected result:** two blocks, `Client` and `Server`, each with its version.
Something similar to:

```text
Client:
 Version:           24.0.x
 ...
Server: Docker Desktop
 Engine:
  Version:          24.0.x
  ...
```

> If you see `Cannot connect to the Docker daemon`, start Docker (open Docker
> Desktop or run `sudo systemctl start docker` on Linux) and repeat the command.

### Step 2 — kubectl

Install `kubectl` following the
[official Kubernetes documentation](https://kubernetes.io/docs/tasks/tools/).

Verify that the client binary works (there's no cluster yet, which is why we use
`--client`):

```bash
kubectl version --client
```

**What it does / what to observe:** prints the `kubectl` client version without
trying to contact any cluster. The `--client` flag avoids the connection error
you'd see if there's no cluster started.

**Expected result:** a line with the client version, for example:

```text
Client Version: v1.30.x
Kustomize Version: v5.x.x
```

### Step 3 — Minikube

Install Minikube following the
[official Minikube documentation](https://minikube.sigs.k8s.io/docs/start/).

Start the local cluster using Docker as the driver:

```bash
minikube start --driver=docker
```

**What it does / what to observe:** downloads the node image (only the first
time), creates a **single-node** cluster inside a Docker container and
automatically configures the `kubectl` context to point to this cluster. Watch
the progress lines: node creation, component deployment and, at the end, the
message that `kubectl` now points to `minikube`.

**Expected result:** ends with a message like:

```text
🏄  Done! kubectl is now configured to use the "minikube" cluster
```

Confirm the cluster status:

```bash
minikube status
```

**What it does / what to observe:** shows the status of the Minikube components.
Make sure `host`, `kubelet` and `apiserver` are `Running` and that `kubeconfig`
is `Configured`.

**Expected result:**

```text
minikube
type: Control Plane
host: Running
kubelet: Running
apiserver: Running
kubeconfig: Configured
```

Now check the cluster from `kubectl`:

```bash
kubectl get nodes
```

**What it does / what to observe:** lists the cluster nodes. Being Minikube,
**exactly one node** named `minikube` must appear in `Ready` state. The `STATUS`
column is the one that confirms the node is operational.

**Expected result:**

```text
NAME       STATUS   ROLES           AGE   VERSION
minikube   Ready    control-plane   1m    v1.30.x
```

> If the node appears as `NotReady`, wait a few seconds and run the command
> again: the node takes a bit to initialize after `minikube start`.

### Step 4 — Helm

Install Helm 3 following the
[official Helm documentation](https://helm.sh/docs/intro/install/).

Verify the installation:

```bash
helm version
```

**What it does / what to observe:** prints the Helm version. Check that it
starts with `v3`: in this project we use **Helm 3**, which doesn't require the
`tiller` component of older versions.

**Expected result:** a single line similar to:

```text
version.BuildInfo{Version:"v3.x.x", GitCommit:"...", GitTreeState:"clean", GoVersion:"go1.2x"}
```

## Observation

What is happening? If you walk through the four verifications from the bottom up
you'll see the dependency chain working:

- `docker version` confirms the **container engine** is alive. Without it,
  Minikube would have nowhere to create its node.
- `minikube status` + `kubectl get nodes` confirm that Minikube created a node
  **inside a Docker container** and that `kubectl` already knows how to talk to
  that cluster (the context was configured on its own).
- `helm version` confirms the package manager is ready to, later on, deploy
  Tetragon on that same cluster.

The important point: `kubectl get nodes` only returns `Ready` because the three
layers below (Docker → Minikube → kubectl context) are correct. That single
`Ready` line sums up the success of the whole module.

## Exercise

Experiment to internalize the relationship between the tools:

1. Run `kubectl config current-context` and observe which context is active.
   You should see `minikube`: it's proof that `minikube start` configured it for
   you.
2. Pause the cluster with `minikube stop` and run `kubectl get nodes` again.
   Observe the connection error: with no cluster started, the client has nobody
   to talk to.
3. Start it again with `minikube start` and confirm that `kubectl get nodes`
   shows the node `Ready` again.

```bash
kubectl config current-context
minikube stop
minikube start --driver=docker
kubectl get nodes
```

**What to observe:** how the state of `kubectl get nodes` depends directly on
Minikube being running. The tool on top (kubectl) only works if the one below
(Minikube) is active.

## Challenge

Leave your environment fully verified and prove it with a single sequence:
starting from a **stopped** cluster, start it and check, in order, that the four
tools respond correctly. The final result must be a `minikube` node in `Ready`
state and Helm v3 available.

Hint: you need one verification per tool (Docker, kubectl, Minikube, Helm) plus
the cluster check. Don't continue until all of them pass.

## Solution

End-to-end verification sequence, from the lowest layer to the highest:

```bash
# 1. Docker: el motor de contenedores responde (Client + Server)
docker version

# 2. kubectl: el cliente está instalado
kubectl version --client

# 3. Minikube: arranca el clúster local de un nodo
minikube start --driver=docker

# 4. Minikube: todos los componentes en Running
minikube status

# 5. Clúster: el nodo único aparece en Ready
kubectl get nodes

# 6. Helm: versión 3 disponible
helm version
```

**Expected challenge result:** `minikube status` with everything `Running`,
`kubectl get nodes` showing the `minikube` node `Ready` and `helm version`
returning a `v3.x.x` version. If any of the six commands fails, fix that step
before declaring the environment ready.

Common mistakes:

- Forgetting to start Docker before `minikube start` → `minikube` fails because
  it can't find the driver.
- Running `kubectl version` without `--client` when there's still no cluster →
  a connection error that looks like an install failure but isn't.
- Installing Helm 2 instead of Helm 3 → the `helm version` output doesn't start
  with `v3`.

## Reflection

**What you learned:** you installed and verified, in order, the four base tools
of the project (Docker, kubectl, Minikube and Helm) and started a single-node
local cluster. You internalized the dependency chain Docker → Minikube →
kubectl → Helm and the discipline of **verifying each layer before mounting the
next one**. You also learned to read the output of each verification command and
to know what a failure at each level means.

**Next step:** with the environment ready, in **module 03 — Introduction to
eBPF** we'll take a conceptual step to understand how the Linux kernel can be
observed without modifying it. That's the technology on which, in module 04,
we'll install Tetragon with Helm on the cluster you just prepared.
