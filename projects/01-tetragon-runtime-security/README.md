---
slug: "01-tetragon-runtime-security"
title: "Tetragon Runtime Security Lab"
description: "Aprende seguridad en tiempo de ejecución en Kubernetes con Tetragon y eBPF, aprendiendo haciendo: 15 módulos progresivos de BEGINNER a ADVANCED, ejecutables en Minikube con una ruta documentada hacia Amazon EKS."
objectives:
  - "Explicar qué es la seguridad en tiempo de ejecución (runtime security) y por qué importa en Kubernetes."
  - "Instalar y operar Tetragon vía Helm junto a la CLI `tetra` para observar eventos del kernel con eBPF."
  - "Escribir y aplicar TracingPolicies para detectar ejecución de procesos, acceso a ficheros y actividad de red."
  - "Configurar enforcement (bloqueo), no solo observación, sobre workloads de Kubernetes identificados por labels."
  - "Construir un pipeline de observabilidad (Fluent Bit → Loki → Grafana) y resolver un escenario integrador de extremo a extremo."
prerequisites:
  - "Docker instalado y en ejecución."
  - "`kubectl` instalado y configurado."
  - "Minikube instalado (clúster local de un nodo)."
  - "Helm 3 instalado."
  - "Familiaridad básica con Kubernetes: Pods, Deployments, labels y selectores."
moduleCount: 15
difficultyRange:
  from: "BEGINNER"
  to: "ADVANCED"
primaryTechnology: "Tetragon"
order: 1
---

# Tetragon Runtime Security Lab

Bienvenido al primer proyecto de **Lumen**. Es una ruta de
aprendizaje basada en proyectos para entender la **seguridad en tiempo de
ejecución** (runtime security) en Kubernetes usando **Tetragon** y **eBPF**.

El enfoque es simple: **aprender haciendo**. Entiendes un concepto, lo ejecutas
en un lab real contra un clúster de Kubernetes y observas el resultado con tus
propios ojos.

## Qué vas a aprender

A lo largo de **15 módulos** progresivos pasarás de no saber qué es la seguridad
en tiempo de ejecución a resolver un escenario de detección y bloqueo de extremo
a extremo. La dificultad es **no decreciente**: empieza en `BEGINNER`, avanza a
`INTERMEDIATE` y termina en `ADVANCED`, sin saltos ni magia.

- **BEGINNER (módulos 01–05):** contexto de runtime security, preparación del
  entorno, introducción a eBPF, instalación de Tetragon y primeros eventos.
- **INTERMEDIATE (módulos 06–11):** monitorización de procesos, identidad de
  Kubernetes, TracingPolicies, acceso a ficheros, red y escenarios combinados.
- **ADVANCED (módulos 12–15):** enforcement, observabilidad, laboratorio en
  Amazon EKS y un challenge final integrador.

## Dónde se ejecuta

Todo el proyecto es ejecutable en **Minikube** (un clúster local de un nodo),
de modo que puedes seguir cada lab desde tu máquina sin coste de nube. El
módulo 14 documenta además la ruta hacia **Amazon EKS** (multi-nodo) para quien
quiera llevar los mismos ejercicios a un clúster gestionado real.

## Por dónde empezar

1. Revisa los **prerrequisitos** en [`prerequisites/`](./prerequisites/README.md)
   y verifica que tienes todo instalado antes de arrancar.
2. Sigue los módulos **en orden**, del 01 al 15. Cada módulo te guía desde el
   contexto y el concepto hasta el lab práctico y un challenge para consolidar.

## Estructura del proyecto

- `prerequisites/` — qué necesitas antes de empezar.
- `lessons/` — los 15 módulos del proyecto (`01-introduction` … `15-final-challenge`).
- `labs/` — labs reproducibles asociados a los módulos.
- `challenges/` — retos para consolidar lo aprendido.
- `solutions/` — soluciones de los challenges (ocultas por defecto).
- `manifests/` — manifiestos de Kubernetes usados en los labs.
- `policies/` — TracingPolicies de ejemplo.
- `infrastructure/` — referencias a la infraestructura (el IaC vive en `infrastructure/` del repositorio).
- `docs/` — documentación de apoyo específica del proyecto.
