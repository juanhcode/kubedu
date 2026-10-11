# Recorrido de aprendizaje (Learning Path)

Este documento describe cómo se progresa a través del **Kubernetes Learning
Lab** y, en concreto, a través del primer proyecto: **Tetragon Runtime Security
Lab**.

## Filosofía: aprender haciendo

La plataforma está basada en proyectos. En lugar de leer teoría de forma
aislada, en cada módulo:

1. Entiendes el **contexto** y el **concepto**.
2. Lo pones en práctica con un **lab** reproducible (comandos reales contra
   Kubernetes, con resultado esperado).
3. Observas los eventos que genera tu actividad.
4. Resuelves un **challenge** y, si lo necesitas, consultas la **solución**.

Cada módulo sigue una **estructura pedagógica de 8 secciones**, siempre en el
mismo orden:

**Contexto → Concepto → Hands-on → Observación → Ejercicio → Challenge →
Solución → Reflexión**

## Progresión de dificultad

La dificultad es **no decreciente** a lo largo del recorrido. Nunca retrocede:
una vez entras en `INTERMEDIATE` no vuelves a `BEGINNER`.

| Nivel | Módulos | Qué consigues |
|-------|---------|----------------|
| `BEGINNER` | 01–05 | Entender runtime security, preparar el entorno, instalar Tetragon y ver los primeros eventos. |
| `INTERMEDIATE` | 06–11 | Interpretar eventos, escribir `TracingPolicy`, detectar acceso a ficheros y red, y componer escenarios. |
| `ADVANCED` | 12–15 | Enforcement, observabilidad end-to-end, el lab en EKS y el challenge integrador. |

El seguimiento del progreso es local (en el navegador). Un módulo se marca como
`COMPLETADO` cuando **todas** sus lecciones y su challenge están completos; en
otro caso es `EN_PROGRESO` o `NO_INICIADO`. La barra de progreso muestra un
porcentaje entero de 0 a 100.

## Los 15 módulos del Tetragon Runtime Security Lab

| # | Slug | Título | Dificultad | Qué aprendes |
|---|------|--------|-----------|---------------|
| 01 | `01-introduction` | Introducción a Runtime Security | BEGINNER | Qué es la seguridad en tiempo de ejecución y por qué importa en Kubernetes. |
| 02 | `02-environment-setup` | Preparación del entorno | BEGINNER | Instalar y verificar Docker, kubectl, Minikube y Helm. |
| 03 | `03-ebpf-intro` | Introducción a eBPF | BEGINNER | Qué es eBPF y cómo observa el kernel sin modificarlo. |
| 04 | `04-tetragon-install` | Instalación de Tetragon | BEGINNER | Instalar Tetragon vía Helm y la CLI `tetra`; verificar el DaemonSet. |
| 05 | `05-first-events` | Primeros eventos | BEGINNER | Observar `process_exec`/`process_exit` por defecto con `tetra getevents`. |
| 06 | `06-process-execution` | Process Execution Monitoring | INTERMEDIATE | Interpretar eventos de ejecución (binario, args, PID, proceso padre). |
| 07 | `07-kubernetes-identity` | Kubernetes Identity | INTERMEDIATE | Por qué usar labels/selectores en vez de la IP dinámica de un Pod. |
| 08 | `08-tracingpolicy` | TracingPolicy | INTERMEDIATE | Escribir y aplicar una `TracingPolicy` básica. |
| 09 | `09-file-access` | File Access Monitoring | INTERMEDIATE | Detectar acceso a ficheros (p. ej. `/etc/passwd`) con una policy. |
| 10 | `10-network-monitoring` | Network Monitoring | INTERMEDIATE | Detectar actividad de red con una policy. |
| 11 | `11-runtime-scenarios` | Runtime Security Scenarios | INTERMEDIATE | Combinar tipos de evento en escenarios realistas. |
| 12 | `12-enforcement` | Enforcement | ADVANCED | Configurar bloqueo (enforcement), no solo observación. |
| 13 | `13-observability` | Observabilidad | ADVANCED | El pipeline Fluent Bit → Loki → Grafana. |
| 14 | `14-eks-lab` | Laboratorio en Amazon EKS | ADVANCED | Ejecutar el lab en un clúster EKS multi-nodo. |
| 15 | `15-final-challenge` | Final Challenge | ADVANCED | Resolver el escenario integrador `payment-api` de extremo a extremo. |

## Órdenes de introducción obligatorios

Para mantener la coherencia pedagógica, dos secuencias se introducen siempre en
orden a lo largo del recorrido:

- **Tipos de evento:** `process_exec` → `process_exit` → `file` → `network`.
  Los cuatro se cubren antes de combinarlos en escenarios.
- **Selectores de `TracingPolicy`:** `podSelector` → `matchLabels` →
  `matchBinaries` → `matchArgs` → selectores combinados. Las policies de un
  solo selector se presentan antes que cualquier policy que combine varios.

Además, la **observabilidad** se introduce tarde (módulo 13), después de
presentar Tetragon (módulo 04). La herramienta `tetra getevents` aparece pronto
(módulo 05), antes que el pipeline Loki/Grafana (módulo 13).

## Cómo recorrerlo

1. Empieza por el módulo 01 y avanza en orden ascendente.
2. Completa el lab de cada módulo en Minikube antes de pasar al siguiente.
3. Intenta cada challenge por tu cuenta; revela la solución solo cuando lo
   necesites.
4. Cuando domines Minikube, repite el flujo en EKS (módulo 14) para ver las
   diferencias de un entorno multi-nodo gestionado.
