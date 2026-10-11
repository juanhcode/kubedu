---
slug: "03-ebpf-intro"
order: 3
title: "Introducción a eBPF"
difficulty: "BEGINNER"
objective: "Describir qué es eBPF y cómo observa el kernel sin modificarlo, distinguiéndolo con claridad de Kubernetes y de Tetragon."
prerequisites: []
technologyCategory:
  - "eBPF"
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
        Objetivo del módulo: describir qué es eBPF y cómo observa el kernel de
        Linux sin modificarlo, y separarlo con claridad de Kubernetes
        (orquestación) y de Tetragon (herramienta construida sobre eBPF).
    - type: prose
      text: >-
        Conceptos: eBPF, kernel de Linux, espacio de usuario vs. espacio de
        kernel, hooks, verificador de eBPF, sandbox, mapas de eBPF. Cada
        concepto de este módulo pertenece a una sola categoría: eBPF.
    - type: techBadge
      category: "eBPF"
    - type: heading
      level: 2
      text: "Contexto"
    - type: prose
      text: >-
        En el módulo 01 vimos qué es la seguridad en tiempo de ejecución:
        observar lo que de verdad ocurre mientras tus contenedores corren. Pero
        quedó una pregunta abierta: ¿cómo se observa eso sin ralentizar el
        sistema y sin tener que confiar en que cada aplicación "se chive" de lo
        que hace?
    - type: prose
      text: >-
        La respuesta no está en Kubernetes ni en ninguna herramienta de
        seguridad concreta. Está una capa más abajo: en el kernel de Linux, el
        programa que controla el hardware, los procesos, los ficheros y la red.
        Todo lo que hace un contenedor pasa, antes o después, por el kernel.
    - type: prose
      text: >-
        El problema histórico es que extender el kernel era caro y arriesgado:
        había que escribir un módulo de kernel en C, cargarlo con privilegios
        máximos y rezar para que un error no tumbara toda la máquina. eBPF cambió
        esa ecuación. Es la tecnología que permite observar el kernel de forma
        segura, y es la base sobre la que se construye Tetragon.
    - type: callout
      variant: info
      text: >-
        Categoría del concepto: eBPF. El kernel de Linux es anterior e
        independiente de Kubernetes: existe en cualquier máquina Linux, tengas o
        no un clúster.
    - type: heading
      level: 2
      text: "Concepto"
    - type: heading
      level: 3
      text: "Qué es eBPF"
    - type: prose
      text: >-
        eBPF (de extended Berkeley Packet Filter) es una tecnología del kernel
        de Linux que permite ejecutar pequeños programas dentro del kernel, de
        forma segura, en respuesta a eventos del propio sistema: la ejecución de
        un proceso, la apertura de un fichero, una syscall o la llegada de un
        paquete de red. En una frase: eBPF te deja enchufar lógica en puntos
        concretos del kernel para observar (o reaccionar a) lo que pasa, sin
        cambiar el código del kernel ni reiniciar la máquina.
    - type: heading
      level: 3
      text: "Cómo observa el kernel SIN modificarlo"
    - type: prose
      text: >-
        Esta es la idea central del módulo. eBPF no parchea ni reescribe el
        kernel. En su lugar se apoya en cuatro piezas:
    - type: list
      ordered: true
      items:
        - "Hooks (puntos de enganche). El kernel expone puntos bien definidos —tracepoints, kprobes, syscalls, hooks de red— donde se puede colgar un programa eBPF. El flujo del kernel no se altera: solo se le añade un observador."
        - "Verificador (verifier). Antes de permitir que un programa eBPF se cargue, el kernel lo analiza: comprueba que termina siempre (no tiene bucles sin fin), que no accede a memoria fuera de sus límites y que no puede colgar el sistema. Si no pasa, se rechaza."
        - "Sandbox (ejecución aislada). Un programa eBPF corre en un entorno restringido dentro del kernel: solo puede llamar a un conjunto acotado de funciones auxiliares (helpers) y solo puede tocar la memoria que el verificador aprobó."
        - "Mapas (maps). Para comunicar lo observado al espacio de usuario, eBPF usa estructuras de datos llamadas mapas. El programa en el kernel escribe eventos o contadores; un proceso de usuario los lee."
    - type: prose
      text: >-
        El resultado: observación de bajo coste, segura y verificada,
        directamente en la fuente (el kernel), sin modificar el kernel y sin
        pedirle permiso a la aplicación que estás observando.
    - type: heading
      level: 3
      text: "Espacio de kernel vs. espacio de usuario"
    - type: prose
      text: >-
        Linux separa dos mundos: el espacio de kernel (privilegiado, controla el
        hardware) y el espacio de usuario (donde corren tus procesos y
        contenedores). eBPF es especial porque su lógica se ejecuta en el espacio
        de kernel —justo donde ocurren los eventos— pero es cargada y leída desde
        el espacio de usuario por herramientas normales. Esa posición
        privilegiada es lo que hace que la observación sea completa y difícil de
        evadir.
    - type: heading
      level: 3
      text: "Lo que eBPF NO es (separación de capas)"
    - type: prose
      text: >-
        Es el punto más importante del módulo: cada concepto cae en exactamente
        una categoría. eBPF es una tecnología del kernel de Linux (categoría
        eBPF) que vive en cada máquina/nodo. Kubernetes es el orquestador que
        programa y gestiona contenedores sobre un conjunto de nodos y no observa
        el kernel (categoría Kubernetes). Tetragon es una herramienta de runtime
        security construida sobre eBPF que carga programas eBPF y los conecta con
        la identidad de Kubernetes (categoría Tetragon).
    - type: list
      ordered: false
      items:
        - "eBPF existe sin Kubernetes. Puedes usar eBPF en un portátil Linux sin ningún clúster."
        - "Kubernetes no observa el kernel. Decide dónde y cómo corren los contenedores; no sabe, por sí mismo, qué syscalls ejecuta un proceso."
        - "Tetragon no es eBPF. Tetragon usa eBPF, igual que una app usa una librería, y le añade el contexto de Kubernetes."
    - type: callout
      variant: tip
      text: >-
        Regla mental: eBPF = capa del kernel. Kubernetes = capa de orquestación.
        Tetragon = herramienta encima de eBPF. Tres capas distintas, tres
        categorías distintas.
    - type: heading
      level: 2
      text: "Hands-on"
    - type: prose
      text: >-
        Este módulo es conceptual, así que el Hands-on es opcional y de solo
        lectura: sirve para ver que eBPF es una capa del kernel independiente de
        Kubernetes y de Tetragon. No instala nada ni cambia tu sistema. Si no
        estás en Linux, puedes leer los comandos y sus resultados esperados sin
        ejecutarlos.
    - type: command
      command: "uname -r"
      explanation: >-
        Paso 1 — Muestra la versión del kernel de Linux en ejecución. eBPF es
        una característica del kernel; las features modernas requieren un kernel
        razonablemente reciente (5.x o superior).
      expectedResult: "Algo como 6.5.0-21-generic. Es información del sistema operativo, no de un clúster."
    - type: command
      command: 'grep -E ''CONFIG_BPF(_SYSCALL)?='' /boot/config-"$(uname -r)"'
      explanation: >-
        Paso 2 — Busca en la configuración del kernel las opciones relacionadas
        con BPF. Demuestra que eBPF es una capacidad del propio kernel.
      expectedResult: "Líneas con CONFIG_BPF=y y CONFIG_BPF_SYSCALL=y (el =y significa compilado dentro del kernel)."
    - type: command
      command: "sudo bpftool prog show"
      explanation: >-
        Paso 3 (opcional) — Lista los programas eBPF cargados actualmente en el
        kernel. Muestra que 'programas dentro del kernel' es algo real; fíjate en
        la columna type (tracepoint, kprobe, etc.), que corresponde al hook que
        lo invoca.
      expectedResult: "Cada entrada es un programa eBPF ya cargado en el sistema."
    - type: callout
      variant: warning
      text: >-
        Nada de lo anterior es Kubernetes ni Tetragon. Son comandos del sistema
        Linux que confirman que eBPF es una capa del kernel. En el módulo 04
        instalaremos Tetragon, que será el que cargue sus propios programas eBPF.
    - type: heading
      level: 2
      text: "Observación"
    - type: prose
      text: >-
        El hilo conductor: en los tres pasos nunca modificaste el kernel. Solo
        consultaste una capacidad que ya estaba ahí. uname -r mide la versión del
        kernel; grep CONFIG_BPF muestra que la maquinaria de eBPF (máquina
        virtual, verificador y syscall bpf()) viene de fábrica; bpftool prog show
        lista programas ya enganchados a hooks concretos. Esa es la esencia de
        eBPF: observar sin modificar.
    - type: heading
      level: 2
      text: "Ejercicio"
    - type: prose
      text: >-
        Pon a prueba la separación de capas. Para cada afirmación, decide si es
        Verdadera (V) o Falsa (F) y justifica en una frase. Comprueba luego con
        la sección Solución.
    - type: list
      ordered: true
      items:
        - "Necesitas un clúster de Kubernetes para que eBPF funcione."
        - "eBPF modifica el código fuente del kernel y por eso hay que reiniciar la máquina tras cargar un programa."
        - "El verificador de eBPF puede rechazar un programa antes de ejecutarlo."
        - "Tetragon es otro nombre para eBPF."
        - "Un programa eBPF se ejecuta en el espacio de kernel, pero una herramienta de espacio de usuario puede leer lo que observa a través de un mapa."
    - type: prose
      text: >-
        Reto extra: clasifica cada concepto en una sola categoría (eBPF,
        Kubernetes o Tetragon): Pod, verificador, TracingPolicy, hook del kernel,
        Namespace.
    - type: heading
      level: 2
      text: "Solución"
    - type: prose
      text: "Autoevaluación (V/F):"
    - type: list
      ordered: true
      items:
        - "Falsa. eBPF es una tecnología del kernel de Linux. Funciona en cualquier máquina Linux, con o sin Kubernetes."
        - "Falsa. eBPF no modifica el código del kernel ni requiere reiniciar. Se engancha a hooks existentes y los programas se cargan en caliente."
        - "Verdadera. El verificador analiza el programa antes de cargarlo y lo rechaza si no puede garantizar que termina y que no accede a memoria indebida."
        - "Falsa. Tetragon usa eBPF; no es eBPF. eBPF es la tecnología base; Tetragon es una herramienta construida encima."
        - "Verdadera. El programa corre en el espacio de kernel y publica lo observado en un mapa; una herramienta de espacio de usuario lo lee."
    - type: prose
      text: >-
        Clasificación (una sola categoría por concepto): Pod → Kubernetes;
        verificador → eBPF; TracingPolicy → Tetragon; hook del kernel → eBPF;
        Namespace → Kubernetes.
    - type: heading
      level: 2
      text: "Reflexión"
    - type: prose
      text: "Qué aprendiste:"
    - type: list
      ordered: false
      items:
        - "eBPF es una tecnología del kernel de Linux que ejecuta programas seguros y verificados dentro del kernel para observar eventos del sistema."
        - "Observa sin modificar el kernel gracias a cuatro piezas: hooks, verificador, sandbox y mapas."
        - "Las tres capas del proyecto son distintas y cada concepto cae en una sola categoría: eBPF (kernel), Kubernetes (orquestación) y Tetragon (herramienta construida sobre eBPF)."
    - type: prose
      text: >-
        Siguiente paso: en el módulo 04 — Instalación de Tetragon instalarás
        Tetragon vía Helm y la CLI tetra. Verás, en la práctica, a una
        herramienta que carga programas eBPF sobre tu clúster.
  lab: []
---

# Introducción a eBPF

> **Objetivo del módulo:** describir qué es **eBPF** y cómo observa el kernel de
> Linux **sin modificarlo**, y separarlo con claridad de Kubernetes (orquestación)
> y de Tetragon (herramienta construida sobre eBPF).

**Conceptos:** eBPF, kernel de Linux, espacio de usuario vs. espacio de kernel,
hooks, verificador de eBPF, sandbox, mapas de eBPF.

Cada concepto de este módulo pertenece a **una sola** categoría: `eBPF`.
Verás por qué eso importa en la sección de Reflexión.

**Prerrequisitos:** este módulo es conceptual y de nivel `BEGINNER`. No necesitas
tener nada instalado todavía. Basta con los módulos anteriores (01 Introducción
a Runtime Security y 02 Preparación del entorno). Los comandos de la sección
Hands-on son **opcionales** y de solo lectura.

---

## Contexto

En el módulo 01 vimos **qué** es la seguridad en tiempo de ejecución: observar lo
que de verdad ocurre mientras tus contenedores corren. Pero quedó una pregunta
abierta: **¿cómo** se observa eso sin ralentizar el sistema y sin tener que
confiar en que cada aplicación "se chive" de lo que hace?

La respuesta no está en Kubernetes ni en ninguna herramienta de seguridad
concreta. Está una capa más abajo: en el **kernel de Linux**, el programa que
controla el hardware, los procesos, los ficheros y la red. Todo lo que hace un
contenedor (abrir un fichero, lanzar un proceso, enviar un paquete) pasa, antes
o después, por el kernel.

El problema histórico es que **extender el kernel era caro y arriesgado**: había
que escribir un módulo de kernel en C, cargarlo con privilegios máximos y rezar
para que un error no tumbara toda la máquina. **eBPF** cambió esa ecuación. Es la
tecnología que permite observar el kernel de forma segura, y es la base sobre la
que se construye Tetragon (que verás en el módulo 04). Antes de instalar nada,
conviene entender esta capa.

> **Categoría del concepto:** `eBPF`. Nota que el kernel de Linux es anterior e
> independiente de Kubernetes: existe en cualquier máquina Linux, tengas o no un
> clúster.

---

## Concepto

### Qué es eBPF

**eBPF** (de *extended Berkeley Packet Filter*) es una tecnología del **kernel de
Linux** que permite ejecutar pequeños programas **dentro del kernel**, de forma
segura, en respuesta a eventos del propio sistema. Esos eventos pueden ser la
ejecución de un proceso, la apertura de un fichero, una llamada al sistema
(*syscall*) o la llegada de un paquete de red.

Dicho en una frase: **eBPF te deja "enchufar" lógica en puntos concretos del
kernel para observar (o reaccionar a) lo que pasa, sin cambiar el código del
kernel ni reiniciar la máquina.**

### Cómo observa el kernel SIN modificarlo

Esta es la idea central del módulo. eBPF **no parchea ni reescribe** el kernel.
En su lugar:

1. **Hooks (puntos de enganche).** El kernel expone puntos bien definidos
   —*tracepoints*, *kprobes*, *syscalls*, hooks de red— donde se puede "colgar"
   un programa eBPF. Cuando el kernel llega a ese punto durante su ejecución
   normal, invoca tu programa. El flujo del kernel no se altera: solo se le
   añade un observador.
2. **Verificador (verifier).** Antes de permitir que un programa eBPF se cargue,
   el kernel lo analiza con un **verificador**. Este comprueba que el programa
   **termina siempre** (no tiene bucles sin fin), que no accede a memoria fuera
   de sus límites y que no puede colgar el sistema. Si no pasa la verificación,
   **se rechaza** y nunca llega a ejecutarse.
3. **Sandbox (ejecución aislada).** Un programa eBPF corre en un entorno
   restringido dentro del kernel: solo puede llamar a un conjunto acotado de
   funciones auxiliares (*helpers*) y solo puede tocar la memoria que el
   verificador aprobó. Es, en la práctica, una **máquina virtual** diminuta y
   acotada que vive en el kernel.
4. **Mapas (maps).** Para comunicar lo observado al **espacio de usuario** (tus
   herramientas), eBPF usa estructuras de datos llamadas **mapas**. El programa
   en el kernel escribe eventos o contadores en un mapa; un proceso de usuario
   los lee. Así, el kernel observa y una herramienta en espacio de usuario
   recibe la información, sin que el kernel tenga que confiar en la aplicación
   observada.

El resultado: observación **de bajo coste, segura y verificada**, directamente en
la fuente (el kernel), sin modificar el kernel y sin pedirle permiso a la
aplicación que estás observando.

### Espacio de kernel vs. espacio de usuario

Linux separa dos mundos: el **espacio de kernel** (privilegiado, controla el
hardware) y el **espacio de usuario** (donde corren tus procesos y contenedores).
eBPF es especial porque su lógica se ejecuta **en el espacio de kernel** —justo
donde ocurren los eventos— pero es cargada y leída **desde el espacio de usuario**
por herramientas normales. Esa posición privilegiada es lo que hace que la
observación sea completa y difícil de evadir.

### En producción

En producción, eBPF es la base de observabilidad, redes y seguridad de muchas
plataformas modernas (balanceo de carga, monitorización de red, detección de
amenazas). Para este proyecto, lo relevante es que **Tetragon usa eBPF** para
observar el runtime. Entender eBPF aquí hace que todo lo que viene después deje
de ser "magia".

### Lo que eBPF NO es (separación de capas)

Esta tabla fija la frontera entre las tres tecnologías del proyecto. Es el punto
más importante del módulo (Requisito 18: cada concepto tiene **exactamente una**
categoría).

| Capa | Qué es | Categoría | Dónde vive |
| --- | --- | --- | --- |
| **eBPF** | Tecnología del kernel de Linux para ejecutar programas seguros y verificados dentro del kernel y observar eventos del sistema. | `eBPF` | Kernel de Linux (en cada máquina/nodo) |
| **Kubernetes** | Orquestador que programa y gestiona contenedores (Pods) sobre un conjunto de nodos. **No** observa el kernel. | `Kubernetes` | Plano de control + nodos del clúster |
| **Tetragon** | Herramienta de runtime security **construida sobre eBPF** que carga programas eBPF, los conecta con la identidad de Kubernetes y te entrega eventos legibles. | `Tetragon` | Agente que corre en los nodos |

Puntos clave para no confundir responsabilidades:

- **eBPF existe sin Kubernetes.** Puedes usar eBPF en un portátil Linux sin
  ningún clúster. Kubernetes **no** es un requisito de eBPF.
- **Kubernetes no observa el kernel.** Kubernetes decide *dónde* y *cómo* corren
  los contenedores; no sabe, por sí mismo, qué syscalls ejecuta un proceso.
- **Tetragon no es eBPF.** Tetragon **usa** eBPF, igual que una app usa una
  librería. eBPF es la tecnología de base; Tetragon es una herramienta que se
  apoya en ella y le añade el contexto de Kubernetes (Pod, Namespace, labels).

Regla mental: **eBPF = capa del kernel. Kubernetes = capa de orquestación.
Tetragon = herramienta encima de eBPF.** Tres capas distintas, tres categorías
distintas.

---

## Hands-on

Este módulo es conceptual, así que el Hands-on es **opcional y de solo lectura**:
sirve para *ver* que eBPF es una capa del kernel independiente de Kubernetes y de
Tetragon. No instala nada ni cambia tu sistema. Si no estás en Linux (por ejemplo
en macOS o Windows), puedes **leer** los comandos y sus resultados esperados sin
ejecutarlos; los retomaremos sobre el clúster en los módulos siguientes.

**Paso 1 — Comprueba la versión del kernel.** eBPF vive en el kernel, no en
Kubernetes. Lo primero es saber qué kernel tienes.

```bash
# Qué hace: muestra la versión del kernel de Linux en ejecución.
# Por qué: eBPF es una característica del kernel; las features modernas de eBPF
#          requieren un kernel razonablemente reciente (5.x o superior).
# Qué observar: el número de versión del kernel al inicio de la línea.
uname -r
```

**Paso 2 — Comprueba si el kernel se compiló con soporte de eBPF.** Esto confirma
que la tecnología está disponible en tu sistema, al margen de que tengas o no un
clúster.

```bash
# Qué hace: busca en la configuración del kernel las opciones relacionadas con BPF.
# Por qué: demuestra que eBPF es una capacidad del propio kernel.
# Qué observar: líneas con CONFIG_BPF=y y CONFIG_BPF_SYSCALL=y (el "y" = activado).
grep -E 'CONFIG_BPF(_SYSCALL)?=' /boot/config-"$(uname -r)"
```

**Paso 3 — (Opcional) Lista programas eBPF ya cargados.** Si tienes la
herramienta `bpftool` instalada, puedes ver los programas eBPF que el sistema ya
tiene cargados. No instalaremos nada ahora; es solo para *ver* el concepto.

```bash
# Qué hace: lista los programas eBPF cargados actualmente en el kernel.
# Por qué: muestra que "programas dentro del kernel" es algo real y palpable.
# Qué observar: cada entrada es un programa eBPF; fíjate en su "type" (tracepoint,
#               kprobe, etc.), que corresponde al tipo de hook que lo invoca.
sudo bpftool prog show
```

> **Importante:** nada de lo anterior es Kubernetes ni Tetragon. Son comandos del
> **sistema Linux** que confirman que eBPF es una capa del kernel. En el módulo
> 04 instalaremos Tetragon, que será el que cargue sus propios programas eBPF.

---

## Observación

Qué deberías ver y qué significa:

- **`uname -r`** devuelve algo como `6.5.0-21-generic`. El número indica la
  versión del kernel. **Observa** que esto es información del sistema operativo,
  no de un clúster: eBPF se mide a nivel de kernel.
- **`grep ... CONFIG_BPF`** muestra `CONFIG_BPF=y` y `CONFIG_BPF_SYSCALL=y`. El
  `=y` significa "compilado dentro del kernel". **Qué está ocurriendo:** el
  kernel trae de fábrica la maquinaria de eBPF (la máquina virtual, el
  verificador y la syscall `bpf()` para cargar programas).
- **`bpftool prog show`** (si lo ejecutaste) lista programas eBPF ya presentes.
  **Observa** la columna de tipo: cada programa está asociado a un **hook**
  concreto del kernel. Eso es, literalmente, "lógica enchufada a puntos del
  kernel" de la que habla la sección Concepto.

El hilo conductor: en los tres pasos **nunca** modificaste el kernel. Solo
consultaste una capacidad que ya estaba ahí. Esa es la esencia de eBPF:
**observar sin modificar.**

---

## Ejercicio

Pon a prueba la separación de capas. Para cada afirmación, decide si es
**Verdadera (V)** o **Falsa (F)** y justifica en una frase. Comprueba luego con
la sección Solución.

1. Necesitas un clúster de Kubernetes para que eBPF funcione.
2. eBPF modifica el código fuente del kernel y por eso hay que reiniciar la
   máquina tras cargar un programa.
3. El verificador de eBPF puede rechazar un programa antes de ejecutarlo.
4. Tetragon es otro nombre para eBPF.
5. Un programa eBPF se ejecuta en el espacio de kernel, pero una herramienta de
   espacio de usuario puede leer lo que observa a través de un mapa.

Reto extra: clasifica cada uno de estos conceptos en **una sola** categoría
(`eBPF`, `Kubernetes` o `Tetragon`): *Pod*, *verificador*, *TracingPolicy*,
*hook del kernel*, *Namespace*.

---

## Challenge

> Este módulo conceptual no tiene un challenge práctico con solución oculta en la
> plataforma (`challengeSlugs: []`). El reto de autoevaluación es el siguiente.

**Explica, con tus propias palabras y en 3–4 frases, a alguien que solo conoce
Kubernetes por encima:** por qué eBPF puede observar lo que hace un contenedor
aunque la aplicación de dentro no colabore, y por qué eso es seguro para el
sistema.

Tu explicación debería mencionar, al menos: (a) que eBPF actúa en el **kernel**,
por donde pasan todas las acciones del contenedor; (b) que **no modifica** el
kernel, sino que se engancha a **hooks**; y (c) que el **verificador** y el
**sandbox** garantizan que un programa eBPF no pueda colgar la máquina.

---

## Solución

**Autoevaluación (V/F):**

1. **Falsa.** eBPF es una tecnología del **kernel de Linux**. Funciona en
   cualquier máquina Linux, con o sin Kubernetes. Kubernetes es una capa de
   orquestación independiente.
2. **Falsa.** eBPF **no** modifica el código del kernel ni requiere reiniciar.
   Se **engancha** a hooks existentes y los programas se cargan en caliente.
3. **Verdadera.** El **verificador** analiza el programa antes de cargarlo y lo
   **rechaza** si no puede garantizar que termina y que no accede a memoria
   indebida.
4. **Falsa.** Tetragon **usa** eBPF; no *es* eBPF. eBPF es la tecnología base;
   Tetragon es una herramienta construida encima que añade el contexto de
   Kubernetes.
5. **Verdadera.** El programa corre en el **espacio de kernel** y publica lo
   observado en un **mapa**; una herramienta de **espacio de usuario** lo lee.

**Clasificación (una sola categoría por concepto):**

- *Pod* → `Kubernetes`
- *verificador* → `eBPF`
- *TracingPolicy* → `Tetragon`
- *hook del kernel* → `eBPF`
- *Namespace* → `Kubernetes`

**Modelo del challenge:** eBPF se ejecuta en el **kernel**, el punto por el que
pasan todas las acciones de un contenedor (abrir ficheros, lanzar procesos,
enviar paquetes). Como observa desde ahí, no depende de que la aplicación
colabore ni puede ser esquivado desde dentro del contenedor. Y es seguro porque
eBPF **no reescribe** el kernel: se engancha a **hooks** y cada programa pasa por
un **verificador** y corre en un **sandbox** acotado, de modo que no puede entrar
en bucles infinitos ni tocar memoria que no le corresponde.

---

## Reflexión

**Qué aprendiste:**

- **eBPF** es una tecnología del **kernel de Linux** que ejecuta programas
  seguros y verificados dentro del kernel para **observar** eventos del sistema.
- Observa **sin modificar** el kernel gracias a cuatro piezas: **hooks**
  (dónde se engancha), **verificador** (qué se permite cargar), **sandbox**
  (ejecución aislada) y **mapas** (cómo llegan los datos al espacio de usuario).
- Las tres capas del proyecto son **distintas** y cada concepto cae en **una
  sola** categoría: **eBPF** (kernel), **Kubernetes** (orquestación) y
  **Tetragon** (herramienta construida sobre eBPF). Confundirlas es la fuente
  número uno de malentendidos en runtime security.

**Por qué importa separar las capas:** cuando en el módulo 05 veas eventos con
`process_exec`, sabrás que el *mecanismo* que los capturó es eBPF, que el *dato
de contexto* (Pod, Namespace, labels) lo aporta Kubernetes, y que quien une
ambos y te lo presenta es Tetragon. Cada pregunta ("¿por qué veo esto?",
"¿cómo filtro por Pod?", "¿cómo lo bloqueo?") tiene respuesta en una capa
concreta.

**Siguiente paso:** en el **módulo 04 — Instalación de Tetragon** instalarás
Tetragon vía Helm y la CLI `tetra`. Ahí verás, en la práctica, a una herramienta
que **carga programas eBPF** sobre tu clúster. Con lo de este módulo, dejará de
parecer magia: sabrás exactamente qué capa hace qué.
