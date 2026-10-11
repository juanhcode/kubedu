# Arquitectura

Este documento describe la arquitectura de alto nivel en dos planos:

1. La **plataforma web** que sirve el contenido educativo.
2. El **stack del lab Tetragon** sobre el que se ejecutan los ejercicios.

Los diagramas usan Mermaid, que se renderiza a SVG durante el build.

## Principios de diseño de la plataforma

1. **Contenido como fuente de verdad.** Todo el material vive en Markdown/MDX
   gestionado por Astro Content Collections v2 con validación zod. Añadir un
   proyecto es añadir contenido que cumpla el esquema, sin tocar componentes.
2. **Cero backend, cero autenticación.** El sitio se compila a HTML/CSS/JS
   estático. El progreso del estudiante es 100% cliente, mediante
   `localStorage`.
3. **Mínimo JavaScript al cliente.** Astro renderiza HTML estático por defecto;
   la interactividad se limita a *islas* puntuales (progreso, pestañas, copiar,
   revelar solución) hidratadas de forma selectiva.

## Arquitectura de la plataforma (build → navegador)

```mermaid
graph TB
    subgraph Autoria["Autoría de contenido"]
        MD["Markdown / MDX<br/>projects/01-tetragon-runtime-security/"]
    end

    subgraph Build["Build estático (Astro)"]
        CC["Content Collections v2<br/>+ esquemas zod"]
        Shiki["Shiki<br/>(resaltado)"]
        Mermaid["rehype-mermaid<br/>(SVG en build)"]
        Astro["Astro SSG<br/>output: static"]
        MD --> CC
        CC --> Astro
        Shiki --> Astro
        Mermaid --> Astro
    end

    subgraph Cliente["Navegador del estudiante"]
        HTML["HTML/CSS estático"]
        Islas["Islas: Progreso (Preact),<br/>Tabs / Copiar / Reveal (TS)"]
        LS[("localStorage<br/>Progress_Tracker")]
        Islas <--> LS
        HTML --> Islas
    end

    Astro -->|deploy en hosting estático| HTML
```

El **build es la frontera de confianza**: la validación zod y la exclusión de
contenido inválido ocurren ahí. El navegador solo recibe artefactos estáticos y
ejecuta islas mínimas.

### Flujo de contenido (de Markdown a página)

```mermaid
flowchart LR
    A["Ficheros .md/.mdx<br/>lessons, labs, challenges, solutions"]
    B["glob loader<br/>src/content.config.ts"]
    C["Validación zod<br/>por colección"]
    D{"¿Válido?"}
    E["Entrada en colección<br/>(getCollection)"]
    F["Excluir + avisar<br/>en build"]
    G["Rutas dinámicas<br/>getStaticPaths()"]
    H["Página HTML estática"]
    A --> B --> C --> D
    D -->|sí| E --> G --> H
    D -->|no| F
```

### Componentes principales

- **Páginas** (`src/pages/`): Home, lista de proyectos, página de proyecto y
  página de módulo con pestañas Teoría/Lab/Challenge, más una 404.
- **Layouts** (`src/layouts/`): `BaseLayout` y `ModuleLayout` (añade barra de
  progreso y pestañas).
- **Islas interactivas**: la barra de progreso y la lista del learning path son
  islas Preact (estado reactivo + `localStorage`); copiar, revelar y pestañas
  son `<script>` de TypeScript sin framework.
- **Lógica pura** (`src/lib/`): cálculo de progreso, acceso a `localStorage` con
  fallback, ordenación del learning path y relaciones entre colecciones.

## Stack conceptual del lab Tetragon (local)

El contenido presenta el stack en este orden:
**Minikube → Kubernetes → Tetragon → eBPF**.

```mermaid
graph TD
    MK["Minikube<br/>(clúster local de 1 nodo)"] --> K8S["Kubernetes<br/>(orquestación de Pods)"]
    K8S --> TG["Tetragon<br/>(DaemonSet, un agente por nodo)"]
    TG --> EBPF["eBPF<br/>(observación en el kernel)"]
    K8S --> DEMO["Demo_Application<br/>runtime-security-demo"]
    DEMO -.genera eventos.-> TG
    TG --> TETRA["CLI tetra<br/>(tetra getevents)"]
```

- **Minikube** levanta un clúster local de un nodo.
- **Kubernetes** orquesta los Pods (incluida la Demo_Application).
- **Tetragon** se despliega como **DaemonSet** (un agente por nodo) y observa el
  sistema mediante **eBPF**, sin modificar el kernel.
- La **Demo_Application** genera actividad que Tetragon convierte en eventos.
- La CLI **`tetra`** (`tetra getevents`) muestra esos eventos en vivo.

Tetragon reporta `process_exec` y `process_exit` **por defecto**. La
observación de acceso a **ficheros** y de **red** requiere una `TracingPolicy`
explícita.

## Pipeline de observabilidad (introducción progresiva)

La observabilidad se introduce tarde y en orden: primero `tetra getevents`,
después el pipeline de logs, y las métricas como opción.

```mermaid
flowchart LR
    TG["Tetragon<br/>genera eventos de runtime"] --> TETRA["tetra getevents<br/>(módulo 05, temprano)"]
    TG --> FB["Fluent Bit<br/>recolecta/transforma/transporta"]
    FB --> LOKI["Loki<br/>almacena y consulta logs"]
    LOKI --> GRAF["Grafana<br/>visualiza"]
    TG -.opcional.-> PROM["Prometheus<br/>almacena métricas"]
    PROM -.opcional.-> GRAF
```

## Rutas de infraestructura: Minikube vs EKS

El código de infraestructura vive en `infrastructure/`, separado del contenido,
definido con Terraform/OpenTofu, con una descripción por recurso.

```mermaid
graph TB
    subgraph MK["infrastructure/minikube/"]
        MKC["Minikube (1 nodo)"] --> HT1["Helm: cilium/tetragon"]
    end
    subgraph EKS["infrastructure/eks/"]
        VPC["VPC"] --> CL["EKS control plane (AWS)"]
        CL --> NG["Node group (>=2 nodos)"]
        NG --> HT2["Helm: cilium/tetragon<br/>(DaemonSet por nodo)"]
    end
```

- **Minikube**: un nodo local; Tetragon instalado vía Helm. Ruta por defecto de
  los módulos iniciales.
- **EKS**: VPC + plano de control gestionado por AWS + node group con ≥2 nodos +
  Tetragon vía Helm. Permite verificar que el DaemonSet corre en cada nodo y
  observar las diferencias de un entorno multi-nodo gestionado.
