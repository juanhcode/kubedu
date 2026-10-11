---
slug: "09-file-access"
order: 9
title: "File Access Monitoring"
difficulty: "INTERMEDIATE"
objective: "Detectar acceso a ficheros sensibles (por ejemplo /etc/passwd) mediante una TracingPolicy, interpretando los eventos de tipo file que genera Tetragon."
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
        Objetivo del módulo: detectar acceso a ficheros sensibles (por ejemplo
        /etc/passwd) mediante una TracingPolicy, interpretando los eventos de
        tipo file que genera Tetragon.
  lab: []
---

# File Access Monitoring

> **Objetivo:** detectar acceso a ficheros sensibles (p. ej. `/etc/passwd`)
> mediante una `TracingPolicy`, interpretando los eventos de tipo file.

<!-- TODO: redactar la introducción del módulo. -->

_(Contenido pendiente)_

## Contexto

_(Contenido pendiente)_

<!-- TODO: Contexto — por qué vigilar el acceso a ficheros sensibles; enganche
con la TracingPolicy del módulo 08.
ORDEN DE TIPOS DE EVENTO (respetar): process_exec → process_exit → file →
network. Este módulo (09) introduce el tipo de evento `file`, después de los
eventos de proceso (05-06) y antes de los de red (módulo 10). -->

## Concepto

_(Contenido pendiente)_

<!-- TODO: Concepto — eventos de acceso a fichero y cómo seleccionarlos.
Reutilizar los selectores en el ORDEN introducido en el módulo 08:
podSelector → matchLabels → matchBinaries → matchArgs → combinados. -->

## Hands-on

_(Contenido pendiente)_

<!-- TODO: Hands-on — aplicar una TracingPolicy que observe el acceso a
/etc/passwd y provocar la lectura. -->

## Observación

_(Contenido pendiente)_

<!-- TODO: Observación — leer un evento de acceso a fichero real. -->

## Ejercicio

_(Contenido pendiente)_

<!-- TODO: Ejercicio — ampliar la policy a otros ficheros sensibles. -->

## Challenge

_(Contenido pendiente)_

<!-- TODO: Challenge — reto de autoevaluación (challengeSlugs: []). -->

## Solución

_(Contenido pendiente)_

<!-- TODO: Solución — recorrido de la respuesta al challenge. -->

## Reflexión

_(Contenido pendiente)_

<!-- TODO: Reflexión — cierre y enlace al módulo 10 (Network Monitoring). -->
