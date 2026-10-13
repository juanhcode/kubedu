# Glosario

Términos clave que aparecen a lo largo de **Kubedu**. Cada
término se define antes de usarse en los módulos; este glosario sirve como
referencia rápida.

## Kubernetes y entornos

**Kubernetes (K8s)**
: Orquestador de contenedores. Programa, escala y gestiona el ciclo de vida de
  las aplicaciones empaquetadas en contenedores, distribuyéndolas entre los
  nodos de un clúster.

**Clúster**
: Conjunto de máquinas (nodos) que ejecutan cargas de trabajo de Kubernetes,
  coordinadas por un plano de control.

**Nodo (Node)**
: Máquina (física o virtual) del clúster donde se ejecutan los Pods. En
  Minikube hay un solo nodo; en EKS suele haber varios.

**Node group**
: Grupo de nodos gestionado de forma conjunta (misma configuración, escalado
  común). En EKS se define por infraestructura con un número mínimo de nodos.

**Pod**
: Unidad mínima desplegable en Kubernetes. Agrupa uno o más contenedores que
  comparten red y almacenamiento. Un Pod tiene una **IP dinámica** que puede
  cambiar al recrearse.

**Container (Contenedor)**
: Proceso aislado que empaqueta una aplicación y sus dependencias. Se ejecuta
  dentro de un Pod.

**Namespace**
: Partición lógica del clúster para agrupar y aislar recursos.

**Deployment**
: Recurso que gestiona un conjunto de Pods idénticos, su número de réplicas y
  las actualizaciones.

**Label / Selector**
: Pares clave-valor (`app=payment-api`) adjuntos a recursos. Los selectores
  eligen recursos por sus labels. A diferencia de la IP, los labels son
  **estables** ante recreaciones del Pod, por lo que son la base correcta para
  escribir policies.

**kubectl**
: Cliente de línea de comandos para interactuar con un clúster de Kubernetes
  (desplegar, inspeccionar, ejecutar comandos en contenedores).

**Minikube**
: Herramienta que levanta un clúster de Kubernetes de un solo nodo en tu
  máquina local. Ruta por defecto de los primeros módulos del lab.

**Amazon EKS (Elastic Kubernetes Service)**
: Servicio gestionado de Kubernetes en AWS. El plano de control lo gestiona AWS;
  los nodos y las cargas de trabajo los gestiona el estudiante. Permite probar
  el lab en un entorno multi-nodo.

**Helm**
: Gestor de paquetes de Kubernetes. Instala aplicaciones mediante *charts*
  (p. ej. el chart `cilium/tetragon`) y *releases*.

**DaemonSet**
: Recurso que garantiza que una copia de un Pod se ejecute en **cada nodo** del
  clúster. Tetragon se despliega como DaemonSet para observar todos los nodos.

## Observabilidad y seguridad en tiempo de ejecución

**Runtime security (Seguridad en tiempo de ejecución)**
: Disciplina que observa y, opcionalmente, controla lo que hacen los procesos
  **mientras se ejecutan** (qué binarios lanzan, qué ficheros abren, qué
  conexiones de red establecen), en contraste con los análisis estáticos
  previos al despliegue.

**eBPF (extended Berkeley Packet Filter)**
: Tecnología del kernel de Linux que permite ejecutar programas seguros y
  acotados dentro del kernel para observar o actuar sobre eventos del sistema
  **sin modificar el código del kernel**. Es la base sobre la que opera
  Tetragon. eBPF, Kubernetes y Tetragon son capas distintas.

**Tetragon**
: Herramienta de observabilidad y enforcement en tiempo de ejecución, basada en
  eBPF. Observa eventos de procesos, ficheros y red con contexto de Kubernetes
  (Pod, Namespace, labels) y puede aplicar políticas de bloqueo.

**tetra (CLI)**
: Cliente de línea de comandos de Tetragon. `tetra getevents` transmite en vivo
  los eventos que Tetragon detecta.

**Tetragon_Event (Evento de Tetragon)**
: Registro de una actividad observada. Incluye metadatos de Kubernetes (Pod,
  Namespace, Container, nodo) y del proceso (binario, argumentos, PID, proceso
  padre).

**process_exec**
: Tipo de evento que Tetragon reporta **por defecto** cuando se ejecuta un
  proceso (un binario arranca).

**process_exit**
: Tipo de evento que Tetragon reporta **por defecto** cuando un proceso termina.

**TracingPolicy**
: Recurso personalizado de Tetragon que define **qué observar o bloquear** más
  allá de los eventos por defecto. La monitorización de acceso a ficheros y de
  red requiere una TracingPolicy explícita.

**Selectores de TracingPolicy**
: Criterios para acotar a qué aplica una policy. Se introducen en orden:
  `podSelector` (por Pod/labels), `matchLabels`, `matchBinaries` (por binario),
  `matchArgs` (por argumentos, p. ej. el path `/etc/passwd`) y combinaciones.

**Enforcement**
: Modo en el que Tetragon no solo observa sino que **actúa** (p. ej. bloquea o
  termina) ante un comportamiento definido por una policy.

**Demo_Application (`runtime-security-demo`)**
: Aplicación de ejemplo del lab. Un contenedor con ocho escenarios ejecutables
  de forma independiente (ejecutar un proceso, una shell, `curl`, leer un
  fichero, acceder a `/etc/passwd`, crear un fichero, abrir una conexión de red
  y ejecutar un binario inesperado), cada uno generando al menos un evento.

**payment-api**
: Aplicación del challenge final. Un Deployment con ≥3 Pods (label
  `app=payment-api`) donde uno ejecuta un comportamiento inesperado que hay que
  detectar y contener.

## Pipeline de observabilidad

**Fluent Bit**
: Agente ligero que recolecta, transforma y transporta logs (en este lab, los
  eventos de Tetragon) hacia un almacén.

**Loki**
: Sistema de almacenamiento y consulta de logs.

**Grafana**
: Herramienta de visualización de logs y métricas mediante paneles.

**Prometheus**
: Sistema de almacenamiento de métricas (opcional en este lab).

## Infraestructura

**Infrastructure as Code (IaC)**
: Definición de la infraestructura en ficheros versionables.

**Terraform / OpenTofu**
: Herramientas de IaC usadas para describir los recursos de Minikube y EKS
  (VPC, clúster, node group, releases de Helm), cada recurso con una
  descripción de qué crea y para qué.

**VPC (Virtual Private Cloud)**
: Red virtual aislada en AWS donde se despliega el clúster EKS.
