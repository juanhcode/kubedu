---
slug: "09-file-access"
order: 9
title: "File Access Monitoring"
difficulty: "INTERMEDIATE"
objective: "Detect access to sensitive files (for example /etc/passwd) through a TracingPolicy, interpreting the file-type events that Tetragon generates."
prerequisites: []
technologyCategory:
  - "Tetragon"
projectSlug: "01-tetragon-runtime-security"
challengeSlugs: []
lang: "en"
translationKey: "09-file-access"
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
        The detailed content of this module is still pending. It will be
        completed with the theory, the lab steps and the challenge that develop
        its objective. In the meantime, review the module objective and the
        previous modules already complete (01–05).
    - type: prose
      text: >-
        Module objective: detect access to sensitive files (for example
        /etc/passwd) through a TracingPolicy, interpreting the file-type events
        that Tetragon generates.
  lab: []
---

# File Access Monitoring

> **Objective:** detect access to sensitive files (e.g. `/etc/passwd`)
> through a `TracingPolicy`, interpreting file-type events.

<!-- TODO: redactar la introducción del módulo. -->

_(Pending content)_

## Contexto

_(Pending content)_

<!-- TODO: Contexto — por qué vigilar el acceso a ficheros sensibles; enganche
con la TracingPolicy del módulo 08.
ORDEN DE TIPOS DE EVENTO (respetar): process_exec → process_exit → file →
network. Este módulo (09) introduce el tipo de evento `file`, después de los
eventos de proceso (05-06) y antes de los de red (módulo 10). -->

## Concepto

_(Pending content)_

<!-- TODO: Concepto — eventos de acceso a fichero y cómo seleccionarlos.
Reutilizar los selectores en el ORDEN introducido en el módulo 08:
podSelector → matchLabels → matchBinaries → matchArgs → combinados. -->

## Hands-on

_(Pending content)_

<!-- TODO: Hands-on — aplicar una TracingPolicy que observe el acceso a
/etc/passwd y provocar la lectura. -->

## Observación

_(Pending content)_

<!-- TODO: Observación — leer un evento de acceso a fichero real. -->

## Ejercicio

_(Pending content)_

<!-- TODO: Ejercicio — ampliar la policy a otros ficheros sensibles. -->

## Challenge

_(Pending content)_

<!-- TODO: Challenge — reto de autoevaluación (challengeSlugs: []). -->

## Solución

_(Pending content)_

<!-- TODO: Solución — recorrido de la respuesta al challenge. -->

## Reflexión

_(Pending content)_

<!-- TODO: Reflexión — cierre y enlace al módulo 10 (Network Monitoring). -->
