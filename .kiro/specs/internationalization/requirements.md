# Requirements Document

## Introduction

Esta funcionalidad añade **soporte multi-idioma (internacionalización / i18n)** a la plataforma educativa **Lumen**. El alcance confirmado por el usuario es "Todo": se traduce tanto el **chrome de interfaz** (navegación, layouts, plantillas de página, componentes de autenticación) como el **contenido educativo** (los 15 módulos del proyecto Tetragon que hoy existen en español). Los dos idiomas soportados son **español (es)** —idioma por defecto— e **inglés (en)**.

La plataforma está construida con **Astro 5 en modo servidor** (`output: 'server'`, adaptador `@astrojs/node` standalone), ya está desplegada tras CloudFront (`https://d3biq16yvr221f.cloudfront.net`) y usa el enrutado **i18n nativo de Astro 5** como mecanismo preferido (frente a librerías externas como i18next, dada la escala de dos idiomas). La autenticación se resuelve con Better Auth + un adaptador DynamoDB a medida, con la sesión expuesta en `Astro.locals` desde el middleware (`src/middleware.ts`), que además protege el área `/projects/**`. El contenido vive en cinco content collections (`projects`, `modules`, `labs`, `challenges`, `solutions`) cargadas con glob loaders desde `projects/**` y validadas con zod en `src/lib/schema.ts` y `src/content.config.ts`.

Un requisito transversal e innegociable es **no romper lo que ya funciona**: las URLs en español existentes deben permanecer idénticas (los enlaces ya publicados en CloudFront no pueden romperse), la protección server-side del contenido debe seguir operativa también para las rutas prefijadas en inglés, las páginas públicas prerenderizadas deben seguir siéndolo y el build de contenido (`astro build`) debe permanecer en verde.

El esquema de URLs confirmado es: **español sin prefijo** (p. ej. `/projects`) e **inglés con prefijo** (p. ej. `/en/projects`). La preferencia de idioma debe recordarse entre visitas. La **traducción de los 15 módulos a inglés técnico está dentro del alcance**; el enfoque de traducción (agente traduce, usuario revisa antes de publicar) se recoge como decisión en el Requisito 11.

Este documento define QUÉ debe cumplir la internacionalización de Lumen. Las decisiones de implementación concretas (estructura exacta de ficheros de diccionario, forma precisa del esquema por idioma, puntos de integración del middleware) se detallarán en la fase de diseño.

## Glossary

- **Lumen**: La plataforma educativa web construida con Astro 5 en modo servidor, objeto de esta funcionalidad.
- **Visitor**: Persona que accede a Lumen, con o sin sesión iniciada.
- **Guest**: Visitor sin sesión iniciada.
- **Authenticated_User**: Visitor con sesión válida resuelta por Better Auth y expuesta en `Astro.locals`.
- **Locale**: Idioma de presentación de Lumen. Los valores admitidos son `es` (español) y `en` (inglés).
- **Default_Locale**: El Locale por defecto, igual a `es` (español).
- **Supported_Locales**: El conjunto cerrado de locales admitidos: {`es`, `en`}.
- **Locale_Prefix**: El segmento de ruta que identifica el Locale en la URL. Para `en` es `/en`; para `es` (Default_Locale) no hay prefijo.
- **I18n_Router**: El enrutado i18n nativo de Astro 5 (clave de configuración `i18n`) que resuelve el Locale a partir de la URL y expone rutas por idioma.
- **Language_Switcher**: El componente de interfaz que permite al Visitor cambiar de Locale.
- **UI_Dictionary**: El conjunto de cadenas de interfaz traducidas, indexadas por clave y por Locale, que sustituye a las cadenas hoy embebidas en español en los componentes `.astro`.
- **UI_String**: Una cadena de texto de interfaz (navegación, layouts, plantillas, componentes de auth) servida desde el UI_Dictionary según el Locale activo.
- **Localized_Content**: El contenido educativo (módulos, labs, challenges, soluciones y metadatos de proyecto) disponible en un Locale concreto.
- **Content_Collections**: Las cinco content collections de Astro (`projects`, `modules`, `labs`, `challenges`, `solutions`) cargadas con glob loaders desde `projects/**` y validadas con zod.
- **Tetragon_Modules**: Los 15 módulos del proyecto `01-tetragon-runtime-security` que hoy existen en español en Markdown.
- **Protection_Middleware**: El middleware de `src/middleware.ts` que resuelve la sesión y protege el área `/projects/**`, redirigiendo a `/login?redirect=` a quien no tiene sesión.
- **Language_Preference**: El Locale elegido por el Visitor, recordado entre visitas (localStorage para Guest; opcionalmente persistido en el perfil de DynamoDB para Authenticated_User).
- **Translation_Fallback**: El comportamiento de Lumen cuando falta una traducción (UI_String o Localized_Content) en el Locale solicitado.
- **CloudFront_Links**: Las URLs ya publicadas de Lumen servidas tras CloudFront, que deben seguir resolviendo tras introducir i18n.

## Requirements

### Requisito 1: Conjunto de idiomas soportados

**Historia de usuario:** Como Visitor, quiero que Lumen ofrezca su interfaz y su contenido en español e inglés, para consumir la plataforma en el idioma que mejor entiendo.

#### Criterios de aceptación

1. THE Lumen SHALL soportar exactamente dos locales en el conjunto Supported_Locales: `es` (español) y `en` (inglés), rechazando cualquier otro identificador de locale.
2. THE Lumen SHALL definir `es` (español) como Default_Locale único.
3. WHEN un Visitor solicita una ruta cuyo segmento de locale coincide exactamente (sin distinción entre mayúsculas y minúsculas) con un locale de Supported_Locales, THE Lumen SHALL servir el contenido en ese locale.
4. IF un Visitor solicita una ruta con un segmento de locale que no pertenece a Supported_Locales, THEN THE Lumen SHALL servir el contenido en el Default_Locale (`es`) y actualizar la URL para reflejar el Default_Locale.
5. IF un Visitor solicita una ruta raíz sin segmento de locale, THEN THE Lumen SHALL servir el contenido en el Default_Locale (`es`).
6. THE Lumen SHALL configurar el conjunto Supported_Locales y el Default_Locale a través del I18n_Router nativo de Astro 5.

### Requisito 2: Esquema de URLs por idioma

**Historia de usuario:** Como Visitor y como propietario del sitio, quiero que las URLs en español se mantengan sin prefijo y las de inglés lleven el prefijo `/en`, para que los enlaces ya publicados sigan funcionando y el inglés tenga rutas propias.

#### Criterios de aceptación

1. WHEN un Visitor solicita una ruta en Default_Locale (`es`), THE Lumen SHALL servir el contenido sin añadir ningún Locale_Prefix al path (por ejemplo, `/projects` permanece como `/projects`).
2. WHEN un Visitor solicita una ruta con el Locale_Prefix `/en`, THE Lumen SHALL servir el contenido en Locale `en` bajo ese prefijo (por ejemplo, `/en/projects`).
3. WHEN un Visitor solicita una ruta en español que existía antes de esta funcionalidad, THE Lumen SHALL resolver esa misma ruta sin alterar su path y sin emitir redirección, de modo que los CloudFront_Links publicados sigan resolviendo correctamente.
4. THE I18n_Router SHALL configurarse de modo que el Default_Locale (`es`) no genere Locale_Prefix y el Locale `en` sí lo genere (estrategia de prefijo solo para locales no por defecto).
5. WHERE una página pública está prerenderizada en español (home, login, register, forgot-password, 404), THE Lumen SHALL mantener su ruta sin Locale_Prefix y conservar su condición de prerenderizada.
6. IF un Visitor solicita una ruta con un Locale_Prefix que no pertenece a Supported_Locales, THEN THE Lumen SHALL responder con la página 404 en Default_Locale sin provocar un error de servidor.

### Requisito 3: Detección y resolución del Locale activo

**Historia de usuario:** Como Visitor, quiero que Lumen determine el idioma de cada página de forma consistente, para ver siempre un idioma coherente en toda la interfaz y el contenido.

#### Criterios de aceptación

1. WHEN una petición llega con un Locale_Prefix que coincide con un Locale soportado (`es`, `en`), THE Lumen SHALL resolver el Locale activo como el Locale indicado por ese prefijo.
2. WHEN una petición llega sin Locale_Prefix, THE Lumen SHALL resolver el Locale activo como Default_Locale (`es`).
3. IF una petición llega con un Locale_Prefix que no coincide con ningún Locale soportado (`es`, `en`), THEN THE Lumen SHALL resolver el Locale activo como Default_Locale (`es`) y servir la página sin interrumpir el renderizado.
4. WHEN una página se renderiza, THE Lumen SHALL proporcionar a los componentes `.astro` y a las páginas el valor del Locale activo como una cadena igual al código del Locale resuelto (`es` o `en`).
5. WHEN una página se renderiza en un Locale, THE Lumen SHALL servir cada UI_String y cada Localized_Content de esa página en el Locale activo resuelto.
6. IF una UI_String o un Localized_Content no está disponible en el Locale activo, THEN THE Lumen SHALL servir el valor correspondiente en el Default_Locale (`es`) y completar el renderizado de la página.

### Requisito 4: Selector de idioma (Language_Switcher)

**Historia de usuario:** Como Visitor, quiero un control visible para cambiar entre español e inglés, para leer la plataforma en el idioma que prefiero sin editar la URL a mano.

#### Criterios de aceptación

1. THE Lumen SHALL mostrar el Language_Switcher dentro de la navegación principal persistente, accesible sin desplazamiento (scroll) en el viewport inicial, en todas las páginas de la plataforma.
2. THE Language_Switcher SHALL mostrar exactamente una opción seleccionable por cada Locale de Supported_Locales y SHALL representar el Locale activo con un estado visual distinto del de las opciones no activas.
3. WHEN el Visitor activa una opción de Locale del Language_Switcher mediante puntero o teclado, THE Lumen SHALL navegar a la URL equivalente de la página actual en el Locale seleccionado en un máximo de 2 segundos bajo condiciones normales de red.
4. WHEN el Visitor cambia de Locale desde una página de contenido y ese contenido existe en el Locale seleccionado, THE Lumen SHALL dirigir al Visitor a la URL de ese mismo contenido en el Locale seleccionado y SHALL mostrar el contenido en el Locale seleccionado.
5. IF el contenido de la página actual no existe en el Locale seleccionado, THEN THE Lumen SHALL aplicar el Translation_Fallback definido en el Requisito 10.
6. WHEN el Lumen aplica el Translation_Fallback tras un cambio de Locale, THE Lumen SHALL presentar al Visitor una indicación visible de que el contenido mostrado corresponde a un Locale distinto del seleccionado.

### Requisito 5: Accesibilidad del Language_Switcher

**Historia de usuario:** Como Visitor que usa tecnología de asistencia, quiero que el selector de idioma sea operable y comprensible, para cambiar de idioma sin barreras.

#### Criterios de aceptación

1. WHEN el foco llega al Language_Switcher mediante la tecla Tab, THE Language_Switcher SHALL mostrar un indicador de foco visible con una relación de contraste mínima de 3:1 respecto a los colores adyacentes.
2. WHEN el Visitor activa una opción del Language_Switcher mediante las teclas Enter o Espacio, THE Language_Switcher SHALL ejecutar el cambio de idioma correspondiente sin requerir el uso del ratón.
3. THE Language_Switcher SHALL exponer un nombre accesible, legible por lectores de pantalla, que identifique su función de selección de idioma.
4. THE Language_Switcher SHALL identificar cada opción de idioma con un nombre accesible legible por lectores de pantalla que incluya el nombre del idioma en su propio idioma de destino.
5. THE Language_Switcher SHALL comunicar de forma accesible, mediante un estado programáticamente determinable, qué Locale está activo en cada momento.
6. WHERE una opción del Language_Switcher enlaza a otro Locale, THE Lumen SHALL indicar el idioma de destino de esa opción mediante el atributo `hreflang` con el valor del código de idioma correspondiente a ese Locale.
7. IF el Visitor activa una opción cuyo Locale de destino no está disponible, THEN THE Language_Switcher SHALL mantener el Locale actual sin cambios y presentar un mensaje accesible que indique que el idioma solicitado no está disponible.

### Requisito 6: Traducción de las cadenas de interfaz (UI_Dictionary)

**Historia de usuario:** Como Visitor, quiero que los textos de navegación, layouts, plantillas y pantallas de autenticación aparezcan en el Locale activo, para que toda la interfaz esté en un idioma coherente.

#### Criterios de aceptación

1. THE Lumen SHALL servir todas las UI_String desde un UI_Dictionary indexado por clave de UI_String y por Locale, donde cada clave resuelve a exactamente una UI_String por Locale.
2. THE UI_Dictionary SHALL contener una entrada no vacía para cada Locale de Supported_Locales por cada clave de UI_String, de modo que el número de entradas por clave sea igual al número de Locales en Supported_Locales.
3. WHEN un componente `.astro` solicita una UI_String por su clave, THE Lumen SHALL resolver y devolver la UI_String correspondiente al Locale activo en un plazo máximo de 50 ms.
4. THE Lumen SHALL sustituir todas las cadenas de interfaz embebidas en español en los componentes `.astro` de navegación, layouts, plantillas de página y componentes de autenticación por lecturas del UI_Dictionary, de modo que no quede ninguna cadena de interfaz literal embebida en dichos componentes.
5. IF una clave de UI_String solicitada no existe o carece de entrada no vacía en el Locale activo, THEN THE Lumen SHALL aplicar el Translation_Fallback definido en el Requisito 10 y devolver la UI_String resultante sin interrumpir el renderizado del componente.
6. IF la clave de UI_String solicitada no existe en ningún Locale de Supported_Locales, THEN THE Lumen SHALL devolver la clave solicitada como texto literal y registrar la ausencia mediante una indicación de error que señale la clave faltante, sin interrumpir el renderizado del componente.

### Requisito 7: Representación del contenido multi-idioma en el modelo de contenido

**Historia de usuario:** Como autor de contenido, quiero un modelo de contenido que represente cada módulo, lab, challenge y solución en español e inglés, para publicar contenido en ambos idiomas sin romper la validación en build.

#### Criterios de aceptación

1. THE Content_Collections SHALL asociar a cada pieza de contenido (módulo, lab, challenge y solución) un único Locale perteneciente a Supported_Locales (`es` o `en`), de modo que Lumen pueda seleccionar la variante correspondiente al Locale activo.
2. IF el Locale asociado a una pieza de contenido no pertenece a Supported_Locales (`es`, `en`), THEN THE Content_Collections SHALL rechazar esa pieza en la validación zod durante el build.
3. WHEN se procesa el contenido en build, THE Lumen SHALL cargar, mediante los glob loaders desde `projects/**`, las variantes de contenido correspondientes a los dos locales de Supported_Locales (`es` y `en`).
4. THE Lumen SHALL aplicar a cada variante de Locale las mismas validaciones zod existentes del contenido (slugs, enlaces entre colecciones y estructura pedagógica), sin omitir ninguno de los campos requeridos ya definidos.
5. IF una pieza de contenido no cumple el esquema zod para un Locale durante el build, THEN THE Lumen SHALL excluir esa pieza únicamente del Locale afectado, conservar sus variantes válidas en los demás locales y continuar el build con el resto del contenido válido.
6. WHEN el build excluye una pieza de contenido por incumplir el esquema zod en un Locale, THE Lumen SHALL emitir en la salida del build un mensaje que identifique la pieza excluida y el Locale afectado.
7. WHEN se ejecuta `astro build` tras introducir la representación multi-idioma, THE Lumen SHALL finalizar el proceso sin errores (código de salida 0) procesando todas las piezas de contenido que cumplen su esquema zod en cada Locale.

### Requisito 8: Entrega de contenido localizado por Locale

**Historia de usuario:** Como Visitor, quiero ver los módulos y materiales en el idioma de la URL que visito, para estudiar el contenido en mi idioma preferido.

#### Criterios de aceptación

1. WHEN un Visitor abre una página de contenido (proyecto, módulo, lab, challenge o solución) cuyo slug existe en el Locale activo, THE Lumen SHALL servir la variante de esa pieza de contenido correspondiente al Locale activo.
2. WHEN un Visitor abre una página de contenido en Locale `en`, THE Lumen SHALL resolver los datos desde `Astro.params` contra la variante inglesa de la pieza de contenido en las Content_Collections.
3. WHEN un Visitor abre una página de contenido sin Locale_Prefix, THE Lumen SHALL resolver los datos desde `Astro.params` contra la variante en Default_Locale (`es`) de la pieza de contenido en las Content_Collections.
4. THE Lumen SHALL mantener las páginas de contenido de proyectos, módulos, labs, challenges y soluciones como SSR (`prerender = false`) para ambos locales de Supported_Locales.
5. WHEN se enlazan entre sí piezas de contenido (módulo ↔ lab ↔ challenge ↔ solución ↔ proyecto) y la variante del Locale activo de la pieza enlazada existe, THE Lumen SHALL resolver el enlace hacia la variante del Locale activo.
6. IF se enlaza a una pieza de contenido cuya variante en el Locale activo no existe, THEN THE Lumen SHALL aplicar el Translation_Fallback definido en el Requisito 10 al resolver dicho enlace.
7. IF la variante del Locale activo de la pieza de contenido solicitada no existe pero sí existe su variante en Default_Locale (`es`), THEN THE Lumen SHALL aplicar el Translation_Fallback definido en el Requisito 10.
8. IF el slug de contenido solicitado no existe en ningún Locale de Supported_Locales, THEN THE Lumen SHALL responder con la página de "no encontrado" (404) sin provocar un error de servidor.

### Requisito 9: Protección del contenido con rutas prefijadas

**Historia de usuario:** Como propietario del sitio, quiero que la protección del área `/projects/**` siga funcionando también para las rutas en inglés `/en/projects/**`, para que el contenido privado permanezca protegido en ambos idiomas.

#### Criterios de aceptación

1. WHEN un Guest solicita una ruta del área protegida en Default_Locale (`/projects/**`), THE Protection_Middleware SHALL redirigir al Guest a `/login?redirect=<destino>`, donde `<destino>` es el path original con su query string en codificación percent-encoding.
2. WHEN un Guest solicita una ruta del área protegida en Locale `en` (`/en/projects/**`), THE Protection_Middleware SHALL redirigir al Guest a `/en/login?redirect=<destino>`, donde `<destino>` es el path original con su query string en codificación percent-encoding.
3. WHEN un Authenticated_User con sesión válida solicita una ruta del área protegida en cualquier Locale (`/projects/**` o `/en/projects/**`), THE Protection_Middleware SHALL servir el contenido protegido en el Locale de la ruta sin emitir redirección.
4. THE Protection_Middleware SHALL reconocer como protegidas tanto las rutas `/projects/**` como las rutas `/<locale>/projects/**` para cada Locale de Supported_Locales.
5. WHEN la protección redirige a login desde una ruta en Locale `en`, THE Lumen SHALL conservar el Locale `en` en el destino, de modo que tras autenticarse el Visitor regrese a la ruta prefijada con `/en`.
6. IF tras autenticarse el valor de `redirect` está ausente, vacío o fuera del área de contenido conocida, THEN THE Lumen SHALL redirigir al Visitor a la página de inicio del Locale correspondiente.
7. WHEN se procesa una petición al área protegida en cualquiera de los dos locales, THE Protection_Middleware SHALL resolver la sesión y exponerla en `Astro.locals` sin alterar las páginas públicas prerenderizadas.

### Requisito 10: Estrategia de fallback ante traducción ausente

**Historia de usuario:** Como Visitor, quiero que la plataforma reaccione de forma predecible cuando falta una traducción, para no encontrarme con páginas rotas o textos vacíos.

#### Criterios de aceptación

1. IF una UI_String no tiene entrada en el Locale activo, THEN THE Lumen SHALL mostrar la UI_String del Default_Locale (`es`) en lugar de un texto vacío o un identificador interno de la clave.
2. IF ni el Locale activo ni el Default_Locale (`es`) contienen una entrada para la UI_String solicitada, THEN THE Lumen SHALL mostrar un texto de marcador legible que identifique la UI_String ausente sin dejar el espacio en blanco ni provocar un error de servidor.
3. IF la variante del Locale activo de una pieza de Localized_Content no existe, THEN THE Lumen SHALL servir la variante del Default_Locale (`es`).
4. WHEN Lumen sirve la variante del Default_Locale (`es`) por ausencia de la variante del Locale activo, THE Lumen SHALL mostrar al Visitor un aviso visible que indique que ese contenido aún no está disponible en el Locale solicitado.
5. WHEN Lumen aplica Translation_Fallback a una pieza de contenido, THE Lumen SHALL mantener operativos todos los enlaces de navegación hacia el resto del contenido disponible, sin eliminar ni deshabilitar ninguno de ellos.
6. WHEN Lumen aplica el Translation_Fallback, THE Lumen SHALL completar el renderizado de la página solicitada devolviendo una respuesta satisfactoria (código de estado en el rango 200 a 299) sin generar un error de servidor (código de estado en el rango 500 a 599).

### Requisito 11: Enfoque de traducción de los 15 módulos de Tetragon

**Historia de usuario:** Como propietario del sitio, quiero traducir los 15 módulos de Tetragon a inglés técnico con revisión previa a la publicación, para ofrecer el contenido en inglés con calidad controlada.

#### Criterios de aceptación

1. THE Lumen SHALL disponer de una variante inglesa para cada uno de los 15 Tetragon_Modules.
2. THE Lumen SHALL producir la variante inglesa de cada Tetragon_Module conforme al modelo de contenido multi-idioma del Requisito 7, superando las mismas validaciones zod (slugs, enlaces entre colecciones y estructura pedagógica).
3. WHEN la variante inglesa de un Tetragon_Module aún no ha sido revisada por el usuario, THE Lumen SHALL tratar esa variante como pendiente de revisión y excluirla de la entrega publicada en Locale `en`.
4. WHEN el usuario aprueba la variante inglesa de un Tetragon_Module, THE Lumen SHALL marcar esa variante como publicada y habilitar su entrega en Locale `en`.
5. IF la variante inglesa de un Tetragon_Module falla la validación zod o carece de alguna sección pedagógica requerida, THEN THE Lumen SHALL mantener esa variante como pendiente (no publicada) e indicar el módulo afectado.
6. THE Lumen SHALL conservar la variante española existente de cada Tetragon_Module con su texto, el orden y número de secciones y los campos de frontmatter sin modificar al añadir la variante inglesa.
7. THE Lumen SHALL registrar el enfoque de traducción como una decisión abierta a confirmar durante el diseño (opción recomendada: traducción asistida por el agente con revisión del usuario antes de publicar).

> **Nota (punto de decisión):** El enfoque de traducción del contenido queda confirmado como preferencia pero abierto a validación en diseño. Opción recomendada: el agente traduce los 15 módulos a inglés técnico y el usuario revisa cada variante antes de publicarla. Alternativas a descartar explícitamente en diseño: traducción manual completa por el usuario, o traducción automática sin revisión.

### Requisito 12: Memoria de la preferencia de idioma

**Historia de usuario:** Como Visitor, quiero que Lumen recuerde el idioma que elegí, para no tener que volver a seleccionarlo en cada visita.

#### Criterios de aceptación

1. WHEN un Visitor selecciona un Locale en el Language_Switcher, THE Lumen SHALL guardar ese Locale como Language_Preference en un plazo máximo de 500 ms tras la selección.
2. WHERE el Visitor es Guest, THE Lumen SHALL almacenar la Language_Preference en una única clave de localStorage cuyo valor sea el código del Locale (`es` o `en`), siguiendo el patrón de almacenamiento con fallback ya usado por la plataforma.
3. WHERE el Visitor es Authenticated_User, THE Lumen SHALL permitir persistir la Language_Preference en el perfil del usuario en DynamoDB, de forma consistente con el patrón existente de "recordar último método de acceso".
4. WHEN un Visitor con Language_Preference guardada abre Lumen en una ruta sin Locale_Prefix explícito, THE Lumen SHALL aplicar el Locale de su Language_Preference sin modificar el path de los CloudFront_Links en Default_Locale.
5. IF el valor de Language_Preference almacenado no pertenece a Supported_Locales, THEN THE Lumen SHALL ignorarlo y resolver el Locale según la URL, sin propagar errores.
6. IF localStorage no está disponible para lectura o escritura, THEN THE Lumen SHALL continuar funcionando en el Locale resuelto por la URL sin mostrar errores ni interrumpir la carga de la página.

### Requisito 13: Consideraciones de SEO para multi-idioma

**Historia de usuario:** Como propietario del sitio, quiero que cada página declare su idioma y sus alternativas, para que los buscadores indexen correctamente las versiones en español e inglés.

#### Criterios de aceptación

1. WHEN Lumen renderiza una página, THE Lumen SHALL declarar el idioma del documento mediante el atributo `lang` del elemento `html` con el código del Locale activo (`es` para español, `en` para inglés).
2. WHEN Lumen renderiza una página que tiene variante en otro Locale, THE Lumen SHALL incluir, para cada Locale disponible de la página, un enlace alternativo `hreflang` cuyo valor sea el código del Locale (`es`, `en`) y cuya URL absoluta apunte a la versión equivalente de ese Locale.
3. THE Lumen SHALL incluir en cada página renderizada exactamente un enlace `hreflang` con valor `x-default` cuya URL absoluta apunte a la versión del contenido en el Default_Locale.
4. THE Lumen SHALL generar las URLs de todos los enlaces `hreflang` conforme al esquema de URLs del Requisito 2, usando la URL sin prefijo para el Locale `es` y la URL con prefijo `/en` para el Locale `en`.
5. IF una página no tiene variante en un Locale distinto al activo, THEN THE Lumen SHALL omitir el enlace `hreflang` correspondiente a ese Locale y conservar el enlace `hreflang` del Locale activo y el enlace `x-default`.

### Requisito 14: No regresión de la arquitectura existente

**Historia de usuario:** Como propietario del sitio, quiero que introducir i18n no rompa nada de lo que hoy funciona, para desplegar el cambio sin incidencias en producción.

#### Criterios de aceptación

1. THE Lumen SHALL mantener la configuración `output: 'server'` y el adaptador `@astrojs/node` en modo standalone tras introducir i18n, sin modificar ningún otro valor de la configuración de despliegue existente.
2. THE Lumen SHALL conservar como prerenderizadas (generación estática) las páginas públicas home, login, register, forgot-password y 404, verificándose que cada una se sirve sin invocar lógica de servidor en tiempo de petición.
3. THE Lumen SHALL conservar como SSR (renderizado en servidor por petición) la totalidad de las páginas protegidas de proyectos y módulos.
4. WHEN un usuario autenticado emite una petición a una página protegida de proyectos o módulos en cualquiera de los dos locales soportados, THE Lumen SHALL resolver la sesión mediante Better Auth con el adaptador DynamoDB en el middleware y conceder el acceso.
5. IF la resolución de sesión mediante Better Auth con el adaptador DynamoDB falla o la sesión es inexistente para una página protegida, THEN THE Lumen SHALL denegar el acceso y redirigir a la página de login sin exponer el contenido protegido.
6. WHEN un Visitor abre un CloudFront_Link publicado antes de esta funcionalidad, THE Lumen SHALL resolver ese enlace conservando exactamente el mismo path (sin añadir, eliminar ni modificar prefijos de locale) y devolver la misma página que antes de introducir i18n, sin producir redirecciones ni respuestas de error.
7. THE Lumen SHALL emplear exclusivamente el enrutado i18n nativo de Astro 5 como mecanismo de internacionalización, sin incorporar ninguna librería externa de i18n dentro de este alcance.
