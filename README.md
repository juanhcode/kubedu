# Lumen

**Lumen** es una plataforma educativa **basada en proyectos** para aprender
**Docker y el ecosistema cloud native** (Kubernetes, observabilidad, redes y
seguridad) **haciendo**, no solo leyendo. Está construida con
[Astro](https://astro.build) como Static Site Generator (SSG): el sitio se
compila a HTML/CSS/JS estático, sin backend ni autenticación, y el progreso del
estudiante se guarda localmente en el navegador (`localStorage`).

El MVP entrega la plataforma web más el primer proyecto completo:
**Tetragon Runtime Security Lab** (15 módulos), ejecutable en **Minikube** y con
una ruta documentada para **Amazon EKS**.

## Propósito

- Enseñar **runtime security** y observabilidad en Kubernetes con
  [Tetragon](https://tetragon.io) (basado en eBPF) de forma incremental.
- Progresión pedagógica de dificultad **no decreciente**: `BEGINNER` →
  `INTERMEDIATE` → `ADVANCED`.
- Cada módulo combina teoría, un **lab** reproducible y un **challenge** con su
  solución, siguiendo una estructura pedagógica de 8 secciones.

Para la visión del recorrido completo lee [`docs/learning-path.md`](docs/learning-path.md).

## Estructura del repositorio

```
kubernetes-learning-lab/
├── src/              # Plataforma Astro (páginas, layouts, componentes, lib)
├── projects/         # CONTENIDO EDUCATIVO (lecciones, labs, challenges, …)
│   └── 01-tetragon-runtime-security/
├── docs/             # Documentación de nivel superior (ver más abajo)
├── infrastructure/   # Infraestructura como código (Minikube y EKS)
├── public/           # Assets estáticos (imágenes, favicons)
├── astro.config.mjs  # Integraciones: mdx, preact, shiki, rehype-mermaid
└── package.json
```

`src/` (plataforma), `projects/` (contenido) e `infrastructure/` (IaC) son
directorios hermanos y disjuntos. El contenido educativo **es** la fuente de
las content collections de Astro: los `glob` loaders apuntan directamente a
`projects/**`, por lo que no se duplica nada en `src/content/`.

### Dónde vive el contenido

- `projects/01-tetragon-runtime-security/lessons/` — los 15 módulos
  (`01-introduction` … `15-final-challenge`).
- `.../labs/`, `.../challenges/`, `.../solutions/` — labs reproducibles,
  challenges y sus soluciones.
- `.../manifests/`, `.../policies/` — manifiestos de Kubernetes y
  `TracingPolicy` de ejemplo.
- `.../prerequisites/` — instalación y verificación de las herramientas.

## Requisitos previos

- [Node.js](https://nodejs.org) 18 o superior y `npm`.

Para **ejecutar los labs** necesitarás además Docker, `kubectl`, Minikube, Helm
y la CLI `tetra`. Su instalación y verificación están documentadas en el propio
proyecto (`projects/01-tetragon-runtime-security/prerequisites/`) y, de forma
condensada, en [`docs/troubleshooting.md`](docs/troubleshooting.md).

## Cómo ejecutar la plataforma

```bash
# 1. Instalar dependencias
npm install

# 2. Servidor de desarrollo con recarga en caliente (http://localhost:4321)
npm run dev

# 3. Build estático de producción (genera dist/)
npm run build

# 4. Previsualizar el build de producción
npm run preview

# Ejecutar los tests (Vitest, incluye las property-based tests con fast-check)
npm test
```

El build valida el contenido contra los esquemas zod de las content
collections: si una lección, lab, challenge o solución no cumple su esquema, el
build lo señala. Las páginas se generan únicamente a partir de contenido válido.

## Rutas de ejecución del lab

El proyecto Tetragon se puede completar por dos caminos equivalentes en
contenido, descritos en `infrastructure/`:

- **Minikube (local).** Clúster de un nodo en tu máquina. Es la ruta por
  defecto para los módulos 01–05. Instala Tetragon vía Helm (chart
  `cilium/tetragon`) y observa eventos con `tetra getevents`.
- **Amazon EKS (nube).** Clúster multi-nodo gestionado por AWS (≥2 nodos) para
  verificar que Tetragon corre como DaemonSet en cada nodo. Las diferencias
  observables respecto a Minikube se documentan en el módulo de EKS.

El stack conceptual se presenta en este orden:
**Minikube → Kubernetes → Tetragon → eBPF**. Ver
[`docs/architecture.md`](docs/architecture.md) para el detalle.

## Documentación

- [`docs/learning-path.md`](docs/learning-path.md) — el recorrido de aprendizaje y los 15 módulos.
- [`docs/glossary.md`](docs/glossary.md) — glosario de términos clave.
- [`docs/architecture.md`](docs/architecture.md) — arquitectura de la plataforma y del stack Tetragon.
- [`docs/troubleshooting.md`](docs/troubleshooting.md) — problemas comunes y cómo resolverlos.

## Alcance

El MVP implementa únicamente el proyecto `01-tetragon-runtime-security`. La
arquitectura permite añadir proyectos futuros (`projects/02-…`) añadiendo solo
contenido que cumpla los esquemas, sin modificar el código de la plataforma.
