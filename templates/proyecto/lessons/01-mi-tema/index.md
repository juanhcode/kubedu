---
# TODO: el slug coincide con el nombre de la carpeta del módulo.
slug: "01-mi-tema"
order: 1
title: "TODO: título del módulo"
difficulty: "BEGINNER"
# Un único objetivo, escrito como acción observable.
objective: "TODO: Desplegar … y comprobar que …"
prerequisites:
  - "TODO: módulo anterior o conocimiento necesario."
technologyCategory:
  - "Kubernetes"
projectSlug: "NN-mi-proyecto"
# Slugs de los challenges de este módulo (o [] si no tiene).
challengeSlugs:
  - "mi-proyecto-challenge-01"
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
        TODO: objetivo del módulo en una frase, dirigido al estudiante.
    - type: techBadge
      category: "Kubernetes"
    - type: heading
      level: 2
      text: "Contexto"
    - type: prose
      text: >-
        TODO: el problema real que resuelve este concepto y por qué importa en
        producción.
    - type: heading
      level: 2
      text: "Concepto"
    - type: prose
      text: >-
        TODO: define la idea antes de usarla.
    - type: diagram
      mermaid: |
        flowchart LR
          A[TODO origen] --> B[TODO destino]
      alt: "TODO: describe el diagrama en texto."
    - type: callout
      variant: tip
      text: >-
        TODO: un atajo o dato útil (o borra este bloque).
    - type: heading
      level: 2
      text: "Observación"
    - type: prose
      text: >-
        TODO: qué debe ver el estudiante tras el lab y cómo interpretarlo.
    - type: heading
      level: 2
      text: "Ejercicio"
    - type: list
      ordered: true
      items:
        - "TODO: variación pequeña que el estudiante hace solo."
    - type: heading
      level: 2
      text: "Reflexión"
    - type: prose
      text: >-
        TODO: qué se aprendió, límites del enfoque y qué viene en el siguiente
        módulo.
  lab:
    - instruction: >-
        Paso 1 — TODO: qué hace este paso y por qué.
      commands:
        - command: "kubectl create namespace lumen-lab"
          explanation: "TODO: qué hace el comando."
          expectedResult: "namespace/lumen-lab created"
    - instruction: >-
        Paso 2 — Limpieza. Borra todo lo que creó el lab.
      commands:
        - command: "kubectl delete namespace lumen-lab"
          expectedResult: "namespace \"lumen-lab\" deleted"
  challenge:
    objective: "TODO: qué debe lograr el estudiante en un caso nuevo."
    acceptanceCriteria:
      - "TODO: criterio comprobable 1."
    deliverables:
      - "TODO: qué entrega (manifiesto, salida de un comando…)."
---

# TODO: título del módulo

> El contenido que se muestra en la web es el del frontmatter (`body`). Este
> cuerpo Markdown es opcional y sirve como resumen para quien lee el repo.
