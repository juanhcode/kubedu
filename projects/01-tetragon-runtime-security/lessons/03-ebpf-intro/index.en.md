---
slug: "03-ebpf-intro"
order: 3
title: "Introduction to eBPF"
difficulty: "BEGINNER"
objective: "Describe what eBPF is and how it observes the kernel without modifying it, clearly distinguishing it from Kubernetes and from Tetragon."
prerequisites: []
technologyCategory:
  - "eBPF"
projectSlug: "01-tetragon-runtime-security"
challengeSlugs: []
lang: "en"
translationKey: "03-ebpf-intro"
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
        Module objective: describe what eBPF is and how it observes the Linux
        kernel without modifying it, and separate it clearly from Kubernetes
        (orchestration) and from Tetragon (a tool built on top of eBPF).
    - type: prose
      text: >-
        Concepts: eBPF, Linux kernel, user space vs. kernel space, hooks, the
        eBPF verifier, sandbox, eBPF maps. Each concept in this module belongs
        to a single category: eBPF.
    - type: techBadge
      category: "eBPF"
    - type: heading
      level: 2
      text: "Context"
    - type: prose
      text: >-
        In module 01 we saw what runtime security is: observing what truly
        happens while your containers run. But a question was left open: how do
        you observe that without slowing down the system and without having to
        trust that each application "tells on itself" about what it does?
    - type: prose
      text: >-
        The answer is not in Kubernetes nor in any specific security tool. It's
        one layer below: in the Linux kernel, the program that controls the
        hardware, the processes, the files and the network. Everything a
        container does passes, sooner or later, through the kernel.
    - type: prose
      text: >-
        The historical problem is that extending the kernel was expensive and
        risky: you had to write a kernel module in C, load it with maximum
        privileges and pray that a bug didn't bring the whole machine down. eBPF
        changed that equation. It's the technology that lets you observe the
        kernel safely, and it's the foundation on which Tetragon is built.
    - type: callout
      variant: info
      text: >-
        Concept category: eBPF. The Linux kernel predates and is independent of
        Kubernetes: it exists on any Linux machine, whether or not you have a
        cluster.
    - type: heading
      level: 2
      text: "Concept"
    - type: heading
      level: 3
      text: "What eBPF is"
    - type: prose
      text: >-
        eBPF (from extended Berkeley Packet Filter) is a Linux kernel technology
        that lets you run small programs inside the kernel, safely, in response
        to events of the system itself: the execution of a process, the opening
        of a file, a syscall or the arrival of a network packet. In one
        sentence: eBPF lets you plug logic into specific points of the kernel to
        observe (or react to) what happens, without changing the kernel's code
        or rebooting the machine.
    - type: heading
      level: 3
      text: "How it observes the kernel WITHOUT modifying it"
    - type: prose
      text: >-
        This is the central idea of the module. eBPF does not patch or rewrite
        the kernel. Instead it relies on four pieces:
    - type: list
      ordered: true
      items:
        - "Hooks (attachment points). The kernel exposes well-defined points —tracepoints, kprobes, syscalls, network hooks— where an eBPF program can be hung. The kernel's flow isn't altered: only an observer is added."
        - "Verifier. Before allowing an eBPF program to load, the kernel analyzes it: it checks that it always terminates (no infinite loops), that it doesn't access memory outside its bounds and that it can't hang the system. If it doesn't pass, it's rejected."
        - "Sandbox (isolated execution). An eBPF program runs in a restricted environment inside the kernel: it can only call a bounded set of helper functions (helpers) and can only touch the memory the verifier approved."
        - "Maps. To communicate what it observed to user space, eBPF uses data structures called maps. The program in the kernel writes events or counters; a user-space process reads them."
    - type: prose
      text: >-
        The result: low-cost, safe and verified observation, directly at the
        source (the kernel), without modifying the kernel and without asking
        permission from the application you're observing.
    - type: heading
      level: 3
      text: "Kernel space vs. user space"
    - type: prose
      text: >-
        Linux separates two worlds: kernel space (privileged, controls the
        hardware) and user space (where your processes and containers run). eBPF
        is special because its logic runs in kernel space —right where the
        events happen— but it is loaded and read from user space by normal
        tools. That privileged position is what makes the observation complete
        and hard to evade.
    - type: heading
      level: 3
      text: "What eBPF is NOT (separation of layers)"
    - type: prose
      text: >-
        It's the most important point of the module: each concept falls into
        exactly one category. eBPF is a Linux kernel technology (eBPF category)
        that lives on every machine/node. Kubernetes is the orchestrator that
        schedules and manages containers across a set of nodes and does not
        observe the kernel (Kubernetes category). Tetragon is a runtime security
        tool built on top of eBPF that loads eBPF programs and connects them
        with Kubernetes identity (Tetragon category).
    - type: list
      ordered: false
      items:
        - "eBPF exists without Kubernetes. You can use eBPF on a Linux laptop with no cluster at all."
        - "Kubernetes does not observe the kernel. It decides where and how containers run; it doesn't know, by itself, which syscalls a process executes."
        - "Tetragon is not eBPF. Tetragon uses eBPF, just as an app uses a library, and adds the Kubernetes context to it."
    - type: callout
      variant: tip
      text: >-
        Mental rule: eBPF = kernel layer. Kubernetes = orchestration layer.
        Tetragon = tool on top of eBPF. Three distinct layers, three distinct
        categories.
    - type: heading
      level: 2
      text: "Hands-on"
    - type: prose
      text: >-
        This module is conceptual, so the Hands-on is optional and read-only: it
        serves to see that eBPF is a kernel layer independent of Kubernetes and
        of Tetragon. It doesn't install anything or change your system. If
        you're not on Linux, you can read the commands and their expected
        results without running them.
    - type: command
      command: "uname -r"
      explanation: >-
        Step 1 — Shows the version of the running Linux kernel. eBPF is a kernel
        feature; modern features require a reasonably recent kernel (5.x or
        higher).
      expectedResult: "Something like 6.5.0-21-generic. It's operating-system information, not cluster information."
    - type: command
      command: 'grep -E ''CONFIG_BPF(_SYSCALL)?='' /boot/config-"$(uname -r)"'
      explanation: >-
        Step 2 — Searches the kernel configuration for the BPF-related options.
        It demonstrates that eBPF is a capability of the kernel itself.
      expectedResult: "Lines with CONFIG_BPF=y and CONFIG_BPF_SYSCALL=y (the =y means compiled into the kernel)."
    - type: command
      command: "sudo bpftool prog show"
      explanation: >-
        Step 3 (optional) — Lists the eBPF programs currently loaded in the
        kernel. It shows that 'programs inside the kernel' is a real thing; look
        at the type column (tracepoint, kprobe, etc.), which corresponds to the
        hook that invokes it.
      expectedResult: "Each entry is an eBPF program already loaded in the system."
    - type: callout
      variant: warning
      text: >-
        None of the above is Kubernetes or Tetragon. They are Linux system
        commands that confirm eBPF is a kernel layer. In module 04 we'll install
        Tetragon, which will be the one loading its own eBPF programs.
    - type: heading
      level: 2
      text: "Observation"
    - type: prose
      text: >-
        The common thread: in the three steps you never modified the kernel. You
        only queried a capability that was already there. uname -r measures the
        kernel version; grep CONFIG_BPF shows that the eBPF machinery (virtual
        machine, verifier and the bpf() syscall) comes out of the box; bpftool
        prog show lists programs already hooked to specific hooks. That is the
        essence of eBPF: observe without modifying.
    - type: heading
      level: 2
      text: "Exercise"
    - type: prose
      text: >-
        Test the separation of layers. For each statement, decide whether it's
        True (T) or False (F) and justify in one sentence. Then check against
        the Solution section.
    - type: list
      ordered: true
      items:
        - "You need a Kubernetes cluster for eBPF to work."
        - "eBPF modifies the kernel source code and that's why you have to reboot the machine after loading a program."
        - "The eBPF verifier can reject a program before executing it."
        - "Tetragon is another name for eBPF."
        - "An eBPF program runs in kernel space, but a user-space tool can read what it observes through a map."
    - type: prose
      text: >-
        Extra challenge: classify each concept into a single category (eBPF,
        Kubernetes or Tetragon): Pod, verifier, TracingPolicy, kernel hook,
        Namespace.
    - type: heading
      level: 2
      text: "Solution"
    - type: prose
      text: "Self-assessment (T/F):"
    - type: list
      ordered: true
      items:
        - "False. eBPF is a Linux kernel technology. It works on any Linux machine, with or without Kubernetes."
        - "False. eBPF doesn't modify the kernel code nor require a reboot. It hooks into existing hooks and programs are loaded on the fly."
        - "True. The verifier analyzes the program before loading it and rejects it if it can't guarantee that it terminates and that it doesn't access improper memory."
        - "False. Tetragon uses eBPF; it is not eBPF. eBPF is the base technology; Tetragon is a tool built on top."
        - "True. The program runs in kernel space and publishes what it observes to a map; a user-space tool reads it."
    - type: prose
      text: >-
        Classification (a single category per concept): Pod → Kubernetes;
        verifier → eBPF; TracingPolicy → Tetragon; kernel hook → eBPF; Namespace
        → Kubernetes.
    - type: heading
      level: 2
      text: "Reflection"
    - type: prose
      text: "What you learned:"
    - type: list
      ordered: false
      items:
        - "eBPF is a Linux kernel technology that runs safe and verified programs inside the kernel to observe system events."
        - "It observes without modifying the kernel thanks to four pieces: hooks, verifier, sandbox and maps."
        - "The project's three layers are distinct and each concept falls into a single category: eBPF (kernel), Kubernetes (orchestration) and Tetragon (a tool built on top of eBPF)."
    - type: prose
      text: >-
        Next step: in module 04 — Tetragon installation you'll install Tetragon
        via Helm and the tetra CLI. You'll see, in practice, a tool that loads
        eBPF programs onto your cluster.
  lab: []
---

# Introduction to eBPF

> **Module objective:** describe what **eBPF** is and how it observes the Linux
> kernel **without modifying it**, and separate it clearly from Kubernetes
> (orchestration) and from Tetragon (a tool built on top of eBPF).

**Concepts:** eBPF, Linux kernel, user space vs. kernel space, hooks, the eBPF
verifier, sandbox, eBPF maps.

Each concept in this module belongs to a **single** category: `eBPF`. You'll
see why that matters in the Reflection section.

**Prerequisites:** this module is conceptual and `BEGINNER` level. You don't
need to have anything installed yet. The previous modules (01 Introduction to
Runtime Security and 02 Environment setup) are enough. The commands in the
Hands-on section are **optional** and read-only.

---

## Context

In module 01 we saw **what** runtime security is: observing what truly happens
while your containers run. But a question was left open: **how** do you observe
that without slowing down the system and without having to trust that each
application "tells on itself" about what it does?

The answer is not in Kubernetes nor in any specific security tool. It's one
layer below: in the **Linux kernel**, the program that controls the hardware,
the processes, the files and the network. Everything a container does (opening a
file, launching a process, sending a packet) passes, sooner or later, through
the kernel.

The historical problem is that **extending the kernel was expensive and
risky**: you had to write a kernel module in C, load it with maximum privileges
and pray that a bug didn't bring the whole machine down. **eBPF** changed that
equation. It's the technology that lets you observe the kernel safely, and it's
the foundation on which Tetragon is built (which you'll see in module 04).
Before installing anything, it's worth understanding this layer.

> **Concept category:** `eBPF`. Note that the Linux kernel predates and is
> independent of Kubernetes: it exists on any Linux machine, whether or not you
> have a cluster.

---

## Concept

### What eBPF is

**eBPF** (from *extended Berkeley Packet Filter*) is a **Linux kernel**
technology that lets you run small programs **inside the kernel**, safely, in
response to events of the system itself. Those events may be the execution of a
process, the opening of a file, a system call (*syscall*) or the arrival of a
network packet.

Put in one sentence: **eBPF lets you "plug in" logic at specific points of the
kernel to observe (or react to) what happens, without changing the kernel's code
or rebooting the machine.**

### How it observes the kernel WITHOUT modifying it

This is the central idea of the module. eBPF **does not patch or rewrite** the
kernel. Instead:

1. **Hooks (attachment points).** The kernel exposes well-defined points
   —*tracepoints*, *kprobes*, *syscalls*, network hooks— where an eBPF program
   can be "hung". When the kernel reaches that point during its normal
   execution, it invokes your program. The kernel's flow isn't altered: only an
   observer is added.
2. **Verifier.** Before allowing an eBPF program to load, the kernel analyzes it
   with a **verifier**. It checks that the program **always terminates** (no
   infinite loops), that it doesn't access memory outside its bounds and that it
   can't hang the system. If it doesn't pass verification, it's **rejected** and
   never gets to run.
3. **Sandbox (isolated execution).** An eBPF program runs in a restricted
   environment inside the kernel: it can only call a bounded set of helper
   functions (*helpers*) and can only touch the memory the verifier approved.
   It is, in practice, a tiny, bounded **virtual machine** that lives in the
   kernel.
4. **Maps.** To communicate what it observed to **user space** (your tools),
   eBPF uses data structures called **maps**. The program in the kernel writes
   events or counters into a map; a user-space process reads them. This way, the
   kernel observes and a user-space tool receives the information, without the
   kernel having to trust the observed application.

The result: **low-cost, safe and verified** observation, directly at the source
(the kernel), without modifying the kernel and without asking permission from
the application you're observing.

### Kernel space vs. user space

Linux separates two worlds: **kernel space** (privileged, controls the
hardware) and **user space** (where your processes and containers run). eBPF is
special because its logic runs **in kernel space** —right where the events
happen— but it is loaded and read **from user space** by normal tools. That
privileged position is what makes the observation complete and hard to evade.

### In production

In production, eBPF is the foundation of observability, networking and security
for many modern platforms (load balancing, network monitoring, threat
detection). For this project, what's relevant is that **Tetragon uses eBPF** to
observe the runtime. Understanding eBPF here makes everything that comes
afterward stop being "magic".

### What eBPF is NOT (separation of layers)

This table sets the boundary between the project's three technologies. It's the
most important point of the module (Requirement 18: each concept has **exactly
one** category).

| Layer | What it is | Category | Where it lives |
| --- | --- | --- | --- |
| **eBPF** | Linux kernel technology to run safe, verified programs inside the kernel and observe system events. | `eBPF` | Linux kernel (on each machine/node) |
| **Kubernetes** | Orchestrator that schedules and manages containers (Pods) across a set of nodes. It does **not** observe the kernel. | `Kubernetes` | Control plane + cluster nodes |
| **Tetragon** | Runtime security tool **built on top of eBPF** that loads eBPF programs, connects them with Kubernetes identity and hands you readable events. | `Tetragon` | Agent that runs on the nodes |

Key points to avoid confusing responsibilities:

- **eBPF exists without Kubernetes.** You can use eBPF on a Linux laptop with no
  cluster at all. Kubernetes is **not** a requirement of eBPF.
- **Kubernetes does not observe the kernel.** Kubernetes decides *where* and
  *how* containers run; it doesn't know, by itself, which syscalls a process
  executes.
- **Tetragon is not eBPF.** Tetragon **uses** eBPF, just as an app uses a
  library. eBPF is the base technology; Tetragon is a tool that relies on it and
  adds the Kubernetes context (Pod, Namespace, labels).

Mental rule: **eBPF = kernel layer. Kubernetes = orchestration layer. Tetragon =
tool on top of eBPF.** Three distinct layers, three distinct categories.

---

## Hands-on

This module is conceptual, so the Hands-on is **optional and read-only**: it
serves to *see* that eBPF is a kernel layer independent of Kubernetes and of
Tetragon. It doesn't install anything or change your system. If you're not on
Linux (for example on macOS or Windows), you can **read** the commands and their
expected results without running them; we'll pick them back up on the cluster in
the following modules.

**Step 1 — Check the kernel version.** eBPF lives in the kernel, not in
Kubernetes. The first thing is to know which kernel you have.

```bash
# What it does: shows the version of the running Linux kernel.
# Why: eBPF is a kernel feature; modern eBPF features
#      require a reasonably recent kernel (5.x or higher).
# What to observe: the version number at the start of the line.
uname -r
```

**Step 2 — Check whether the kernel was compiled with eBPF support.** This
confirms that the technology is available on your system, regardless of whether
or not you have a cluster.

```bash
# What it does: searches the kernel configuration for the BPF-related options.
# Why: it demonstrates that eBPF is a capability of the kernel itself.
# What to observe: lines with CONFIG_BPF=y and CONFIG_BPF_SYSCALL=y (the "y" = enabled).
grep -E 'CONFIG_BPF(_SYSCALL)?=' /boot/config-"$(uname -r)"
```

**Step 3 — (Optional) List already-loaded eBPF programs.** If you have the
`bpftool` tool installed, you can see the eBPF programs the system already has
loaded. We won't install anything now; it's just to *see* the concept.

```bash
# What it does: lists the eBPF programs currently loaded in the kernel.
# Why: it shows that "programs inside the kernel" is a real, tangible thing.
# What to observe: each entry is an eBPF program; look at its "type" (tracepoint,
#               kprobe, etc.), which corresponds to the type of hook that invokes it.
sudo bpftool prog show
```

> **Important:** none of the above is Kubernetes or Tetragon. They are **Linux
> system** commands that confirm eBPF is a kernel layer. In module 04 we'll
> install Tetragon, which will be the one loading its own eBPF programs.

---

## Observation

What you should see and what it means:

- **`uname -r`** returns something like `6.5.0-21-generic`. The number indicates
  the kernel version. **Observe** that this is operating-system information, not
  cluster information: eBPF is measured at the kernel level.
- **`grep ... CONFIG_BPF`** shows `CONFIG_BPF=y` and `CONFIG_BPF_SYSCALL=y`. The
  `=y` means "compiled into the kernel". **What is happening:** the kernel comes
  out of the box with the eBPF machinery (the virtual machine, the verifier and
  the `bpf()` syscall to load programs).
- **`bpftool prog show`** (if you ran it) lists eBPF programs already present.
  **Observe** the type column: each program is associated with a specific kernel
  **hook**. That is, literally, "logic plugged into points of the kernel" that
  the Concept section talks about.

The common thread: in the three steps you **never** modified the kernel. You
only queried a capability that was already there. That is the essence of eBPF:
**observe without modifying.**

---

## Exercise

Test the separation of layers. For each statement, decide whether it's **True
(T)** or **False (F)** and justify in one sentence. Then check against the
Solution section.

1. You need a Kubernetes cluster for eBPF to work.
2. eBPF modifies the kernel source code and that's why you have to reboot the
   machine after loading a program.
3. The eBPF verifier can reject a program before executing it.
4. Tetragon is another name for eBPF.
5. An eBPF program runs in kernel space, but a user-space tool can read what it
   observes through a map.

Extra challenge: classify each of these concepts into a **single** category
(`eBPF`, `Kubernetes` or `Tetragon`): *Pod*, *verifier*, *TracingPolicy*,
*kernel hook*, *Namespace*.

---

## Challenge

> This conceptual module doesn't have a practical challenge with a hidden
> solution on the platform (`challengeSlugs: []`). The self-assessment challenge
> is the following.

**Explain, in your own words and in 3–4 sentences, to someone who only knows
Kubernetes superficially:** why eBPF can observe what a container does even if
the application inside doesn't collaborate, and why that is safe for the system.

Your explanation should mention, at least: (a) that eBPF acts in the **kernel**,
where all of the container's actions pass through; (b) that it **doesn't
modify** the kernel, but hooks into **hooks**; and (c) that the **verifier** and
the **sandbox** guarantee that an eBPF program can't hang the machine.

---

## Solution

**Self-assessment (T/F):**

1. **False.** eBPF is a **Linux kernel** technology. It works on any Linux
   machine, with or without Kubernetes. Kubernetes is an independent
   orchestration layer.
2. **False.** eBPF does **not** modify the kernel code nor require a reboot. It
   **hooks** into existing hooks and programs are loaded on the fly.
3. **True.** The **verifier** analyzes the program before loading it and
   **rejects** it if it can't guarantee that it terminates and that it doesn't
   access improper memory.
4. **False.** Tetragon **uses** eBPF; it is not eBPF. eBPF is the base
   technology; Tetragon is a tool built on top that adds the Kubernetes context.
5. **True.** The program runs in **kernel space** and publishes what it observes
   to a **map**; a **user-space** tool reads it.

**Classification (a single category per concept):**

- *Pod* → `Kubernetes`
- *verifier* → `eBPF`
- *TracingPolicy* → `Tetragon`
- *kernel hook* → `eBPF`
- *Namespace* → `Kubernetes`

**Challenge model:** eBPF runs in the **kernel**, the point through which all of
a container's actions pass (opening files, launching processes, sending
packets). Because it observes from there, it doesn't depend on the application
collaborating nor can it be dodged from inside the container. And it is safe
because eBPF **doesn't rewrite** the kernel: it hooks into **hooks** and each
program goes through a **verifier** and runs in a bounded **sandbox**, so it
can't enter infinite loops or touch memory that isn't its own.

---

## Reflection

**What you learned:**

- **eBPF** is a **Linux kernel** technology that runs safe and verified programs
  inside the kernel to **observe** system events.
- It observes **without modifying** the kernel thanks to four pieces: **hooks**
  (where it attaches), **verifier** (what's allowed to load), **sandbox**
  (isolated execution) and **maps** (how the data reaches user space).
- The project's three layers are **distinct** and each concept falls into a
  **single** category: **eBPF** (kernel), **Kubernetes** (orchestration) and
  **Tetragon** (a tool built on top of eBPF). Confusing them is the number-one
  source of misunderstandings in runtime security.

**Why separating the layers matters:** when in module 05 you see events with
`process_exec`, you'll know that the *mechanism* that captured them is eBPF, that
the *context data* (Pod, Namespace, labels) is contributed by Kubernetes, and
that the one that joins both and presents it to you is Tetragon. Each question
("why do I see this?", "how do I filter by Pod?", "how do I block it?") has an
answer in a specific layer.

**Next step:** in **module 04 — Tetragon installation** you'll install Tetragon
via Helm and the `tetra` CLI. There you'll see, in practice, a tool that
**loads eBPF programs** onto your cluster. With what's in this module, it'll stop
looking like magic: you'll know exactly which layer does what.
