# Estándares de contenido de Lumen

Este documento define **qué es un buen módulo de Lumen**. Lo usan tres públicos:

1. **Contribuidores**, antes de escribir.
2. **Curadores** (el equipo de Lumen y los kubestronauts en rotación), al revisar un PR.
3. **El asistente de IA** que en la fase 2 convertirá propuestas en borradores. Este
   archivo será su guía editorial, así que cada regla está escrita para poder
   comprobarse.

Si una regla no se cumple, el PR no se fusiona hasta corregirla.

---

## 1. Principio rector: aprender haciendo

Cada módulo sigue el ciclo **entender → ejecutar → observar**. Un concepto que no se
ejecuta en un lab, o un lab cuyo resultado no se puede observar, no está terminado.

## 2. Estructura de un proyecto

```
projects/<NN>-<slug>/
├── README.md            # metadatos del proyecto (frontmatter) + presentación
├── lessons/<NN>-<slug>/index.md      # un módulo por carpeta (es)
├── lessons/<NN>-<slug>/index.en.md   # traducción opcional (en)
├── labs/<NN>-<slug>.md               # labs reproducibles
├── challenges/challenge-<NN>.md      # retos
├── solutions/solution-<NN>.md        # soluciones de los retos
├── manifests/                        # YAML que usan los labs
└── prerequisites/README.md           # cómo preparar el entorno
```

Parte siempre de la plantilla en [`templates/proyecto/`](../templates/proyecto/).

**Los slugs son globales.** Dos archivos de la misma colección no pueden compartir
`slug`, aunque estén en proyectos distintos: el segundo sobrescribiría al primero.
Por eso los labs, challenges y soluciones llevan el proyecto como prefijo
(`cilium-challenge-01`, `cilium-solution-01`), y los módulos usan un nombre
específico del tema (`03-network-policies`, no `03-intro`). El test
`src/lib/content-integrity.test.ts` lo comprueba en CI junto con las referencias
entre archivos (`moduleSlug`, `challengeSlug`, `solutionSlug`, `projectSlug`).

**Tecnologías nuevas.** `technologyCategory` y `primaryTechnology` solo admiten los
valores de `TechnologyCategory` en `src/lib/schema.ts`. Si tu aporte trae una
tecnología nueva (Cilium, Argo CD…), añádela ahí y su icono en `src/lib/tech-icons.ts`
dentro del mismo PR.
El esquema exacto de cada archivo está en [`src/content.config.ts`](../src/content.config.ts)
y [`src/lib/schema.ts`](../src/lib/schema.ts); `npm run build` falla si algo no cumple.

## 3. Estructura pedagógica de un módulo

Todo módulo declara las ocho secciones, en este orden:

| Sección | Qué contiene |
|---|---|
| Contexto | El problema real que resuelve el concepto y por qué importa en producción. |
| Concepto | La idea, definida antes de usarse. Un diagrama si ayuda. |
| Hands-on | Pasos ejecutables (`body.lab`), cada uno con su comando y resultado esperado. |
| Observación | Qué debe ver el estudiante y cómo interpretarlo. |
| Ejercicio | Una variación pequeña que el estudiante hace solo. |
| Challenge | El reto del módulo (o referencia a uno), con criterios de aceptación. |
| Solución | Enlace a la solución; nunca incrustada en el enunciado. |
| Reflexión | Qué se aprendió, límites del enfoque y qué viene después. |

El contenido va **estructurado en el frontmatter** (`body.theory`, `body.lab`,
`body.challenge`), no como Markdown libre. Los bloques disponibles son: `prose`,
`heading`, `list`, `command`, `code`, `callout`, `diagram`, `image`, `techBadge`.

## 4. Reglas técnicas (verificables)

- **Reproducible en local.** Todo lab corre en Minikube o kind en un portátil
  normal. Si algo solo funciona en la nube (EKS, etc.), va en un módulo aparte
  marcado como opcional y con aviso de costo.
- **Versiones fijadas.** Charts de Helm, imágenes y CLIs con versión explícita
  (`--version 1.4.0`, `image: nginx:1.27`). Nunca `latest`.
- **Cada comando tiene resultado esperado.** Todo `command` de un lab declara
  `expectedResult`, para que el estudiante sepa si lo hizo bien.
- **Comandos probados.** El autor ejecutó cada comando tal como está escrito.
  Indica en el PR con qué versiones lo probaste.
- **Manifiestos en archivos.** El YAML que se aplica vive en `manifests/` o
  `policies/` del proyecto, y el lab lo referencia por ruta.
- **Limpieza.** Todo lab termina con un paso que borra lo que creó.
- **Sin secretos.** Ni tokens, ni claves, ni cuentas reales en el contenido.
- **Seguridad.** Contenido ofensivo (ataques, escapes de contenedor) solo para
  entender la defensa, siempre dentro del clúster del laboratorio.

## 5. Reglas pedagógicas

- **Dificultad no decreciente** dentro del proyecto: `BEGINNER` → `INTERMEDIATE` →
  `ADVANCED`, sin saltos hacia atrás.
- **Un objetivo por módulo**, escrito como acción observable ("Escribir una
  TracingPolicy que…", no "Entender las TracingPolicies").
- **Cero conocimiento implícito.** Cada término se define la primera vez que
  aparece, o se enlaza al glosario (`docs/glossary.md`).
- **Prerrequisitos explícitos**, apuntando a módulos anteriores cuando aplique.
- **El challenge no es el lab repetido.** Exige combinar lo aprendido en un caso
  nuevo y tiene al menos un criterio de aceptación comprobable.
- **La solución explica**, no solo muestra: incluye `explanation` y `commonErrors`.

## 6. Estilo de escritura

- Español neutro, en segunda persona ("aplica", "observa"). Frases cortas.
- Términos técnicos en inglés cuando es como se usan (Pod, Deployment, kprobe),
  en `código` si son identificadores.
- Nada de relleno ni marketing ("increíble", "potente", "simplemente").
- Mayúscula solo al inicio de títulos y en nombres propios.
- Los callouts se usan con intención: `tip` para atajos, `warning` para errores
  frecuentes, `danger` para acciones destructivas, `info` para contexto.

## 7. Originalidad y licencias

- Contenido original. Puedes citar documentación oficial con enlace, pero no
  copiar secciones enteras.
- Logos e imágenes de terceros, solo con su licencia y registrados en
  `public/icons/CREDITS.md`.
- El contenido generado o asistido por IA es aceptable si el autor lo revisó y
  probó; se declara en el PR.

## 8. Traducción

- El español es el idioma original y se publica al fusionar.
- La versión en inglés (`index.en.md`) es opcional. Nace con
  `reviewStatus: "draft"` y solo se publica cuando un curador la cambia a
  `"published"`.

## 9. Checklist de curaduría

Quien revisa marca cada punto en el PR (la plantilla ya lo incluye):

- [ ] `npm run build` y `npm test` pasan en CI.
- [ ] Ejecuté el lab de principio a fin con las versiones indicadas.
- [ ] Cada comando tiene un resultado esperado y coincide con lo que vi.
- [ ] El módulo tiene las ocho secciones y un objetivo observable.
- [ ] La dificultad encaja con la de los módulos vecinos.
- [ ] El challenge tiene criterios comprobables y la solución los cumple.
- [ ] Sin secretos, sin `latest`, con paso de limpieza.
- [ ] Texto claro, sin contenido copiado.
