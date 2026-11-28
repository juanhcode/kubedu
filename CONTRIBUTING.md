# Cómo contribuir a Lumen

Lumen es una plataforma educativa de cloud native basada en proyectos. Cualquiera
puede proponer un módulo o un proyecto nuevo; todo aporte pasa por **curaduría**
antes de publicarse.

## El proceso

```
1. Propuesta   → abres un issue "Propuesta de contenido"
2. Aceptación  → un curador confirma que encaja y asigna número/lugar
3. Borrador    → copias la plantilla y escribes el contenido
4. Pull Request → el CI valida el formato; curadores revisan y prueban el lab
5. Publicación → al fusionar, se despliega y tu aporte aparece en Lumen
```

### 1. Propón antes de escribir

Usa el formulario de [Lumen → Contribuir](https://d3biq16yvr221f.cloudfront.net/contribute) o abre directamente un
issue con la plantilla **Propuesta de contenido**. Así evitas escribir
algo que ya está en camino o que no encaja en la ruta. Cuenta qué quieres enseñar,
a quién, y qué va a ejecutar el estudiante.

### 2a. Deja que la IA redacte el borrador

Si un curador acepta la propuesta, le pone la etiqueta **`generar-borrador`**.
Un asistente de IA (workflow `.github/workflows/ai-draft.yml`) lee tu propuesta,
escribe el módulo siguiendo [`docs/ai-editor.md`](docs/ai-editor.md) y los
estándares, pasa los tests y deja en el issue el enlace al PR junto con la lista
de comandos que hay que probar en un clúster. Desde ahí, tú y los curadores
ajustan el borrador en el PR como en cualquier otro aporte.

### 2b. O escríbelo tú a partir de la plantilla

```bash
# Proyecto nuevo
cp -r templates/proyecto projects/NN-mi-proyecto

# Módulo nuevo dentro de un proyecto existente
cp -r templates/proyecto/lessons/01-mi-tema projects/<proyecto>/lessons/NN-mi-modulo
```

Sustituye cada `TODO` y respeta los [estándares de contenido](docs/content-standards.md).
Los slugs son globales a todo Lumen: prefija labs, challenges y soluciones con el
nombre de tu proyecto (`cilium-challenge-01`). `npm test` avisa si un slug se repite
o una referencia (`moduleSlug`, `challengeSlug`…) apunta a algo que no existe.

### 3. Valida en local

```bash
npm install
npm test
npm run build   # falla si algún frontmatter no cumple el esquema
npm run dev     # revisa cómo se ve en http://localhost:4321
```

Y lo más importante: **ejecuta tu lab de principio a fin** en un clúster limpio.

### 4. Abre el Pull Request

- Una rama por aporte: `contenido/<proyecto>-<modulo>`.
- Rellena la plantilla del PR: versiones probadas y checklist.
- Si usaste IA para redactar, dilo en el PR. Se acepta, pero tú respondes por
  que el contenido sea correcto y esté probado.

### 5. Curaduría

Hay dos compuertas: la etiqueta `generar-borrador` (solo la ponen curadores) y
la revisión del PR. La rama `main` está protegida: nada se fusiona sin CI en
verde y la aprobación de un curador.

Al menos **un curador** revisa cada PR. Los curadores rotan entre el equipo de
Lumen y kubestronauts voluntarios. Revisan con el checklist de
[`docs/content-standards.md`](docs/content-standards.md#9-checklist-de-curaduría) y
ejecutan el lab. Lo normal es que haya una o dos rondas de comentarios.

## Quieres ser curador

Abre un issue presentándote (qué tecnologías dominas, certificaciones si las
tienes). Los curadores se agregan a [`.github/CODEOWNERS`](.github/CODEOWNERS)
por área.

## Código de la plataforma

Para cambios en la web (`src/`), abre un issue primero. Mantén los tests en verde
(`npm test`) y sigue el estilo del código existente.

## Licencia

Al contribuir aceptas que tu aporte se publique bajo la licencia que le
corresponde:

- **Contenido educativo** (`projects/`, `templates/`, `docs/`): CC BY-SA 4.0, ver
  [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md). Tu autoría queda registrada en el
  historial de git y se acredita en el módulo.
- **Código de la plataforma**: MIT, ver [`LICENSE`](LICENSE).
