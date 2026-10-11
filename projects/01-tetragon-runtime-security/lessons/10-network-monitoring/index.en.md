---
slug: "10-network-monitoring"
order: 10
title: "Network Monitoring"
difficulty: "INTERMEDIATE"
objective: "Detect network activity (connections, destinations) through a TracingPolicy, interpreting the network-type events that Tetragon generates."
prerequisites: []
technologyCategory:
  - "Tetragon"
projectSlug: "01-tetragon-runtime-security"
challengeSlugs: []
lang: "en"
translationKey: "10-network-monitoring"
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
        Module objective: detect network activity (connections, destinations)
        through a TracingPolicy, interpreting the network-type events that
        Tetragon generates.
  lab: []
---

# Network Monitoring

> **Objective:** detect network activity (connections, destinations) through a
> `TracingPolicy`, interpreting network-type events.

<!-- TODO: write the module introduction. -->

_(Pending content)_

## Contexto

_(Pending content)_

<!-- TODO: Contexto — why monitor network activity; connect with the file
access from module 09.
EVENT TYPE ORDER (respect it): process_exec → process_exit → file →
network. This module (10) introduces the `network` event type, the last in the
sequence, after the process events (05-06) and the file events (module 09). -->

## Concepto

_(Pending content)_

<!-- TODO: Concepto — network events and how to select them.
Reuse the selectors in the ORDER introduced in module 08:
podSelector → matchLabels → matchBinaries → matchArgs → combined. -->

## Hands-on

_(Pending content)_

<!-- TODO: Hands-on — apply a TracingPolicy that observes network connections
and trigger a connection. -->

## Observación

_(Pending content)_

<!-- TODO: Observación — read a real network event (destination, port, protocol). -->

## Ejercicio

_(Pending content)_

<!-- TODO: Ejercicio — tune the policy to specific destinations/ports. -->

## Challenge

_(Pending content)_

<!-- TODO: Challenge — self-assessment challenge (challengeSlugs: []). -->

## Solución

_(Pending content)_

<!-- TODO: Solución — walkthrough of the challenge answer. -->

## Reflexión

_(Pending content)_

<!-- TODO: Reflexión — closing and link to module 11 (Runtime Security Scenarios). -->
