# Requirements Document

## Introduction

**Kubernetes Learning Lab** es una plataforma educativa práctica y visual sobre el ecosistema de **Kubernetes y Docker**, construida con Astro. Enseña contenedores, orquestación, Cloud Native, DevOps, observabilidad y seguridad a través de **proyectos** totalmente guiados y prácticos (labs, experimentos, ejercicios y challenges), en lugar de artículos aislados o documentación tradicional. Los **proyectos son el eje del aprendizaje**: cada uno aborda herramientas, conceptos y tecnologías del ecosistema, y la plataforma está diseñada para alojar múltiples proyectos a lo largo del tiempo.

El principio pedagógico central es **aprender haciendo**: cada paso explica qué se está haciendo, cómo hacerlo, qué ocurre técnicamente, por qué se hace, qué debe observar el estudiante, qué verificar y qué concepto se está aprendiendo. El patrón fundamental es: ejecutar comando → observar resultado → por qué ocurrió → qué componente lo produjo → cómo cambiaría si modifico X → ahora resuelve el problema por ti mismo.

El **MVP** entrega la plataforma web (Astro, progreso local sin backend) más un primer proyecto completo: **"Tetragon Runtime Security Lab"**, con 15 módulos de dificultad progresiva, ejecutable en Minikube y con una ruta documentada para Amazon EKS. Tetragon es **únicamente el primer proyecto**, no el enfoque de la plataforma. La arquitectura debe quedar preparada para añadir proyectos futuros (p. ej. fundamentos de Docker, Kubernetes 101, Helm, observabilidad) **sin reescribir la plataforma**, añadiendo solo contenido; esos proyectos futuros NO se implementan en este alcance.

El contenido educativo **no se define en Markdown que dicta la interfaz**: se modela como **datos estructurados y tipados** (un árbol de bloques validado en build) que la plataforma renderiza con **componentes de interfaz dedicados** (bloques de teoría, pasos de lab, bloques de comando, alertas, diagramas, enunciados de challenge, etc.), para controlar el layout, el espaciado, la tipografía y los elementos interactivos de forma consistente. La plataforma identifica visualmente cada proyecto, módulo y tecnología mediante **iconos/logos oficiales** de las tecnologías enseñadas (Kubernetes, Docker, Tetragon, etc.).

Este documento define QUÉ debe cumplir la plataforma y el primer proyecto. Las decisiones de implementación (componentes de Astro, layouts concretos, esquema exacto de las content collections) se detallarán en la fase de diseño.

## Glossary

- **Platform**: La aplicación web construida con Astro que presenta proyectos, lecciones, labs, challenges y soluciones, y gestiona el progreso local del estudiante.
- **Student**: Persona que usa la Platform para aprender. Puede tener conocimiento nulo o básico de Kubernetes.
- **Project**: Unidad educativa mayor y **eje del aprendizaje**, compuesta por módulos de dificultad progresiva sobre un dominio del ecosistema Kubernetes/Docker (por ejemplo, "Tetragon Runtime Security Lab"). La plataforma aloja múltiples proyectos; Tetragon es solo el primero.
- **Module**: Unidad de aprendizaje dentro de un Project (por ejemplo, "04 Instalación de Tetragon"). En este documento, Module y Lesson se usan de forma equivalente salvo indicación contraria.
- **Lesson**: El contenido de un Module, definido como **datos estructurados tipados** (no Markdown que dicta la interfaz) que la plataforma renderiza con componentes dedicados, siguiendo el formato pedagógico definido.
- **Lab**: Actividad práctica en la que el Student ejecuta comandos reales contra un entorno Kubernetes.
- **Challenge**: Problema que el Student debe resolver sin que se le muestre la solución de forma inmediata.
- **Solution**: Solución oficial explicada de un Challenge, revelada bajo demanda por el Student.
- **Content_Model**: El esquema de contenido **estructurado y tipado**, validado por zod en las content collections de Astro, que define proyectos, módulos, labs, challenges y soluciones como un árbol de **Content_Block** tipados.
- **Content_Block**: Unidad de contenido tipada que la plataforma renderiza con un componente dedicado (por ejemplo, bloque de teoría/prosa, bloque de comando, paso de lab, alerta/callout, diagrama, imagen, enunciado de challenge).
- **Content_Renderer**: El mecanismo de la plataforma que recorre el árbol de Content_Block de una sección y lo pinta con el componente de interfaz correspondiente a cada tipo de bloque.
- **Tech_Icon**: Icono o logo **oficial** de una tecnología del ecosistema (Kubernetes, Docker, Tetragon/Cilium, eBPF, AWS/EKS, Helm, Prometheus, Grafana, Loki, …), servido localmente por la plataforma e identificado por su categoría tecnológica.
- **Progress_Tracker**: El mecanismo local (basado en localStorage) que registra el avance del Student sin backend ni autenticación.
- **Pedagogical_Structure**: La secuencia obligatoria de cada módulo: Contexto → Concepto → Hands-on → Observación → Ejercicio → Challenge → Solución → Reflexión.
- **Tetragon_Project**: El primer Project, "Tetragon Runtime Security Lab", sobre seguridad en tiempo de ejecución en Kubernetes con Tetragon, eBPF y Kubernetes.
- **Minikube_Path**: La ruta de ejecución local del Tetragon_Project sobre Minikube.
- **EKS_Path**: La ruta documentada para ejecutar el mismo lab sobre Amazon EKS.
- **Infrastructure_Code**: El código de infraestructura (Terraform u OpenTofu) separado del contenido educativo, organizado en `infrastructure/minikube/` e `infrastructure/eks/`.
- **Demo_Application**: La aplicación de ejemplo "runtime-security-demo" que permite al Student generar eventos de runtime observables por Tetragon.
- **Tetragon_Event**: Evento de runtime generado por Tetragon (por ejemplo, `process_exec`, `process_exit`, acceso a ficheros, actividad de red).
- **TracingPolicy**: Recurso de Tetragon que define qué comportamientos observar o hacer cumplir, usando selectores de Kubernetes.
- **Difficulty_Level**: Nivel de dificultad de un Module: BEGINNER, INTERMEDIATE o ADVANCED.
- **Learning_Path**: Vista que muestra la secuencia recomendada de módulos y el progreso del Student a través de un Project.

## Requirements

### Requisito 1: Plataforma web con Astro

**Historia de usuario:** Como Student, quiero una plataforma web construida con Astro, orientada al ecosistema Kubernetes y Docker, que presente el contenido educativo organizado por proyectos, para navegar y aprender de forma guiada y práctica.

#### Criterios de aceptación

1. THE Platform SHALL construirse con Astro como framework web.
2. THE Platform SHALL presentar el contenido educativo a partir del Content_Model: datos estructurados y tipados, validados por zod y gestionados mediante content collections de Astro, renderizados por el Content_Renderer con componentes de interfaz dedicados (no como Markdown que dicta la interfaz).
3. THE Platform SHALL funcionar sin backend de servidor y sin autenticación en el MVP.
4. WHEN el Student accede a la Platform sin conexión a un backend, THE Platform SHALL mostrar todo el contenido educativo disponible en las content collections.
5. WHEN el Student accede a la Platform, THE Platform SHALL mostrar la lista completa de proyectos disponibles con al menos su título y permitir la navegación a cada proyecto.
6. IF un fichero Markdown de contenido no puede ser procesado o presenta formato inválido durante la generación, THEN THE Platform SHALL excluir ese contenido de la presentación y continuar mostrando el resto del contenido válido sin interrumpir la navegación.
7. IF el Student solicita una ruta de contenido inexistente, THEN THE Platform SHALL mostrar una página que indique que el contenido no fue encontrado y ofrecer un enlace de retorno a la lista de proyectos.

### Requisito 2: Página de inicio (Home)

**Historia de usuario:** Como Student, quiero una página de inicio que explique qué es la plataforma, para entender su propósito y cómo empezar.

#### Criterios de aceptación

1. WHEN el Student accede a la ruta raíz, THE Platform SHALL mostrar una página de inicio que describa el propósito de la plataforma como entorno práctico de aprendizaje del ecosistema Kubernetes y Docker basado en proyectos, y su enfoque de aprender haciendo.
2. THE Platform SHALL incluir en la página de inicio un acceso navegable a la lista de proyectos.
3. IF el contenido de la página de inicio no puede cargarse, THEN THE Platform SHALL mostrar una indicación de que el contenido no está disponible y ofrecer un enlace a la lista de proyectos.

### Requisito 3: Lista de proyectos

**Historia de usuario:** Como Student, quiero ver la lista de proyectos disponibles, para elegir cuál iniciar.

#### Criterios de aceptación

1. WHEN el Student accede a la lista de proyectos, THE Platform SHALL mostrar cada Project disponible con su nombre, su número de módulos (entero mayor o igual a 1), su rango de dificultad expresado con valores del conjunto {BEGINNER, INTERMEDIATE, ADVANCED} y el Tech_Icon oficial de la tecnología principal del Project.
2. THE Platform SHALL mostrar para el Tetragon_Project su nombre, el número de módulos igual a 15 y el rango de dificultad de BEGINNER a ADVANCED.
3. WHEN el Student selecciona un Project en la lista, THE Platform SHALL navegar a la página de ese Project.
4. THE Platform SHALL mostrar únicamente el Tetragon_Project como Project implementado en el MVP.
5. IF no hay ningún Project disponible, THEN THE Platform SHALL mostrar una indicación de que no hay proyectos disponibles.

### Requisito 4: Página del proyecto Tetragon

**Historia de usuario:** Como Student, quiero una página del proyecto Tetragon que muestre objetivos, prerrequisitos y módulos, para entender qué voy a aprender antes de empezar.

#### Criterios de aceptación

1. WHEN el Student accede a la página del Tetragon_Project, THE Platform SHALL mostrar al menos un objetivo de aprendizaje del proyecto.
2. WHEN el Student accede a la página del Tetragon_Project, THE Platform SHALL mostrar los prerrequisitos del Tetragon_Project.
3. WHEN el Student accede a la página del Tetragon_Project, THE Platform SHALL mostrar la lista de los 15 módulos como tarjetas, cada una con su título, su Difficulty_Level (uno de {BEGINNER, INTERMEDIATE, ADVANCED}) y el Tech_Icon oficial de las tecnologías del módulo, y cada tarjeta SHALL enlazar a la página de su Module.
4. WHEN el Student selecciona un Module en la página del proyecto, THE Platform SHALL navegar a la página de ese Module.
5. IF la página del Tetragon_Project no puede cargar sus módulos, THEN THE Platform SHALL mostrar una indicación de que el contenido del proyecto no está disponible.

### Requisito 5: Ruta de aprendizaje (Learning Path)

**Historia de usuario:** Como Student, quiero ver la ruta de aprendizaje del proyecto, para seguir la secuencia recomendada de módulos.

#### Criterios de aceptación

1. THE Platform SHALL mostrar un Learning_Path que ordene los 15 módulos del Tetragon_Project en secuencia ascendente por número de módulo (01 a 15), de forma que el Difficulty_Level asociado sea no decreciente a lo largo de la secuencia.
2. THE Platform SHALL indicar en el Learning_Path el Difficulty_Level de cada Module usando uno de los valores BEGINNER, INTERMEDIATE o ADVANCED.
3. WHILE el Student visualiza el Learning_Path, THE Platform SHALL indicar el estado de progreso de cada Module registrado por el Progress_Tracker usando uno de los valores NO_INICIADO, EN_PROGRESO o COMPLETADO.
4. IF el Progress_Tracker no tiene un estado registrado para un Module, THEN THE Platform SHALL mostrar dicho Module con estado NO_INICIADO.
5. IF un Module no tiene una posición definida en la secuencia, THEN THE Platform SHALL excluirlo del Learning_Path y mostrar una indicación de que el módulo no está disponible en la ruta, preservando el orden de los módulos restantes.

### Requisito 6: Estructura de los 15 módulos del proyecto Tetragon

**Historia de usuario:** Como Student, quiero que el proyecto Tetragon tenga 15 módulos progresivos dentro de un único proyecto, para aprender de forma incremental sin fragmentar la experiencia.

#### Criterios de aceptación

1. THE Tetragon_Project SHALL estar compuesto por exactamente 15 módulos dentro de un único proyecto, ordenados de forma que el Difficulty_Level de cada Module sea no decreciente respecto al Module anterior en la secuencia.
2. THE Tetragon_Project SHALL incluir los módulos: 01 Introducción a Runtime Security, 02 Preparación del entorno, 03 Introducción a eBPF, 04 Instalación de Tetragon, 05 Primeros eventos, 06 Process Execution Monitoring, 07 Kubernetes Identity, 08 TracingPolicy, 09 File Access Monitoring, 10 Network Monitoring, 11 Runtime Security Scenarios, 12 Enforcement, 13 Observabilidad, 14 Laboratorio en Amazon EKS, 15 Final Challenge.
3. THE Platform SHALL asociar a cada Module un objetivo educativo expresado como un enunciado que describe la capacidad o el resultado observable que el Student debe poder demostrar al completar el Module.
4. THE Platform SHALL asignar a cada Module exactamente un Difficulty_Level de entre BEGINNER, INTERMEDIATE o ADVANCED.
5. IF el número de módulos del Tetragon_Project es distinto de 15 o falta alguno de los 15 módulos nombrados, THEN THE Platform SHALL rechazar la estructura del proyecto y mostrar una indicación de error que identifique la discrepancia detectada.

### Requisito 7: Estructura pedagógica de cada módulo

**Historia de usuario:** Como Student, quiero que cada módulo siga una estructura pedagógica consistente, para aprender de forma ordenada y no solo copiar comandos.

#### Criterios de aceptación

1. THE Pedagogical_Structure SHALL definir la secuencia ordenada de ocho secciones: Contexto, Concepto, Hands-on, Observación, Ejercicio, Challenge, Solución y Reflexión.
2. THE Platform SHALL presentar cada Module del Tetragon_Project incluyendo las ocho secciones de la Pedagogical_Structure en el mismo orden definido en el criterio 1.
3. THE Platform SHALL incluir en cada Module una sección que explique qué concepto se está aprendiendo y cómo se aplica en un entorno de producción.
4. WHERE un Module contiene comandos, THE Platform SHALL incluir para dichos comandos una explicación que cubra qué se hace, qué ocurre técnicamente, por qué se hace y qué debe observar el Student.
5. IF un Module no incluye las ocho secciones de la Pedagogical_Structure en el orden definido, THEN THE Platform SHALL marcar el Module como incompleto y mostrar una indicación que identifique las secciones faltantes o fuera de orden.

### Requisito 8: Formato de las lecciones como contenido estructurado

**Historia de usuario:** Como autor de contenido, quiero un formato consistente y tipado de lección basado en bloques de contenido, para que todas las lecciones tengan la misma estructura y calidad y la interfaz las presente de forma uniforme.

#### Criterios de aceptación

1. THE Content_Model SHALL definir el contenido de cada Lesson como datos estructurados y tipados que cubran las partes pedagógicas: Título, Objetivo, Conceptos, Prerrequisitos, Contexto, Pasos, Observa, ¿Qué está ocurriendo?, Experimenta, Challenge, Solución, Qué aprendiste y Siguiente paso.
2. THE Content_Model SHALL expresar el cuerpo de cada sección como una secuencia ordenada de Content_Block tipados, incluyendo al menos: bloque de prosa/teoría, bloque de comando de terminal, paso de lab, alerta/callout, diagrama e imagen.
3. THE Content_Renderer SHALL renderizar cada Content_Block con el componente de interfaz correspondiente a su tipo, sin interpretar Markdown libre como definición de la interfaz.
4. WHERE una Lesson incluye contenido ejecutable, THE Content_Model SHALL permitir asociar a la Lesson comandos, manifests, policies y scripts como datos del bloque correspondiente.
5. IF una entrada de contenido no cumple el esquema tipado del Content_Model durante la generación, THEN THE Platform SHALL excluir esa entrada de la presentación y continuar mostrando el resto del contenido válido.

### Requisito 9: Renderizado de bloques de código y comandos

**Historia de usuario:** Como Student, quiero bloques de código y comandos legibles con formato de terminal, para leer y copiar comandos con claridad.

#### Criterios de aceptación

1. THE Platform SHALL renderizar los bloques de código con resaltado de sintaxis según el lenguaje declarado del bloque.
2. THE Platform SHALL renderizar los comandos de terminal con un estilo visual distinto del aplicado al texto explicativo.
3. THE Platform SHALL mostrar junto a cada bloque de comando la explicación asociada de qué hace y qué debe observar el Student.
4. WHEN el Student solicita copiar un bloque de comando, THE Platform SHALL copiar el contenido del comando al portapapeles.

### Requisito 10: Labs prácticos ejecutables

**Historia de usuario:** Como Student, quiero labs prácticos con comandos reales, para ejecutar acciones contra un entorno Kubernetes y observar resultados.

#### Criterios de aceptación

1. THE Platform SHALL presentar labs prácticos que indiquen al Student los comandos reales a ejecutar contra un entorno Kubernetes.
2. THE Tetragon_Project SHALL incluir labs para: primer evento, ejecución de procesos, acceso a ficheros, red y políticas.
3. WHEN un lab indica un comando, THE Platform SHALL indicar el resultado esperado que el Student debe observar tras ejecutarlo.

### Requisito 11: Challenges sin solución inmediata

**Historia de usuario:** Como Student, quiero challenges que no muestren la solución de inmediato, para resolver problemas por mí mismo antes de ver la respuesta.

#### Criterios de aceptación

1. THE Tetragon_Project SHALL incluir al menos un Challenge en cada una de sus secciones principales.
2. WHEN el Student visualiza un Challenge, THE Platform SHALL mostrar el enunciado del problema con la Solution asociada oculta por defecto.
3. WHEN el Student solicita ver la Solution de un Challenge, THE Platform SHALL revelar la Solution correspondiente.
4. THE Platform SHALL incluir el Challenge de ejemplo en el que el Pod payment-api ejecuta `/bin/sh` y el Student debe crear una policy que detecte ese comportamiento solo para Pods con label `app=payment-api`.
5. IF un Challenge no tiene una Solution disponible cuando el Student la solicita, THEN THE Platform SHALL mostrar una indicación de que la solución no está disponible.

### Requisito 12: Soluciones oficiales explicadas

**Historia de usuario:** Como Student, quiero soluciones oficiales explicadas, para verificar mi solución y entender por qué funciona.

#### Criterios de aceptación

1. WHEN el Student revela la Solution de un Challenge, THE Platform SHALL mostrar el contenido de la solución, la explicación de por qué funciona y los errores comunes asociados.
2. WHERE la Solution incluye un recurso YAML, THE Platform SHALL mostrar el YAML de la solución junto con su explicación.

### Requisito 13: Challenge final del proyecto

**Historia de usuario:** Como Student, quiero un challenge final completo, para demostrar que integro todo lo aprendido en un escenario realista.

#### Criterios de aceptación

1. THE Tetragon_Project SHALL incluir un Challenge final basado en la aplicación payment-api con al menos 3 Pods, en el que un Pod ejecuta un comportamiento inesperado.
2. THE Platform SHALL presentar el enunciado del Challenge final requiriendo que el Student identifique el Pod, analice los eventos, identifique el proceso, determine el comportamiento, cree una TracingPolicy, filtre el workload, detecte el comportamiento, configure enforcement, valide el resultado y documente lo ocurrido.
3. WHEN el Student visualiza el Challenge final, THE Platform SHALL mostrar el enunciado con la Solution oculta por defecto.

### Requisito 14: Enseñanza de eventos de Tetragon

**Historia de usuario:** Como Student, quiero aprender a interpretar los eventos de Tetragon, para entender qué proceso, Pod y nodo generó cada evento en lugar de solo mirar JSON.

#### Criterios de aceptación

1. THE Tetragon_Project SHALL enseñar los eventos process_exec, process_exit, acceso a ficheros y actividad de red presentándolos en ese orden, cubriendo los cuatro tipos de evento antes de combinarlos en un mismo ejercicio.
2. WHEN el Student visualiza un Tetragon_Event, THE Platform SHALL enseñar a identificar en ese evento cada uno de los siguientes campos: Pod, Namespace, Container, proceso, proceso padre, binario, argumentos, PID, nodo y metadatos de Kubernetes.
3. THE Tetragon_Project SHALL incluir al menos un ejercicio por cada tipo de evento (process_exec, process_exit, acceso a ficheros y actividad de red) que pida al Student identificar qué proceso generó el evento, qué Pod ejecutó el proceso, cuál fue su proceso padre y en qué nodo ocurrió.

### Requisito 15: Lección de identidad de Kubernetes

**Historia de usuario:** Como Student, quiero entender la identidad de workload en Kubernetes, para diseñar políticas basadas en labels y selectores en lugar de en IPs de Pod.

#### Criterios de aceptación

1. THE Tetragon_Project SHALL explicar por qué las políticas no deben diseñarse basándose exclusivamente en IPs de Pod, indicando como motivo que la IP de un Pod es dinámica y puede cambiar.
2. THE Platform SHALL contrastar de forma explícita el enfoque de Pod identificado por IP dinámica frente al enfoque de Pod identificado por labels y selectores, describiendo para cada enfoque su estabilidad ante la recreación de un Pod.
3. THE Tetragon_Project SHALL incluir un experimento en el que el Student elimina y recrea un Pod y compara la IP y los labels del Pod antes y después de la recreación.
4. WHEN el Student completa el experimento de recreación del Pod, THE Platform SHALL confirmar como resultado esperado que los labels del Pod permanecen idénticos antes y después, mientras que la IP puede diferir entre ambas observaciones.

### Requisito 16: Ejercicios progresivos de TracingPolicy

**Historia de usuario:** Como Student, quiero aprender TracingPolicy de forma progresiva, para pasar de políticas simples a políticas complejas con explicación línea por línea.

#### Criterios de aceptación

1. THE Tetragon_Project SHALL explicar qué es una TracingPolicy, para qué sirve y cómo se aplica antes de introducir cualquier selector distinto de podSelector.
2. THE Tetragon_Project SHALL enseñar los selectores podSelector, matchLabels, matchBinaries, matchArgs y selectores presentándolos en ese orden, e introducir cada uno solo después de haber presentado el anterior.
3. THE Platform SHALL ordenar las TracingPolicies del Tetragon_Project de forma que toda policy que use un único tipo de selector se presente antes que cualquier policy que combine dos o más tipos de selector.
4. THE Platform SHALL incluir, para cada TracingPolicy enseñada, una explicación que describa el propósito de cada línea no vacía de la policy.

### Requisito 17: Aplicación demo runtime-security-demo

**Historia de usuario:** Como Student, quiero una aplicación demo que genere distintos eventos de runtime, para practicar la observación de eventos con Tetragon.

#### Criterios de aceptación

1. THE Demo_Application SHALL ofrecer al Student los siguientes ocho escenarios ejecutables de forma independiente: ejecutar un proceso, ejecutar una shell, ejecutar curl, leer un fichero, acceder a `/etc/passwd`, crear un fichero, realizar una conexión de red y ejecutar un binario inesperado.
2. WHEN el Student selecciona uno de los ocho escenarios, THE Demo_Application SHALL ejecutar ese escenario y presentar al Student una confirmación observable de inicio y de finalización del escenario.
3. WHEN el Student ejecuta un escenario de la Demo_Application, THE escenario SHALL producir al menos un evento observable por Tetragon.

### Requisito 18: Corrección técnica y separación de conceptos

**Historia de usuario:** Como Student, quiero contenido técnicamente correcto que distinga qué es Kubernetes, qué es Tetragon, qué es eBPF y qué es específico de AWS/EKS, para no confundir responsabilidades entre tecnologías.

#### Criterios de aceptación

1. THE Tetragon_Project SHALL presentar contenido sobre Tetragon cuyas afirmaciones técnicas sean verificables contra la documentación oficial de Tetragon, sin afirmaciones contradictorias con dicha documentación.
2. THE Platform SHALL etiquetar cada concepto técnico presentado indicando de forma explícita a cuál de las cuatro categorías pertenece: Kubernetes, Tetragon, eBPF o específico de AWS/EKS.
3. THE Platform SHALL asignar a cada concepto técnico presentado exactamente una de las cuatro categorías, sin dejar conceptos sin categoría.

### Requisito 19: Ejecución local en Minikube

**Historia de usuario:** Como Student con conocimiento básico o nulo de Kubernetes, quiero ejecutar la mayor parte del lab en Minikube, para practicar localmente sin depender de un proveedor cloud.

#### Criterios de aceptación

1. THE Tetragon_Project SHALL ser ejecutable en su totalidad, salvo los pasos explícitamente marcados como específicos de AWS/EKS, mediante el Minikube_Path sin requerir una cuenta ni recursos de un proveedor cloud.
2. THE Platform SHALL proporcionar instrucciones de instalación, en orden secuencial, para Docker, kubectl, Minikube, Helm, Tetragon y la CLI tetra, incluyendo para cada herramienta un comando o paso de verificación que confirme su correcta instalación.
3. THE Platform SHALL documentar los prerrequisitos del Tetragon_Project definiendo todo término de Kubernetes antes de su primer uso, sin asumir conocimiento previo de Kubernetes por parte del Student.
4. THE Platform SHALL presentar el stack conceptual local en el orden Minikube → Kubernetes → Tetragon → eBPF, e incluir en esa presentación la Demo_Application y la CLI tetra.
5. IF un prerrequisito requerido no está instalado o no supera su paso de verificación, THEN THE Platform SHALL indicar al Student qué prerrequisito falta y remitir al paso de instalación correspondiente.

### Requisito 20: Ruta documentada en Amazon EKS

**Historia de usuario:** Como Student, quiero una ruta documentada para ejecutar el lab en Amazon EKS, para entender las diferencias respecto a Minikube y practicar en un entorno multi-nodo gestionado.

#### Criterios de aceptación

1. THE EKS_Path SHALL incluir una sección que defina qué es EKS y enumere al menos 3 diferencias observables entre Minikube y EKS.
2. THE EKS_Path SHALL incluir una sección que defina qué es un nodo y qué es un node group, y que liste explícitamente al menos un componente gestionado por AWS y al menos un componente gestionado por el Student.
3. THE EKS_Path SHALL incluir instrucciones ejecutables paso a paso para instalar Tetragon en EKS y para observar eventos mediante tetra getevents.
4. THE EKS_Path SHALL incluir instrucciones para operar en un clúster de al menos 2 nodos, indicando cómo verificar que Tetragon se ejecuta en cada nodo.
5. IF una instrucción de la ruta falla al ejecutarse, THEN THE EKS_Path SHALL indicar el paso de verificación o resolución que permite al Student confirmar y corregir el fallo.

### Requisito 21: Infraestructura separada del contenido educativo

**Historia de usuario:** Como Student, quiero que el código de infraestructura esté separado del contenido educativo y sea comprensible, para entender qué infraestructura estoy creando en lugar de ejecutar scripts mágicos.

#### Criterios de aceptación

1. THE Infrastructure_Code SHALL residir en directorios distintos de los que contienen el contenido educativo, sin archivos de infraestructura mezclados con material educativo en un mismo directorio.
2. THE Infrastructure_Code SHALL organizarse en los directorios `infrastructure/minikube/` e `infrastructure/eks/`.
3. THE Infrastructure_Code SHALL definirse con Terraform u OpenTofu.
4. THE Platform SHALL documentar, para cada recurso de infraestructura definido en el Infrastructure_Code, qué recurso crea y con qué finalidad, de modo que cada recurso tenga una descripción asociada verificable.

### Requisito 22: Introducción progresiva de la observabilidad

**Historia de usuario:** Como Student, quiero que la observabilidad se introduzca después de entender Tetragon, para no mezclar responsabilidades de componentes desde el inicio.

#### Criterios de aceptación

1. THE Tetragon_Project SHALL introducir la observabilidad en un módulo posterior al primer módulo, ubicándola después del módulo que presenta Tetragon.
2. THE Tetragon_Project SHALL presentar el flujo Tetragon → tetra getevents en un módulo anterior al módulo que presenta el flujo Tetragon → eventos → Loki → Grafana.
3. THE Platform SHALL documentar la responsabilidad de cada componente indicando que Tetragon genera eventos de runtime, Fluent Bit recolecta/transforma/transporta logs, Loki almacena y consulta logs, Prometheus almacena métricas y Grafana visualiza.
4. WHERE se incluye el flujo de métricas, THE Tetragon_Project SHALL presentar el flujo Tetragon → métricas → Prometheus → Grafana marcado explícitamente como opcional.

### Requisito 23: Indicador de progreso local

**Historia de usuario:** Como Student, quiero un indicador de progreso local, para ver cuánto he avanzado sin necesidad de cuenta ni backend.

#### Criterios de aceptación

1. THE Progress_Tracker SHALL registrar el progreso del Student de forma local basándose en localStorage, sin backend ni autenticación.
2. WHEN el Student completa todas las lecciones y el Challenge de un Module, THE Progress_Tracker SHALL registrar ese Module como completado.
3. WHILE el Student visualiza un Project, THE Platform SHALL mostrar el porcentaje de progreso del Student en ese Project como un entero entre 0 y 100, calculado como el número de módulos completados dividido entre el total de módulos.
4. WHERE un Module tiene un Challenge completado, THE Platform SHALL mostrar un marcador de challenge completado para ese Module.
5. WHEN el Student completa un Module, THE Platform SHALL sugerir el siguiente Module no completado en orden de secuencia.
6. IF localStorage no está disponible, THEN THE Platform SHALL mostrar el contenido educativo sin progreso persistente e indicar que el progreso no se guardará.

### Requisito 24: Estructura del repositorio del proyecto

**Historia de usuario:** Como autor de contenido, quiero una estructura de repositorio definida, para organizar lecciones, labs, challenges, soluciones e infraestructura de forma consistente.

#### Criterios de aceptación

1. THE Tetragon_Project SHALL organizarse en un directorio `projects/01-tetragon-runtime-security/` que contenga README.md, `prerequisites/`, `lessons/`, `labs/`, `challenges/`, `solutions/`, `manifests/`, `policies/`, `infrastructure/` y `docs/`.
2. THE directorio `lessons/` SHALL contener los 15 módulos consecutivos desde `01-introduction` hasta `15-final-challenge`.
3. THE repositorio SHALL incluir un directorio `docs/` de nivel superior con `learning-path.md`, `glossary.md`, `architecture.md` y `troubleshooting.md`.
4. THE repositorio SHALL incluir un README.md de nivel superior.

### Requisito 25: Arquitectura preparada para proyectos futuros

**Historia de usuario:** Como responsable del producto, quiero que la arquitectura permita añadir proyectos futuros sin reescribir la plataforma, para escalar el catálogo educativo más adelante.

#### Criterios de aceptación

1. THE Content_Model SHALL permitir añadir nuevos proyectos que sigan la misma Pedagogical_Structure sin modificar el código de los componentes existentes de la Platform, añadiendo únicamente contenido.
2. THE Platform SHALL implementar únicamente el Tetragon_Project en el MVP y no implementar los proyectos futuros.

### Requisito 26: Diseño e interfaz de usuario del MVP

**Historia de usuario:** Como Student, quiero una interfaz moderna, técnica y educativa, para navegar con claridad entre teoría, lab y challenge de cada módulo.

#### Criterios de aceptación

1. THE Platform SHALL presentar un diseño que incluya elementos de documentación técnica, lab práctico, plataforma educativa y playground de desarrollo, sin los elementos característicos de un LMS corporativo tradicional.
2. WHILE el Student está dentro de un Project, THE Platform SHALL mostrar de forma simultánea la barra de progreso, el módulo actual y las pestañas Teoría, Lab y Challenge.
3. WHEN el Student selecciona una de las pestañas Teoría, Lab o Challenge, THE Platform SHALL mostrar el contenido de esa pestaña renderizado por el Content_Renderer con los componentes dedicados a cada tipo de Content_Block (bloques de teoría, pasos de lab, bloques de comando, alertas, diagramas, enunciados de challenge).
4. THE Platform SHALL omitir en el MVP la autenticación, la gamificación y cualquier backend.

### Requisito 27: Identidad visual con iconos oficiales de las tecnologías

**Historia de usuario:** Como Student, quiero ver los iconos y logos oficiales de las tecnologías que estudio, para identificar visualmente cada proyecto, módulo y tecnología y percibir una plataforma profesional.

#### Criterios de aceptación

1. THE Platform SHALL asociar a cada categoría tecnológica un Tech_Icon correspondiente al icono o logo oficial de esa tecnología.
2. THE Platform SHALL servir los Tech_Icon desde recursos locales de la propia plataforma, sin depender de la carga desde dominios de terceros en tiempo de ejecución.
3. THE Platform SHALL incluir Tech_Icon para, al menos: Kubernetes, Docker, Tetragon/Cilium, eBPF, AWS/EKS, Helm, Prometheus, Grafana y Loki.
4. WHEN la Platform muestra un Project, un Module o un concepto asociado a una tecnología, THE Platform SHALL mostrar el Tech_Icon de esa tecnología junto a su nombre o título.
5. WHERE un Tech_Icon se muestra, THE Platform SHALL proporcionarle un texto alternativo accesible que identifique la tecnología.
6. IF una tecnología referida por el contenido no tiene un Tech_Icon disponible, THEN THE Platform SHALL mostrar un indicador visual de respaldo sin interrumpir la presentación del contenido.
7. THE Platform SHALL documentar la procedencia y atribución de los Tech_Icon oficiales utilizados.

### Requisito 28: Contenido presentado como componentes de interfaz

**Historia de usuario:** Como Student, quiero que el contenido de los módulos esté diseñado específicamente para la interfaz de la plataforma, para ver teoría, labs y challenges con un layout claro, consistente y bien organizado en lugar de texto plano renderizado.

#### Criterios de aceptación

1. THE Platform SHALL presentar la sección Teoría de un Module como una secuencia de Content_Block de teoría (prosa, conceptos, alertas, diagramas e imágenes) renderizados con componentes dedicados.
2. THE Platform SHALL presentar la sección Lab de un Module como una secuencia ordenada de pasos, donde cada paso incluye su instrucción, sus comandos asociados y el resultado esperado, renderizados con componentes dedicados de paso y de comando.
3. THE Platform SHALL presentar la sección Challenge de un Module como un enunciado estructurado (objetivo, criterios de aceptación y entregables) renderizado con un componente dedicado, con la Solution oculta por defecto.
4. THE Content_Renderer SHALL renderizar cada tipo de Content_Block con un componente específico que controle su layout, espaciado y tipografía de forma consistente entre módulos.
5. IF el árbol de Content_Block de una sección contiene un tipo de bloque no reconocido, THEN THE Platform SHALL omitir ese bloque y continuar renderizando el resto de la sección.
