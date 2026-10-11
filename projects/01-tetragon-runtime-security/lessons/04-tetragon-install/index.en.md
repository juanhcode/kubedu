---
slug: "04-tetragon-install"
order: 4
title: "Tetragon installation"
difficulty: "BEGINNER"
objective: "Install Tetragon via Helm (cilium/tetragon chart) and the tetra CLI, and verify that the DaemonSet runs one agent per node."
prerequisites: []
technologyCategory:
  - "Tetragon"
projectSlug: "01-tetragon-runtime-security"
challengeSlugs: []
lang: "en"
translationKey: "04-tetragon-install"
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
        Objective: by the end of this module you'll be able to install Tetragon
        on your cluster using Helm (the official cilium/tetragon chart), install
        the tetra CLI and verify that Tetragon ended up running as a DaemonSet
        with one agent on each node of the cluster.
    - type: prose
      text: >-
        Concepts: Tetragon (eBPF-based runtime observability and security), Helm
        (Kubernetes package manager), DaemonSet (Kubernetes resource that
        guarantees one copy of a Pod on each node) and the tetra CLI
        (command-line client to interact with the Tetragon agent).
    - type: techBadge
      category: "Tetragon"
    - type: callout
      variant: info
      text: >-
        This module introduces a single new concept, Tetragon, in the Tetragon
        category. Helm and DaemonSet are Kubernetes pieces you already know from
        module 02; here we only use them as an installation tool.
        Prerequisites: a started Minikube cluster, kubectl pointing to it and
        Helm 3 installed (verified in module 02).
    - type: heading
      level: 2
      text: "Context"
    - type: prose
      text: >-
        In the previous modules you understood what runtime security is (01),
        prepared your local environment (02) and saw how eBPF observes the
        kernel without modifying it (03). Until now everything was conceptual:
        there's still nothing listening inside your cluster. This module is the
        leap to real practice: you're going to install the component that
        produces the events you'll study for the rest of the project.
    - type: prose
      text: >-
        The good news: installing Tetragon is fast and declarative. We use Helm,
        the same Kubernetes package manager you already know, and in a few
        commands you'll have an agent running on each node.
    - type: heading
      level: 2
      text: "Concept"
    - type: prose
      text: >-
        Tetragon is a runtime security and observability component for
        Kubernetes, built by the Cilium project on top of eBPF. It observes
        process behavior directly in the kernel (process execution, file access,
        network activity) and correlates it with Kubernetes identity (Pod,
        Namespace, Container, labels).
    - type: prose
      text: >-
        The key piece of this module is how it's deployed: Tetragon is installed
        as a DaemonSet. A DaemonSet guarantees that exactly one Pod of that type
        runs on each node of the cluster. This is technically correct: eBPF
        observes the kernel of the machine it runs on, and each node has its own
        kernel. To avoid blind spots, Tetragon needs an agent on each node.
    - type: list
      ordered: false
      items:
        - "On Minikube (a single node) you'll see 1 Tetragon agent."
        - "On a multi-node cluster like EKS (module 14) you'll see one agent per node: 3 nodes ⇒ 3 agents."
    - type: prose
      text: >-
        In production, this one-agent-per-node model gives Tetragon full cluster
        coverage. Installing via Helm is also the recommended way because it
        stays versioned and reproducible. To interact with the events you'll use
        the tetra CLI, a client independent of the agent; in this module you only
        install it and in module 05 you'll use it with tetra getevents.
    - type: heading
      level: 2
      text: "Observation"
    - type: prose
      text: >-
        Installing is not enough: you have to verify that Tetragon is really
        running as a DaemonSet with one agent per node. This is the central check
        of the module.
    - type: command
      command: "kubectl get daemonset -n kube-system"
      explanation: >-
        Lists the DaemonSets in the kube-system namespace. Look at the tetragon
        row: the DESIRED, CURRENT, READY and AVAILABLE columns must match the
        number of nodes in the cluster. On Minikube (1 node) they are all 1.
      expectedResult: "tetragon row with DESIRED=CURRENT=READY=1 on Minikube (equal to the number of nodes)."
    - type: command
      command: "kubectl get pods -n kube-system -o wide"
      explanation: >-
        Lists the kube-system Pods with the NODE column. For each node, the
        DaemonSet has one tetragon-xxxxx Pod. It confirms the key property: one
        agent per node, without two overlapping on the same node.
      expectedResult: "One or more tetragon-... Pods in Running state with READY complete (e.g. 1/1), each one on a different node."
    - type: heading
      level: 2
      text: "Exercise"
    - type: prose
      text: >-
        Consolidate what you learned: count the nodes with kubectl get nodes;
        check that the DaemonSet's DESIRED matches that number; verify that there
        are as many tetragon-... Pods as nodes, each on a different node; and
        answer in your own words why Tetragon is deployed as a DaemonSet and not
        as a Deployment with a single replica. Hint: think about what eBPF
        observes and where the code that observes runs.
    - type: heading
      level: 2
      text: "Challenge"
    - type: prose
      text: >-
        Imagine you expand your cluster from 1 to 3 nodes (something you'll
        actually do in module 14 on EKS). Without reinstalling anything, how many
        Tetragon agents do you expect to see after adding the two new nodes?
        Which Kubernetes resource takes care of ensuring the new nodes are also
        covered, and what command would you use to confirm it? Write your answer
        before looking at the solution.
    - type: heading
      level: 2
      text: "Solution"
    - type: prose
      text: >-
        You'd expect to see 3 Tetragon agents, one per node. The responsible
        resource is the DaemonSet: Kubernetes keeps one copy of the Pod on each
        node. When new nodes join, the DaemonSet controller automatically
        schedules a new tetragon-... Pod on each one, without reinstalling or
        reconfiguring anything. You'd confirm it with the same verification
        commands from this module.
    - type: command
      command: "kubectl get daemonset tetragon -n kube-system"
      explanation: "DESIRED, CURRENT and READY go from 1 to 3, reflecting the new nodes."
    - type: command
      command: "kubectl get pods -n kube-system -o wide"
      explanation: "Three tetragon-... Pods in Running state, each with a different node name in the NODE column."
    - type: callout
      variant: warning
      text: >-
        Common mistake: thinking you have to manually scale a Deployment or run
        helm install again. It's not necessary: the DaemonSet reacts on its own
        to the appearance of nodes. Running helm install tetragon again would
        fail, because the release already exists (for changes you use helm
        upgrade).
    - type: heading
      level: 2
      text: "Reflection"
    - type: prose
      text: "What you learned:"
    - type: list
      ordered: false
      items:
        - "To install Tetragon via Helm with the official cilium/tetragon chart, adding the Cilium repository and deploying to kube-system."
        - "To install and verify the tetra CLI, the client you'll use to read events starting in module 05."
        - "That Tetragon is deployed as a DaemonSet (one agent per node) and why that model is the correct one for an eBPF-based tool."
        - "To verify the deployment with kubectl get daemonset and kubectl get pods -o wide, confirming that the number of agents matches the number of nodes."
    - type: prose
      text: >-
        Next step: in module 05 — First events you'll use tetra getevents to
        observe your first real runtime events (process_exec and process_exit)
        generated by the agent you just installed.
  lab:
    - instruction: >-
        Step 1 — Add Cilium's Helm repository, which is where the Tetragon chart
        lives.
      commands:
        - command: "helm repo add cilium https://helm.cilium.io"
          explanation: >-
            Registers Cilium's official chart repository in your local Helm. Helm
            stores the URL in its local configuration; it doesn't download the
            chart yet, it only points to where to look for it.
          expectedResult: '"cilium" has been added to your repositories'
    - instruction: >-
        Step 2 — Update the repository index to make sure you install the latest
        published version of Tetragon.
      commands:
        - command: "helm repo update"
          explanation: >-
            Downloads the most recent index of the registered repositories. Helm
            queries each one's index.yaml and updates its local cache.
          expectedResult: "...Successfully got an update from the 'cilium' chart repository / Update Complete."
    - instruction: >-
        Step 3 — Install Tetragon with Helm, creating a release called tetragon
        in the kube-system namespace.
      commands:
        - command: "helm install tetragon cilium/tetragon -n kube-system"
          explanation: >-
            Helm renders the chart's templates and applies the resources. The
            main resource is a DaemonSet, which schedules a Tetragon Pod on each
            node. kube-system is the conventional namespace for cluster-level
            platform components.
          expectedResult: "NAME: tetragon, NAMESPACE: kube-system, STATUS: deployed, REVISION: 1."
    - instruction: >-
        Step 4 — Install the tetra CLI, which is distributed as a standalone
        binary. Example for Linux/amd64 (on macOS/Apple Silicon use
        tetra-darwin-arm64.tar.gz or brew install tetra).
      commands:
        - command: "curl -L https://github.com/cilium/tetragon/releases/latest/download/tetra-linux-amd64.tar.gz -o tetra.tar.gz"
          explanation: "Downloads the tetra binary of the latest release. curl -L follows GitHub's redirects to the final artifact."
        - command: "tar -xzf tetra.tar.gz"
          explanation: "Extracts the binary from the downloaded archive."
        - command: "sudo mv tetra /usr/local/bin/"
          explanation: "Moves the binary to a directory on the PATH so you can invoke it from anywhere as a global command."
        - command: "tetra version"
          explanation: "Prints the installed version of the tetra CLI, confirming that the binary is on the PATH and is executable."
          expectedResult: "A line with a version number, e.g. Version: v1.x.x."
---

# Tetragon installation

**Objective:** by the end of this module you'll be able to install **Tetragon**
on your cluster using **Helm** (the official `cilium/tetragon` chart), install
the `tetra` CLI and verify that Tetragon ended up running as a **DaemonSet**
with one agent on each node of the cluster.

**Concepts:** `Tetragon` (eBPF-based runtime observability and security), `Helm`
(Kubernetes package manager), `DaemonSet` (Kubernetes resource that guarantees
one copy of a Pod on each node) and the `tetra` CLI (command-line client to
interact with the Tetragon agent).

> **Concept category:** this module introduces a single new concept,
> **Tetragon**, labeled in the `Tetragon` category (Requirement 18). Helm and
> DaemonSet are Kubernetes pieces you already know from module 02; here we only
> use them as an installation tool.

**Prerequisites:** none beyond having completed modules 01–03. In particular you
need, already verified in module 02: a started Minikube cluster, `kubectl`
pointing to that cluster and Helm 3 installed.

## Context

In the previous modules you understood **what** runtime security is (module 01),
prepared your local environment (module 02) and saw **how** eBPF observes the
kernel without modifying it (module 03). Until now everything was conceptual:
there's still nothing "listening" inside your cluster.

This module is the leap to real practice: you're going to **install the
component that produces the events** you'll study for the rest of the project.
Without Tetragon running there are no events to observe, so this installation is
the foundation on which all the following modules rest (first events, process
monitoring, TracingPolicies, enforcement, etc.).

The good news: installing Tetragon is fast and declarative. We use Helm, the
same Kubernetes package manager you already know, and in a few commands you'll
have an agent running on each node.

## Concept

**Tetragon** is a runtime security and observability component for Kubernetes,
built by the Cilium project on top of **eBPF**. It observes process behavior
directly in the kernel (process execution, file access, network activity) and
correlates it with Kubernetes identity (Pod, Namespace, Container, labels).

The key piece of this module is **how it's deployed**: Tetragon is installed as
a **DaemonSet**. A DaemonSet is a Kubernetes resource that guarantees that
**exactly one Pod of that type runs on each node** of the cluster. This is
intentional and technically correct: eBPF observes the kernel of the machine it
runs on, and each node has its own kernel. To avoid blind spots, Tetragon needs
an agent on **each** node.

- On **Minikube** (a single node) you'll see **1** Tetragon agent.
- On a multi-node cluster like **EKS** (you'll see it in module 14) you'll see
  **one agent per node**: 3 nodes ⇒ 3 agents.

**In production**, this one-agent-per-node model is what gives Tetragon full
cluster coverage: any process that starts on any node is observable, no matter
which node a Pod ends up scheduled on. Installing Tetragon via Helm is also the
recommended way in production because it stays versioned and reproducible: the
same chart version produces the same deployment on any cluster.

To interact with the events you'll use the **`tetra`** CLI, a command-line
client independent of the agent. In this module you only install it; in module
05 you'll use it to see your first events with `tetra getevents`.

## Hands-on

We're going to install Tetragon in three steps: add Cilium's Helm repository,
install the `cilium/tetragon` chart and, separately, install the `tetra` CLI.

### Step 1 — Add Cilium's Helm repository

```bash
helm repo add cilium https://helm.cilium.io
```

- **What it does:** registers Cilium's official chart repository in your local
  Helm, which is where the Tetragon chart lives.
- **What happens technically:** Helm stores the repository URL in its local
  configuration (`~/.config/helm/repositories.yaml`). It doesn't download any
  chart content yet, it only points to where to look for it.
- **Why:** the `tetragon` chart isn't available by default; you have to tell
  Helm where to find it before you can install it.
- **What to observe:** a message confirming that the repository was added.

**Expected result:**

```text
"cilium" has been added to your repositories
```

### Step 2 — Update the repository index

```bash
helm repo update
```

- **What it does:** downloads the most recent index of the repositories you have
  registered, including `cilium`.
- **What happens technically:** Helm queries each repository's `index.yaml` and
  updates its local cache with the available chart versions. This way you make
  sure to install the latest published version of Tetragon.
- **Why:** without updating the index, Helm might not "see" the newly added
  chart or might see an obsolete version in the cache.
- **What to observe:** a line indicating that the update finished.

**Expected result:**

```text
Hang tight while we grab the latest from your chart repositories...
...Successfully got an update from the "cilium" chart repository
Update Complete. ⎈Happy Helming!⎈
```

### Step 3 — Install Tetragon with Helm

```bash
helm install tetragon cilium/tetragon -n kube-system
```

- **What it does:** installs the `cilium/tetragon` chart creating a Helm release
  called `tetragon` in the `kube-system` namespace.
- **What happens technically:** Helm renders the chart's templates and applies
  the resulting resources to the cluster. The main resource is a **DaemonSet**,
  which makes Kubernetes schedule a Tetragon Pod on each node. Supporting
  resources are also created (ServiceAccount, ConfigMap, etc.).
- **Why:** `kube-system` is the conventional namespace for platform components
  that operate at the cluster level, like an agent that observes the nodes'
  kernel.
- **What to observe:** a `STATUS: deployed` message and the release name.

**Expected result:**

```text
NAME: tetragon
LAST DEPLOYED: ...
NAMESPACE: kube-system
STATUS: deployed
REVISION: 1
```

### Step 4 — Install the `tetra` CLI

The `tetra` CLI is distributed as a standalone binary. On **Linux/amd64**:

```bash
curl -L https://github.com/cilium/tetragon/releases/latest/download/tetra-linux-amd64.tar.gz -o tetra.tar.gz
tar -xzf tetra.tar.gz
sudo mv tetra /usr/local/bin/
```

- **What it does:** downloads the `tetra` binary of the latest Tetragon release,
  unpacks it and moves it to a directory on the `PATH` so you can invoke it from
  anywhere.
- **What happens technically:** `curl -L` follows GitHub's redirects to the
  final artifact; `tar -xzf` extracts the binary; `mv` to `/usr/local/bin/`
  leaves it available as a global command.
- **Why:** `tetra` is the client you'll use starting in module 05 to read
  events; it's independent of the agent, which is why it's installed apart from
  the chart.
- **What to observe:** the download completing without errors and, after moving
  it, that the `tetra` command responds.

> **macOS / Apple Silicon:** replace `tetra-linux-amd64.tar.gz` with
> `tetra-darwin-arm64.tar.gz` (or `tetra-darwin-amd64.tar.gz` on Intel). You can
> also install it with `brew install tetra` if you use Homebrew.

Verify the CLI installation:

```bash
tetra version
```

- **What it does:** prints the installed version of the `tetra` CLI.
- **What to observe:** a line with a version number, which confirms that the
  binary is on the `PATH` and is executable.

**Expected result:**

```text
Version: v1.x.x
...
```

## Observation

Installing is not enough: you have to **verify** that Tetragon is really running
as a DaemonSet with one agent per node. This is the central check of the module.

### Verify the DaemonSet

```bash
kubectl get daemonset -n kube-system
```

- **What it does:** lists the DaemonSets in the `kube-system` namespace, where we
  installed Tetragon.
- **What to observe:** a `tetragon` row in which the `DESIRED`, `CURRENT`,
  `READY` and `AVAILABLE` columns match the **number of nodes** of the cluster.
  On Minikube (1 node) they are all `1`.

**Expected result (Minikube, 1 node):**

```text
NAME       DESIRED   CURRENT   READY   UP-TO-DATE   AVAILABLE   NODE SELECTOR   AGE
tetragon   1         1         1       1            1           <none>          60s
```

That `DESIRED` equals `READY` and the number of nodes is the sign that Tetragon
was deployed correctly on all nodes.

### Verify the Pods and which node they run on

```bash
kubectl get pods -n kube-system -o wide
```

- **What it does:** lists the `kube-system` Pods with extended information,
  including the `NODE` column that indicates which node each Pod runs on.
- **What happens technically:** for each node of the cluster, the DaemonSet has
  one `tetragon-xxxxx` Pod. The `NODE` column shows you the distribution: in
  multi-node you'd see each agent on a different node.
- **Why:** it visually confirms the key property of a DaemonSet: **one agent per
  node**, without two agents overlapping on the same node.
- **What to observe:** one or more `tetragon-...` Pods in `Running` state with
  `READY` complete (for example `1/1` or `2/2` depending on the chart version).

**Expected result (Minikube, 1 node):**

```text
NAME             READY   STATUS    RESTARTS   AGE   IP           NODE       ...
tetragon-abcde   1/1     Running   0          60s   10.244.0.5   minikube   ...
```

If you had 3 nodes, you'd see three `tetragon-...` Pods, each in the `NODE`
column with a different node name.

## Exercise

Consolidate what you learned by answering and checking for yourself:

1. Run `kubectl get nodes` and note how many nodes your cluster has.
2. Run `kubectl get daemonset tetragon -n kube-system` and check that `DESIRED`
   matches the number of nodes from step 1. Do they match?
3. Run `kubectl get pods -n kube-system -o wide` and verify that there are as
   many `tetragon-...` Pods as nodes, each on a different node.
4. Answer in your own words: why is Tetragon deployed as a DaemonSet and not as
   a Deployment with a single replica?

> **Hint:** think about what eBPF observes and where (in which part of the
> system) the code that observes runs.

## Challenge

Imagine you expand your cluster from 1 to **3 nodes** (something you'll actually
do in module 14 on EKS).

**Challenge:** without reinstalling anything, how many Tetragon agents do you
expect to see after adding the two new nodes? Which Kubernetes resource takes
care of ensuring the new nodes are also covered, and what command would you use
to confirm it?

Write your answer before looking at the solution.

## Solution

You'd expect to see **3 Tetragon agents**, one per node.

The responsible resource is the **DaemonSet**: by definition, Kubernetes keeps
one copy of the DaemonSet's Pod on each node of the cluster. When new nodes join,
the DaemonSet controller automatically schedules a new `tetragon-...` Pod on each
one, **without you having to reinstall or reconfigure anything**. That's why the
DaemonSet model is the correct one for an agent that must observe the kernel of
each machine.

You'd confirm it with the same verification commands from this module:

```bash
kubectl get daemonset tetragon -n kube-system
```

- **What to observe:** `DESIRED`, `CURRENT` and `READY` go from `1` to `3`,
  reflecting the new nodes.

```bash
kubectl get pods -n kube-system -o wide
```

- **What to observe:** three `tetragon-...` Pods in `Running` state, each with a
  different node name in the `NODE` column.

**Common mistake:** thinking you have to manually scale a Deployment or run
`helm install` again. It's not necessary: the DaemonSet reacts on its own to the
appearance of nodes. Running `helm install tetragon` again would even fail,
because the release already exists (for changes you use `helm upgrade`).

## Reflection

In this module you made the leap from theory to having Tetragon really running
on your cluster.

**What you learned:**

- To install Tetragon via **Helm** with the official `cilium/tetragon` chart,
  adding the Cilium repository and deploying to `kube-system`.
- To install and verify the **`tetra`** CLI, the client you'll use to read
  events starting in module 05.
- That Tetragon is deployed as a **DaemonSet** (one agent per node) and why that
  model is the correct one for an eBPF-based tool that observes the kernel of
  each machine.
- To **verify** the deployment with `kubectl get daemonset` and
  `kubectl get pods -o wide`, confirming that the number of agents matches the
  number of nodes.

**Next step:** in **module 05 — First events** you'll use `tetra getevents` to
observe your first real runtime events (`process_exec` and `process_exit`)
generated by the agent you just installed.
