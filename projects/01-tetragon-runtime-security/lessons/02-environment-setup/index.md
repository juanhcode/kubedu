---
slug: "02-environment-setup"
order: 2
title: "Preparación del entorno"
difficulty: "BEGINNER"
objective: "Instalar y verificar Docker, kubectl, Minikube y Helm, dejando un clúster local listo para los módulos siguientes."
prerequisites: []
technologyCategory:
  - "Kubernetes"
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
        Objetivo: instalar y verificar, en orden secuencial, las cuatro
        herramientas base que necesitarás durante todo el proyecto —Docker,
        kubectl, Minikube y Helm— y dejar un clúster local de Kubernetes
        arrancado y listo. Al terminar deberías poder ejecutar
        kubectl get nodes y ver tu nodo en estado Ready.
    - type: prose
      text: >-
        Todas estas herramientas pertenecen al ecosistema de Kubernetes. Aún no
        instalamos Tetragon ni la CLI tetra: eso llega en el módulo 04, una vez
        que el entorno esté verificado.
    - type: techBadge
      category: "Kubernetes"
    - type: heading
      level: 2
      text: "Contexto"
    - type: prose
      text: >-
        En el módulo 01 vimos por qué importa la seguridad en tiempo de
        ejecución en Kubernetes. Antes de observar un solo evento del kernel
        necesitamos un lugar donde ejecutar las cosas: un clúster de Kubernetes
        real contra el que trabajar. No usaremos la nube todavía: montaremos un
        clúster local con Minikube, que corre dentro de tu máquina y no cuesta
        nada. Cada herramienta depende de la anterior, así que el orden de
        instalación importa.
    - type: list
      ordered: true
      items:
        - "Docker — el motor de contenedores. Minikube lo usará como driver para ejecutar el nodo de Kubernetes dentro de un contenedor."
        - "kubectl — el cliente de línea de comandos para hablar con cualquier clúster de Kubernetes."
        - "Minikube — crea y gestiona el clúster local de un solo nodo."
        - "Helm — el gestor de paquetes de Kubernetes; en el módulo 04 lo usaremos para instalar Tetragon."
    - type: callout
      variant: warning
      text: >-
        Si una herramienta no supera su verificación, no sigas adelante:
        resuelve ese paso antes de instalar la siguiente. Un entorno a medias
        produce errores confusos más tarde.
    - type: heading
      level: 3
      text: "Términos de Kubernetes que usaremos aquí"
    - type: list
      ordered: false
      items:
        - "Clúster: el conjunto de máquinas (nodos) que ejecutan tus aplicaciones en Kubernetes. En Minikube el clúster tiene un único nodo."
        - "Nodo (node): una máquina (física o virtual) que forma parte del clúster y donde se ejecutan los contenedores."
        - "Contexto (context): la configuración que indica a kubectl a qué clúster conectarse y con qué credenciales. Minikube crea y selecciona el suyo automáticamente."
    - type: heading
      level: 2
      text: "Concepto"
    - type: prose
      text: >-
        La idea clave es la cadena de dependencias: Minikube necesita un driver
        para crear su nodo, y el driver recomendado es Docker. kubectl es el
        cliente con el que das órdenes al clúster, y Helm se apoya en ese mismo
        cliente para desplegar paquetes. Visto como capas, de abajo hacia arriba.
    - type: code
      lang: "text"
      code: |-
        Helm        → despliega paquetes (charts) en el clúster
        kubectl     → cliente que habla con el clúster
        Minikube    → crea el clúster local (un nodo)
        Docker      → motor de contenedores donde corre el nodo
    - type: prose
      text: >-
        Cada herramienta trae su propio comando de verificación. La regla que
        seguiremos en todo el módulo es: instalar → verificar → solo entonces
        continuar. La verificación no es opcional; es la forma de saber que la
        capa de abajo está sólida antes de montar la siguiente encima.
    - type: heading
      level: 2
      text: "Observación"
    - type: prose
      text: >-
        Si recorres las cuatro verificaciones de abajo hacia arriba verás la
        cadena de dependencias funcionando: docker version confirma que el motor
        de contenedores está vivo; minikube status y kubectl get nodes confirman
        que Minikube creó un nodo dentro de un contenedor Docker y que kubectl ya
        sabe hablar con ese clúster; helm version confirma que el gestor de
        paquetes está listo. El punto importante: kubectl get nodes solo devuelve
        Ready porque las tres capas de abajo están correctas.
    - type: heading
      level: 2
      text: "Ejercicio"
    - type: prose
      text: >-
        Experimenta para interiorizar la relación entre las herramientas:
        comprueba el contexto activo, pausa el clúster y observa el error de
        conexión, y vuelve a arrancarlo. Cómo el estado de kubectl get nodes
        depende directamente de que Minikube esté en ejecución.
    - type: command
      command: "kubectl config current-context"
      explanation: >-
        Muestra qué contexto está activo. Deberías ver minikube: es la prueba de
        que minikube start lo configuró por ti.
    - type: command
      command: "minikube stop"
      explanation: "Pausa el clúster. Tras esto, kubectl get nodes dará un error de conexión: sin clúster arrancado, el cliente no tiene con quién hablar."
    - type: command
      command: "minikube start --driver=docker"
      explanation: "Arranca de nuevo el clúster; kubectl get nodes volverá a mostrar el nodo en Ready."
    - type: heading
      level: 2
      text: "Challenge"
    - type: prose
      text: >-
        Deja tu entorno completamente verificado y demuéstralo con una sola
        secuencia: partiendo de un clúster detenido, arráncalo y comprueba, en
        orden, que las cuatro herramientas responden correctamente. El resultado
        final debe ser un nodo minikube en estado Ready y Helm v3 disponible.
        Necesitas una verificación por herramienta más la comprobación del
        clúster. No continúes hasta que todas pasen.
    - type: heading
      level: 2
      text: "Solución"
    - type: prose
      text: "Secuencia de verificación de extremo a extremo, de la capa más baja a la más alta:"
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
      text: "Errores comunes:"
    - type: list
      ordered: false
      items:
        - "Olvidar arrancar Docker antes de minikube start → minikube falla al no encontrar el driver."
        - "Ejecutar kubectl version sin --client cuando aún no hay clúster → error de conexión que parece un fallo de instalación pero no lo es."
        - "Instalar Helm 2 en lugar de Helm 3 → la salida de helm version no empieza por v3."
    - type: heading
      level: 2
      text: "Reflexión"
    - type: prose
      text: >-
        Qué aprendiste: instalaste y verificaste, en orden, las cuatro
        herramientas base del proyecto y arrancaste un clúster local de un nodo.
        Interiorizaste la cadena de dependencias Docker → Minikube → kubectl →
        Helm y la disciplina de verificar cada capa antes de montar la siguiente.
    - type: prose
      text: >-
        Siguiente paso: con el entorno listo, en el módulo 03 — Introducción a
        eBPF daremos un paso conceptual para entender cómo el kernel de Linux
        puede observarse sin modificarlo.
  lab:
    - instruction: >-
        Paso 1 — Docker. Instala Docker Desktop (macOS/Windows) o Docker Engine
        (Linux) desde la documentación oficial y asegúrate de que el servicio
        esté en ejecución. Verifica que el cliente y el daemon responden.
      commands:
        - command: "docker version"
          explanation: >-
            Consulta la versión del cliente de Docker y, sobre todo, la del
            daemon (servidor). Si solo aparece el bloque Client y el Server da
            error, Docker está instalado pero no arrancado.
          expectedResult: "Dos bloques, Client y Server, cada uno con su versión (p. ej. 24.0.x)."
      expectedResult: >-
        Si ves 'Cannot connect to the Docker daemon', arranca Docker (abre
        Docker Desktop o ejecuta sudo systemctl start docker en Linux) y repite.
    - instruction: >-
        Paso 2 — kubectl. Instala kubectl desde la documentación oficial de
        Kubernetes y verifica el binario del cliente (todavía no hay clúster,
        por eso usamos --client).
      commands:
        - command: "kubectl version --client"
          explanation: >-
            Imprime la versión del cliente kubectl sin intentar contactar con
            ningún clúster. El flag --client evita el error de conexión que
            verías si no hay clúster arrancado.
          expectedResult: "Una línea con la versión del cliente, p. ej. Client Version: v1.30.x."
    - instruction: >-
        Paso 3 — Minikube. Instala Minikube desde la documentación oficial y
        arranca el clúster local usando Docker como driver. Luego confirma el
        estado del clúster y el nodo.
      commands:
        - command: "minikube start --driver=docker"
          explanation: >-
            Descarga la imagen del nodo (solo la primera vez), crea un clúster de
            un nodo dentro de un contenedor Docker y configura automáticamente el
            contexto de kubectl.
          expectedResult: "Termina con un mensaje tipo '🏄 ¡Listo! kubectl está configurado para usar el clúster minikube'."
        - command: "minikube status"
          explanation: "Muestra el estado de los componentes de Minikube. host, kubelet y apiserver deben estar en Running y kubeconfig en Configured."
          expectedResult: "host: Running, kubelet: Running, apiserver: Running, kubeconfig: Configured."
        - command: "kubectl get nodes"
          explanation: "Lista los nodos del clúster. En Minikube debe aparecer exactamente un nodo llamado minikube en estado Ready."
          expectedResult: "Una fila: minikube Ready control-plane. Si aparece NotReady, espera unos segundos y reintenta."
    - instruction: >-
        Paso 4 — Helm. Instala Helm 3 desde la documentación oficial y verifica
        la instalación. Comprueba que empieza por v3.
      commands:
        - command: "helm version"
          explanation: "Imprime la versión de Helm. En este proyecto usamos Helm 3, que no requiere el componente tiller de versiones antiguas."
          expectedResult: "Una línea tipo version.BuildInfo{Version:\"v3.x.x\", ...}."
---

# Preparación del entorno

**Objetivo:** instalar y verificar, en orden secuencial, las cuatro herramientas
base que necesitarás durante todo el proyecto — **Docker**, **kubectl**,
**Minikube** y **Helm** — y dejar un clúster local de Kubernetes arrancado y
listo. Al terminar deberías poder ejecutar `kubectl get nodes` y ver tu nodo en
estado `Ready`.

Todas estas herramientas pertenecen al ecosistema de **Kubernetes** (categoría
tecnológica: `Kubernetes`). Aún no instalamos Tetragon ni la CLI `tetra`: eso
llega en el módulo 04, una vez que el entorno esté verificado.

## Contexto

En el módulo 01 vimos *por qué* importa la seguridad en tiempo de ejecución en
Kubernetes. Antes de observar un solo evento del kernel necesitamos un lugar
donde ejecutar las cosas: un clúster de Kubernetes real contra el que trabajar.

No vamos a usar la nube todavía. Montaremos un clúster **local** con Minikube,
que corre dentro de tu máquina y no cuesta nada. Para que funcione, cada
herramienta depende de la anterior, así que el orden de instalación importa:

1. **Docker** — el motor de contenedores. Minikube lo usará como *driver* para
   ejecutar el nodo de Kubernetes dentro de un contenedor.
2. **kubectl** — el cliente de línea de comandos para hablar con cualquier
   clúster de Kubernetes.
3. **Minikube** — crea y gestiona el clúster local de un solo nodo.
4. **Helm** — el gestor de paquetes de Kubernetes; en el módulo 04 lo usaremos
   para instalar Tetragon.

Si una herramienta no supera su verificación, no sigas adelante: resuelve ese
paso antes de instalar la siguiente. Un entorno a medias produce errores
confusos más tarde.

### Términos de Kubernetes que usaremos aquí

- **Clúster:** el conjunto de máquinas (nodos) que ejecutan tus aplicaciones en
  Kubernetes. En Minikube el clúster tiene un único nodo.
- **Nodo (node):** una máquina (física o virtual) que forma parte del clúster y
  donde se ejecutan los contenedores.
- **Contexto (context):** la configuración que indica a `kubectl` a qué clúster
  conectarse y con qué credenciales. Minikube crea y selecciona el suyo
  automáticamente.

## Concepto

La idea clave es la **cadena de dependencias**: Minikube necesita un *driver*
para crear su nodo, y el driver recomendado es Docker. `kubectl` es el cliente
con el que das órdenes al clúster, y Helm se apoya en ese mismo cliente para
desplegar paquetes.

Visto como capas, de abajo hacia arriba:

```text
Helm        → despliega paquetes (charts) en el clúster
kubectl     → cliente que habla con el clúster
Minikube    → crea el clúster local (un nodo)
Docker      → motor de contenedores donde corre el nodo
```

Cada herramienta trae su propio comando de verificación. La regla que seguiremos
en todo el módulo es: **instalar → verificar → solo entonces continuar**. La
verificación no es opcional; es la forma de saber que la capa de abajo está
sólida antes de montar la siguiente encima.

## Hands-on

Instala y verifica las herramientas **en este orden**. Después de cada bloque,
compara tu salida con el resultado esperado antes de pasar al siguiente.

### Paso 1 — Docker

Instala Docker Desktop (macOS/Windows) o Docker Engine (Linux) siguiendo la
[documentación oficial de Docker](https://docs.docker.com/engine/install/).
Asegúrate de que el servicio esté **en ejecución** antes de verificar.

Verifica que el cliente y el *daemon* responden:

```bash
docker version
```

**Qué hace / qué observar:** consulta la versión del cliente de Docker y, sobre
todo, la del *daemon* (servidor). Si solo aparece el bloque `Client` y el
`Server` da error, Docker está instalado pero no arrancado.

**Resultado esperado:** dos bloques, `Client` y `Server`, cada uno con su
versión. Algo similar a:

```text
Client:
 Version:           24.0.x
 ...
Server: Docker Desktop
 Engine:
  Version:          24.0.x
  ...
```

> Si ves `Cannot connect to the Docker daemon`, arranca Docker (abre Docker
> Desktop o ejecuta `sudo systemctl start docker` en Linux) y repite el comando.

### Paso 2 — kubectl

Instala `kubectl` siguiendo la
[documentación oficial de Kubernetes](https://kubernetes.io/docs/tasks/tools/).

Verifica que el binario del cliente funciona (todavía no hay clúster, por eso
usamos `--client`):

```bash
kubectl version --client
```

**Qué hace / qué observar:** imprime la versión del cliente `kubectl` sin
intentar contactar con ningún clúster. El flag `--client` evita el error de
conexión que verías si no hay clúster arrancado.

**Resultado esperado:** una línea con la versión del cliente, por ejemplo:

```text
Client Version: v1.30.x
Kustomize Version: v5.x.x
```

### Paso 3 — Minikube

Instala Minikube siguiendo la
[documentación oficial de Minikube](https://minikube.sigs.k8s.io/docs/start/).

Arranca el clúster local usando Docker como driver:

```bash
minikube start --driver=docker
```

**Qué hace / qué observar:** descarga la imagen del nodo (solo la primera vez),
crea un clúster de **un nodo** dentro de un contenedor Docker y configura
automáticamente el contexto de `kubectl` para apuntar a este clúster. Observa
las líneas de progreso: creación del nodo, despliegue de componentes y, al
final, el mensaje de que `kubectl` ya apunta a `minikube`.

**Resultado esperado:** termina con un mensaje parecido a:

```text
🏄  ¡Listo! kubectl está configurado para usar el clúster "minikube"
```

Confirma el estado del clúster:

```bash
minikube status
```

**Qué hace / qué observar:** muestra el estado de los componentes de Minikube.
Fíjate en que `host`, `kubelet` y `apiserver` estén en `Running` y en que
`kubeconfig` esté `Configured`.

**Resultado esperado:**

```text
minikube
type: Control Plane
host: Running
kubelet: Running
apiserver: Running
kubeconfig: Configured
```

Ahora comprueba el clúster desde `kubectl`:

```bash
kubectl get nodes
```

**Qué hace / qué observar:** lista los nodos del clúster. Al ser Minikube, debe
aparecer **exactamente un nodo** llamado `minikube` en estado `Ready`. La
columna `STATUS` es la que confirma que el nodo está operativo.

**Resultado esperado:**

```text
NAME       STATUS   ROLES           AGE   VERSION
minikube   Ready    control-plane   1m    v1.30.x
```

> Si el nodo aparece como `NotReady`, espera unos segundos y vuelve a ejecutar
> el comando: el nodo tarda un poco en inicializar tras `minikube start`.

### Paso 4 — Helm

Instala Helm 3 siguiendo la
[documentación oficial de Helm](https://helm.sh/docs/intro/install/).

Verifica la instalación:

```bash
helm version
```

**Qué hace / qué observar:** imprime la versión de Helm. Comprueba que empieza
por `v3`: en este proyecto usamos **Helm 3**, que no requiere el componente
`tiller` de versiones antiguas.

**Resultado esperado:** una única línea similar a:

```text
version.BuildInfo{Version:"v3.x.x", GitCommit:"...", GitTreeState:"clean", GoVersion:"go1.2x"}
```

## Observación

¿Qué está ocurriendo? Si recorres las cuatro verificaciones de abajo hacia
arriba verás la cadena de dependencias funcionando:

- `docker version` confirma que el **motor de contenedores** está vivo. Sin él,
  Minikube no tendría dónde crear su nodo.
- `minikube status` + `kubectl get nodes` confirman que Minikube creó un nodo
  **dentro de un contenedor Docker** y que `kubectl` ya sabe hablar con ese
  clúster (el contexto quedó configurado solo).
- `helm version` confirma que el gestor de paquetes está listo para, más
  adelante, desplegar Tetragon sobre ese mismo clúster.

El punto importante: `kubectl get nodes` solo devuelve `Ready` porque las tres
capas de abajo (Docker → Minikube → contexto de kubectl) están correctas. Esa
única línea `Ready` resume el éxito de todo el módulo.

## Ejercicio

Experimenta para interiorizar la relación entre las herramientas:

1. Ejecuta `kubectl config current-context` y observa qué contexto está activo.
   Deberías ver `minikube`: es la prueba de que `minikube start` lo configuró
   por ti.
2. Pausa el clúster con `minikube stop` y vuelve a ejecutar `kubectl get nodes`.
   Observa el error de conexión: sin clúster arrancado, el cliente no tiene con
   quién hablar.
3. Arranca de nuevo con `minikube start` y confirma que `kubectl get nodes`
   vuelve a mostrar el nodo en `Ready`.

```bash
kubectl config current-context
minikube stop
minikube start --driver=docker
kubectl get nodes
```

**Qué observar:** cómo el estado de `kubectl get nodes` depende directamente de
que Minikube esté en ejecución. La herramienta de arriba (kubectl) solo funciona
si la de abajo (Minikube) está activa.

## Challenge

Deja tu entorno completamente verificado y demuéstralo con una sola secuencia:
partiendo de un clúster **detenido**, arráncalo y comprueba, en orden, que las
cuatro herramientas responden correctamente. El resultado final debe ser un nodo
`minikube` en estado `Ready` y Helm v3 disponible.

Pista: necesitas una verificación por herramienta (Docker, kubectl, Minikube,
Helm) más la comprobación del clúster. No continúes hasta que todas pasen.

## Solución

Secuencia de verificación de extremo a extremo, de la capa más baja a la más
alta:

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

**Resultado esperado del challenge:** `minikube status` con todo en `Running`,
`kubectl get nodes` mostrando el nodo `minikube` en `Ready` y `helm version`
devolviendo una versión `v3.x.x`. Si cualquiera de los seis comandos falla,
resuelve ese paso antes de dar el entorno por listo.

Errores comunes:

- Olvidar arrancar Docker antes de `minikube start` → `minikube` falla al no
  encontrar el driver.
- Ejecutar `kubectl version` sin `--client` cuando aún no hay clúster → error de
  conexión que parece un fallo de instalación pero no lo es.
- Instalar Helm 2 en lugar de Helm 3 → la salida de `helm version` no empieza
  por `v3`.

## Reflexión

**Qué aprendiste:** instalaste y verificaste, en orden, las cuatro herramientas
base del proyecto (Docker, kubectl, Minikube y Helm) y arrancaste un clúster
local de un nodo. Interiorizaste la cadena de dependencias Docker → Minikube →
kubectl → Helm y la disciplina de **verificar cada capa antes de montar la
siguiente**. También aprendiste a leer la salida de cada comando de verificación
y a saber qué significa un fallo en cada nivel.

**Siguiente paso:** con el entorno listo, en el **módulo 03 — Introducción a
eBPF** daremos un paso conceptual para entender cómo el kernel de Linux puede
observarse sin modificarlo. Esa es la tecnología sobre la que, en el módulo 04,
instalaremos Tetragon con Helm en el clúster que acabas de preparar.
