---
slug: "08-tracingpolicy"
order: 8
title: "TracingPolicy"
difficulty: "INTERMEDIATE"
objective: "Escribir y aplicar una TracingPolicy básica, entendiendo su estructura y los selectores que determinan qué observa Tetragon."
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
    - type: callout
      variant: info
      text: >-
        El contenido detallado de este módulo está pendiente de redacción. Se
        completará con la teoría, los pasos de laboratorio y el challenge que
        desarrollan su objetivo. Mientras tanto, consulta el objetivo del módulo
        y los módulos previos ya completos (01–05).
    - type: prose
      text: >-
        Objetivo del módulo: escribir y aplicar una TracingPolicy básica,
        entendiendo su estructura y los selectores que determinan qué observa
        Tetragon.
  lab: []
---

# TracingPolicy

> **Objetivo:** escribir y aplicar una `TracingPolicy` básica, entendiendo su
> estructura y los selectores que determinan qué observa Tetragon.

<!-- TODO: redactar la introducción del módulo. -->

_(Contenido pendiente)_

## Contexto

_(Contenido pendiente)_

<!-- TODO: Contexto — hasta ahora Tetragon reportaba process_exec/process_exit
por defecto; la TracingPolicy permite observar comportamientos adicionales. -->

## Concepto

_(Contenido pendiente)_

<!-- TODO: Concepto — anatomía de una TracingPolicy y, muy importante, el ORDEN
EN QUE SE INTRODUCEN LOS SELECTORES (respetar en los módulos 08-11):
podSelector → matchLabels → matchBinaries → matchArgs → combinados.
Este módulo (08) introduce los primeros selectores; los posteriores se apoyan
en ellos. -->

## Hands-on

_(Contenido pendiente)_

<!-- TODO: Hands-on — escribir una TracingPolicy mínima y aplicarla con
`kubectl apply`; verificar con `kubectl get tracingpolicy`. -->

## Observación

_(Contenido pendiente)_

<!-- TODO: Observación — ver los eventos adicionales que produce la policy. -->

## Ejercicio

_(Contenido pendiente)_

<!-- TODO: Ejercicio — modificar los selectores (empezando por podSelector/
matchLabels) y observar el efecto. -->

## Challenge

_(Contenido pendiente)_

<!-- TODO: Challenge — reto de autoevaluación (challengeSlugs: []). -->

## Solución

_(Contenido pendiente)_

<!-- TODO: Solución — recorrido de la respuesta al challenge. -->

## Reflexión

_(Contenido pendiente)_

<!-- TODO: Reflexión — cierre y enlace al módulo 09 (File Access Monitoring). -->
