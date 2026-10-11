---
slug: "07-kubernetes-identity"
order: 7
title: "Kubernetes Identity"
difficulty: "INTERMEDIATE"
objective: "Justificar el uso de labels y selectores frente a la IP dinámica de un Pod como mecanismo estable de identidad de workloads en Kubernetes."
prerequisites: []
technologyCategory:
  - "Kubernetes"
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
        Objetivo del módulo: justificar el uso de labels y selectores frente a
        la IP dinámica de un Pod como mecanismo estable de identidad de workloads
        en Kubernetes.
  lab: []
---

# Kubernetes Identity

> **Objetivo:** justificar el uso de labels y selectores frente a la IP
> dinámica de un Pod como mecanismo estable de identidad de workloads.

En los módulos 05 y 06 aprendiste a leer eventos de Tetragon y a identificar en
ellos el Pod, el proceso y el nodo que los generaron. Esos eventos traen
muchísima información, y entre ella aparece algo tentador: la **IP del Pod**.
Es natural pensar: "si quiero vigilar este Pod, apunto mi política a su IP".

En este módulo vas a comprobar, con un experimento real, por qué esa intuición
es una trampa. La IP de un Pod no es su identidad: es una dirección prestada,
temporal, que Kubernetes reasigna cuando le conviene. La identidad estable de un
workload en Kubernetes son sus **labels**. Entender esto es el prerrequisito
directo del módulo 08, donde diseñarás tu primera `TracingPolicy` y tendrás que
elegir a qué Pods se aplica.

> **Categoría técnica:** todo este módulo trata un concepto de **Kubernetes**.
> No es específico de Tetragon, ni de eBPF, ni de AWS/EKS: es cómo Kubernetes
> identifica y organiza workloads.

## Contexto

Un Pod en Kubernetes es efímero por diseño. Cuando un Pod muere (porque falla,
porque lo borras, porque el `Deployment` lo reemplaza durante un rollout, o
porque el scheduler lo mueve a otro nodo), Kubernetes **no reanima el mismo
Pod**: crea uno nuevo. Ese Pod nuevo es, a efectos de red, un objeto distinto, y
recibe una **IP nueva** del rango de direcciones del clúster.

Esto no es un fallo: es el modelo. Kubernetes asume que los Pods van y vienen
constantemente. Escalar de 3 a 10 réplicas, recuperarse de la caída de un nodo o
desplegar una versión nueva implican destruir Pods y crear otros. Si tu forma de
referirte a un workload fuera "el Pod que vive en la IP `10.244.1.7`", esa
referencia quedaría obsoleta en el primer reinicio.

Por eso Kubernetes necesita una capa de identidad que **sobreviva** a la muerte
y recreación de Pods. Esa capa son los **metadatos**, y en concreto los
**labels**: pares clave/valor que tú asignas al workload y que Kubernetes copia
en cada Pod que crea a partir de la misma plantilla. Los labels son la pieza que
viste de refilón en los eventos de los módulos 05-06; ahora toca entender por
qué son el ancla correcta.

## Concepto

Comparemos los dos enfoques de forma explícita, porque esta tabla es la idea
central del módulo:

| Enfoque | Qué es | Estabilidad ante recreación del Pod |
| --- | --- | --- |
| **Pod identificado por IP** | Una dirección de red (`status.podIP`) que el plugin CNI asigna al Pod en el momento de crearlo. | **Inestable.** Al recrear el Pod, Kubernetes asigna una IP nueva del pool. La IP anterior se libera y puede reutilizarse para otro Pod distinto. |
| **Pod identificado por labels/selectores** | Pares clave/valor (`metadata.labels`, p. ej. `app=payment-api`) que defines en la plantilla del Pod. | **Estable.** Los labels forman parte de la plantilla del workload: cada Pod nuevo nace con exactamente los mismos labels. No cambian al recrear. |

La IP es **dinámica**: pertenece a la red, no al workload. Es un recurso que
Kubernetes gestiona y recicla. Diseñar una política de seguridad "para la IP
`10.244.1.7`" significa diseñar una política para *quienquiera* que ocupe esa IP
en ese momento, que mañana puede ser un Pod completamente distinto. Peor aún: el
Pod que querías vigilar reaparecerá con otra IP y tu política dejará de verlo.

Los labels son **estables** porque son parte de la *definición* del workload, no
de su *ejecución* concreta. Cuando declaras un `Deployment` con
`template.metadata.labels.app: payment-api`, le estás diciendo a Kubernetes:
"todo Pod que crees a partir de esto llevará esta etiqueta". El scheduler puede
mover el Pod, el nodo puede caerse, la IP puede cambiar diez veces... pero el
label `app=payment-api` viaja intacto con cada réplica.

De ahí la regla práctica, que aplicarás en el módulo 08:

> **No diseñes políticas por IP. Diseña políticas por label.**

Una `TracingPolicy` de Tetragon selecciona a qué Pods se aplica mediante
`podSelector` → `matchLabels` (por ejemplo, `app=payment-api`), precisamente
porque los labels sobreviven a la recreación del Pod y la IP no. Es el mismo
mecanismo que usan los `Service` y los `NetworkPolicy` de Kubernetes: todos
seleccionan workloads por label, nunca por IP. En este módulo vas a *comprobarlo
tú mismo* en lugar de creértelo.

## Hands-on

Vamos a reutilizar un workload que ya existe en el proyecto. Puedes usar
`runtime-security-demo` o `payment-api`; aquí usaremos `payment-api`
(`manifests/payment-api-deployment.yaml`), porque su label `app=payment-api` es
la misma que emplearás en el challenge del módulo 08.

El experimento es sencillo: **anotar la IP y los labels de un Pod, borrarlo,
dejar que Kubernetes lo recree y volver a anotar**. Luego comparamos.

**Paso 1 — Desplegar el workload (si no está ya desplegado).**

```bash
kubectl apply -f manifests/payment-api-deployment.yaml
```

- **Qué hace:** crea el `Deployment` `payment-api` con 3 réplicas.
- **Qué observar:** la salida `deployment.apps/payment-api created` (o
  `unchanged` si ya existía).

Espera a que los Pods estén `Running`:

```bash
kubectl rollout status deployment/payment-api
```

- **Qué hace:** bloquea hasta que el `Deployment` termine de desplegar sus Pods.
- **Qué observar:** `deployment "payment-api" successfully rolled out`.

**Paso 2 — Observar IP y labels ANTES (observación 1).**

```bash
kubectl get pods -l app=payment-api -o wide --show-labels
```

- **Qué hace:** lista los Pods con el label `app=payment-api`. `-o wide` añade la
  columna `IP` (y el nodo), y `--show-labels` añade la columna `LABELS`.
- **Por qué así:** fíjate que seleccionamos los Pods **por label**
  (`-l app=payment-api`), no por IP ni por nombre. Esto ya es el patrón que
  queremos demostrar: la etiqueta es el punto de referencia estable.
- **Qué observar:** anota, para uno de los Pods, su `NAME`, su `IP` y la columna
  `LABELS`.

Salida esperada (los nombres de Pod y las IPs variarán en tu clúster):

```text
NAME                           READY   STATUS    RESTARTS   AGE   IP            NODE       NOMINATED NODE   READINESS GATES   LABELS
payment-api-7c9f8b6d4f-abcde   1/1     Running   0          40s   10.244.1.7    minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
payment-api-7c9f8b6d4f-fghij   1/1     Running   0          40s   10.244.1.8    minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
payment-api-7c9f8b6d4f-klmno   1/1     Running   0          40s   10.244.1.9    minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
```

Elige **uno** de los Pods para seguirlo. En este ejemplo tomamos el primero:

- `NAME`: `payment-api-7c9f8b6d4f-abcde`
- `IP`: `10.244.1.7`
- `LABELS`: `app=payment-api,pod-template-hash=7c9f8b6d4f`

**Paso 3 — Eliminar el Pod elegido.**

```bash
kubectl delete pod payment-api-7c9f8b6d4f-abcde
```

- **Qué hace:** borra ese Pod concreto. Sustituye el nombre por el que anotaste.
- **Qué ocurre técnicamente:** como el Pod pertenece a un `Deployment`, su
  `ReplicaSet` detecta que faltan réplicas para cumplir `replicas: 3` y crea un
  **Pod nuevo** de inmediato para reemplazarlo. No es el mismo Pod reiniciado:
  es un objeto nuevo.
- **Qué observar:** `pod "payment-api-7c9f8b6d4f-abcde" deleted`.

**Paso 4 — Observar IP y labels DESPUÉS (observación 2).**

```bash
kubectl get pods -l app=payment-api -o wide --show-labels
```

- **Qué hace:** repite exactamente la misma consulta del Paso 2.
- **Qué observar:** el Pod que borraste ya no está; en su lugar hay uno con un
  `NAME` distinto. Compara su `IP` y sus `LABELS` con los que anotaste.

Salida esperada tras la recreación:

```text
NAME                           READY   STATUS    RESTARTS   AGE   IP            NODE       NOMINATED NODE   READINESS GATES   LABELS
payment-api-7c9f8b6d4f-fghij   1/1     Running   0          3m    10.244.1.8    minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
payment-api-7c9f8b6d4f-klmno   1/1     Running   0          3m    10.244.1.9    minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
payment-api-7c9f8b6d4f-pqrst   1/1     Running   0          8s    10.244.1.12   minikube   <none>           <none>            app=payment-api,pod-template-hash=7c9f8b6d4f
```

El Pod nuevo (`...-pqrst`) tiene:

- `NAME`: **distinto** (`payment-api-7c9f8b6d4f-pqrst`).
- `IP`: `10.244.1.12`, **distinta** de la anterior `10.244.1.7`.
- `LABELS`: `app=payment-api,...`, **idénticos**.

## Observación

Pon las dos observaciones una al lado de la otra. Esto es el corazón del
experimento:

| Atributo | Observación 1 (antes) | Observación 2 (después) | ¿Cambió? |
| --- | --- | --- | --- |
| Nombre del Pod | `payment-api-...-abcde` | `payment-api-...-pqrst` | **Sí** (nombre nuevo) |
| **IP del Pod** | `10.244.1.7` | `10.244.1.12` | **Puede cambiar** |
| **Label `app`** | `app=payment-api` | `app=payment-api` | **No** (idéntico) |

> **Resultado esperado (confírmalo):** los **labels** del Pod permanecen
> **idénticos** antes y después de la recreación, mientras que la **IP puede
> diferir** entre ambas observaciones.

Dos matices honestos para que interpretes bien lo que ves:

- La IP dice "**puede** diferir", no "siempre difiere". Según el plugin de red y
  el estado del clúster, un Pod recreado *podría* recibir por casualidad la misma
  IP que tenía. Lo que **no está garantizado** es que la mantenga, y en seguridad
  no puedes diseñar sobre algo que no está garantizado. Si en tu prueba la IP
  resultó igual, bórralo y recréalo un par de veces más: verás que la IP baila.
- El label `app=payment-api` es idéntico en todos los Pods del `Deployment`
  porque viene de la **plantilla** (`template.metadata.labels`). El label
  `pod-template-hash` lo añade Kubernetes y también es estable mientras no cambie
  la plantilla; el `NAME` sí incluye un sufijo aleatorio por Pod, por eso cambia.

La lectura es clara: si tu política dependiera de la IP, al recrear el Pod
dejaría de aplicarse al workload que querías vigilar (o peor, se aplicaría a otro
Pod que heredara esa IP). Si tu política depende del label `app=payment-api`,
sigue cazando al workload correcto sin que toques nada.

## Ejercicio

Repite el experimento tú mismo y responde por escrito. Puedes usar
`payment-api` o cambiar a `runtime-security-demo`
(`-l app=runtime-security-demo`) para comprobar que el comportamiento es el
mismo con otro workload.

1. Despliega el workload y lista sus Pods con
   `kubectl get pods -l <label> -o wide --show-labels`. Anota `NAME`, `IP` y
   `LABELS` de un Pod.
2. Borra ese Pod con `kubectl delete pod <nombre>` y espera unos segundos a que
   el `Deployment` lo reemplace.
3. Vuelve a ejecutar la misma consulta y localiza el Pod nuevo.
4. Responde:
   - ¿Cambió el `NAME`? ¿Cambió la `IP`? ¿Cambiaron los `LABELS`?
   - Si tuvieras que escribir una regla que aplique "a este workload" aunque se
     recree muchas veces, ¿la anclarías a la IP o al label `app=...`? ¿Por qué?
5. **Extra:** borra y recrea el Pod dos o tres veces seguidas y apunta la IP cada
   vez. Observa si se repite o no. Esto te enseña, de forma empírica, por qué la
   IP no sirve como identidad.

## Challenge

> **Reto de autoevaluación.** Resuélvelo mentalmente o por escrito antes de abrir
> la solución.

Un compañero quiere vigilar con una política de seguridad al workload
`payment-api`. Encuentra en un evento de Tetragon que uno de sus Pods tiene la IP
`10.244.1.7` y propone lo siguiente:

> "Voy a crear la política para que se aplique al Pod cuya IP es `10.244.1.7`.
> Así vigilo exactamente ese Pod."

Explica:

1. ¿Por qué esta política fallará con el tiempo, aunque el workload siga en el
   clúster?
2. ¿Qué debería usar en su lugar para identificar el workload de forma estable?
3. ¿Qué campo del `Deployment` garantiza que ese identificador se mantenga en
   cada Pod recreado?

## Solución

1. **Por qué fallará:** la IP `10.244.1.7` es dinámica; pertenece a la red del
   clúster, no al workload. En cuanto ese Pod se recree —por un rollout, un
   fallo, un reescalado o el movimiento a otro nodo— Kubernetes le asignará una
   IP nueva, y la política anclada a `10.244.1.7` dejará de aplicarse al Pod que
   quería vigilar. Como colofón, esa IP liberada podría reasignarse a un Pod
   distinto, de modo que la política terminaría apuntando al workload equivocado.

2. **Qué usar en su lugar:** identificar el workload por su **label**, con un
   selector de Kubernetes. En el módulo 08 esto se traduce en una `TracingPolicy`
   con `podSelector` → `matchLabels`, por ejemplo:

   ```yaml
   podSelector:
     matchLabels:
       app: payment-api
   ```

   Este selector aplica la política a *todos* los Pods con `app=payment-api`,
   presentes y futuros, independientemente de su IP, su nombre o el nodo donde
   corran.

3. **Qué campo lo garantiza:** `spec.template.metadata.labels` del `Deployment`.
   Al formar parte de la **plantilla del Pod**, Kubernetes copia esos labels en
   cada Pod que crea a partir del `Deployment`. Por eso `app=payment-api` aparece
   idéntico en toda réplica nueva, mientras que la IP (`status.podIP`) se asigna
   en tiempo de ejecución y no es estable.

> **Errores comunes:** confundir "el Pod reinició" con "el Pod se recreó" (son
> cosas distintas: un reinicio del contenedor conserva el Pod y su IP; una
> recreación crea un Pod nuevo con IP nueva); y asumir que, porque en una prueba
> la IP se mantuvo, la IP es estable: no lo está, solo coincidió.

## Reflexión

Lo que has comprobado hoy no es un detalle de Tetragon: es un principio de
Kubernetes. Los Pods son ganado, no mascotas; van y vienen, y con ellos su IP. La
identidad que perdura son los **labels**, porque forman parte de la definición
del workload y no de su ejecución concreta. Por eso toda la mecánica de selección
en Kubernetes —`Service`, `NetworkPolicy` y, como verás ahora, `TracingPolicy`—
se apoya en labels y selectores, nunca en IPs.

Con esto en la mano estás listo para el **módulo 08: TracingPolicy**, donde
escribirás tu primera política de Tetragon y usarás `podSelector` →
`matchLabels` (`app=payment-api`) para decidir a qué Pods se aplica. Ya sabes por
qué eliges el label y no la IP: acabas de verlo con tus propios ojos.
