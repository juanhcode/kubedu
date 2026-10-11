# Resolución de problemas (Troubleshooting)

Problemas comunes al ejecutar la plataforma y, sobre todo, al realizar el lab
Tetragon, con cómo diagnosticarlos y resolverlos. Si un paso de verificación
falla, resuélvelo antes de continuar con el siguiente módulo.

## La plataforma (Astro)

### `npm install` falla

- Comprueba la versión de Node: `node --version` debe ser 18 o superior.
- Borra el estado y reinstala: elimina `node_modules/` y `package-lock.json` y
  ejecuta `npm install` de nuevo.

### `npm run dev` no arranca o el puerto está ocupado

- El servidor usa por defecto `http://localhost:4321`. Si el puerto está en
  uso, Astro propondrá otro; revisa la salida de la consola.

### `npm run build` falla por validación de contenido

- El build valida cada lección, lab, challenge y solución contra su esquema
  zod. El mensaje de error indica el fichero y el campo que no cumple.
- Revisa el *frontmatter*: campos obligatorios presentes, tipos correctos,
  `difficulty` dentro de `BEGINNER | INTERMEDIATE | ADVANCED` y
  `technologyCategory` con al menos un valor válido.
- Los documentos de `docs/` **no** forman parte de las content collections, por
  lo que no afectan a esta validación.

## Minikube

### Minikube no arranca

```bash
minikube start
minikube status      # verifica que host, kubelet y apiserver están "Running"
kubectl get nodes    # el nodo debe aparecer en estado Ready
```

- Asegúrate de que Docker (u otro driver) está en ejecución antes de
  `minikube start`.
- Si quedó en mal estado, reinícialo limpio: `minikube delete` y luego
  `minikube start`.
- Si falta memoria o CPU, arranca con más recursos, por ejemplo
  `minikube start --cpus=2 --memory=4096`.

### `kubectl` no encuentra el clúster

- Comprueba el contexto activo: `kubectl config current-context` debe apuntar a
  `minikube`.
- Si no, selecciónalo con `kubectl config use-context minikube`.

## Instalación de Tetragon vía Helm

### El repositorio o el chart no se encuentran

```bash
helm repo add cilium https://helm.cilium.io
helm repo update
helm install tetragon cilium/tetragon -n kube-system
```

- Si `helm install` falla indicando que el chart no existe, ejecuta
  `helm repo update` para refrescar el índice.
- Verifica la instalación: `kubectl get pods -n kube-system -l app.kubernetes.io/name=tetragon`.

### El DaemonSet no tiene un Pod por nodo

- Tetragon se despliega como **DaemonSet**: debe haber un Pod por nodo.
  Comprueba:

```bash
kubectl get daemonset -n kube-system
kubectl get pods -n kube-system -o wide    # un Pod de Tetragon por cada nodo
```

- Si un Pod está en `Pending`, revisa recursos del nodo y `taints`/tolerations.
- En EKS, confirma que el node group tiene ≥2 nodos y que todos muestran su Pod
  de Tetragon.

## La CLI `tetra`

### `tetra` no está instalada o no se encuentra

- Verifica que el binario está en el `PATH`: `tetra version`.
- La instalación de la CLI está documentada en
  `projects/01-tetragon-runtime-security/prerequisites/`.

### `tetra getevents` no se conecta

- `tetra getevents` necesita acceso al agente de Tetragon. Si lo ejecutas desde
  tu máquina, asegúrate de tener conectividad al Pod (por ejemplo mediante
  `kubectl exec` dentro del Pod de Tetragon, o un port-forward según la guía del
  módulo).
- Confirma primero que los Pods de Tetragon están `Running`.

## No se muestran eventos

Si ejecutas acciones en la Demo_Application pero no ves eventos:

1. **Confirma que Tetragon está corriendo** en el nodo del Pod observado
   (`kubectl get pods -n kube-system -o wide`).
2. **Recuerda qué se observa por defecto.** Tetragon reporta `process_exec` y
   `process_exit` sin ninguna policy. El acceso a **ficheros** y a **red** solo
   genera eventos si hay una `TracingPolicy` aplicada.
3. **Verifica que la policy está aplicada** y es correcta:

   ```bash
   kubectl get tracingpolicy
   kubectl describe tracingpolicy <nombre>
   ```

4. **Revisa los selectores de la policy.** Si usas `podSelector`/`matchLabels`
   (p. ej. `app=payment-api`), asegúrate de que el Pod que genera la actividad
   tiene exactamente ese label: `kubectl get pods --show-labels`.
5. **Comprueba que estás generando la actividad esperada** dentro del contenedor
   correcto (`kubectl exec`), y que el escenario imprime su confirmación de
   inicio y fin.

## Identidad de Pods: IP vs labels

Si una policy "deja de funcionar" tras recrear un Pod, probablemente dependía de
la **IP**. Las IP de los Pods son **dinámicas** y cambian al recrearse; los
**labels** son estables. Diseña las policies con `podSelector`/`matchLabels`,
no con direcciones IP.

## EKS

### No consigo observar Tetragon en todos los nodos

- Confirma el número de nodos del node group (debe ser ≥2) y que cada uno
  ejecuta su Pod de Tetragon (ver sección del DaemonSet).
- Diferencias frente a Minikube: en EKS el plano de control lo gestiona AWS, hay
  varios nodos y la red pasa por la VPC. Los pasos de verificación de eventos
  (`tetra getevents`) son los mismos una vez instalado Tetragon.

## Dónde seguir

- Glosario de términos: [`glossary.md`](glossary.md).
- Arquitectura y stack: [`architecture.md`](architecture.md).
- Recorrido completo: [`learning-path.md`](learning-path.md).
