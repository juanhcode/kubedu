---
slug: "08-tracingpolicy"
order: 8
title: "TracingPolicy"
difficulty: "INTERMEDIATE"
objective: "Write and apply a basic TracingPolicy, understanding its structure and the selectors that determine what Tetragon observes."
prerequisites: []
technologyCategory:
  - "Tetragon"
projectSlug: "01-tetragon-runtime-security"
challengeSlugs: []
lang: "en"
translationKey: "08-tracingpolicy"
reviewStatus: "draft"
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
    - type: callout
      variant: info
      text: >-
        The detailed content of this module is pending authoring. It will be
        completed with the theory, lab steps and challenge that develop its
        objective. In the meantime, review the module's objective and the
        previous modules already complete (01–05).
    - type: prose
      text: >-
        Module objective: write and apply a basic TracingPolicy, understanding
        its structure and the selectors that determine what Tetragon observes.
  lab: []
---

# TracingPolicy

> **Objective:** write and apply a basic `TracingPolicy`, understanding its
> structure and the selectors that determine what Tetragon observes.

<!-- TODO: redactar la introducción del módulo. -->

_(Content pending)_

## Contexto

_(Content pending)_

<!-- TODO: Contexto — hasta ahora Tetragon reportaba process_exec/process_exit
por defecto; la TracingPolicy permite observar comportamientos adicionales. -->

## Concepto

_(Content pending)_

<!-- TODO: Concepto — anatomía de una TracingPolicy y, muy importante, el ORDEN
EN QUE SE INTRODUCEN LOS SELECTORES (respetar en los módulos 08-11):
podSelector → matchLabels → matchBinaries → matchArgs → combinados.
Este módulo (08) introduce los primeros selectores; los posteriores se apoyan
en ellos. -->

## Hands-on

_(Content pending)_

<!-- TODO: Hands-on — escribir una TracingPolicy mínima y aplicarla con
`kubectl apply`; verificar con `kubectl get tracingpolicy`. -->

## Observación

_(Content pending)_

<!-- TODO: Observación — ver los eventos adicionales que produce la policy. -->

## Ejercicio

_(Content pending)_

<!-- TODO: Ejercicio — modificar los selectores (empezando por podSelector/
matchLabels) y observar el efecto. -->

## Challenge

_(Content pending)_

<!-- TODO: Challenge — reto de autoevaluación (challengeSlugs: []). -->

## Solución

_(Content pending)_

<!-- TODO: Solución — recorrido de la respuesta al challenge. -->

## Reflexión

_(Content pending)_

<!-- TODO: Reflexión — cierre y enlace al módulo 09 (File Access Monitoring). -->
