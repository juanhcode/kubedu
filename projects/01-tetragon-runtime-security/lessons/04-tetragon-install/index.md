---
slug: "04-tetragon-install"
order: 4
title: "Instalación de Tetragon"
difficulty: "BEGINNER"
objective: "Instalar Tetragon vía Helm (chart cilium/tetragon) y la CLI tetra, y verificar que el DaemonSet ejecuta un agente por nodo."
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
        Objetivo: al terminar este módulo serás capaz de instalar Tetragon en tu
        clúster usando Helm (el chart oficial cilium/tetragon), instalar la CLI
        tetra y verificar que Tetragon quedó corriendo como un DaemonSet con un
        agente por cada nodo del clúster.
    - type: prose
      text: >-
        Conceptos: Tetragon (observabilidad y seguridad en tiempo de ejecución
        basada en eBPF), Helm (gestor de paquetes de Kubernetes), DaemonSet
        (recurso de Kubernetes que garantiza una copia de un Pod en cada nodo) y
        la CLI tetra (cliente de línea de comandos para interactuar con el agente
        Tetragon).
    - type: techBadge
      category: "Tetragon"
    - type: callout
      variant: info
      text: >-
        Este módulo introduce un único concepto nuevo, Tetragon, en la categoría
        Tetragon. Helm y DaemonSet son piezas de Kubernetes que ya conoces del
        módulo 02; aquí solo las usamos como herramienta de instalación.
        Prerrequisitos: un clúster Minikube arrancado, kubectl apuntando a él y
        Helm 3 instalado (verificados en el módulo 02).
    - type: heading
      level: 2
      text: "Contexto"
    - type: prose
      text: >-
        En los módulos anteriores entendiste qué es la seguridad en tiempo de
        ejecución (01), preparaste tu entorno local (02) y viste cómo eBPF
        observa el kernel sin modificarlo (03). Hasta ahora todo fue conceptual:
        aún no hay nada escuchando dentro de tu clúster. Este módulo es el salto
        a la práctica real: vas a instalar el componente que produce los eventos
        que estudiarás durante el resto del proyecto.
    - type: prose
      text: >-
        La buena noticia: instalar Tetragon es rápido y declarativo. Usamos Helm,
        el mismo gestor de paquetes de Kubernetes que ya conoces, y en pocos
        comandos tendrás un agente corriendo en cada nodo.
    - type: heading
      level: 2
      text: "Concepto"
    - type: prose
      text: >-
        Tetragon es un componente de seguridad y observabilidad en tiempo de
        ejecución para Kubernetes, construido por el proyecto Cilium sobre eBPF.
        Observa el comportamiento de los procesos directamente en el kernel
        (ejecución de procesos, acceso a ficheros, actividad de red) y los
        correlaciona con la identidad de Kubernetes (Pod, Namespace, Container,
        labels).
    - type: prose
      text: >-
        La pieza clave de este módulo es cómo se despliega: Tetragon se instala
        como un DaemonSet. Un DaemonSet garantiza que se ejecute exactamente un
        Pod de ese tipo en cada nodo del clúster. Esto es correcto técnicamente:
        eBPF observa el kernel de la máquina en la que corre, y cada nodo tiene su
        propio kernel. Para no tener puntos ciegos, Tetragon necesita un agente en
        cada nodo.
    - type: list
      ordered: false
      items:
        - "En Minikube (un solo nodo) verás 1 agente de Tetragon."
        - "En un clúster multi-nodo como EKS (módulo 14) verás un agente por cada nodo: 3 nodos ⇒ 3 agentes."
    - type: prose
      text: >-
        En producción, este modelo de un agente por nodo da a Tetragon cobertura
        completa del clúster. Instalar vía Helm es también la forma recomendada
        porque queda versionado y reproducible. Para interactuar con los eventos
        usarás la CLI tetra, un cliente independiente del agente; en este módulo
        solo la instalas y en el módulo 05 la usarás con tetra getevents.
    - type: heading
      level: 2
      text: "Observación"
    - type: prose
      text: >-
        Instalar no es suficiente: tienes que verificar que Tetragon realmente
        está corriendo como un DaemonSet con un agente por nodo. Esta es la
        comprobación central del módulo.
    - type: command
      command: "kubectl get daemonset -n kube-system"
      explanation: >-
        Lista los DaemonSets del namespace kube-system. Observa la fila tetragon:
        las columnas DESIRED, CURRENT, READY y AVAILABLE deben coincidir con el
        número de nodos del clúster. En Minikube (1 nodo) todas valen 1.
      expectedResult: "Fila tetragon con DESIRED=CURRENT=READY=1 en Minikube (igual al número de nodos)."
    - type: command
      command: "kubectl get pods -n kube-system -o wide"
      explanation: >-
        Lista los Pods de kube-system con la columna NODE. Por cada nodo, el
        DaemonSet tiene un Pod tetragon-xxxxx. Confirma la propiedad clave: un
        agente por nodo, sin solaparse dos en el mismo nodo.
      expectedResult: "Uno o más Pods tetragon-... en estado Running con READY completo (p. ej. 1/1), cada uno en un nodo distinto."
    - type: heading
      level: 2
      text: "Ejercicio"
    - type: prose
      text: >-
        Consolida lo aprendido: cuenta los nodos con kubectl get nodes; comprueba
        que DESIRED del DaemonSet coincide con ese número; verifica que hay tantos
        Pods tetragon-... como nodos, cada uno en un nodo distinto; y responde con
        tus palabras por qué Tetragon se despliega como DaemonSet y no como un
        Deployment con una sola réplica. Pista: piensa en qué observa eBPF y dónde
        corre el código que observa.
    - type: heading
      level: 2
      text: "Challenge"
    - type: prose
      text: >-
        Imagina que amplías tu clúster de 1 a 3 nodos (algo que harás de verdad
        en el módulo 14 sobre EKS). Sin reinstalar nada, ¿cuántos agentes de
        Tetragon esperas ver tras añadir los dos nodos nuevos? ¿Qué recurso de
        Kubernetes se encarga de que los nuevos nodos también queden cubiertos, y
        qué comando usarías para confirmarlo? Escribe tu respuesta antes de mirar
        la solución.
    - type: heading
      level: 2
      text: "Solución"
    - type: prose
      text: >-
        Esperarías ver 3 agentes de Tetragon, uno por nodo. El recurso
        responsable es el DaemonSet: Kubernetes mantiene una copia del Pod en
        cada nodo. Cuando se unen nodos nuevos, el controlador del DaemonSet
        programa automáticamente un nuevo Pod tetragon-... en cada uno, sin
        reinstalar ni reconfigurar nada. Lo confirmarías con los mismos comandos
        de verificación de este módulo.
    - type: command
      command: "kubectl get daemonset tetragon -n kube-system"
      explanation: "DESIRED, CURRENT y READY pasan de 1 a 3, reflejando los nuevos nodos."
    - type: command
      command: "kubectl get pods -n kube-system -o wide"
      explanation: "Tres Pods tetragon-... en estado Running, cada uno con un nombre de nodo distinto en la columna NODE."
    - type: callout
      variant: warning
      text: >-
        Error común: pensar que hay que escalar manualmente un Deployment o
        volver a ejecutar helm install. No es necesario: el DaemonSet reacciona
        solo a la aparición de nodos. Volver a lanzar helm install tetragon
        fallaría, porque el release ya existe (para cambios se usa helm upgrade).
    - type: heading
      level: 2
      text: "Reflexión"
    - type: prose
      text: "Qué aprendiste:"
    - type: list
      ordered: false
      items:
        - "A instalar Tetragon vía Helm con el chart oficial cilium/tetragon, añadiendo el repositorio de Cilium y desplegando en kube-system."
        - "A instalar y verificar la CLI tetra, el cliente que usarás para leer eventos a partir del módulo 05."
        - "Que Tetragon se despliega como un DaemonSet (un agente por nodo) y por qué ese modelo es el correcto para una herramienta basada en eBPF."
        - "A verificar el despliegue con kubectl get daemonset y kubectl get pods -o wide, confirmando que el número de agentes coincide con el de nodos."
    - type: prose
      text: >-
        Siguiente paso: en el módulo 05 — Primeros eventos usarás tetra getevents
        para observar tus primeros eventos reales de runtime (process_exec y
        process_exit) generados por el agente que acabas de instalar.
  lab:
    - instruction: >-
        Paso 1 — Añadir el repositorio Helm de Cilium, que es donde vive el chart
        de Tetragon.
      commands:
        - command: "helm repo add cilium https://helm.cilium.io"
          explanation: >-
            Registra en tu Helm local el repositorio oficial de charts de Cilium.
            Helm guarda la URL en su configuración local; todavía no descarga el
            chart, solo apunta a dónde buscarlo.
          expectedResult: '"cilium" has been added to your repositories'
    - instruction: >-
        Paso 2 — Actualizar el índice de repositorios para asegurarte de instalar
        la última versión publicada de Tetragon.
      commands:
        - command: "helm repo update"
          explanation: >-
            Descarga el índice más reciente de los repositorios registrados.
            Helm consulta el index.yaml de cada uno y actualiza su caché local.
          expectedResult: "...Successfully got an update from the 'cilium' chart repository / Update Complete."
    - instruction: >-
        Paso 3 — Instalar Tetragon con Helm, creando un release llamado tetragon
        en el namespace kube-system.
      commands:
        - command: "helm install tetragon cilium/tetragon -n kube-system"
          explanation: >-
            Helm renderiza las plantillas del chart y aplica los recursos. El
            recurso principal es un DaemonSet, que programa un Pod de Tetragon en
            cada nodo. kube-system es el namespace convencional para componentes
            de plataforma a nivel de clúster.
          expectedResult: "NAME: tetragon, NAMESPACE: kube-system, STATUS: deployed, REVISION: 1."
    - instruction: >-
        Paso 4 — Instalar la CLI tetra, que se distribuye como binario
        independiente. Ejemplo para Linux/amd64 (en macOS/Apple Silicon usa
        tetra-darwin-arm64.tar.gz o brew install tetra).
      commands:
        - command: "curl -L https://github.com/cilium/tetragon/releases/latest/download/tetra-linux-amd64.tar.gz -o tetra.tar.gz"
          explanation: "Descarga el binario tetra de la última release. curl -L sigue las redirecciones de GitHub hasta el artefacto final."
        - command: "tar -xzf tetra.tar.gz"
          explanation: "Extrae el binario del archivo descargado."
        - command: "sudo mv tetra /usr/local/bin/"
          explanation: "Mueve el binario a un directorio del PATH para poder invocarlo desde cualquier sitio como comando global."
        - command: "tetra version"
          explanation: "Imprime la versión instalada de la CLI tetra, confirmando que el binario está en el PATH y es ejecutable."
          expectedResult: "Una línea con un número de versión, p. ej. Version: v1.x.x."
---

# Instalación de Tetragon

**Objetivo:** al terminar este módulo serás capaz de instalar **Tetragon** en tu
clúster usando **Helm** (el chart oficial `cilium/tetragon`), instalar la CLI
`tetra` y verificar que Tetragon quedó corriendo como un **DaemonSet** con un
agente por cada nodo del clúster.

**Conceptos:** `Tetragon` (observabilidad y seguridad en tiempo de ejecución
basada en eBPF), `Helm` (gestor de paquetes de Kubernetes), `DaemonSet` (recurso
de Kubernetes que garantiza una copia de un Pod en cada nodo) y la CLI `tetra`
(cliente de línea de comandos para interactuar con el agente Tetragon).

> **Categoría del concepto:** este módulo introduce un único concepto nuevo,
> **Tetragon**, etiquetado en la categoría `Tetragon` (Requisito 18). Helm y
> DaemonSet son piezas de Kubernetes que ya conoces del módulo 02; aquí solo las
> usamos como herramienta de instalación.

**Prerrequisitos:** ninguno adicional más allá de haber completado los módulos
01–03. En particular necesitas, ya verificados en el módulo 02: un clúster
Minikube arrancado, `kubectl` apuntando a ese clúster y Helm 3 instalado.

## Contexto

En los módulos anteriores entendiste **qué** es la seguridad en tiempo de
ejecución (módulo 01), preparaste tu entorno local (módulo 02) y viste **cómo**
eBPF observa el kernel sin modificarlo (módulo 03). Hasta ahora todo fue
conceptual: aún no hay nada "escuchando" dentro de tu clúster.

Este módulo es el salto a la práctica real: vas a **instalar el componente que
produce los eventos** que estudiarás durante el resto del proyecto. Sin Tetragon
corriendo no hay eventos que observar, así que esta instalación es la base sobre
la que se apoyan todos los módulos siguientes (primeros eventos, monitorización
de procesos, TracingPolicies, enforcement, etc.).

La buena noticia: instalar Tetragon es rápido y declarativo. Usamos Helm, el
mismo gestor de paquetes de Kubernetes que ya conoces, y en pocos comandos
tendrás un agente corriendo en cada nodo.

## Concepto

**Tetragon** es un componente de seguridad y observabilidad en tiempo de
ejecución para Kubernetes, construido por el proyecto Cilium sobre **eBPF**.
Observa el comportamiento de los procesos directamente en el kernel (ejecución
de procesos, acceso a ficheros, actividad de red) y los correlaciona con la
identidad de Kubernetes (Pod, Namespace, Container, labels).

La pieza clave de este módulo es **cómo se despliega**: Tetragon se instala como
un **DaemonSet**. Un DaemonSet es un recurso de Kubernetes que garantiza que se
ejecute **exactamente un Pod de ese tipo en cada nodo** del clúster. Esto es
intencional y es correcto técnicamente: eBPF observa el kernel de la máquina en
la que corre, y cada nodo tiene su propio kernel. Para no tener puntos ciegos,
Tetragon necesita un agente en **cada** nodo.

- En **Minikube** (un solo nodo) verás **1** agente de Tetragon.
- En un clúster multi-nodo como **EKS** (lo verás en el módulo 14) verás **un
  agente por cada nodo**: 3 nodos ⇒ 3 agentes.

**En producción**, este modelo de un agente por nodo es lo que da a Tetragon
cobertura completa del clúster: cualquier proceso que arranque en cualquier
nodo es observable, sin importar en qué nodo acabe programado un Pod. Instalar
Tetragon vía Helm es también la forma recomendada en producción porque queda
versionado y reproducible: la misma versión del chart produce el mismo
despliegue en cualquier clúster.

Para interactuar con los eventos usarás la CLI **`tetra`**, un cliente de línea
de comandos independiente del agente. En este módulo solo la instalas; en el
módulo 05 la usarás para ver tus primeros eventos con `tetra getevents`.

## Hands-on

Vamos a instalar Tetragon en tres pasos: añadir el repositorio Helm de Cilium,
instalar el chart `cilium/tetragon` y, por separado, instalar la CLI `tetra`.

### Paso 1 — Añadir el repositorio Helm de Cilium

```bash
helm repo add cilium https://helm.cilium.io
```

- **Qué hace:** registra en tu Helm local el repositorio oficial de charts de
  Cilium, que es donde vive el chart de Tetragon.
- **Qué ocurre técnicamente:** Helm guarda la URL del repositorio en su
  configuración local (`~/.config/helm/repositories.yaml`). Todavía no descarga
  nada de contenido del chart, solo apunta a dónde buscarlo.
- **Por qué:** el chart `tetragon` no está disponible por defecto; hay que
  decirle a Helm dónde encontrarlo antes de poder instalarlo.
- **Qué debes observar:** un mensaje confirmando que el repositorio se añadió.

**Resultado esperado:**

```text
"cilium" has been added to your repositories
```

### Paso 2 — Actualizar el índice de repositorios

```bash
helm repo update
```

- **Qué hace:** descarga el índice más reciente de los repositorios que tienes
  registrados, incluido `cilium`.
- **Qué ocurre técnicamente:** Helm consulta el `index.yaml` de cada repositorio
  y actualiza su caché local con las versiones de charts disponibles. Así te
  aseguras de instalar la última versión publicada de Tetragon.
- **Por qué:** sin actualizar el índice, Helm podría no "ver" el chart recién
  añadido o una versión obsoleta en caché.
- **Qué debes observar:** una línea indicando que terminó la actualización.

**Resultado esperado:**

```text
Hang tight while we grab the latest from your chart repositories...
...Successfully got an update from the "cilium" chart repository
Update Complete. ⎈Happy Helming!⎈
```

### Paso 3 — Instalar Tetragon con Helm

```bash
helm install tetragon cilium/tetragon -n kube-system
```

- **Qué hace:** instala el chart `cilium/tetragon` creando un release de Helm
  llamado `tetragon` en el namespace `kube-system`.
- **Qué ocurre técnicamente:** Helm renderiza las plantillas del chart y aplica
  los recursos resultantes al clúster. El recurso principal es un **DaemonSet**,
  que hace que Kubernetes programe un Pod de Tetragon en cada nodo. También se
  crean recursos de soporte (ServiceAccount, ConfigMap, etc.).
- **Por qué:** `kube-system` es el namespace convencional para componentes de
  plataforma que operan a nivel de clúster, como un agente que observa el kernel
  de los nodos.
- **Qué debes observar:** un mensaje `STATUS: deployed` y el nombre del release.

**Resultado esperado:**

```text
NAME: tetragon
LAST DEPLOYED: ...
NAMESPACE: kube-system
STATUS: deployed
REVISION: 1
```

### Paso 4 — Instalar la CLI `tetra`

La CLI `tetra` se distribuye como un binario independiente. En **Linux/amd64**:

```bash
curl -L https://github.com/cilium/tetragon/releases/latest/download/tetra-linux-amd64.tar.gz -o tetra.tar.gz
tar -xzf tetra.tar.gz
sudo mv tetra /usr/local/bin/
```

- **Qué hace:** descarga el binario `tetra` de la última release de Tetragon, lo
  descomprime y lo mueve a un directorio del `PATH` para poder invocarlo desde
  cualquier sitio.
- **Qué ocurre técnicamente:** `curl -L` sigue las redirecciones de GitHub hasta
  el artefacto final; `tar -xzf` extrae el binario; `mv` a `/usr/local/bin/` lo
  deja disponible como comando global.
- **Por qué:** `tetra` es el cliente que usarás a partir del módulo 05 para leer
  eventos; es independiente del agente, por eso se instala aparte del chart.
- **Qué debes observar:** la descarga completa sin errores y, tras moverlo, que
  el comando `tetra` responde.

> **macOS / Apple Silicon:** sustituye `tetra-linux-amd64.tar.gz` por
> `tetra-darwin-arm64.tar.gz` (o `tetra-darwin-amd64.tar.gz` en Intel). También
> puedes instalarla con `brew install tetra` si usas Homebrew.

Verifica la instalación de la CLI:

```bash
tetra version
```

- **Qué hace:** imprime la versión instalada de la CLI `tetra`.
- **Qué debes observar:** una línea con un número de versión, lo que confirma que
  el binario está en el `PATH` y es ejecutable.

**Resultado esperado:**

```text
Version: v1.x.x
...
```

## Observación

Instalar no es suficiente: tienes que **verificar** que Tetragon realmente está
corriendo como un DaemonSet con un agente por nodo. Esta es la comprobación
central del módulo.

### Verificar el DaemonSet

```bash
kubectl get daemonset -n kube-system
```

- **Qué hace:** lista los DaemonSets del namespace `kube-system`, donde instalamos
  Tetragon.
- **Qué debes observar:** una fila `tetragon` en la que las columnas `DESIRED`,
  `CURRENT`, `READY` y `AVAILABLE` coinciden con el **número de nodos** del
  clúster. En Minikube (1 nodo) todas valen `1`.

**Resultado esperado (Minikube, 1 nodo):**

```text
NAME       DESIRED   CURRENT   READY   UP-TO-DATE   AVAILABLE   NODE SELECTOR   AGE
tetragon   1         1         1       1            1           <none>          60s
```

Que `DESIRED` sea igual a `READY` y al número de nodos es la señal de que
Tetragon se desplegó correctamente en todos los nodos.

### Verificar los Pods y en qué nodo corren

```bash
kubectl get pods -n kube-system -o wide
```

- **Qué hace:** lista los Pods de `kube-system` con información extendida,
  incluyendo la columna `NODE` que indica en qué nodo corre cada Pod.
- **Qué ocurre técnicamente:** por cada nodo del clúster, el DaemonSet tiene un
  Pod `tetragon-xxxxx`. La columna `NODE` te muestra el reparto: en multi-nodo
  verías cada agente en un nodo distinto.
- **Por qué:** confirma visualmente la propiedad clave de un DaemonSet: **un
  agente por nodo**, sin solaparse dos agentes en el mismo nodo.
- **Qué debes observar:** uno o más Pods `tetragon-...` en estado `Running` con
  `READY` completo (por ejemplo `1/1` o `2/2` según la versión del chart).

**Resultado esperado (Minikube, 1 nodo):**

```text
NAME             READY   STATUS    RESTARTS   AGE   IP           NODE       ...
tetragon-abcde   1/1     Running   0          60s   10.244.0.5   minikube   ...
```

Si tuvieras 3 nodos, verías tres Pods `tetragon-...`, cada uno en la columna
`NODE` con un nombre de nodo diferente.

## Ejercicio

Consolida lo aprendido respondiendo y comprobando por ti mismo:

1. Ejecuta `kubectl get nodes` y anota cuántos nodos tiene tu clúster.
2. Ejecuta `kubectl get daemonset tetragon -n kube-system` y comprueba que
   `DESIRED` coincide con el número de nodos del paso 1. ¿Coinciden?
3. Ejecuta `kubectl get pods -n kube-system -o wide` y verifica que hay tantos
   Pods `tetragon-...` como nodos, cada uno en un nodo distinto.
4. Responde con tus palabras: ¿por qué Tetragon se despliega como DaemonSet y no
   como un Deployment con una sola réplica?

> **Pista:** piensa en qué observa eBPF y dónde (en qué parte del sistema) corre
> el código que observa.

## Challenge

Imagina que amplías tu clúster de 1 a **3 nodos** (algo que harás de verdad en el
módulo 14 sobre EKS).

**Reto:** sin reinstalar nada, ¿cuántos agentes de Tetragon esperas ver tras
añadir los dos nodos nuevos? ¿Qué recurso de Kubernetes se encarga de que los
nuevos nodos también queden cubiertos, y qué comando usarías para confirmarlo?

Escribe tu respuesta antes de mirar la solución.

## Solución

Esperarías ver **3 agentes de Tetragon**, uno por nodo.

El recurso responsable es el **DaemonSet**: por definición, Kubernetes mantiene
una copia del Pod del DaemonSet en cada nodo del clúster. Cuando se unen nodos
nuevos, el controlador del DaemonSet programa automáticamente un nuevo Pod
`tetragon-...` en cada uno, **sin que tengas que reinstalar ni reconfigurar
nada**. Por eso el modelo DaemonSet es el correcto para un agente que debe
observar el kernel de cada máquina.

Lo confirmarías con los mismos comandos de verificación de este módulo:

```bash
kubectl get daemonset tetragon -n kube-system
```

- **Qué debes observar:** `DESIRED`, `CURRENT` y `READY` pasan de `1` a `3`,
  reflejando los nuevos nodos.

```bash
kubectl get pods -n kube-system -o wide
```

- **Qué debes observar:** tres Pods `tetragon-...` en estado `Running`, cada uno
  con un nombre de nodo distinto en la columna `NODE`.

**Error común:** pensar que hay que escalar manualmente un Deployment o volver a
ejecutar `helm install`. No es necesario: el DaemonSet reacciona solo a la
aparición de nodos. Volver a lanzar `helm install tetragon` incluso fallaría,
porque el release ya existe (para cambios se usa `helm upgrade`).

## Reflexión

En este módulo diste el salto de la teoría a tener Tetragon realmente corriendo
en tu clúster.

**Qué aprendiste:**

- A instalar Tetragon vía **Helm** con el chart oficial `cilium/tetragon`,
  añadiendo el repositorio de Cilium y desplegando en `kube-system`.
- A instalar y verificar la CLI **`tetra`**, el cliente que usarás para leer
  eventos a partir del módulo 05.
- Que Tetragon se despliega como un **DaemonSet** (un agente por nodo) y por qué
  ese modelo es el correcto para una herramienta basada en eBPF que observa el
  kernel de cada máquina.
- A **verificar** el despliegue con `kubectl get daemonset` y
  `kubectl get pods -o wide`, confirmando que el número de agentes coincide con
  el número de nodos.

**Siguiente paso:** en el **módulo 05 — Primeros eventos** usarás
`tetra getevents` para observar tus primeros eventos reales de runtime
(`process_exec` y `process_exit`) generados por el agente que acabas de instalar.
