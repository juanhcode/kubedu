---
slug: "challenge-02"
moduleSlug: "09-file-access"
title: "Detección de acceso a fichero"
statement: "Escribe y aplica una TracingPolicy que detecte el acceso a un fichero sensible del sistema (por ejemplo /etc/passwd). La política debe generar un evento cuando un proceso abra o lea dicho fichero dentro del clúster. Entrega la TracingPolicy y la evidencia de que, al acceder al fichero objetivo, Tetragon emite el evento correspondiente con la información del proceso que realizó el acceso."
solutionSlug: "solution-02"
---

# Challenge: Detección de acceso a fichero

> **Enunciado:** detecta el acceso a un fichero sensible del sistema
> (por ejemplo, `/etc/passwd`).

## Qué se te pide

Diseña una `TracingPolicy` que:

1. Observe las operaciones de acceso a ficheros (apertura/lectura).
2. Se centre en un fichero sensible concreto, por ejemplo `/etc/passwd`.
3. Emita un evento con la información del proceso que accede al fichero.

## Criterios de aceptación

- Al leer o abrir el fichero objetivo, Tetragon genera un evento
  identificable.
- El evento incluye los datos del proceso responsable del acceso.
- La política está correctamente aplicada y es verificable en el clúster.

## Entregables

- El manifiesto de la `TracingPolicy`.
- La evidencia (logs/eventos) del acceso detectado.

<!-- La solución NO forma parte del enunciado: se referencia mediante
     `solutionSlug` y vive en la colección `solutions`. -->
