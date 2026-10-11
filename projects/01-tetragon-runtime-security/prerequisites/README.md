# Prerrequisitos

Antes de empezar el **Tetragon Runtime Security Lab** necesitas tener preparado
un entorno local básico de Kubernetes. Este proyecto está pensado para
ejecutarse en **Minikube**, de modo que todo funciona desde tu máquina sin coste
de nube. El módulo `02-environment-setup` guía la instalación paso a paso y la
verificación; esta página resume lo que debes tener a punto de antemano.

## Herramientas necesarias

| Herramienta | Para qué sirve | Cómo verificar |
|-------------|----------------|----------------|
| **Docker** | Driver de contenedores sobre el que Minikube levanta el clúster local. Debe estar instalado y en ejecución. | `docker version` |
| **kubectl** | Cliente de línea de comandos para interactuar con el clúster de Kubernetes. | `kubectl version --client` |
| **Minikube** | Clúster de Kubernetes local de un solo nodo donde ejecutarás todos los labs. | `minikube version` |
| **Helm 3** | Gestor de paquetes de Kubernetes; se usa para instalar Tetragon (`cilium/tetragon`). | `helm version` |

> La CLI `tetra` (cliente de Tetragon) **no** es un prerrequisito previo: se
> instala y verifica dentro del módulo `04-tetragon-install`.

## Conocimientos previos

No necesitas ser experto en seguridad ni en eBPF —precisamente eso es lo que vas
a aprender— pero sí conviene tener **familiaridad básica con Kubernetes**:

- Qué es un **Pod** y qué es un **Deployment**.
- Para qué sirven los **labels** y los **selectores** (los usarás para
  identificar workloads en las TracingPolicies).
- Cómo aplicar manifiestos con `kubectl apply -f` y consultar recursos con
  `kubectl get` / `kubectl describe`.

Si estos conceptos te resultan nuevos, repásalos antes de pasar del módulo 05:
a partir del módulo 07 (`Kubernetes Identity`) se vuelven centrales.

## Requisitos del sistema

- Una máquina con virtualización disponible para Docker/Minikube (Linux, macOS o
  Windows con WSL2).
- Recursos recomendados para Minikube: al menos **2 CPUs** y **4 GB de RAM**
  libres para el clúster local.
- Acceso a Internet para descargar imágenes de contenedor y los charts de Helm.

## Verificación rápida

Comprueba que todas las herramientas responden antes de empezar:

```bash
docker version
kubectl version --client
minikube version
helm version
```

Si todos los comandos devuelven una versión sin error, estás listo para
arrancar el clúster en el módulo `02-environment-setup`.
