# Design Document

## Overview

**Kubernetes Learning Lab** es una plataforma educativa práctica y visual sobre el ecosistema **Kubernetes y Docker**, construida con **Astro** como Static Site Generator (SSG). Los **proyectos son el eje del aprendizaje** y la plataforma está diseñada para alojar varios. El MVP entrega la plataforma web más el primer proyecto completo, **Tetragon Runtime Security Lab** (15 módulos) —solo el primero de muchos—, ejecutable en Minikube y con una ruta documentada para Amazon EKS (Requisitos 1, 6, 19, 20).

El diseño se rige por tres principios de arquitectura:

1. **Contenido como datos tipados, interfaz como componentes.** El material educativo se modela como **datos estructurados y tipados** (un árbol de `Content_Block`) gestionado por **Astro Content Collections v2** con validación **zod** en build, y lo renderiza un **Content_Renderer** con **componentes de interfaz dedicados** por tipo de bloque. El contenido NO es Markdown libre que dicta la interfaz: la plataforma controla layout, espaciado, tipografía y elementos interactivos. Añadir un proyecto es añadir datos que cumplan el esquema, sin tocar los componentes (Requisitos 1.2, 8, 28, 25.1).
4. **Identidad visual con iconos oficiales.** Cada tecnología (Kubernetes, Docker, Tetragon/Cilium, eBPF, AWS/EKS, Helm, Prometheus, Grafana, Loki) se identifica con su **icono/logo oficial** (`Tech_Icon`), servido localmente, para una presentación profesional y reconocible (Requisito 27).
2. **Cero backend, cero autenticación.** El sitio se compila a HTML/CSS/JS estático desplegable en cualquier hosting estático. El progreso del estudiante es 100% cliente mediante `localStorage` (Requisitos 1.3, 23.1, 26.4).
3. **Mínimo JavaScript al cliente.** Astro renderiza HTML estático por defecto; la interactividad se limita a **islas** puntuales (progreso, pestañas de módulo, botón copiar, revelar solución) hidratadas de forma selectiva (Requisito 26).

### Decisiones tecnológicas clave

| Decisión | Elección | Justificación |
|----------|----------|---------------|
| Framework web | Astro (output: `static`) | Requisito 1.1. SSG con HTML por defecto y modelo de islas: minimiza JS enviado al cliente. |
| Modelo de contenido | Content Collections v2 (`defineCollection` + `glob` loader + esquemas zod) con **árbol de `Content_Block` tipado** por sección | Requisitos 1.2, 8, 28. El contenido es un dato estructurado validado en build; el build falla/excluye si no cumple el esquema (Requisitos 6.5, 8.5). |
| Renderizado de contenido | **Content_Renderer** + catálogo de componentes de bloque (`TheoryBlock`, `CommandBlock`, `LabStep`, `Callout`, `Diagram`, `ImageBlock`, `ChallengeBrief`) | Requisitos 8, 28. Cada tipo de `Content_Block` se pinta con su componente dedicado; se controla el layout en la plataforma, no en el contenido. |
| Iconos de tecnología | **`TechIcon`** + SVG **oficiales locales** en `public/icons/` mapeados por categoría | Requisito 27. Sin hotlinking a terceros; texto alternativo accesible; respaldo si falta el icono. |
| Resaltado de sintaxis | **Shiki** (integrado nativamente en Astro) | Requisito 9.1. Resaltado en build (no runtime), cero JS al cliente para el highlight. |
| Islas interactivas | **Vanilla TS + Astro `<script>`** para lo trivial (copiar, reveal, tabs); **Preact** vía `@astrojs/preact` solo para la isla de progreso | Justificación abajo. |
| Diagramas | **Mermaid** en build vía `rehype-mermaid` (render a SVG en build) | Justificación abajo. |

**Islas: vanilla TS vs framework ligero.** La mayoría de la interactividad de la plataforma es DOM local sin estado compartido: copiar un bloque (Requisito 9.4), revelar una solución (Requisito 11.3), cambiar de pestaña Teoría/Lab/Challenge (Requisito 26.3). Estas se resuelven con `<script>` de Astro (TS compilado, sin runtime de framework), enviando kilobytes de JS y no un framework entero. La **única** funcionalidad con estado reactivo real —la barra de progreso y los estados del Learning Path, que leen/escriben `localStorage` y deben reflejar cambios inmediatos (Requisitos 5.3, 23.3, 23.5)— se implementa como una isla **Preact** con directiva `client:load` o `client:visible`. Preact pesa ~3 KB gzip, frente a alternativas más pesadas, y encaja en el modelo de islas de Astro. Se evita adoptar un framework para toda la app: el resto del sitio permanece HTML estático puro.

**Diagramas: Mermaid vs imágenes/ASCII.** El contenido educativo necesita diagramas de arquitectura, flujos de eventos y stacks conceptuales que evolucionarán con el contenido. Mantenerlos como imágenes obliga a regenerar binarios a cada cambio; ASCII es frágil y poco accesible. Se elige **Mermaid renderizado en build** (`rehype-mermaid`, que produce SVG durante la generación estática): el diagrama vive como texto versionable junto a la lección, se renderiza sin JS en el cliente, y es accesible como SVG. Para diagramas que Mermaid no exprese bien, se admite excepcionalmente imagen en `public/` o SVG a mano.

---

## Architecture

### Arquitectura del sistema

```mermaid
graph TB
    subgraph Autoria["Autoría de contenido"]
        MD["Contenido tipado (Content_Block)<br/>projects/01-tetragon-runtime-security/"]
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

    subgraph Cliente["Navegador del Student"]
        HTML["HTML/CSS estático"]
        Islas["Islas: Progreso (Preact),<br/>Tabs / Copiar / Reveal (TS)"]
        LS[("localStorage<br/>Progress_Tracker")]
        Islas <--> LS
        HTML --> Islas
    end

    Astro -->|deploy hosting estático| HTML
```

El build es la frontera de confianza: la validación zod y la exclusión de contenido inválido ocurren aquí (Requisitos 1.6, 6.5, 8.4). El cliente solo recibe artefactos estáticos y ejecuta islas mínimas.

### Flujo de contenido (de Markdown a página)

```mermaid
flowchart LR
    A["Contenido tipado<br/>projects/…/lessons, labs, challenges, solutions"]
    B["glob loader<br/>src/content.config.ts"]
    C["Validación zod<br/>por colección"]
    D{"¿Válido?"}
    E["Entrada en colección<br/>(getCollection)"]
    F["Excluir + avisar en build<br/>(Req 1.6, 8.4)"]
    G["Rutas dinámicas<br/>getStaticPaths()"]
    H["Página HTML estática"]
    A --> B --> C --> D
    D -->|sí| E --> G --> H
    D -->|no| F
```

### Stack conceptual local (Minikube → Kubernetes → Tetragon → eBPF)

Este diagrama refleja el orden de presentación exigido por el Requisito 19.4 e incluye la Demo_Application y la CLI `tetra`.

```mermaid
graph TD
    MK["Minikube<br/>(clúster local de 1 nodo)"] --> K8S["Kubernetes<br/>(orquestación de Pods)"]
    K8S --> TG["Tetragon<br/>(DaemonSet, un agente por nodo)"]
    TG --> EBPF["eBPF<br/>(observación en el kernel)"]
    K8S --> DEMO["Demo_Application<br/>runtime-security-demo"]
    DEMO -.genera eventos.-> TG
    TG --> TETRA["CLI tetra<br/>(tetra getevents)"]
```

### Flujo de observabilidad (introducción progresiva)

El Requisito 22 exige introducir la observabilidad tarde y en orden: primero `tetra getevents`, después el pipeline de logs, y las métricas como opcional.

```mermaid
flowchart LR
    TG["Tetragon<br/>genera eventos de runtime"] --> TETRA["tetra getevents<br/>(Módulo 05, temprano)"]
    TG --> FB["Fluent Bit<br/>recolecta/transforma/transporta"]
    FB --> LOKI["Loki<br/>almacena y consulta logs"]
    LOKI --> GRAF["Grafana<br/>visualiza"]
    TG -.opcional.-> PROM["Prometheus<br/>almacena métricas"]
    PROM -.opcional.-> GRAF
```

---

## Components and Interfaces

### Estructura de directorios del proyecto Astro

La plataforma Astro convive con el contenido educativo del Requisito 24 y con la infraestructura del Requisito 21. La resolución de la relación entre ambos se detalla en el Modelo de contenido.

```
kubernetes-learning-lab/
├── astro.config.mjs              # integraciones: preact, shiki, rehype-mermaid
├── package.json
├── tsconfig.json
├── README.md                     # README de nivel superior (Req 24.4)
│
├── src/
│   ├── content.config.ts         # defineCollection + glob loaders + esquemas zod
│   ├── pages/
│   │   ├── index.astro           # Home (/)                       (Req 2)
│   │   ├── projects/
│   │   │   ├── index.astro       # Lista de proyectos (/projects) (Req 3)
│   │   │   ├── [project]/
│   │   │   │   ├── index.astro    # Página de proyecto            (Req 4)
│   │   │   │   └── [module].astro # Página de módulo con pestañas  (Req 26)
│   │   └── 404.astro             # Contenido no encontrado        (Req 1.7)
│   ├── layouts/
│   │   ├── BaseLayout.astro
│   │   └── ModuleLayout.astro
│   ├── components/
│   │   ├── Nav.astro
│   │   ├── ProgressBar.tsx        # isla Preact
│   │   ├── ModuleTabs.astro       # + script TS (tabs)
│   │   ├── ContentRenderer.astro  # recorre el árbol de Content_Block (Req 8, 28)
│   │   ├── TheoryBlock.astro      # prosa / heading / list
│   │   ├── CodeBlock.astro        # + script TS (copiar)
│   │   ├── CommandBlock.astro     # comando de terminal + copiar + resultado
│   │   ├── LabStep.astro          # paso de lab (instrucción + comandos)
│   │   ├── Callout.astro          # alerta/nota (info/warning/danger/tip)
│   │   ├── ImageBlock.astro
│   │   ├── DiagramRenderer.astro
│   │   ├── ChallengeBrief.astro   # enunciado estructurado del challenge
│   │   ├── SolutionReveal.astro   # + script TS (reveal)
│   │   ├── TechnologyBadge.astro
│   │   └── TechIcon.astro         # icono oficial por tecnología (Req 27)
│   ├── lib/
│   │   ├── progress.ts            # lógica pura del Progress_Tracker
│   │   ├── storage.ts             # acceso a localStorage + fallback (Req 23.6)
│   │   ├── learning-path.ts       # ordenación y estados del Learning_Path
│   │   ├── content.ts             # helpers sobre colecciones (relaciones)
│   │   ├── schema.ts              # enums + tipos de Content_Block (zod)
│   │   └── tech-icons.ts          # registro TechnologyCategory -> SVG oficial
│   └── styles/
│
├── projects/                     # CONTENIDO EDUCATIVO (Req 24)
│   └── 01-tetragon-runtime-security/
│       ├── README.md
│       ├── prerequisites/
│       ├── lessons/              # 01..15: contenido tipado (Content_Block) (Req 24.2, 8, 28)
│       ├── labs/
│       ├── challenges/
│       ├── solutions/
│       ├── manifests/
│       ├── policies/
│       ├── infrastructure/       # referencias/enlaces; el IaC vive abajo
│       └── docs/
│
├── docs/                         # docs de nivel superior (Req 24.3)
│   ├── learning-path.md
│   ├── glossary.md
│   ├── architecture.md
│   └── troubleshooting.md
│
├── infrastructure/               # INFRAESTRUCTURA separada (Req 21)
│   ├── minikube/
│   └── eks/
│
└── public/                       # assets estáticos
    └── icons/                    # SVG oficiales de tecnologías + CREDITS.md (Req 27)
```

`src/` (plataforma), `projects/` (contenido) e `infrastructure/` (IaC) son directorios hermanos y disjuntos, satisfaciendo la separación del Requisito 21.1.

### Rutas / páginas

| Ruta | Página | Responsabilidad | Requisitos |
|------|--------|-----------------|------------|
| `/` | `index.astro` | Home: propósito y enfoque "aprender haciendo" + acceso a proyectos | 2.1, 2.2 |
| `/projects` | `projects/index.astro` | Lista de proyectos: nombre, nº módulos (≥1), rango de dificultad | 3.1, 3.2, 3.4, 3.5 |
| `/projects/[project]` | `[project]/index.astro` | Objetivos, prerrequisitos, lista de 15 módulos con dificultad; Learning Path | 4.1–4.5, 5 |
| `/projects/[project]/[module]` | `[module].astro` | Módulo con pestañas Teoría/Lab/Challenge, barra de progreso, módulo actual | 26.2, 26.3, 7, 9, 11, 12 |
| `*` (no encontrado) | `404.astro` | Indica contenido no encontrado + enlace a `/projects` | 1.7, 2.3, 4.5 |

Las rutas dinámicas usan `getStaticPaths()` alimentado por `getCollection()`, de modo que solo se generan páginas de contenido válido.

### Componentes clave (responsabilidades)

- **BaseLayout / ModuleLayout.** Estructura HTML común, `<head>`, navegación e inclusión de estilos. `ModuleLayout` añade el marco de módulo (barra de progreso + pestañas) exigido por el Requisito 26.2.
- **Nav.** Navegación entre Home, proyectos y módulos.
- **ProgressBar (isla Preact).** Muestra el porcentaje entero 0–100 del proyecto (Requisito 23.3). Se hidrata en cliente, lee el estado del `Progress_Tracker` desde `localStorage` y se re-renderiza al cambiar. Ver "Isla de progreso".
- **LearningPathList (isla Preact).** Renderiza los 15 módulos en orden ascendente, cada uno con su `Difficulty_Level` y su estado `NO_INICIADO | EN_PROGRESO | COMPLETADO` leído del Progress_Tracker (Requisitos 5.1–5.4). Módulos sin posición se excluyen con aviso (Requisito 5.5).
- **ModuleTabs (Astro + TS).** Pestañas Teoría / Lab / Challenge; muestra el contenido de la pestaña seleccionada sin recargar (Requisito 26.3). Estado local vía `<script>`.
- **CodeBlock (Astro + TS).** Renderiza código con resaltado Shiki según lenguaje (Requisito 9.1) y expone botón "Copiar" que copia el contenido al portapapeles (Requisito 9.4). Puede llevar una explicación asociada (qué hace / qué observar) (Requisito 9.3).
- **CommandBlock (Astro).** Variante de bloque para comandos de terminal con estilo visual distinto del texto explicativo (Requisito 9.2), con explicación y resultado esperado asociados (Requisitos 9.3, 10.3).
- **SolutionReveal (Astro + TS).** Oculta la solución por defecto y la revela bajo demanda (Requisitos 11.2, 11.3). Si el challenge no tiene solución asociada, muestra "solución no disponible" (Requisitos 11.5, en tiempo de contenido resuelto en build).
- **TechnologyBadge (Astro).** Etiqueta visual de la categoría de un concepto (`Kubernetes | Tetragon | eBPF | AWS-EKS`, ampliable) acompañada de su `TechIcon` oficial (Requisitos 18.2, 18.3, 27).
- **DiagramRenderer (Astro).** Inserta el SVG de Mermaid generado en build; contenedor accesible y responsive.
- **TechIcon (Astro).** Muestra el icono/logo **oficial** de una tecnología a partir de su categoría, usando SVG locales de `public/icons/` mapeados por un registro tipado. Expone texto alternativo accesible y un respaldo visual si falta el icono (Requisito 27). Se usa en tarjetas de proyecto, tarjetas de módulo y junto a conceptos.

#### Content_Renderer y componentes de bloque (Requisitos 8, 28)

El cuerpo de cada sección de un módulo (Teoría / Lab / Challenge) es un **árbol de `Content_Block` tipados**. El **Content_Renderer** (`ContentRenderer.astro`) recorre esa lista y delega cada bloque en su componente dedicado, de modo que el layout y la tipografía los controla la plataforma y no el autor del contenido:

| Tipo de `Content_Block` | Componente | Responsabilidad |
|-------------------------|-----------|-----------------|
| `prose` / `heading` / `list` | `TheoryBlock.astro` | Prosa, encabezados y listas de la teoría, con tipografía y espaciado uniformes. |
| `command` | `CommandBlock.astro` | Comando de terminal con estilo de terminal, botón copiar, explicación y resultado esperado (Reqs 9.2–9.4, 10.3). |
| `code` | `CodeBlock.astro` | Código resaltado con Shiki en build (Req 9.1) + botón copiar (Req 9.4). |
| `labStep` | `LabStep.astro` | Paso numerado de lab: instrucción + comandos + resultado esperado (Reqs 10.1, 10.3, 28.2). |
| `callout` | `Callout.astro` | Alerta/nota (info, aviso, peligro, tip) con icono y color consistentes. |
| `diagram` | `DiagramRenderer.astro` | SVG de Mermaid generado en build; contenedor accesible y responsive. |
| `image` | `ImageBlock.astro` | Imagen con `alt`, pie opcional y encuadre responsive. |
| `challengeBrief` | `ChallengeBrief.astro` | Enunciado de challenge estructurado (objetivo, criterios de aceptación, entregables) (Req 28.3). |
| `techBadge` | `TechnologyBadge.astro` | Etiqueta de categoría del concepto, con `TechIcon`. |

Un tipo de bloque no reconocido se omite y el renderer continúa con el resto (Requisito 28.5). Los componentes de interacción ligera (copiar, revelar, pestañas) siguen el patrón de islas/scripts descrito arriba.

### Isla de progreso (hidratación y localStorage)

```mermaid
sequenceDiagram
    participant P as Página de módulo (HTML estático)
    participant I as Isla Preact (ProgressBar/LearningPathList)
    participant S as lib/storage.ts
    participant LS as localStorage

    P->>I: hidrata (client:load / client:visible)
    I->>S: readProgress(projectSlug)
    S->>LS: getItem("kll:progress:<project>")
    alt localStorage disponible
        LS-->>S: JSON del estado
        S-->>I: ProgressState
    else no disponible (Req 23.6)
        S-->>I: null + flag noPersist
        I->>P: banner "el progreso no se guardará"
    end
    Note over I: el Student marca lección/challenge
    I->>S: writeProgress(projectSlug, nextState)
    S->>LS: setItem(...)
    I->>I: recalcula % y estados, re-render
```

`lib/progress.ts` contiene la lógica **pura** (cálculo de porcentaje, reglas de completado, sugerencia de siguiente módulo) sin tocar el DOM ni `localStorage`; `lib/storage.ts` aísla el acceso a `localStorage` y su fallback. Esta separación permite testear la lógica de progreso de forma determinista.

---

## Data Models

### Modelo de contenido (Content_Model)

El contenido se organiza en **cinco content collections** definidas en `src/content.config.ts` con `glob` loaders que apuntan al contenido educativo del Requisito 24, y validadas con esquemas zod. La validación en build hace que un fichero que no cumpla el esquema falle o quede excluido (Requisitos 6.5, 8.4).

#### Relación entre el repo del Requisito 24 y `src/content` de Astro

**Decisión explícita:** no se duplica contenido. Las content collections **no** viven en `src/content/`, sino que sus `glob` loaders apuntan directamente a `projects/**` (Content Collections v2 permite ubicar el contenido fuera de `src/content` mediante el `base` del loader). Así, la estructura del Requisito 24 (`projects/01-tetragon-runtime-security/lessons|labs|challenges|solutions/…`) **es** la fuente de las colecciones. `lessons/` alimenta la colección `modules`; `labs/`, `challenges/` y `solutions/` alimentan sus colecciones homónimas; el `README.md` y metadatos del proyecto alimentan `projects`.

```mermaid
graph LR
    subgraph Repo["projects/01-tetragon-runtime-security/"]
        R["README.md + meta"]
        L["lessons/01..15"]
        LB["labs/*"]
        CH["challenges/*"]
        SO["solutions/*"]
    end
    subgraph Collections["Astro Content Collections v2"]
        CP["projects"]
        CM["modules"]
        CL["labs"]
        CC["challenges"]
        CS["solutions"]
    end
    R -->|glob loader| CP
    L -->|glob loader| CM
    LB -->|glob loader| CL
    CH -->|glob loader| CC
    SO -->|glob loader| CS
    CC -. solutionSlug .-> CS
    CM -. projectSlug .-> CP
    CM -. challengeSlugs .-> CC
```

#### Esquemas zod (resumen conceptual)

```mermaid
erDiagram
    PROJECT ||--o{ MODULE : contiene
    MODULE ||--o{ LAB : referencia
    MODULE ||--o{ CHALLENGE : referencia
    CHALLENGE |o--o| SOLUTION : "0..1 solución"

    PROJECT {
        string slug
        string title
        string[] objectives
        string[] prerequisites
        int moduleCount
        enum difficultyRange
    }
    MODULE {
        string slug
        int order
        string title
        enum difficulty
        string objective
        string[] prerequisites
        enum[] technologyCategory
        string projectSlug
        string[] challengeSlugs
    }
    LAB {
        string slug
        string moduleSlug
        string title
        string expectedResult
    }
    CHALLENGE {
        string slug
        string moduleSlug
        string title
        string statement
        string solutionSlug
    }
    SOLUTION {
        string slug
        string challengeSlug
        string explanation
        string commonErrors
    }
```

Definición conceptual de los esquemas (los tipos exactos se fijan en implementación). **El contenido de los módulos es un árbol de `Content_Block` tipado, no un cuerpo Markdown** (Requisitos 8, 28):

- **`projects`**: `{ slug, title, description, objectives: string[] (≥1), prerequisites: string[], moduleCount: int ≥1, difficultyRange: { from: Difficulty, to: Difficulty }, primaryTechnology: TechnologyCategory, order: int }`. `primaryTechnology` determina el `Tech_Icon` del Project (Req 3.1, 27). (Requisitos 3.1, 3.2, 4.1, 4.2)
- **`modules`** (equivale a Lesson): `{ slug, order: int, title, difficulty: Difficulty, objective: string, prerequisites: string[], technologyCategory: TechnologyCategory[] (≥1), projectSlug, challengeSlugs: string[], sections: PedagogicalSection[], body: { theory: ContentBlock[], lab: LabStep[], challenge: ChallengeBrief } }`. El campo `body` lleva el contenido estructurado por pestaña (Req 8, 28). (Requisitos 6.3, 6.4, 7, 8)
- **`labs`**: `{ slug, moduleSlug, title, steps: LabStep[], expectedResult: string }`. Cada `LabStep` es `{ instruction: string, commands: Command[], expectedResult?: string }`. (Requisitos 10.1, 10.3, 28.2)
- **`challenges`**: `{ slug, moduleSlug, title, brief: ChallengeBrief, solutionSlug?: string }`, con `ChallengeBrief = { objective: string, acceptanceCriteria: string[], deliverables: string[] }`. La solución se referencia, no se incrusta. (Requisitos 11.2, 11.5, 28.3)
- **`solutions`**: `{ slug, challengeSlug, content: ContentBlock[], explanation: string, commonErrors: string[] }`. (Requisitos 12.1, 12.2)

Tipos de `Content_Block` (unión discriminada por `type`, validada con zod):

- `prose` `{ type, text }` — párrafo/prosa de teoría.
- `heading` `{ type, level, text }` — subtítulo dentro de una sección.
- `list` `{ type, ordered, items: string[] }` — lista con/sin orden.
- `command` `{ type, command, explanation?, expectedResult? }` — comando de terminal (Reqs 9.2–9.4, 10.3).
- `code` `{ type, lang, code, explanation? }` — bloque de código resaltado (Req 9.1).
- `callout` `{ type, variant: "info"|"warning"|"danger"|"tip", text }` — alerta/nota.
- `diagram` `{ type, mermaid, caption?, alt }` — diagrama Mermaid renderizado a SVG en build.
- `image` `{ type, src, alt, caption? }` — imagen con texto alternativo.
- `techBadge` `{ type, category: TechnologyCategory }` — etiqueta de categoría con su `Tech_Icon`.

`LabStep = { instruction: string, commands: Command[] (donde Command = { command, explanation?, expectedResult? }), expectedResult?: string }`. `ChallengeBrief = { objective: string, acceptanceCriteria: string[], deliverables: string[] }`.

Enums zod:

- `Difficulty = enum("BEGINNER", "INTERMEDIATE", "ADVANCED")` (Requisitos 5.2, 6.4).
- `TechnologyCategory = enum("Kubernetes", "Docker", "Tetragon", "eBPF", "AWS-EKS", "Helm", "Prometheus", "Grafana", "Loki")` — ampliable al sumar proyectos; cada valor tiene un `Tech_Icon` oficial en `public/icons/` (Req 27). Cada concepto se etiqueta con **exactamente una** categoría; a nivel de módulo, `technologyCategory` es la lista de categorías de los conceptos que introduce (Requisitos 18.2, 18.3).
- `ContentBlockType = enum("prose","heading","list","command","code","callout","diagram","image","techBadge")`.

#### Registro de iconos oficiales (`Tech_Icon`)

`src/lib/tech-icons.ts` define un registro tipado `Record<TechnologyCategory, { src: string; label: string }>` que mapea cada categoría a su SVG oficial local en `public/icons/` (p. ej. `kubernetes.svg`, `docker.svg`, `tetragon.svg`/`cilium.svg`, `ebpf.svg`, `aws-eks.svg`, `helm.svg`, `prometheus.svg`, `grafana.svg`, `loki.svg`). El componente `TechIcon` lo consume; si falta un icono, muestra un respaldo (Req 27.6). La procedencia y atribución (CNCF Artwork para los proyectos cloud-native; recursos de marca de Docker/AWS) se documentan en `public/icons/CREDITS.md` (Req 27.7).

#### Estructura pedagógica de 8 secciones

El esquema `modules` valida que cada módulo declare las ocho secciones de la `Pedagogical_Structure` en orden (Requisito 7.1, 7.2): **Contexto → Concepto → Hands-on → Observación → Ejercicio → Challenge → Solución → Reflexión**. El formato de Lesson del Requisito 8.1 (Título, Objetivo, Conceptos, Prerrequisitos, Contexto, Pasos, Observa, ¿Qué está ocurriendo?, Experimenta, Challenge, Solución, Qué aprendiste, Siguiente paso) se materializa como el árbol de `Content_Block` del campo `body` de cada `module` (teoría/lab/challenge), y el mapeo a las 8 secciones se valida en build. Un módulo que no cumpla el orden/completo se marca incompleto con aviso (Requisitos 7.5, 6.5).

#### Añadir un proyecto futuro sin tocar código (Requisito 25)

Como los loaders son `glob` sobre `projects/**` y las páginas usan `getCollection()` + `getStaticPaths()`, añadir `projects/02-nuevo-proyecto/` con contenido que cumpla los esquemas zod hace que el nuevo proyecto aparezca automáticamente en `/projects` y genere sus páginas, **sin modificar componentes** (Requisitos 25.1). El MVP solo implementa el Tetragon_Project (Requisitos 3.4, 25.2).

### Modelo de datos del Progress_Tracker

Estado persistido en `localStorage`, una clave por proyecto: `kll:progress:<projectSlug>`.

```jsonc
// valor de kll:progress:01-tetragon-runtime-security
{
  "projectSlug": "01-tetragon-runtime-security",
  "modules": {
    "01-introduction": {
      "lessonsCompleted": ["theory"],   // ids de lecciones completadas
      "lessonsTotal": 1,
      "challengeCompleted": true,
      "status": "COMPLETADO"             // derivado, ver reglas
    },
    "02-environment-setup": {
      "lessonsCompleted": [],
      "lessonsTotal": 1,
      "challengeCompleted": false,
      "status": "NO_INICIADO"
    }
    // …resto de módulos
  },
  "updatedAt": "2025-01-01T00:00:00.000Z"
}
```

**Reglas de estado de módulo** (Requisitos 5.3, 5.4, 23.2, 23.4):

- `NO_INICIADO`: sin lecciones completadas y challenge no completado (o sin registro; Requisito 5.4).
- `EN_PROGRESO`: al menos una lección o el challenge completados, pero no todos.
- `COMPLETADO`: **todas** las lecciones del módulo completadas **y** el challenge completado (Requisito 23.2).

**Fórmula del porcentaje** (Requisito 23.3):

```
porcentaje = floor(100 * módulosCompletados / totalMódulos)   // entero en [0, 100]
```

donde `módulosCompletados` = nº de módulos con `status = COMPLETADO` y `totalMódulos` = nº de módulos del proyecto.

**Sugerencia de siguiente módulo** (Requisito 23.5): al completar un módulo, se sugiere el módulo no completado de menor `order` que sea mayor que el actual; si no hay posterior, el de menor `order` no completado.

**Fallback sin localStorage** (Requisito 23.6): `lib/storage.ts` detecta la indisponibilidad (excepción al escribir/leer, o `localStorage` inexistente). En ese caso el contenido educativo se muestra igualmente, el estado se mantiene solo en memoria de la isla, y se muestra un aviso de que el progreso no se guardará. El marcador de "challenge completado" por módulo (Requisito 23.4) se deriva de `challengeCompleted`.

---

## Diseño del contenido del proyecto Tetragon (mapa educativo)

### Los 15 módulos

El `Difficulty_Level` es **no decreciente** de 01 a 15 (Requisitos 5.1, 6.1). La observabilidad se introduce tarde (módulo 13), después de presentar Tetragon (módulo 04) (Requisito 22.1).

| # | Slug | Título | Difficulty | Objetivo educativo (capacidad demostrable) | Categorías de concepto |
|---|------|--------|-----------|---------------------------------------------|------------------------|
| 01 | `01-introduction` | Introducción a Runtime Security | BEGINNER | Explicar qué es la seguridad en tiempo de ejecución y por qué importa en Kubernetes | Kubernetes, Tetragon |
| 02 | `02-environment-setup` | Preparación del entorno | BEGINNER | Instalar y verificar Docker, kubectl, Minikube, Helm (Req 19.2) | Kubernetes |
| 03 | `03-ebpf-intro` | Introducción a eBPF | BEGINNER | Describir qué es eBPF y cómo observa el kernel sin modificarlo | eBPF |
| 04 | `04-tetragon-install` | Instalación de Tetragon | BEGINNER | Instalar Tetragon vía Helm (`cilium/tetragon`) y la CLI `tetra`, y verificar el DaemonSet | Tetragon |
| 05 | `05-first-events` | Primeros eventos | BEGINNER | Observar `process_exec`/`process_exit` por defecto con `tetra getevents` | Tetragon |
| 06 | `06-process-execution` | Process Execution Monitoring | INTERMEDIATE | Interpretar eventos de ejecución de procesos (binario, args, PID, padre) | Tetragon |
| 07 | `07-kubernetes-identity` | Kubernetes Identity | INTERMEDIATE | Justificar el uso de labels/selectores frente a IP dinámica de Pod (Req 15) | Kubernetes |
| 08 | `08-tracingpolicy` | TracingPolicy | INTERMEDIATE | Escribir una TracingPolicy básica y aplicarla (Req 16.1) | Tetragon |
| 09 | `09-file-access` | File Access Monitoring | INTERMEDIATE | Detectar acceso a ficheros (p. ej. `/etc/passwd`) mediante TracingPolicy | Tetragon |
| 10 | `10-network-monitoring` | Network Monitoring | INTERMEDIATE | Detectar actividad de red mediante TracingPolicy | Tetragon |
| 11 | `11-runtime-scenarios` | Runtime Security Scenarios | INTERMEDIATE | Combinar tipos de evento en escenarios realistas | Tetragon, Kubernetes |
| 12 | `12-enforcement` | Enforcement | ADVANCED | Configurar enforcement (bloqueo) además de observación | Tetragon |
| 13 | `13-observability` | Observabilidad | ADVANCED | Explicar el pipeline Fluent Bit → Loki → Grafana (Req 22.3) | Tetragon, Kubernetes |
| 14 | `14-eks-lab` | Laboratorio en Amazon EKS | ADVANCED | Ejecutar el lab en EKS multi-nodo (Req 20) | AWS-EKS, Kubernetes |
| 15 | `15-final-challenge` | Final Challenge | ADVANCED | Resolver el escenario integrador payment-api de extremo a extremo (Req 13) | Tetragon, Kubernetes, AWS-EKS |

Secuencia de dificultad: BEGINNER (01–05) → INTERMEDIATE (06–11) → ADVANCED (12–15). Es no decreciente por número de módulo (Requisito 6.1).

### Ubicación de labs y challenges

- **Labs** (Requisito 10.2), en `labs/`: `01-first-event` (módulo 05), `02-process-execution` (módulo 06), `03-file-access` (módulo 09), `04-network` (módulo 10), `05-policy` (módulo 08/11).
- **Challenges** (Requisitos 11.1, 11.4, 13): `challenge-01` (detección `/bin/sh` solo para Pods `app=payment-api`, módulo 08/11), `challenge-02` (acceso a fichero, módulo 09), `challenge-03` (red/enforcement, módulo 12), `final-challenge` (integrador payment-api ≥3 Pods, módulo 15). Cada challenge referencia a lo sumo una solución en `solutions/`, oculta por defecto (Requisitos 11.2, 12).
- **Observabilidad**: introducida en el módulo 13, después de Tetragon (módulo 04) (Requisito 22.1); `tetra getevents` aparece antes (módulo 05) que el pipeline Loki/Grafana (módulo 13) (Requisito 22.2).

### Orden progresivo obligatorio

- **Selectores de TracingPolicy** (Requisito 16.2): `podSelector → matchLabels → matchBinaries → matchArgs → selectores` (combinaciones). Las policies de un solo selector se presentan antes que cualquier policy que combine dos o más (Requisito 16.3).
- **Tipos de evento** (Requisito 14.1): `process_exec → process_exit → file → network`, cubriendo los cuatro antes de combinarlos.

```mermaid
graph LR
    subgraph Eventos["Orden de eventos (Req 14.1)"]
        E1[process_exec] --> E2[process_exit] --> E3[file] --> E4[network]
    end
    subgraph Selectores["Orden de selectores TracingPolicy (Req 16.2)"]
        S1[podSelector] --> S2[matchLabels] --> S3[matchBinaries] --> S4[matchArgs] --> S5[selectores combinados]
    end
```

### Demo_Application: runtime-security-demo

Diseño conceptual: un único `Deployment`/`Pod` con un contenedor que expone **ocho escenarios** ejecutables de forma independiente (Requisito 17.1), invocables vía `kubectl exec` o un pequeño script/endpoint dentro del contenedor. Cada escenario imprime una confirmación observable de inicio y fin (Requisito 17.2) y produce al menos un `Tetragon_Event` (Requisito 17.3).

**Corrección técnica sobre qué observa Tetragon.** Tetragon reporta `process_exec` y `process_exit` **por defecto** (sin política). La monitorización de **acceso a ficheros** y de **red** requiere una **TracingPolicy** explícita (con selectores como `matchBinaries`/`matchArgs`, p. ej. `matchArgs` sobre paths como `/etc/passwd`). El contenido debe dejar esto claro (Requisito 18.1).

| # | Escenario | Acción en el contenedor | Evento Tetragon | ¿Requiere TracingPolicy? |
|---|-----------|-------------------------|-----------------|--------------------------|
| 1 | Ejecutar un proceso | lanzar un binario (p. ej. `ls`) | `process_exec` / `process_exit` | No (por defecto) |
| 2 | Ejecutar una shell | `/bin/sh` | `process_exec` (binario `/bin/sh`) | No (por defecto) |
| 3 | Ejecutar curl | `curl <url>` | `process_exec` + evento de red | exec: no; red: sí |
| 4 | Leer un fichero | `cat <archivo>` | acceso a fichero | Sí (TracingPolicy file) |
| 5 | Acceder a `/etc/passwd` | `cat /etc/passwd` | acceso a fichero (`matchArgs` sobre `/etc/passwd`) | Sí (TracingPolicy file) |
| 6 | Crear un fichero | `touch <archivo>` | acceso/escritura de fichero | Sí (TracingPolicy file) |
| 7 | Conexión de red | abrir socket a un host | evento de red (connect) | Sí (TracingPolicy network) |
| 8 | Binario inesperado | ejecutar binario atípico | `process_exec` (binario inesperado) | No (por defecto); enforcement sí requiere policy |

El challenge de ejemplo (Requisito 11.4) usa el escenario 2 restringido por `podSelector`/`matchLabels` a `app=payment-api`. El challenge final (Requisito 13) parte de un `payment-api` con ≥3 Pods donde uno ejecuta un comportamiento inesperado.

---

## Infraestructura

El `Infrastructure_Code` reside en `infrastructure/`, separado del contenido educativo (Requisito 21.1), definido con Terraform u OpenTofu (Requisito 21.3), y **cada recurso lleva una descripción de qué crea y para qué** (Requisito 21.4).

### `infrastructure/minikube/`

Contiene la ruta local (Requisito 19). Incluye:

- Comandos y manifests documentados para arrancar Minikube y verificar el clúster.
- **Opcional**: configuración Terraform con el *provider* `helm` (y `kubernetes`) apuntando al contexto local de Minikube, para instalar Tetragon vía Helm chart `cilium/tetragon` de forma reproducible. Cada recurso (release de Helm, namespace) documentado (Requisito 21.4).
- Referencia a los pasos de instalación/verificación de Docker, kubectl, Minikube, Helm, Tetragon y `tetra` (Requisito 19.2).

### `infrastructure/eks/`

Módulos Terraform/OpenTofu para la ruta EKS (Requisito 20):

- **VPC**: red del clúster (subredes públicas/privadas). Documentar finalidad.
- **Cluster EKS**: plano de control gestionado por AWS.
- **Node group**: grupo de nodos gestionado con **≥2 nodos** (Requisito 20.4), para verificar que Tetragon corre en cada nodo.
- **Tetragon vía Helm**: release del chart `cilium/tetragon` sobre el clúster EKS (Requisito 20.3).

Cada recurso Terraform incluye una descripción (comentario/`description`) de qué crea y con qué finalidad (Requisito 21.4). La ruta documenta diferencias Minikube vs EKS (≥3), qué gestiona AWS vs el Student, y pasos de verificación/resolución ante fallos (Requisitos 20.1, 20.2, 20.5).

```mermaid
graph TB
    subgraph MK["infrastructure/minikube/"]
        MKC["Minikube (1 nodo)"] --> HT1["Helm: cilium/tetragon"]
    end
    subgraph EKS["infrastructure/eks/"]
        VPC["VPC"] --> CL["EKS control plane (AWS)"]
        CL --> NG["Node group (>=2 nodos)"]
        NG --> HT2["Helm: cilium/tetragon (DaemonSet por nodo)"]
    end
```

---

## Correctness Properties

*Una propiedad es una característica o comportamiento que debe cumplirse en todas las ejecuciones válidas de un sistema: esencialmente, un enunciado formal de lo que el sistema debe hacer. Las propiedades sirven de puente entre las especificaciones legibles por humanos y las garantías de corrección verificables por máquina.*

Las siguientes propiedades se derivan de las criterios de aceptación identificados como testeables en el prework, tras consolidar redundancias.

### Property 1: Un proyecto renderizado expone exactamente sus módulos declarados

*Para todo* proyecto válido con un conjunto de módulos declarados, la vista de lista de proyectos y la página del proyecto exponen exactamente ese conjunto de módulos (mismos slugs, sin faltar ni sobrar), y el `moduleCount` mostrado es igual al número real de módulos del proyecto, con el rango de dificultad dentro del enum `{BEGINNER, INTERMEDIATE, ADVANCED}`.

**Validates: Requirements 3.1, 4.3**

### Property 2: La dificultad de los módulos es no decreciente por número de módulo

*Para todo* proyecto válido, al ordenar sus módulos ascendentemente por `order`, la secuencia de `Difficulty_Level` resultante es no decreciente (con el orden BEGINNER < INTERMEDIATE < ADVANCED).

**Validates: Requirements 5.1, 6.1**

### Property 3: El estado de progreso de un módulo es siempre uno de los tres valores válidos

*Para todo* estado del Progress_Tracker y todo módulo, el estado derivado del módulo pertenece a `{NO_INICIADO, EN_PROGRESO, COMPLETADO}`, y si no existe registro para el módulo, el estado es `NO_INICIADO`.

**Validates: Requirements 5.3, 5.4**

### Property 4: El Learning Path excluye módulos sin posición preservando el orden del resto

*Para toda* lista de módulos en la que algunos carecen de `order`, el Learning_Path resultante excluye exactamente esos módulos y preserva el orden relativo ascendente de los módulos restantes.

**Validates: Requirements 5.5**

### Property 5: La estructura del proyecto Tetragon se valida contra los 15 slugs esperados

*Para todo* conjunto de módulos propuesto como Tetragon_Project, el validador de estructura lo acepta si y solo si contiene exactamente los 15 slugs esperados (`01-introduction` … `15-final-challenge`); cualquier conjunto con módulos faltantes o sobrantes es rechazado con una discrepancia identificable.

**Validates: Requirements 6.1, 6.5**

### Property 6: Cada módulo declara las ocho secciones pedagógicas en orden

*Para todo* módulo válido, sus secciones incluyen exactamente las ocho de la Pedagogical_Structure (Contexto, Concepto, Hands-on, Observación, Ejercicio, Challenge, Solución, Reflexión) en ese orden; cualquier módulo con secciones faltantes o fuera de orden es marcado incompleto con las secciones afectadas identificadas.

**Validates: Requirements 7.1, 7.2, 7.5**

### Property 7: Toda challenge tiene a lo sumo una solución y las soluciones parten ocultas

*Para toda* challenge, existe como máximo una solución asociada (`solutionSlug` opcional y único), y al renderizar la challenge la solución no es visible por defecto.

**Validates: Requirements 11.2, 11.5**

### Property 8: Cada concepto técnico tiene exactamente una categoría

*Para todo* concepto técnico presentado, su categoría es exactamente un valor del conjunto `{Kubernetes, Tetragon, eBPF, AWS-EKS}`, sin conceptos sin categoría ni con más de una.

**Validates: Requirements 18.2, 18.3**

### Property 9: El orden de introducción de tipos de evento y de selectores de TracingPolicy respeta la secuencia definida

*Para todo* recorrido de módulos del Tetragon_Project ordenados por `order`, la primera aparición de cada tipo de evento respeta la secuencia `process_exec → process_exit → file → network` (los cuatro antes de combinarse), y la primera aparición de cada selector respeta `podSelector → matchLabels → matchBinaries → matchArgs → combinados`, apareciendo toda policy de un único selector antes que cualquier policy que combine dos o más selectores.

**Validates: Requirements 14.1, 16.2, 16.3**

### Property 10: La observabilidad se introduce después de Tetragon y `tetra getevents` antes que el pipeline Loki/Grafana

*Para todo* ordenamiento de módulos del Tetragon_Project, `order(observabilidad) > order(módulo que presenta Tetragon)` y `order(módulo con tetra getevents) < order(módulo con el pipeline Tetragon → Loki → Grafana)`.

**Validates: Requirements 22.1, 22.2**

### Property 11: Un módulo está completado si y solo si todas sus lecciones y su challenge están completos

*Para todo* estado del Progress_Tracker y todo módulo, el módulo tiene estado `COMPLETADO` si y solo si todas sus lecciones están completadas y su challenge está completado; y el marcador de challenge completado del módulo refleja exactamente `challengeCompleted`.

**Validates: Requirements 23.2, 23.4**

### Property 12: El porcentaje de progreso es un entero en [0, 100] igual a completados/total

*Para todo* proyecto con `total ≥ 1` módulos y `completados ≤ total`, el porcentaje calculado es un entero en el rango `[0, 100]` e igual a `floor(100 * completados / total)`.

**Validates: Requirements 23.3**

### Property 13: La sugerencia de siguiente módulo es el módulo no completado elegible de menor orden

*Para todo* estado del Progress_Tracker con al menos un módulo no completado, la sugerencia de "siguiente módulo" es un módulo no completado, y es el de menor `order` entre los posteriores al módulo recién completado; si no hay posteriores no completados, es el de menor `order` no completado.

**Validates: Requirements 23.5**

### Property 14: Todo bloque de contenido reconocido se renderiza y los no reconocidos se omiten

*Para toda* lista de `Content_Block` de una sección, el Content_Renderer produce exactamente un elemento renderizado por cada bloque cuyo `type` pertenece a `ContentBlockType`, y omite (sin error) los bloques con `type` no reconocido, preservando el orden relativo del resto.

**Validates: Requirements 8.3, 28.4, 28.5**

### Property 15: Toda categoría tecnológica resuelve a un Tech_Icon con texto alternativo

*Para toda* `TechnologyCategory`, el registro de iconos resuelve a una entrada con `src` no vacío y `label` no vacío; si una categoría careciera de icono, el resolutor devuelve el respaldo en lugar de fallar.

**Validates: Requirements 27.1, 27.3, 27.5, 27.6**

---

## Error Handling

| Caso | Comportamiento | Requisitos |
|------|----------------|------------|
| Markdown inválido / esquema zod no cumplido | El build excluye la entrada inválida (o falla de forma controlada según severidad) y continúa generando el resto; la navegación no se rompe. Se emite aviso en build. | 1.6, 8.4 |
| Ruta de contenido inexistente | Página `404.astro` que indica "contenido no encontrado" con enlace a `/projects`. | 1.7 |
| Home no puede cargar su contenido | Indicación de contenido no disponible + enlace a la lista de proyectos. | 2.3 |
| Página de proyecto no puede cargar módulos | Indicación de que el contenido del proyecto no está disponible. | 4.5 |
| `localStorage` no disponible | Se muestra el contenido educativo sin persistencia; estado solo en memoria; banner "el progreso no se guardará". Sin excepción propagada. | 23.6 |
| Challenge sin solución disponible | El SolutionReveal muestra "la solución no está disponible" al solicitarla. Resuelto en build cuando `solutionSlug` no existe. | 11.5 |
| Estructura del proyecto inválida (≠15 módulos o falta uno) | El validador rechaza la estructura y muestra la discrepancia detectada. | 6.5 |
| Módulo sin las 8 secciones o desordenadas | Se marca incompleto e indica las secciones faltantes o fuera de orden. | 7.5 |

El principio general: los errores de contenido se detectan y contienen en **build** (frontera de confianza), de modo que el sitio publicado nunca sirve contenido roto ni interrumpe la navegación.

---

## Testing Strategy

Enfoque dual: **unit tests** para ejemplos concretos, casos límite y errores; **property-based testing (PBT)** para las propiedades universales anteriores.

### Property-based testing

- **Librería**: **fast-check** para TypeScript (no se implementa PBT desde cero).
- **Cobertura**: se implementa **una** prueba PBT por cada propiedad de la sección Correctness Properties (Property 1–13). Las propiedades operan sobre la lógica pura de `lib/progress.ts`, `lib/learning-path.ts`, `lib/content.ts` y los validadores de estructura/orden, usando generadores de: proyectos, listas de módulos (con `order` y `difficulty`), estados de Progress_Tracker, conceptos con categoría, y secuencias de eventos/selectores.
- **Configuración**: mínimo **100 iteraciones** por prueba de propiedad (`fc.assert(..., { numRuns: 100 })`).
- **Etiquetado**: cada prueba de propiedad lleva un comentario con el formato **Feature: kubernetes-learning-lab, Property {número}: {texto de la propiedad}**.

Los generadores deben cubrir explícitamente casos límite relevantes: total de módulos = 1 (Property 12), listas con módulos sin `order` (Property 4), conjuntos mutados con módulos faltantes/sobrantes (Property 5), estados con lecciones parcialmente completadas (Properties 3, 11).

### Unit tests (ejemplos y casos límite)

- **Ejemplo Tetragon** (Req 3.2): cargar el proyecto y comprobar `moduleCount == 15` y rango `BEGINNER..ADVANCED`.
- **Componentes de interacción**: copiar comando al portapapeles (Req 9.4, con mock del portapapeles), revelar solución (Req 11.3), cambio de pestañas Teoría/Lab/Challenge (Req 26.3).
- **Routing**: ruta inexistente → 404 con enlace a `/projects` (Req 1.7).
- **Edge case localStorage** (Req 23.6): mock que hace indisponible `localStorage`; verificar contenido visible + flag `noPersist` sin excepción.
- **Edge case build** (Req 1.6, 8.4): entrada inválida excluida y resto generado.
- **Documentación** (Req 19.2, 20): presencia de pasos de instalación con verificación por herramienta y de las secciones exigidas de la ruta EKS.

### Validación en build

- **Esquemas zod** de las content collections validan todo el contenido en build; el build falla o excluye entradas inválidas de forma controlada (Req 6.5, 8.4).
- **Smoke test de infraestructura** (Req 21.4): comprobar que cada recurso del `Infrastructure_Code` tiene una descripción asociada.
- **Build estático**: verificación en CI de que `astro build` genera el sitio estático sin errores.

### Verificación manual / reproducible del lab

Como criterio de calidad complementario, el lab debe poder completarse por un estudiante desde cero siguiendo el Minikube_Path (Req 19) y la ruta EKS (Req 20), incluyendo la ejecución de la Demo_Application y la observación de eventos con `tetra getevents`. Esta verificación es reproducible y manual, y valida la corrección técnica del contenido (Req 18.1) que las pruebas automáticas no cubren.
