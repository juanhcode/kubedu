---
slug: "10-network-monitoring"
order: 10
title: "Network Monitoring"
difficulty: "INTERMEDIATE"
objective: "Detectar actividad de red (conexiones, destinos) mediante una TracingPolicy, interpretando los eventos de tipo network que genera Tetragon."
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
        Objetivo del módulo: detectar actividad de red (conexiones, destinos)
        mediante una TracingPolicy, interpretando los eventos de tipo network que
        genera Tetragon.
  lab: []
---

# Network Monitoring

> **Objetivo:** detectar actividad de red (conexiones, destinos) mediante una
> `TracingPolicy`, interpretando los eventos de tipo network.

<!-- TODO: redactar la introducción del módulo. -->

_(Contenido pendiente)_

## Contexto

_(Contenido pendiente)_

<!-- TODO: Contexto — por qué vigilar la actividad de red; enganche con el
acceso a ficheros del módulo 09.
ORDEN DE TIPOS DE EVENTO (respetar): process_exec → process_exit → file →
network. Este módulo (10) introduce el tipo de evento `network`, el último de la
secuencia, después de los eventos de proceso (05-06) y de fichero (módulo 09). -->

## Concepto

_(Contenido pendiente)_

<!-- TODO: Concepto — eventos de red y cómo seleccionarlos.
Reutilizar los selectores en el ORDEN introducido en el módulo 08:
podSelector → matchLabels → matchBinaries → matchArgs → combinados. -->

## Hands-on

_(Contenido pendiente)_

<!-- TODO: Hands-on — aplicar una TracingPolicy que observe conexiones de red y
provocar una conexión. -->

## Observación

_(Contenido pendiente)_

<!-- TODO: Observación — leer un evento de red real (destino, puerto, protocolo). -->

## Ejercicio

_(Contenido pendiente)_

<!-- TODO: Ejercicio — ajustar la policy a destinos/puertos concretos. -->

## Challenge

_(Contenido pendiente)_

<!-- TODO: Challenge — reto de autoevaluación (challengeSlugs: []). -->

## Solución

_(Contenido pendiente)_

<!-- TODO: Solución — recorrido de la respuesta al challenge. -->

## Reflexión

_(Contenido pendiente)_

<!-- TODO: Reflexión — cierre y enlace al módulo 11 (Runtime Security Scenarios). -->
