---
slug: "01-introduction"
order: 1
title: "Introducción a Runtime Security"
difficulty: "BEGINNER"
objective: "Explicar qué es la seguridad en tiempo de ejecución (runtime security) y por qué importa en Kubernetes, y describir a alto nivel qué aporta Tetragon."
prerequisites:
  - "Interés por la seguridad y la observabilidad en Kubernetes."
  - "No se requiere conocimiento previo: todos los términos se definen antes de usarlos."
technologyCategory:
  - "Kubernetes"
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
        Este es un módulo conceptual: no instalas nada todavía. Construyes el
        mapa mental que vas a usar en los 14 módulos siguientes. Al terminar
        podrás explicar con tus palabras qué es la seguridad en tiempo de
        ejecución (runtime security) y por qué importa específicamente en
        Kubernetes, y describirás a alto nivel qué papel juega Tetragon.
    - type: heading
      level: 2
      text: "Conceptos"
    - type: prose
      text: >-
        En este módulo aparecen tres conceptos. Cada concepto pertenece a
        exactamente una categoría tecnológica; mantenerlos separados desde el
        principio evita confundir responsabilidades más adelante.
    - type: list
      ordered: false
      items:
        - "Runtime security (Kubernetes): vigilar lo que de verdad ocurre mientras tus workloads se ejecutan en el clúster."
        - "Workload — Pod/contenedor (Kubernetes): la unidad que Kubernetes ejecuta y a la que queremos observar en ejecución."
        - "Tetragon (Tetragon): la herramienta que observa (y opcionalmente bloquea) ese comportamiento en tiempo de ejecución."
    - type: callout
      variant: info
      text: >-
        runtime security y workload son conceptos de Kubernetes (el qué y el
        dónde). Tetragon es la herramienta que resuelve el problema (el con
        qué). eBPF —el mecanismo del kernel que usa Tetragon por debajo— se
        trata en el módulo 03, no aquí, para no mezclar capas.
    - type: techBadge
      category: "Kubernetes"
    - type: techBadge
      category: "Tetragon"
    - type: heading
      level: 2
      text: "Contexto"
    - type: prose
      text: >-
        Imagina que despliegas una aplicación en Kubernetes. Pasa los controles
        previos: la imagen fue escaneada, los manifiestos revisados, los
        permisos acotados. Todo eso es seguridad antes de ejecutar: útil, pero
        incompleta.
    - type: prose
      text: >-
        El problema aparece después, cuando el contenedor ya está vivo. Una
        dependencia comprometida abre una shell. Un proceso lee /etc/passwd. Un
        binario que nadie esperaba establece una conexión de red hacia fuera.
        Nada de esto viola el manifiesto que revisaste: ocurre en tiempo de
        ejecución, y la mayoría de controles previos sencillamente no lo ven.
    - type: prose
      text: "En Kubernetes esto se agrava por tres motivos concretos:"
    - type: list
      ordered: false
      items:
        - "Los Pods son efímeros. Un Pod (la unidad mínima que Kubernetes ejecuta) nace, muere y se recrea constantemente. Cuando investigas un incidente, puede que el Pod culpable ya no exista."
        - "Hay muchos nodos. Un nodo es una máquina del clúster. Lo que corre en ella no es obvio desde kubectl sin herramientas adecuadas."
        - "La identidad no es la IP. La IP de un Pod cambia al recrearse, así que quién hizo qué no se puede anclar a una dirección de red (esto lo demostrarás en el módulo 07)."
    - type: prose
      text: >-
        Por eso necesitamos mirar lo que de verdad pasa dentro del clúster
        mientras se ejecuta. Eso es runtime security.
    - type: heading
      level: 2
      text: "Concepto"
    - type: prose
      text: >-
        Seguridad en tiempo de ejecución (runtime security) es la disciplina que
        observa el comportamiento real de los workloads mientras se ejecutan
        —qué procesos arrancan, qué ficheros se tocan, qué conexiones de red se
        abren— para detectar actividad inesperada y, opcionalmente, bloquearla.
    - type: prose
      text: "Conviene distinguir dos capas que a menudo se confunden:"
    - type: list
      ordered: false
      items:
        - "Seguridad previa al despliegue (shift-left): escaneo de imágenes, políticas de admisión, RBAC. Responde a '¿debería poder desplegarse esto?'."
        - "Seguridad en tiempo de ejecución (este proyecto): responde a '¿qué está haciendo esto AHORA que ya corre?'."
    - type: prose
      text: >-
        Ambas son complementarias. La previa reduce la superficie de ataque; la
        de runtime es tu última línea de defensa cuando algo se cuela igualmente.
        En un clúster real, runtime security responde a preguntas que de otro
        modo quedan sin contestar durante un incidente: qué proceso se ejecutó,
        en qué Pod, en qué nodo, quién lo lanzó (proceso padre) y con qué
        argumentos.
    - type: callout
      variant: tip
      text: >-
        Tetragon es una herramienta de seguridad y observabilidad en tiempo de
        ejecución para Kubernetes. Observa eventos del sistema (ejecución de
        procesos, acceso a ficheros, red) directamente desde el kernel y los
        enriquece con la identidad de Kubernetes —Pod, Namespace, Container,
        nodo— para que un evento no sea un PID suelto sino "este proceso, en
        este Pod, en este nodo".
    - type: prose
      text: "Dos ideas de Tetragon verificables contra su documentación oficial:"
    - type: list
      ordered: true
      items:
        - "Observa por defecto la vida de los procesos. Sin configurar ninguna política, Tetragon ya reporta process_exec (un proceso arranca) y process_exit (un proceso termina). Observar ficheros o red sí requiere una TracingPolicy explícita, que verás más adelante."
        - "No reemplaza a Kubernetes: lo complementa. Kubernetes orquesta los workloads; Tetragon observa su comportamiento. Son categorías distintas y en este proyecto nunca las mezclamos."
    - type: heading
      level: 2
      text: "Hands-on"
    - type: prose
      text: >-
        Este módulo es conceptual, así que el hands-on es de lectura y
        reconocimiento, no de instalación (eso llega en el módulo 02). Tu tarea
        práctica es aprender a leer la forma de un evento de Tetragon, para que
        cuando lo generes de verdad en el módulo 05 ya te resulte familiar.
    - type: callout
      variant: warning
      text: >-
        NO ejecutes este comando todavía: Tetragon se instala en el módulo 04.
        Más adelante, el comando para ver eventos en vivo será el siguiente.
    - type: command
      command: "kubectl exec -n kube-system ds/tetragon -c tetragon -- tetra getevents -o compact"
      explanation: >-
        Se conecta al agente de Tetragon y transmite (stream) los eventos de
        runtime que observa en el nodo, ya enriquecidos con metadatos de
        Kubernetes. Sin ninguna política aplicada verás solo líneas de
        process_exec y process_exit: ese es el comportamiento por defecto.
    - type: prose
      text: >-
        Con esa salida en mente, lee este evento process_exec de ejemplo
        (simplificado) y fíjate en qué información trae.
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
      text: "Observación"
    - type: prose
      text: >-
        Mira el evento de ejemplo anterior y nómbrate en voz alta cada campo.
        Esto es exactamente lo que harás con eventos reales en el módulo 05.
    - type: list
      ordered: false
      items:
        - "Qué proceso se ejecutó → binary: /bin/sh con args: -c \"cat /etc/passwd\"."
        - "Dónde ocurrió → pod: runtime-security-demo-7c9, namespace: default, container: demo, node: minikube."
        - "Quién lo lanzó → el proceso padre (parent: /usr/bin/containerd-shim)."
        - "Identidad de PID → pid: 40127."
    - type: prose
      text: >-
        En una frase: un contenedor de la aplicación demo ejecutó una shell que
        leyó el fichero de usuarios del sistema. Un evento aislado puede ser
        legítimo; el valor de runtime security es poder verlo, atribuirlo a un
        Pod y nodo concretos, y decidir si es esperado o no. A diferencia de un
        log tradicional, el evento no dice solo "se ejecutó /bin/sh": dice en
        qué Pod, en qué nodo y quién fue su padre.
    - type: heading
      level: 2
      text: "Ejercicio"
    - type: prose
      text: >-
        Sin instalar nada, resuelve estas preguntas de comprensión. Son el
        "experimenta" conceptual de este módulo. Escribe tus respuestas antes de
        abrir la solución.
    - type: list
      ordered: true
      items:
        - "Clasifica cada afirmación como seguridad previa al despliegue o en tiempo de ejecución: (a) 'Rechazamos imágenes con vulnerabilidades críticas conocidas.' (b) 'Detectamos que un Pod abrió una conexión de red inesperada mientras corría.'"
        - "Categoriza cada concepto en una sola categoría (Kubernetes, Tetragon o eBPF): Pod, Tetragon, runtime security."
        - "Predice: si instalas Tetragon y no aplicas ninguna TracingPolicy, ¿qué tipos de evento esperas ver, y cuáles no?"
    - type: heading
      level: 2
      text: "Solución"
    - type: prose
      text: "Soluciones del ejercicio:"
    - type: list
      ordered: true
      items:
        - "(a) seguridad previa al despliegue (shift-left). (b) seguridad en tiempo de ejecución."
        - "Pod → Kubernetes. Tetragon → Tetragon. runtime security → Kubernetes. (Cada concepto, exactamente una categoría.)"
        - "Con Tetragon instalado y sin TracingPolicy verás process_exec y process_exit (comportamiento por defecto). No verás eventos de acceso a ficheros ni de red: esos requieren una TracingPolicy explícita."
    - type: prose
      text: >-
        Guía del challenge conceptual: la IP de un Pod es dinámica. Al recrearse
        el Pod (algo rutinario en Kubernetes), la IP puede cambiar, así que una
        regla basada en IP deja de aplicar exactamente a quien querías proteger.
        La propiedad adecuada para identificar el workload son los labels (p. ej.
        app=payment-api), que permanecen estables ante la recreación. Lo
        demostrarás experimentalmente en el módulo 07.
    - type: heading
      level: 2
      text: "Reflexión"
    - type: prose
      text: "Qué aprendiste:"
    - type: list
      ordered: false
      items:
        - "Qué es la seguridad en tiempo de ejecución y en qué se diferencia de la seguridad previa al despliegue."
        - "Por qué importa en Kubernetes: Pods efímeros, múltiples nodos e identidad que no es la IP."
        - "Qué es Tetragon a alto nivel y que, por defecto, observa process_exec y process_exit; ficheros y red requieren una TracingPolicy."
        - "A separar conceptos por categoría: runtime security y Pod son Kubernetes; Tetragon es Tetragon; eBPF llega en el módulo 03."
    - type: prose
      text: >-
        Siguiente paso: en el módulo 02 — Preparación del entorno instalarás y
        verificarás, en orden, Docker, kubectl, Minikube y Helm, para disponer
        de un clúster local donde, a partir del módulo 04, correrá Tetragon y
        verás estos eventos de verdad.
  lab: []
  challenge:
    objective: >-
      Argumentar por qué asegurar la app de pagos bloqueando únicamente por la
      IP del Pod es un enfoque frágil en Kubernetes, e identificar qué propiedad
      del Pod sería más adecuada para identificar el workload.
    acceptanceCriteria:
      - "Explicas en 2–3 frases por qué una regla basada en la IP del Pod es frágil (la IP es dinámica y cambia al recrearse el Pod)."
      - "Identificas los labels (p. ej. app=payment-api) como la propiedad estable para identificar el workload."
      - "Relacionas el argumento con lo visto en la sección Contexto (Pods efímeros, identidad que no es la IP)."
    deliverables:
      - "Un párrafo breve (2–3 frases) con el razonamiento y la propiedad recomendada."
---

# Introducción a Runtime Security

> **Módulo 01 · Dificultad: BEGINNER**

**Objetivo:** al terminar este módulo podrás explicar con tus palabras qué es la
seguridad en tiempo de ejecución (*runtime security*) y por qué importa
específicamente en Kubernetes, y describirás a alto nivel qué papel juega
**Tetragon** en ese problema. Este es un módulo **conceptual**: no instalas nada
todavía: construyes el mapa mental que vas a usar en los 14 módulos siguientes.

## Conceptos

En este módulo aparecen tres conceptos. Cada concepto pertenece a **exactamente
una** categoría tecnológica; mantenerlos separados desde el principio evita
confundir responsabilidades más adelante.

| Concepto | Categoría | Qué es (en una frase) |
| --- | --- | --- |
| **Runtime security** | `Kubernetes` | Vigilar lo que *de verdad* ocurre mientras tus workloads se ejecutan en el clúster. |
| **Workload** (Pod/contenedor) | `Kubernetes` | La unidad que Kubernetes ejecuta y a la que queremos observar en ejecución. |
| **Tetragon** | `Tetragon` | La herramienta que observa (y opcionalmente bloquea) ese comportamiento en tiempo de ejecución. |

> **Nota sobre categorías:** `runtime security` y `workload` son conceptos de
> **Kubernetes** (el *qué* y el *dónde*). `Tetragon` es la **herramienta** que
> resuelve el problema (el *con qué*). eBPF —el mecanismo del kernel que usa
> Tetragon por debajo— se trata en el **módulo 03**, no aquí, para no mezclar
> capas.

## Prerrequisitos

- Interés por la seguridad y la observabilidad en Kubernetes.
- **No** necesitas haber usado Kubernetes antes. Cada término se define la
  primera vez que aparece.
- No necesitas ninguna herramienta instalada todavía. La preparación del entorno
  es el **módulo 02**.

---

## Contexto

> *Pedagogical_Structure → sección 1 de 8: **Contexto***

Imagina que despliegas una aplicación en Kubernetes. Pasa los controles previos:
la imagen fue escaneada, los manifiestos revisados, los permisos acotados. Todo
eso es seguridad **antes** de ejecutar: útil, pero incompleta.

El problema aparece **después**, cuando el contenedor ya está vivo. Una
dependencia comprometida abre una *shell*. Un proceso lee `/etc/passwd`. Un
binario que nadie esperaba establece una conexión de red hacia fuera. Nada de
esto viola el manifiesto que revisaste: ocurre en **tiempo de ejecución**, y la
mayoría de controles previos sencillamente no lo ven.

En Kubernetes esto se agrava por tres motivos concretos:

- **Los Pods son efímeros.** Un **Pod** (la unidad mínima que Kubernetes
  ejecuta, uno o más contenedores juntos) nace, muere y se recrea
  constantemente. Cuando investigas un incidente, puede que el Pod culpable ya
  no exista.
- **Hay muchos nodos.** Un **nodo** es una máquina del clúster. Lo que corre en
  ella no es obvio desde `kubectl` sin herramientas adecuadas.
- **La identidad no es la IP.** La IP de un Pod cambia al recrearse, así que
  "quién hizo qué" no se puede anclar a una dirección de red (esto lo
  demostrarás en el módulo 07).

Por eso necesitamos mirar lo que de verdad pasa *dentro* del clúster mientras se
ejecuta. Eso es **runtime security**.

## Concepto

> *Pedagogical_Structure → sección 2 de 8: **Concepto** · (Lesson: Conceptos / ¿Qué estás aprendiendo?)*

**Seguridad en tiempo de ejecución (*runtime security*)** es la disciplina que
observa el comportamiento real de los workloads *mientras se ejecutan* —qué
procesos arrancan, qué ficheros se tocan, qué conexiones de red se abren— para
**detectar** actividad inesperada y, opcionalmente, **bloquearla**.

Conviene distinguir dos capas que a menudo se confunden:

- **Seguridad previa al despliegue** (*shift-left*): escaneo de imágenes,
  políticas de admisión, RBAC. Responde a *"¿debería poder desplegarse esto?"*.
- **Seguridad en tiempo de ejecución** (este proyecto): responde a *"¿qué está
  haciendo esto AHORA que ya corre?"*.

Ambas son complementarias. La previa reduce la superficie de ataque; la de
runtime es tu última línea de defensa cuando algo se cuela igualmente.

**¿Cómo se aplica en producción?** En un clúster real, runtime security te da la
respuesta a preguntas que, sin ella, quedan sin contestar durante un incidente:
*¿qué proceso se ejecutó, en qué Pod, en qué nodo, quién lo lanzó (proceso
padre) y con qué argumentos?* Equipos de plataforma y seguridad lo usan para
detectar intrusiones en vivo, auditar comportamiento y aplicar enforcement sobre
workloads sensibles (por ejemplo, impedir que un servicio de pagos abra una
*shell*).

Aquí entra **Tetragon**. A alto nivel:

> **Tetragon** es una herramienta de seguridad y observabilidad en tiempo de
> ejecución para Kubernetes. Observa eventos del sistema (ejecución de procesos,
> acceso a ficheros, red) directamente desde el kernel y los enriquece con la
> identidad de Kubernetes —Pod, Namespace, Container, nodo— para que un evento
> no sea un PID suelto sino *"este proceso, en este Pod, en este nodo"*.

Dos ideas de Tetragon que vale la pena fijar desde ya, y que son **técnicamente
verificables** contra su documentación oficial:

1. **Observa por defecto la vida de los procesos.** Sin configurar ninguna
   política, Tetragon ya reporta los eventos **`process_exec`** (un proceso
   arranca) y **`process_exit`** (un proceso termina). Observar ficheros o red sí
   requiere configuración explícita (una *TracingPolicy*), que verás más
   adelante.
2. **No reemplaza a Kubernetes: lo complementa.** Kubernetes orquesta los
   workloads; Tetragon observa su comportamiento. Son categorías distintas y en
   este proyecto nunca las mezclamos.

## Hands-on

> *Pedagogical_Structure → sección 3 de 8: **Hands-on** · (Lesson: Pasos)*

Este módulo es conceptual, así que el *hands-on* es de **lectura y
reconocimiento**, no de instalación (eso llega en el módulo 02). Tu tarea
práctica es aprender a leer la **forma** de un evento de Tetragon, para que
cuando lo generes de verdad en el módulo 05 ya te resulte familiar.

Más adelante, una vez instalado Tetragon, el comando para ver eventos en vivo
será:

```bash
# (NO ejecutes esto todavía: Tetragon se instala en el módulo 04)
# Transmite los eventos de runtime observados por Tetragon.
kubectl exec -n kube-system ds/tetragon -c tetragon -- tetra getevents -o compact
```

- **Qué hace:** se conecta al agente de Tetragon y transmite (*stream*) los
  eventos de runtime que observa en el nodo.
- **Qué ocurre técnicamente:** Tetragon lee del kernel los eventos de ejecución
  de procesos y los emite ya enriquecidos con metadatos de Kubernetes.
- **Por qué se hace:** es la forma más directa de *ver con tus propios ojos* qué
  procesos nacen y mueren en tus workloads.
- **Qué debes observar:** sin ninguna política aplicada verás líneas de
  **`process_exec`** y **`process_exit`** y nada más: ese es el comportamiento
  por defecto.

Con esa salida en mente, lee este evento `process_exec` de ejemplo (simplificado)
y fíjate en qué información trae:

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

## Observación

> *Pedagogical_Structure → sección 4 de 8: **Observación** · (Lesson: Observa / ¿Qué está ocurriendo?)*

Mira el evento de ejemplo anterior y nómbrate en voz alta cada campo. Esto es
exactamente lo que harás con eventos reales en el módulo 05:

- **Qué proceso** se ejecutó → `binary: /bin/sh` con `args: -c "cat /etc/passwd"`.
- **Dónde** ocurrió → `pod: runtime-security-demo-7c9`, `namespace: default`,
  `container: demo`, `node: minikube`.
- **Quién lo lanzó** → el proceso padre (`parent: /usr/bin/containerd-shim`).
- **Identidad de PID** → `pid: 40127`.

**¿Qué está ocurriendo aquí, en una frase?** Un contenedor de la aplicación demo
ejecutó una *shell* que leyó el fichero de usuarios del sistema. Un evento aislado
puede ser legítimo; el valor de runtime security es poder **verlo**, atribuirlo a
un Pod y nodo concretos, y decidir si es esperado o no.

Fíjate en la diferencia clave respecto a un log tradicional: el evento no dice
solo *"se ejecutó /bin/sh"*; dice *en qué Pod, en qué nodo y quién fue su
padre*. Esa correlación con la identidad de Kubernetes es la aportación central
de Tetragon.

## Ejercicio

> *Pedagogical_Structure → sección 5 de 8: **Ejercicio** · (Lesson: Experimenta)*

Sin instalar nada, resuelve estas preguntas de comprensión. Son el "experimenta"
conceptual de este módulo:

1. **Clasifica cada afirmación** como seguridad *previa al despliegue* o
   *en tiempo de ejecución*:
   - a) "Rechazamos imágenes con vulnerabilidades críticas conocidas."
   - b) "Detectamos que un Pod abrió una conexión de red inesperada mientras
     corría."
2. **Categoriza cada concepto** en una sola categoría (`Kubernetes`, `Tetragon`
   o `eBPF`): *Pod*, *Tetragon*, *runtime security*.
3. **Predice:** si instalas Tetragon y **no** aplicas ninguna TracingPolicy,
   ¿qué tipos de evento esperas ver, y cuáles **no**?

Tómate un minuto y escribe tus respuestas antes de abrir la solución.

## Challenge

> *Pedagogical_Structure → sección 6 de 8: **Challenge***

**Reto conceptual (sin herramientas):**

> Un compañero propone: *"Para asegurar la app de pagos, basta con bloquear por
> la IP del Pod en el firewall."*
>
> Argumenta en 2–3 frases **por qué este enfoque es frágil en Kubernetes** y qué
> propiedad del Pod sería más adecuada para identificar el workload. (No
> necesitas saber todavía la mecánica exacta; apóyate en lo visto en el
> *Contexto*.)

Este challenge no tiene todavía una solución formal publicada en la plataforma
(se construirá junto a los challenges prácticos de los módulos siguientes), así
que compáralo con la guía de la sección *Solución*.

## Solución

> *Pedagogical_Structure → sección 7 de 8: **Solución***

**Soluciones del Ejercicio:**

1. a) seguridad **previa al despliegue** (shift-left). · b) seguridad **en
   tiempo de ejecución**.
2. *Pod* → `Kubernetes`. · *Tetragon* → `Tetragon`. · *runtime security* →
   `Kubernetes`. (Cada concepto, **exactamente una** categoría.)
3. Con Tetragon instalado y **sin** TracingPolicy verás **`process_exec`** y
   **`process_exit`** (comportamiento por defecto). **No** verás eventos de
   acceso a ficheros ni de red: esos requieren una TracingPolicy explícita.

**Guía del Challenge conceptual:**

La IP de un Pod es **dinámica**: al recrearse el Pod (algo rutinario en
Kubernetes), la IP puede cambiar, así que una regla basada en IP deja de aplicar
exactamente a quien querías proteger. La propiedad adecuada para identificar el
workload son los **labels** (p. ej. `app=payment-api`), que permanecen estables
ante la recreación. Lo demostrarás experimentalmente en el **módulo 07** y lo
usarás para escribir policies por label en los módulos de TracingPolicy.

## Reflexión

> *Pedagogical_Structure → sección 8 de 8: **Reflexión** · (Lesson: Qué aprendiste / Siguiente paso)*

**Qué aprendiste:**

- Qué es la **seguridad en tiempo de ejecución** y en qué se diferencia de la
  seguridad previa al despliegue.
- **Por qué importa en Kubernetes**: Pods efímeros, múltiples nodos e identidad
  que no es la IP.
- Qué es **Tetragon** a alto nivel y que, por defecto, observa `process_exec` y
  `process_exit`; ficheros y red requieren una TracingPolicy.
- A separar conceptos por categoría: *runtime security* y *Pod* son
  `Kubernetes`; *Tetragon* es `Tetragon`; eBPF llega en el módulo 03.

**Siguiente paso:**

Ya tienes el mapa mental. En el **módulo 02 — Preparación del entorno**
instalarás y verificarás, en orden, Docker, kubectl, Minikube y Helm, para
disponer de un clúster local donde, a partir del módulo 04, correrá Tetragon y
verás estos eventos de verdad.
