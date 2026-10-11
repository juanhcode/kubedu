---
slug: "07-kubernetes-identity"
order: 7
title: "Kubernetes Identity"
difficulty: "INTERMEDIATE"
objective: "Justify the use of labels and selectors over a Pod's dynamic IP as a stable identity mechanism for workloads in Kubernetes."
prerequisites: []
technologyCategory:
  - "Kubernetes"
projectSlug: "01-tetragon-runtime-security"
challengeSlugs: []
lang: "en"
translationKey: "07-kubernetes-identity"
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
    - type: callout
      variant: info
      text: >-
        The detailed content of this module is pending authoring. It will be
        completed with the theory, lab steps and challenge that develop its
        objective. In the meantime, review the module's objective and the
        previous modules already complete (01–05).
    - type: prose
      text: >-
        Module objective: justify the use of labels and selectors over a Pod's
        dynamic IP as a stable identity mechanism for workloads in Kubernetes.
  lab: []
---

# Kubernetes Identity

> **Objective:** justify the use of labels and selectors over a Pod's dynamic
> IP as a stable identity mechanism for workloads.

In modules 05 and 06 you learned to read Tetragon events and to identify in
them the Pod, the process and the node that generated them. Those events carry a
huge amount of information, and among it something tempting appears: the **Pod's
IP**. It's natural to think: "if I want to watch this Pod, I point my policy at
its IP".

In this module you'll verify, with a real experiment, why that intuition is a
trap. A Pod's IP is not its identity: it's a borrowed, temporary address that
Kubernetes reassigns whenever it suits it. The stable identity of a workload in
Kubernetes is its **labels**. Understanding this is the direct prerequisite for
module 08, where you'll design your first `TracingPolicy` and will have to
choose which Pods it applies to.

> **Technical category:** this whole module deals with a **Kubernetes** concept.
> It's not specific to Tetragon, nor to eBPF, nor to AWS/EKS: it's how Kubernetes
> identifies and organizes workloads.

## Contexto

A Pod in Kubernetes is ephemeral by design. When a Pod dies (because it fails,
because you delete it, because the `Deployment` replaces it during a rollout, or
because the scheduler moves it to another node), Kubernetes **doesn't revive the
same Pod**: it creates a new one. That new Pod is, for networking purposes, a
different object, and it receives a **new IP** from the cluster's address range.

This is not a bug: it's the model. Kubernetes assumes that Pods come and go
constantly. Scaling from 3 to 10 replicas, recovering from a node crash or
deploying a new version all involve destroying Pods and creating others. If your
way of referring to a workload were "the Pod that lives at IP `10.244.1.7`",
that reference would become stale at the first restart.

That's why Kubernetes needs an identity layer that **survives** the death and
recreation of Pods. That layer is **metadata**, and specifically **labels**:
key/value pairs that you assign to the workload and that Kubernetes copies into
every Pod it creates from the same template. Labels are the piece you glimpsed in
the events of modules 05-06; now it's time to understand why they are the right
anchor.

## Concepto

Let's compare the two approaches explicitly, because this table is the core idea
of the module:

| Approach | What it is | Stability on Pod recreation |
| --- | --- | --- |
| **Pod identified by IP** | A network address (`status.podIP`) that the CNI plugin assigns to the Pod at creation time. | **Unstable.** On recreating the Pod, Kubernetes assigns a new IP from the pool. The previous IP is released and can be reused for a different Pod. |
| **Pod identified by labels/selectors** | Key/value pairs (`metadata.labels`, e.g. `app=payment-api`) that you define in the Pod template. | **Stable.** Labels are part of the workload template: each new Pod is born with exactly the same labels. They don't change on recreation. |

The IP is **dynamic**: it belongs to the network, not to the workload. It's a
resource that Kubernetes manages and recycles. Designing a security policy "for
IP `10.244.1.7`" means designing a policy for *whoever* occupies that IP at that
moment, which tomorrow could be a completely different Pod. Worse yet: the Pod
you wanted to watch will reappear with another IP and your policy will stop
seeing it.

Labels are **stable** because they are part of the workload's *definition*, not
of its specific *execution*. When you declare a `Deployment` with
`template.metadata.labels.app: payment-api`, you're telling Kubernetes: "every
Pod you create from this will carry this label". The scheduler can move the Pod,
the node can crash, the IP can change ten times... but the label
`app=payment-api` travels intact with each replica.

Hence the practical rule, which you'll apply in module 08:

> **Don't design policies by IP. Design policies by label.**

A Tetragon `TracingPolicy` selects which Pods it applies to via `podSelector` →
`matchLabels` (for example, `app=payment-api`), precisely because labels survive
Pod recreation and the IP doesn't. It's the same mechanism used by Kubernetes
`Service` and `NetworkPolicy`: they all select workloads by label, never by IP.
In this module you'll *verify it yourself* instead of taking it on faith.

## Hands-on

We're going to reuse a workload that already exists in the project. You can use
`runtime-security-demo` or `payment-api`; here we'll use `payment-api`
(`manifests/payment-api-deployment.yaml`), because its label `app=payment-api` is
the same one you'll use in the module 08 challenge.

The experiment is simple: **note the IP and the labels of a Pod, delete it, let
Kubernetes recreate it and note them again**. Then we compare.

**Step 1 — Deploy the workload (if it's not already deployed).**

```bash
kubectl apply -f manifests/payment-api-deployment.yaml
```

- **What it does:** creates the `payment-api` `Deployment` with 3 replicas.
- **What to observe:** the output `deployment.apps/payment-api created` (or
  `unchanged` if it already existed).

Wait for the Pods to be `Running`:

```bash
kubectl rollout status deployment/payment-api
```

- **What it does:** blocks until the `Deployment` finishes rolling out its Pods.
- **What to observe:** `deployment "payment-api" successfully rolled out`.

**Step 2 — Observe IP and labels BEFORE (observation 1).**

```bash
kubectl get pods -l app=payment-api -o wide --show-labels
```

- **What it does:** lists the Pods with the label `app=payment-api`. `-o wide`
  adds the `IP` column (and the node), and `--show-labels` adds the `LABELS`
  column.
- **Why this way:** note that we select the Pods **by label**
  (`-l app=payment-api`), not by IP or by name. This is already the pattern we
  want to demonstrate: the label is the stable reference point.
- **What to observe:** note, for one of the Pods, its `NAME`, its `IP` and the
  `LABELS` column.

Expected output (the Pod names and IPs will vary in your cluster):

```text
NAME                           READY   STATUS    RESTARTS   AGE   IP            NODE       NOMINATED NODE   READINESS GATES   LABELS
payment-api-7c9f8b6d4f-abcde   1/1     Running   0          40s   10.244.1.7    minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
payment-api-7c9f8b6d4f-fghij   1/1     Running   0          40s   10.244.1.8    minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
payment-api-7c9f8b6d4f-klmno   1/1     Running   0          40s   10.244.1.9    minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
```

Choose **one** of the Pods to follow. In this example we take the first one:

- `NAME`: `payment-api-7c9f8b6d4f-abcde`
- `IP`: `10.244.1.7`
- `LABELS`: `app=payment-api,pod-template-hash=7c9f8b6d4f`

**Step 3 — Delete the chosen Pod.**

```bash
kubectl delete pod payment-api-7c9f8b6d4f-abcde
```

- **What it does:** deletes that specific Pod. Replace the name with the one you
  noted.
- **What happens technically:** since the Pod belongs to a `Deployment`, its
  `ReplicaSet` detects that replicas are missing to meet `replicas: 3` and
  creates a **new Pod** immediately to replace it. It's not the same Pod
  restarted: it's a new object.
- **What to observe:** `pod "payment-api-7c9f8b6d4f-abcde" deleted`.

**Step 4 — Observe IP and labels AFTER (observation 2).**

```bash
kubectl get pods -l app=payment-api -o wide --show-labels
```

- **What it does:** repeats exactly the same query from Step 2.
- **What to observe:** the Pod you deleted is gone; in its place there's one with
  a different `NAME`. Compare its `IP` and its `LABELS` with the ones you noted.

Expected output after recreation:

```text
NAME                           READY   STATUS    RESTARTS   AGE   IP            NODE       NOMINATED NODE   READINESS GATES   LABELS
payment-api-7c9f8b6d4f-fghij   1/1     Running   0          3m    10.244.1.8    minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
payment-api-7c9f8b6d4f-klmno   1/1     Running   0          3m    10.244.1.9    minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
payment-api-7c9f8b6d4f-pqrst   1/1     Running   0          8s    10.244.1.12   minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
```

The new Pod (`...-pqrst`) has:

- `NAME`: **different** (`payment-api-7c9f8b6d4f-pqrst`).
- `IP`: `10.244.1.12`, **different** from the previous `10.244.1.7`.
- `LABELS`: `app=payment-api,...`, **identical**.

## Observación

Put the two observations side by side. This is the heart of the experiment:

| Attribute | Observation 1 (before) | Observation 2 (after) | Changed? |
| --- | --- | --- | --- |
| Pod name | `payment-api-...-abcde` | `payment-api-...-pqrst` | **Yes** (new name) |
| **Pod IP** | `10.244.1.7` | `10.244.1.12` | **May change** |
| **Label `app`** | `app=payment-api` | `app=payment-api` | **No** (identical) |

> **Expected result (confirm it):** the Pod's **labels** remain **identical**
> before and after recreation, while the **IP may differ** between the two
> observations.

Two honest nuances so you interpret correctly what you see:

- The IP says "**may** differ", not "always differs". Depending on the network
  plugin and the state of the cluster, a recreated Pod *could* by chance receive
  the same IP it had. What's **not guaranteed** is that it keeps it, and in
  security you can't design on something that's not guaranteed. If in your test
  the IP happened to be the same, delete and recreate it a couple more times:
  you'll see the IP dance around.
- The label `app=payment-api` is identical across all Pods of the `Deployment`
  because it comes from the **template** (`template.metadata.labels`). The label
  `pod-template-hash` is added by Kubernetes and is also stable as long as the
  template doesn't change; the `NAME` does include a random suffix per Pod, which
  is why it changes.

The reading is clear: if your policy depended on the IP, on recreating the Pod it
would stop applying to the workload you wanted to watch (or worse, it would apply
to another Pod that inherited that IP). If your policy depends on the label
`app=payment-api`, it keeps catching the right workload without you touching
anything.

## Ejercicio

Repeat the experiment yourself and answer in writing. You can use `payment-api`
or switch to `runtime-security-demo` (`-l app=runtime-security-demo`) to check
that the behavior is the same with another workload.

1. Deploy the workload and list its Pods with
   `kubectl get pods -l <label> -o wide --show-labels`. Note the `NAME`, `IP` and
   `LABELS` of a Pod.
2. Delete that Pod with `kubectl delete pod <name>` and wait a few seconds for
   the `Deployment` to replace it.
3. Run the same query again and locate the new Pod.
4. Answer:
   - Did the `NAME` change? Did the `IP` change? Did the `LABELS` change?
   - If you had to write a rule that applies "to this workload" even if it's
     recreated many times, would you anchor it to the IP or to the label
     `app=...`? Why?
5. **Extra:** delete and recreate the Pod two or three times in a row and note
   the IP each time. Observe whether it repeats or not. This teaches you,
   empirically, why the IP doesn't work as identity.

## Challenge

> **Self-assessment challenge.** Solve it mentally or in writing before opening
> the solution.

A colleague wants to watch the `payment-api` workload with a security policy.
They find in a Tetragon event that one of its Pods has the IP `10.244.1.7` and
propose the following:

> "I'm going to create the policy so it applies to the Pod whose IP is
> `10.244.1.7`. That way I watch exactly that Pod."

Explain:

1. Why will this policy fail over time, even if the workload stays in the
   cluster?
2. What should they use instead to identify the workload in a stable way?
3. Which field of the `Deployment` guarantees that that identifier is kept on
   each recreated Pod?

## Solución

1. **Why it will fail:** the IP `10.244.1.7` is dynamic; it belongs to the
   cluster's network, not to the workload. As soon as that Pod is recreated —by a
   rollout, a failure, a rescale or a move to another node— Kubernetes will
   assign it a new IP, and the policy anchored to `10.244.1.7` will stop applying
   to the Pod it wanted to watch. On top of that, that released IP could be
   reassigned to a different Pod, so the policy would end up pointing at the
   wrong workload.

2. **What to use instead:** identify the workload by its **label**, with a
   Kubernetes selector. In module 08 this translates into a `TracingPolicy` with
   `podSelector` → `matchLabels`, for example:

   ```yaml
   podSelector:
     matchLabels:
       app: payment-api
   ```

   This selector applies the policy to *all* Pods with `app=payment-api`,
   present and future, regardless of their IP, their name or the node they run
   on.

3. **Which field guarantees it:** `spec.template.metadata.labels` of the
   `Deployment`. Being part of the **Pod template**, Kubernetes copies those
   labels into every Pod it creates from the `Deployment`. That's why
   `app=payment-api` appears identical in every new replica, whereas the IP
   (`status.podIP`) is assigned at runtime and is not stable.

> **Common mistakes:** confusing "the Pod restarted" with "the Pod was recreated"
> (they're different things: a container restart keeps the Pod and its IP; a
> recreation creates a new Pod with a new IP); and assuming that, because in one
> test the IP stayed the same, the IP is stable: it isn't, it just coincided.

## Reflexión

What you've verified today isn't a Tetragon detail: it's a Kubernetes principle.
Pods are cattle, not pets; they come and go, and with them their IP. The identity
that endures is the **labels**, because they are part of the workload's
definition and not of its specific execution. That's why the whole selection
machinery in Kubernetes —`Service`, `NetworkPolicy` and, as you'll see now,
`TracingPolicy`— relies on labels and selectors, never on IPs.

With this in hand you're ready for **module 08: TracingPolicy**, where you'll
write your first Tetragon policy and use `podSelector` → `matchLabels`
(`app=payment-api`) to decide which Pods it applies to. You already know why you
choose the label and not the IP: you've just seen it with your own eyes.
