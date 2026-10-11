# Implementation Plan: Kubernetes Learning Lab

## Overview

Este plan convierte el diseño de la plataforma Astro —una plataforma educativa práctica sobre el ecosistema **Kubernetes y Docker**, con los **proyectos como eje**— y del primer proyecto **Tetragon Runtime Security Lab** (solo el primero de muchos) en tareas incrementales de código y contenido. Cada tarea construye sobre las anteriores sin dejar código huérfano.

**Reorientación (Fase G):** tras el MVP inicial, el plan incorpora el nuevo enfoque: reposicionamiento a plataforma genérica K8s+Docker, **iconos oficiales** de las tecnologías (`TechIcon` + SVG locales), y migración del contenido de módulos de Markdown a un **modelo de bloques tipados** (`Content_Block`) renderizado por componentes de interfaz dedicados (Requisitos 8, 27, 28).

El lenguaje de implementación es **TypeScript** (Astro SSG), tal como fija el diseño. Las pruebas basadas en propiedades (PBT) usan **fast-check** sobre la lógica pura (`lib/*.ts`) y validan las 13 Correctness Properties del diseño.

Las fases se ejecutan en orden: **A** scaffolding de la plataforma → **B** modelo de contenido y dominio (con sus tests) → **C** layouts, componentes y páginas → **D** contenido educativo Tetragon (prioridad en módulos 01–05 completos, 06–15 esqueleto válido) → **E** infraestructura → **F** validación end-to-end.

Convenciones:
- Las subtareas marcadas con `*` son opcionales (tests). No se implementan salvo petición explícita.
- Cada tarea referencia los requisitos que satisface por número.
- Fuera de alcance: proyectos futuros `02-…` a `09-…` (Requisito 25.2). No se crean tareas para ellos.

---

## Tasks

### FASE A — Scaffolding de la plataforma Astro

- [x] 1. Inicializar el proyecto Astro y su configuración base
  - [x] 1.1 Crear el proyecto Astro con TypeScript e integraciones
    - Inicializar `package.json` con Astro y las dependencias: `@astrojs/mdx`, `@astrojs/preact`, `preact`, y las de resaltado/diagramas (`shiki` viene integrado en Astro, `rehype-mermaid` + su motor de render)
    - Crear `astro.config.mjs` con `output: 'static'`, registrando las integraciones `mdx()` y `preact()`, configurando Shiki para el resaltado y `rehype-mermaid` como plugin rehype de Markdown/MDX
    - Crear `tsconfig.json` extendiendo la config estricta de Astro
    - Crear la estructura de carpetas `src/{pages,layouts,components,lib,styles}`, `projects/`, `docs/`, `infrastructure/`, `public/`
    - _Requisitos: 1.1, 1.2, 8.2, 9.1_

  - [x] 1.2 Configurar el runner de tests y fast-check
    - Añadir `vitest` y `fast-check` como dependencias de desarrollo
    - Crear la configuración de Vitest para ejecutar tests de la lógica pura de `src/lib/` (usar `vitest --run` para ejecución única, sin watch)
    - Añadir scripts `test` y `build` en `package.json`
    - Verificar que un test trivial de humo se ejecuta y pasa
    - _Requisitos: 1.1_

- [x] 2. Checkpoint — El proyecto compila y los tests corren
  - Ejecutar `astro build` y `vitest --run`; asegurar que ambos terminan sin errores. Ask the user if questions arise.

---

### FASE B — Modelo de contenido y librería de dominio

- [x] 3. Definir el modelo de contenido (content collections + esquemas zod)
  - [x] 3.1 Definir enums y tipos base del contenido
    - En `src/content.config.ts` (o un módulo `src/lib/schema.ts` reutilizable) definir `Difficulty = z.enum(["BEGINNER","INTERMEDIATE","ADVANCED"])` y `TechnologyCategory = z.enum(["Kubernetes","Tetragon","eBPF","AWS-EKS"])`
    - Definir el tipo/enum de las 8 secciones de la Pedagogical_Structure en orden: Contexto, Concepto, Hands-on, Observación, Ejercicio, Challenge, Solución, Reflexión
    - _Requisitos: 5.2, 6.4, 7.1, 18.2, 18.3_

  - [x] 3.2 Definir las cinco content collections con glob loaders
    - En `src/content.config.ts` definir con `defineCollection` + `glob` loader (apuntando a `projects/**`, sin duplicar en `src/content/`) las colecciones: `projects`, `modules`, `labs`, `challenges`, `solutions`
    - Esquema `projects`: `{ slug, title, description, objectives: string[] (≥1), prerequisites: string[], moduleCount: int ≥1, difficultyRange: {from,to}, order: int }`
    - Esquema `modules`: `{ slug, order: int, title, difficulty: Difficulty, objective, prerequisites: string[], technologyCategory: TechnologyCategory[] (≥1), projectSlug, challengeSlugs: string[], sections: PedagogicalSection[] }`
    - Esquema `labs`: `{ slug, moduleSlug, title, commands, expectedResult }`; `challenges`: `{ slug, moduleSlug, title, statement, solutionSlug? }`; `solutions`: `{ slug, challengeSlug, content, explanation, commonErrors: string[] }`
    - _Requisitos: 1.2, 3.1, 3.2, 4.1, 4.2, 6.3, 6.4, 7.1, 8.1, 8.3, 10.1, 10.3, 11.2, 11.5, 12.1, 12.2_

  - [ ]* 3.3 Escribir prueba de propiedad para la validación de estructura del proyecto Tetragon
    - **Property 5: La estructura del proyecto Tetragon se valida contra los 15 slugs esperados**
    - **Validates: Requirements 6.1, 6.5**
    - Generar conjuntos de módulos (completos, con faltantes, con sobrantes) y verificar aceptación sii los 15 slugs `01-introduction`…`15-final-challenge` están exactamente presentes, con discrepancia identificable en caso contrario

- [x] 4. Implementar la lógica pura del Progress_Tracker (`lib/progress.ts` + `lib/storage.ts`)
  - [x] 4.1 Implementar `lib/progress.ts` (lógica pura, sin DOM ni localStorage)
    - Función de derivación de estado de módulo → `NO_INICIADO | EN_PROGRESO | COMPLETADO` según lecciones y challenge
    - Función de porcentaje: `floor(100 * completados / total)`, entero en `[0,100]`
    - Función de sugerencia de siguiente módulo no completado por `order`
    - _Requisitos: 5.3, 5.4, 23.2, 23.3, 23.4, 23.5_

  - [ ]* 4.2 Escribir prueba de propiedad para el estado de módulo
    - **Property 3: El estado de progreso de un módulo es siempre uno de los tres valores válidos**
    - **Validates: Requirements 5.3, 5.4**

  - [ ]* 4.3 Escribir prueba de propiedad para la condición de módulo completado
    - **Property 11: Un módulo está completado si y solo si todas sus lecciones y su challenge están completos**
    - **Validates: Requirements 23.2, 23.4**

  - [ ]* 4.4 Escribir prueba de propiedad para el porcentaje de progreso
    - **Property 12: El porcentaje de progreso es un entero en [0, 100] igual a completados/total**
    - **Validates: Requirements 23.3**
    - Incluir el caso límite `total = 1`

  - [ ]* 4.5 Escribir prueba de propiedad para la sugerencia de siguiente módulo
    - **Property 13: La sugerencia de siguiente módulo es el módulo no completado elegible de menor orden**
    - **Validates: Requirements 23.5**

  - [x] 4.6 Implementar `lib/storage.ts` (acceso a localStorage con fallback)
    - Leer/escribir la clave `kll:progress:<projectSlug>` en `localStorage`
    - Detectar indisponibilidad de `localStorage` (excepción o inexistente) y devolver estado en memoria + flag `noPersist` sin propagar excepción
    - _Requisitos: 23.1, 23.6_

  - [ ]* 4.7 Escribir tests unitarios del fallback de storage
    - Mockear `localStorage` indisponible; verificar contenido accesible + flag `noPersist` sin excepción
    - _Requisitos: 23.6_

- [x] 5. Implementar el Learning_Path y los helpers de contenido (`lib/learning-path.ts` + `lib/content.ts`)
  - [x] 5.1 Implementar `lib/learning-path.ts`
    - Ordenar los módulos ascendentemente por `order`; excluir los módulos sin `order` preservando el orden relativo del resto y emitiendo aviso
    - Asociar a cada módulo su `Difficulty_Level` y su estado de progreso derivado
    - _Requisitos: 5.1, 5.2, 5.3, 5.5_

  - [ ]* 5.2 Escribir prueba de propiedad para la dificultad no decreciente
    - **Property 2: La dificultad de los módulos es no decreciente por número de módulo**
    - **Validates: Requirements 5.1, 6.1**

  - [ ]* 5.3 Escribir prueba de propiedad para la exclusión de módulos sin posición
    - **Property 4: El Learning Path excluye módulos sin posición preservando el orden del resto**
    - **Validates: Requirements 5.5**

  - [x] 5.4 Implementar `lib/content.ts` (relaciones y validaciones de orden/estructura)
    - Resolver la relación challenge↔solution (`solutionSlug` opcional, a lo sumo una solución), y la relación módulo→challenges y módulo→proyecto
    - Exponer helper que devuelve los módulos de un proyecto y comprueba que `moduleCount` = nº real de módulos
    - Implementar el validador de estructura del proyecto Tetragon (exactamente 15 slugs esperados)
    - Implementar la validación de orden de tipos de evento (`process_exec → process_exit → file → network`) y de selectores de TracingPolicy (`podSelector → matchLabels → matchBinaries → matchArgs → combinados`), y del posicionamiento de observabilidad
    - Implementar la validación de que cada módulo declara las 8 secciones pedagógicas en orden, marcando incompleto e identificando secciones afectadas
    - Implementar la comprobación de que cada concepto técnico tiene exactamente una categoría
    - _Requisitos: 3.1, 4.3, 6.1, 6.5, 7.1, 7.2, 7.5, 11.2, 11.5, 14.1, 16.2, 16.3, 18.2, 18.3, 22.1, 22.2_

  - [ ]* 5.5 Escribir prueba de propiedad para la exposición exacta de módulos del proyecto
    - **Property 1: Un proyecto renderizado expone exactamente sus módulos declarados**
    - **Validates: Requirements 3.1, 4.3**

  - [ ]* 5.6 Escribir prueba de propiedad para las 8 secciones pedagógicas en orden
    - **Property 6: Cada módulo declara las ocho secciones pedagógicas en orden**
    - **Validates: Requirements 7.1, 7.2, 7.5**

  - [ ]* 5.7 Escribir prueba de propiedad para la relación challenge↔solución oculta
    - **Property 7: Toda challenge tiene a lo sumo una solución y las soluciones parten ocultas**
    - **Validates: Requirements 11.2, 11.5**

  - [ ]* 5.8 Escribir prueba de propiedad para la categoría única por concepto
    - **Property 8: Cada concepto técnico tiene exactamente una categoría**
    - **Validates: Requirements 18.2, 18.3**

  - [ ]* 5.9 Escribir prueba de propiedad para el orden de eventos y selectores
    - **Property 9: El orden de introducción de tipos de evento y de selectores de TracingPolicy respeta la secuencia definida**
    - **Validates: Requirements 14.1, 16.2, 16.3**

  - [ ]* 5.10 Escribir prueba de propiedad para el posicionamiento de la observabilidad
    - **Property 10: La observabilidad se introduce después de Tetragon y `tetra getevents` antes que el pipeline Loki/Grafana**
    - **Validates: Requirements 22.1, 22.2**

- [x] 6. Checkpoint — Modelo de contenido y dominio validados
  - Ejecutar `vitest --run` y asegurar que todas las pruebas unitarias y de propiedad pasan. Ask the user if questions arise.

---

### FASE C — Layouts, componentes y páginas

- [x] 7. Implementar layouts y navegación
  - [x] 7.1 Implementar `BaseLayout.astro` y `Nav.astro`
    - `BaseLayout`: `<head>`, estilos globales, slot de contenido, inclusión de `Nav`
    - `Nav`: navegación entre Home, proyectos y módulos
    - Estilo base: documentación técnica / lab / playground, sin estética de LMS corporativo
    - _Requisitos: 26.1, 26.4_

  - [x] 7.2 Implementar `ModuleLayout.astro`
    - Marco de módulo que muestra de forma simultánea barra de progreso, módulo actual y pestañas Teoría/Lab/Challenge
    - _Requisitos: 26.2_

- [x] 8. Implementar los componentes de presentación e interacción
  - [x] 8.1 Implementar `CodeBlock.astro` y `CommandBlock.astro`
    - `CodeBlock`: resaltado Shiki según lenguaje declarado + botón "Copiar" (script TS que copia al portapapeles) + explicación asociada opcional
    - `CommandBlock`: estilo de terminal distinto del texto explicativo, con explicación y resultado esperado asociados
    - _Requisitos: 9.1, 9.2, 9.3, 9.4, 10.3_

  - [ ]* 8.2 Escribir test unitario de copiado al portapapeles
    - Mock del portapapeles; verificar que al solicitar copiar se copia el contenido del comando
    - _Requisitos: 9.4_

  - [x] 8.3 Implementar `SolutionReveal.astro`
    - Oculta la solución por defecto y la revela bajo demanda (script TS); si no hay solución asociada muestra "la solución no está disponible"
    - _Requisitos: 11.2, 11.3, 11.5, 12.1, 12.2_

  - [ ]* 8.4 Escribir test unitario de revelado de solución
    - Verificar estado oculto inicial y revelado bajo demanda; caso sin solución
    - _Requisitos: 11.3, 11.5_

  - [x] 8.5 Implementar `ModuleTabs.astro`
    - Pestañas Teoría/Lab/Challenge con cambio de contenido sin recargar (script TS, estado local)
    - _Requisitos: 26.2, 26.3_

  - [ ]* 8.6 Escribir test unitario del cambio de pestañas
    - Verificar que seleccionar una pestaña muestra su contenido correspondiente
    - _Requisitos: 26.3_

  - [x] 8.7 Implementar `TechnologyBadge.astro` y `DiagramRenderer.astro`
    - `TechnologyBadge`: etiqueta visual de categoría `Kubernetes | Tetragon | eBPF | AWS-EKS`
    - `DiagramRenderer`: inserta el SVG de Mermaid generado en build, contenedor accesible y responsive
    - _Requisitos: 8.2, 18.2_

  - [x] 8.8 Implementar la isla Preact `ProgressBar.tsx`
    - Hidratación en cliente; lee el estado del Progress_Tracker vía `lib/storage.ts` y muestra el porcentaje entero 0–100; banner "el progreso no se guardará" si `noPersist`
    - _Requisitos: 23.3, 23.6, 26.2_

  - [x] 8.9 Implementar la isla Preact `LearningPathList.tsx`
    - Renderiza los 15 módulos en orden ascendente con su `Difficulty_Level` y estado `NO_INICIADO | EN_PROGRESO | COMPLETADO` usando `lib/learning-path.ts`; excluye módulos sin posición con aviso; marcador de challenge completado por módulo
    - _Requisitos: 5.1, 5.2, 5.3, 5.4, 5.5, 23.4_

- [x] 9. Implementar las páginas y el enrutado estático
  - [x] 9.1 Implementar `index.astro` (Home) y `404.astro`
    - Home (`/`): propósito de la plataforma y enfoque "aprender haciendo" + acceso a `/projects`; si el contenido no carga, indicación + enlace a proyectos
    - `404.astro`: indica "contenido no encontrado" + enlace a `/projects`
    - _Requisitos: 1.7, 2.1, 2.2, 2.3_

  - [x] 9.2 Implementar `projects/index.astro` (lista de proyectos)
    - Usar `getCollection('projects')`; mostrar por proyecto nombre, nº módulos (≥1) y rango de dificultad; navegación a cada proyecto; indicación si no hay proyectos; mostrar solo el Tetragon_Project en el MVP
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 9.3 Implementar `projects/[project]/index.astro` (página de proyecto)
    - `getStaticPaths()` desde `getCollection('projects')`; mostrar objetivos, prerrequisitos y los 15 módulos con su dificultad; incluir el Learning_Path (isla); indicación si no cargan los módulos
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1_

  - [x] 9.4 Implementar `projects/[project]/[module].astro` (página de módulo)
    - `getStaticPaths()` desde `getCollection('modules')` (solo contenido válido genera página); render del cuerpo Markdown/MDX; pestañas Teoría/Lab/Challenge, barra de progreso y módulo actual; integrar `CodeBlock`/`CommandBlock`/`SolutionReveal`/`TechnologyBadge`/`DiagramRenderer`
    - _Requisitos: 7.2, 7.3, 7.4, 9.1, 9.2, 9.3, 11.2, 11.3, 12.1, 12.2, 26.2, 26.3_

  - [ ]* 9.5 Escribir test unitario de enrutado de contenido inexistente
    - Ruta inexistente → 404 con enlace a `/projects`; entrada Markdown inválida excluida del build sin romper el resto
    - _Requisitos: 1.6, 1.7, 8.4_

- [x] 10. Checkpoint — La plataforma renderiza con contenido de prueba mínimo
  - Ejecutar `astro build` y `vitest --run` con un contenido mínimo de prueba; asegurar que el sitio se genera y las pruebas pasan. Ask the user if questions arise.

---

### FASE D — Contenido educativo del proyecto Tetragon

> Prioridad del usuario: **crear COMPLETAMENTE los módulos 01–05**; los módulos 06–15 se crean como **esqueleto con frontmatter válido** que respete el orden progresivo (dificultad no decreciente; eventos `exec→exit→file→network`; selectores `podSelector→matchLabels→matchBinaries→matchArgs→combinados`), para que el esquema zod y el build pasen y se completen después.

- [x] 11. Crear la estructura de repositorio y los documentos de nivel de proyecto (Requisito 24)
  - [x] 11.1 Crear la estructura de `projects/01-tetragon-runtime-security/` y su README + prerequisites
    - Crear directorios `prerequisites/`, `lessons/`, `labs/`, `challenges/`, `solutions/`, `manifests/`, `policies/`, `infrastructure/`, `docs/`
    - `README.md` del proyecto con metadatos que alimentan la colección `projects` (objetivos ≥1, prerrequisitos, `moduleCount: 15`, `difficultyRange: BEGINNER..ADVANCED`, `order`)
    - `prerequisites/`: instalación secuencial de Docker, kubectl, Minikube, Helm, Tetragon y CLI `tetra`, con comando/paso de verificación por herramienta; definir cada término de Kubernetes antes de su primer uso; stack conceptual en orden Minikube → Kubernetes → Tetragon → eBPF, incluyendo Demo_Application y `tetra`; indicación de qué hacer si un prerrequisito no supera su verificación
    - _Requisitos: 3.2, 4.1, 4.2, 19.2, 19.3, 19.4, 19.5, 24.1_

  - [x] 11.2 Crear los documentos de nivel superior (Requisito 24.3, 24.4)
    - `README.md` de nivel superior del repositorio
    - `docs/learning-path.md`, `docs/glossary.md`, `docs/architecture.md`, `docs/troubleshooting.md`
    - _Requisitos: 24.3, 24.4_

- [x] 12. Crear el módulo 01 completo — Introducción a Runtime Security
  - Lección `lessons/01-introduction/` con frontmatter válido (`order: 1`, `difficulty: BEGINNER`, `technologyCategory: [Kubernetes, Tetragon]`, `objective`, las 8 secciones)
  - Cuerpo Markdown con el formato de lección del Requisito 8.1 (Título, Objetivo, Conceptos, Prerrequisitos, Contexto, Pasos, Observa, ¿Qué está ocurriendo?, Experimenta, Challenge, Solución, Qué aprendiste, Siguiente paso) mapeado a las 8 secciones pedagógicas en orden
  - Contenido técnicamente correcto sobre qué es la seguridad en tiempo de ejecución y por qué importa en Kubernetes; etiquetar cada concepto con exactamente una categoría vía `TechnologyBadge`
  - _Requisitos: 6.2, 6.3, 6.4, 7.1, 7.2, 7.3, 8.1, 18.1, 18.2, 18.3_

- [x] 13. Crear el módulo 02 completo — Preparación del entorno
  - Lección `lessons/02-environment-setup/` con frontmatter válido (`order: 2`, `difficulty: BEGINNER`, `technologyCategory: [Kubernetes]`, 8 secciones)
  - Contenido con instalación y verificación secuencial de Docker, kubectl, Minikube, Helm; comandos con explicación (qué hace / qué observar) y resultado esperado
  - _Requisitos: 6.2, 6.3, 7.1, 7.2, 7.4, 8.1, 9.3, 19.2, 19.3_

- [x] 14. Crear el módulo 03 completo — Introducción a eBPF
  - Lección `lessons/03-ebpf-intro/` con frontmatter válido (`order: 3`, `difficulty: BEGINNER`, `technologyCategory: [eBPF]`, 8 secciones)
  - Contenido técnicamente correcto: qué es eBPF y cómo observa el kernel sin modificarlo; separar claramente eBPF de Kubernetes y de Tetragon
  - _Requisitos: 6.2, 6.3, 7.1, 7.2, 7.3, 8.1, 18.1, 18.2, 18.3_

- [x] 15. Crear el módulo 04 completo — Instalación de Tetragon
  - Lección `lessons/04-tetragon-install/` con frontmatter válido (`order: 4`, `difficulty: BEGINNER`, `technologyCategory: [Tetragon]`, 8 secciones)
  - Contenido técnicamente correcto: instalar Tetragon vía Helm (chart `cilium/tetragon`) y la CLI `tetra`; verificar el DaemonSet (un agente por nodo); comandos con explicación y resultado esperado
  - _Requisitos: 6.2, 6.3, 7.1, 7.2, 7.4, 8.1, 9.3, 18.1, 19.2_

- [x] 16. Crear el módulo 05 completo — Primeros eventos
  - Lección `lessons/05-first-events/` con frontmatter válido (`order: 5`, `difficulty: BEGINNER`, `technologyCategory: [Tetragon]`, 8 secciones)
  - Contenido técnicamente correcto: observar `process_exec`/`process_exit` **por defecto** (sin política) con `tetra getevents`; enseñar a identificar en un evento Pod, Namespace, Container, proceso, proceso padre, binario, argumentos, PID, nodo y metadatos de Kubernetes; introducir `tetra getevents` aquí (antes que el pipeline Loki/Grafana)
  - Referenciar el lab `01-first-event` y su resultado esperado
  - _Requisitos: 6.2, 6.3, 7.1, 7.2, 7.4, 8.1, 9.3, 14.1, 14.2, 18.1, 22.2_

- [x] 17. Crear los módulos 06–15 como esqueleto con frontmatter válido
  - [x] 17.1 Crear esqueletos de módulos 06–11 (INTERMEDIATE)
    - `06-process-execution` (`order:6`, Tetragon), `07-kubernetes-identity` (`order:7`, Kubernetes), `08-tracingpolicy` (`order:8`, Tetragon), `09-file-access` (`order:9`, Tetragon), `10-network-monitoring` (`order:10`, Tetragon), `11-runtime-scenarios` (`order:11`, [Tetragon,Kubernetes]); todos `difficulty: INTERMEDIATE`
    - Frontmatter completo y las 8 secciones presentes (contenido placeholder marcado como pendiente) para que zod y el build pasen; respetar el orden de eventos y de selectores en las secciones donde se introduzcan
    - _Requisitos: 6.1, 6.2, 6.4, 7.1, 14.1, 16.2, 16.3_

  - [x] 17.2 Crear esqueletos de módulos 12–15 (ADVANCED)
    - `12-enforcement` (`order:12`, Tetragon), `13-observability` (`order:13`, [Tetragon,Kubernetes]), `14-eks-lab` (`order:14`, [AWS-EKS,Kubernetes]), `15-final-challenge` (`order:15`, [Tetragon,Kubernetes,AWS-EKS]); todos `difficulty: ADVANCED`
    - Frontmatter completo y 8 secciones presentes (placeholder pendiente); situar la observabilidad (módulo 13) después de Tetragon y del `tetra getevents` del módulo 05
    - _Requisitos: 6.1, 6.2, 6.4, 7.1, 22.1, 22.2_

- [x] 18. Crear la Demo_Application runtime-security-demo
  - [x] 18.1 Crear los manifests y el script de escenarios de la Demo_Application
    - En `manifests/`: `Deployment`/`Pod` de `runtime-security-demo` con un contenedor
    - Script/entrypoint con los **ocho escenarios** ejecutables de forma independiente (proceso, shell, curl, leer fichero, `/etc/passwd`, crear fichero, conexión de red, binario inesperado), cada uno con confirmación observable de inicio y fin
    - _Requisitos: 17.1, 17.2, 17.3_

  - [x] 18.2 Crear los manifests de payment-api para el challenge final
    - En `manifests/`: `Deployment` de `payment-api` con **≥3 Pods** y label `app=payment-api`
    - _Requisitos: 13.1_

- [x] 19. Crear las TracingPolicies de ejemplo con explicación línea por línea
  - En `policies/`: TracingPolicy de acceso a fichero (`/etc/passwd` vía `matchArgs`), TracingPolicy de red, y policy de detección de `/bin/sh` restringida a `app=payment-api` (vía `podSelector`/`matchLabels`)
  - Incluir para cada policy una explicación del propósito de cada línea no vacía
  - Respetar el orden de selectores y que las policies de un solo selector precedan a las combinadas
  - _Requisitos: 16.1, 16.3, 16.4, 18.1_

- [x] 20. Crear los labs reproducibles con resultado esperado
  - En `labs/`: `01-first-event` (módulo 05), `02-process-execution` (módulo 06), `03-file-access` (módulo 09), `04-network` (módulo 10), `05-policy` (módulo 08/11)
  - Cada lab con `moduleSlug`, comandos reales contra Kubernetes y `expectedResult` (resultado esperado observable)
  - _Requisitos: 10.1, 10.2, 10.3_

- [x] 21. Crear los challenges y sus soluciones
  - [x] 21.1 Crear los challenges (enunciado sin solución incrustada)
    - En `challenges/`: `challenge-01` (detección `/bin/sh` solo para Pods `app=payment-api`), `challenge-02` (acceso a fichero), `challenge-03` (red/enforcement), `final-challenge` (integrador payment-api ≥3 Pods)
    - Cada challenge con `moduleSlug`, `statement` y `solutionSlug` que referencia (no incrusta) su solución; el final-challenge exige identificar Pod, analizar eventos, identificar proceso, determinar comportamiento, crear TracingPolicy, filtrar workload, detectar, configurar enforcement, validar y documentar
    - _Requisitos: 11.1, 11.2, 11.4, 13.1, 13.2, 13.3_

  - [x] 21.2 Crear las soluciones (YAML + explicación + errores comunes)
    - En `solutions/`: una solución por challenge con `challengeSlug`, contenido YAML de la solución, explicación de por qué funciona y `commonErrors`
    - _Requisitos: 12.1, 12.2_

- [x] 22. Crear el contenido del experimento de identidad de Kubernetes (módulo 07) y su verificación
  - En el contenido del módulo `07-kubernetes-identity` (y manifests de apoyo si aplica): explicar por qué no diseñar policies solo por IP (IP dinámica), contrastar IP dinámica vs labels/selectores y su estabilidad ante recreación; experimento de eliminar y recrear un Pod comparando IP y labels; resultado esperado: labels idénticos, IP puede diferir
  - _Requisitos: 15.1, 15.2, 15.3, 15.4_

- [x] 23. Checkpoint — El contenido válida contra el esquema y el build pasa
  - Ejecutar `astro build`; asegurar que la validación zod de las 5 colecciones pasa (módulos 01–05 completos, 06–15 esqueleto válido) y el sitio se genera. Ask the user if questions arise.

---

### FASE E — Infraestructura (separada del contenido, Requisito 21)

- [ ] 24. Crear la infraestructura de Minikube
  - En `infrastructure/minikube/`: documentación de comandos para arrancar y verificar Minikube; **opcional** config Terraform/OpenTofu con provider `helm` (y `kubernetes`) apuntando al contexto local para instalar Tetragon vía chart `cilium/tetragon`; cada recurso (namespace, release Helm) con `description` de qué crea y para qué; referencia a los pasos de instalación/verificación del Requisito 19.2
  - _Requisitos: 19.1, 21.1, 21.2, 21.3, 21.4_

- [ ] 25. Crear la infraestructura de EKS y su documentación de ruta
  - [ ] 25.1 Crear los módulos Terraform/OpenTofu de EKS
    - En `infrastructure/eks/`: módulos para VPC, plano de control EKS, node group con **≥2 nodos**, y release Helm `cilium/tetragon`; cada recurso con `description` de qué crea y con qué finalidad
    - _Requisitos: 20.3, 20.4, 21.1, 21.2, 21.3, 21.4_

  - [ ] 25.2 Documentar la ruta EKS (diferencias, responsabilidades, verificación)
    - Sección que defina qué es EKS y enumere ≥3 diferencias observables Minikube vs EKS; sección que defina nodo y node group y liste ≥1 componente gestionado por AWS y ≥1 por el Student; instrucciones ejecutables para instalar Tetragon en EKS y observar con `tetra getevents`; cómo verificar Tetragon en cada nodo (multi-nodo); pasos de verificación/resolución ante fallos
    - _Requisitos: 20.1, 20.2, 20.3, 20.4, 20.5_

  - [ ]* 25.3 Escribir smoke test de descripción de recursos de infraestructura
    - Verificar que cada recurso del Infrastructure_Code (minikube y eks) tiene una descripción asociada
    - _Requisitos: 21.4_

---

### FASE F — Validación end-to-end

- [ ] 26. Verificar el build estático y la validación de content collections
  - Ejecutar `astro build`; confirmar que el sitio estático se genera sin errores y que la validación zod de las 5 content collections pasa; confirmar que las páginas Home, `/projects`, la página del proyecto y las páginas de los 15 módulos se generan
  - _Requisitos: 1.1, 1.2, 1.6, 6.5, 8.4_

- [ ] 27. Ejecutar la suite completa de tests (unit + PBT)
  - Ejecutar `vitest --run`; asegurar que todas las pruebas unitarias y las 13 pruebas de propiedad (Property 1–13, `numRuns ≥ 100`) pasan
  - _Requisitos: 3.1, 4.3, 5.1, 5.4, 5.5, 6.1, 6.5, 7.1, 7.5, 11.2, 11.5, 14.1, 16.2, 16.3, 18.2, 18.3, 22.1, 22.2, 23.2, 23.3, 23.4, 23.5_

- [ ] 28. Validar el recorrido "como estudiante desde cero" de los módulos 01–05 en Minikube
  - Documentar y verificar de forma reproducible que un estudiante desde cero puede completar los módulos 01–05 siguiendo el Minikube_Path: instalar prerrequisitos, arrancar Minikube, instalar Tetragon vía Helm, desplegar la Demo_Application y observar `process_exec`/`process_exit` con `tetra getevents`; confirmar la corrección técnica del contenido
  - _Requisitos: 18.1, 19.1, 19.2, 19.3, 19.4_

---

### FASE G — Reorientación: plataforma genérica, iconos oficiales y contenido como componentes

- [x] 29. Reposicionar la plataforma a ecosistema Kubernetes + Docker
  - Actualizar el copy de la Home (`src/pages/index.astro`), títulos y descripciones para presentar la plataforma como entorno práctico de aprendizaje del ecosistema Kubernetes y Docker basado en proyectos, con Tetragon como el proyecto 01 (no como enfoque de la plataforma)
  - Revisar textos de `/projects` y metadatos (`<title>`, descripción) acordes al nuevo enfoque
  - _Requisitos: 1 (historia), 2.1, 25.1_

- [x] 30. Sistema de iconos oficiales de tecnologías (`TechIcon`)
  - [x] 30.1 Descargar los SVG oficiales a `public/icons/` y documentar atribución
    - Añadir los SVG oficiales (CNCF Artwork para cloud-native; recursos de marca Docker/AWS): `kubernetes.svg`, `docker.svg`, `tetragon.svg` (o `cilium.svg`), `ebpf.svg`, `aws-eks.svg`, `helm.svg`, `prometheus.svg`, `grafana.svg`, `loki.svg`
    - Crear `public/icons/CREDITS.md` con procedencia y atribución de cada icono
    - _Requisitos: 27.2, 27.3, 27.7_
  - [x] 30.2 Registro tipado y componente `TechIcon`
    - Crear `src/lib/tech-icons.ts` con `Record<TechnologyCategory, { src, label }>` mapeando cada categoría a su SVG local
    - Ampliar `TechnologyCategory` en `src/lib/schema.ts` a: Kubernetes, Docker, Tetragon, eBPF, AWS-EKS, Helm, Prometheus, Grafana, Loki
    - Crear `src/components/TechIcon.astro`: recibe `category`, renderiza el SVG con `alt`/`aria-label` accesible y un respaldo si falta el icono
    - _Requisitos: 27.1, 27.3, 27.5, 27.6_
  - [ ]* 30.3 Prueba de propiedad del registro de iconos
    - **Property 15: Toda categoría tecnológica resuelve a un Tech_Icon con texto alternativo**
    - **Validates: Requirements 27.1, 27.3, 27.5, 27.6**
  - [x] 30.4 Integrar `TechIcon` en tarjetas de proyecto y de módulo
    - Añadir `primaryTechnology` al esquema `projects` y mostrar su icono en la tarjeta de proyecto (`/projects`)
    - Mostrar el/los `TechIcon` de `technologyCategory` en cada tarjeta de módulo de la página de proyecto, y junto a `TechnologyBadge`
    - _Requisitos: 3.1, 4.3, 27.4_

- [x] 31. Modelo de contenido como bloques tipados (`Content_Block`)
  - [x] 31.1 Definir el esquema de `Content_Block` y tipos de sección en `src/lib/schema.ts`
    - Unión discriminada por `type`: `prose`, `heading`, `list`, `command`, `code`, `callout`, `diagram`, `image`, `techBadge` (validada con zod)
    - Tipos `LabStep` (`{ instruction, commands: Command[], expectedResult? }`) y `ChallengeBrief` (`{ objective, acceptanceCriteria[], deliverables[] }`)
    - _Requisitos: 8.1, 8.2, 8.4, 28.1, 28.2, 28.3_
  - [x] 31.2 Actualizar las content collections al contenido estructurado
    - `modules`: añadir `body: { theory: ContentBlock[], lab: LabStep[], challenge: ChallengeBrief }`
    - `labs`: `steps: LabStep[]`; `challenges`: `brief: ChallengeBrief`; `solutions`: `content: ContentBlock[]`
    - Decidir el formato de autoría de los datos (frontmatter/JSON/`.data`) manteniendo glob sobre `projects/**` y validación zod en build
    - _Requisitos: 1.2, 8.1, 8.2, 8.5, 28.1, 28.2, 28.3_

- [x] 32. Content_Renderer y catálogo de componentes de bloque
  - [x] 32.1 Implementar los componentes de bloque
    - `TheoryBlock.astro` (prose/heading/list), `Callout.astro`, `ImageBlock.astro`, `LabStep.astro`, `ChallengeBrief.astro`; reutilizar `CodeBlock`/`CommandBlock`/`DiagramRenderer` existentes como renderers de bloque
    - _Requisitos: 9.1, 9.2, 9.3, 9.4, 10.1, 10.3, 28.1, 28.2, 28.3, 28.4_
  - [x] 32.2 Implementar `ContentRenderer.astro`
    - Recorre un `ContentBlock[]` y delega cada bloque en su componente por `type`; omite tipos no reconocidos sin romper el render
    - _Requisitos: 8.3, 28.4, 28.5_
  - [ ]* 32.3 Prueba de propiedad del renderer de bloques
    - **Property 14: Todo bloque de contenido reconocido se renderiza y los no reconocidos se omiten**
    - **Validates: Requirements 8.3, 28.4, 28.5**
  - [x] 32.4 Conectar la página de módulo al Content_Renderer
    - En `projects/[project]/[module].astro`, renderizar las pestañas Teoría/Lab/Challenge con `ContentRenderer`/`LabStep`/`ChallengeBrief` a partir del `body` del módulo (sustituyendo el render de Markdown)
    - _Requisitos: 26.2, 26.3, 28.1, 28.2, 28.3_

- [x] 33. Migrar el contenido del Tetragon_Project al modelo de bloques
  - Migrar los módulos 01–07 (contenido completo) y los esqueletos 08–15 de Markdown al nuevo `body` tipado (teoría en `ContentBlock[]`, labs en `LabStep[]`, challenges en `ChallengeBrief`)
  - Migrar `labs/`, `challenges/`, `solutions/` existentes a los nuevos campos estructurados preservando su contenido técnico
  - Mantener la validación de las 8 secciones pedagógicas sobre el nuevo modelo
  - _Requisitos: 6.2, 7.1, 7.2, 8.1, 8.2, 28.1, 28.2, 28.3_

- [x] 34. Checkpoint — Nuevo enfoque integrado
  - Ejecutar `astro build` y `vitest --run`; confirmar que el sitio se genera con el contenido estructurado, los iconos oficiales se muestran en proyectos/módulos, y las páginas de módulo renderizan Teoría/Lab/Challenge con componentes (no Markdown). Ask the user if questions arise.

---

## Notes

- Las subtareas marcadas con `*` son opcionales (tests) y pueden omitirse para un MVP más rápido; no se implementan salvo petición explícita.
- Cada tarea referencia sus requisitos para trazabilidad.
- Los checkpoints garantizan validación incremental (build + tests) en cada corte.
- Las pruebas de propiedad (fast-check, ≥100 iteraciones) validan las 13 Correctness Properties del diseño sobre la lógica pura de `src/lib/`.
- Prioridad de contenido: módulos 01–05 completos; 06–15 esqueleto con frontmatter válido para que el esquema y el build pasen, a completar después respetando el orden progresivo.
- Fuera de alcance: proyectos futuros `02-…`–`09-…` (Requisito 25.2). No se crean tareas para ellos.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "3.1"] },
    { "id": 2, "tasks": ["3.2", "3.3", "4.1", "4.6"] },
    { "id": 3, "tasks": ["4.2", "4.3", "4.4", "4.5", "4.7", "5.1", "5.4"] },
    { "id": 4, "tasks": ["5.2", "5.3", "5.5", "5.6", "5.7", "5.8", "5.9", "5.10", "7.1", "7.2"] },
    { "id": 5, "tasks": ["8.1", "8.3", "8.5", "8.7", "8.8", "8.9"] },
    { "id": 6, "tasks": ["8.2", "8.4", "8.6", "9.1", "9.2", "9.3", "9.4"] },
    { "id": 7, "tasks": ["9.5", "11.1", "11.2"] },
    { "id": 8, "tasks": ["12", "13", "14", "15", "16", "17.1", "17.2", "18.1", "18.2", "19"] },
    { "id": 9, "tasks": ["20", "21.1", "22", "24", "25.1"] },
    { "id": 10, "tasks": ["21.2", "25.2", "25.3"] },
    { "id": 11, "tasks": ["26", "27"] },
    { "id": 12, "tasks": ["28"] }
  ]
}
```
