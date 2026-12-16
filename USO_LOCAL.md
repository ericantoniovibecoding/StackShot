# StackShot · Guía de uso local

[Volver a la guía general](README.md) · [Descargar el proyecto](https://github.com/ericantoniovibecoding/StackShot/archive/refs/heads/main.zip)

Editor local para transformar una nota pública de Substack o un texto propio en una imagen. Abre directamente el lienzo en español, cambia el estilo y guarda el resultado como PNG, JPG o WebP.

**Dirección local** · [http://127.0.0.1:4317](http://127.0.0.1:4317)

StackShot incluye dos estilos, 20 fondos, controles de texto y tarjeta, historial local, plantillas favoritas y exportación de 1x a 4x. No requiere cuenta, claves, servicios de pago ni una base de datos externa.

## Instalación en Windows

Necesitas Windows de 64 bits, un navegador actualizado y [Node.js](https://nodejs.org/) con npm. Se recomienda Node.js 24 LTS. También se admite la rama 22 a partir de 22.13. La instalación inicial necesita Internet para obtener las dependencias y Chromium.

1. Descarga y descomprime el proyecto en una carpeta donde puedas escribir. Si ya tienes una copia del repositorio, abre su raíz, donde está `package.json`.
2. Ejecuta **instalar.bat**. Comprueba Node.js y npm, instala las versiones de `package-lock.json`, descarga Chromium para Playwright y compila el editor.
3. Cuando veas el mensaje de instalación completada, ejecuta **iniciar.bat**. Espera a que se comprueben la interfaz y la API. Se abrirá el navegador predeterminado.
4. Mantén abierta la consola mientras uses el editor. Para terminar, abre **detener.bat** o usa `Ctrl + C` en la consola del servidor.

El lanzador comprueba si StackShot ya está activo antes de arrancar otra instancia. El cierre solicita la parada a la instancia de esa carpeta mediante un identificador aleatorio local. No cierra otros procesos de Node.js ni las ventanas del navegador del usuario.

### Desde la terminal

En la raíz del proyecto, ejecuta estos comandos por orden.

```sh
npm install
npm run setup
npm start
```

Abre [el editor local](http://127.0.0.1:4317). Para reproducir las dependencias exactas de una copia limpia, puedes usar `npm ci` en lugar de `npm install`. Al actualizar versiones de Playwright vuelve a ejecutar `npm run setup`.

## Crear una captura

1. **Añade el post.** Escribe el texto o pega un enlace como `https://substack.com/@usuario/note/c-123456789` en la pantalla de inicio y pulsa **Continuar**. Elige **Modo guía** si prefieres avanzar paso a paso o **Modo experto** si quieres todos los controles. Para retomar el último proyecto, pulsa **Abrir editor**.
2. **Revisa el contenido.** Si faltan datos, abre **Editar contenido** o **Revisar contenido**. También puedes usar **Modo manual** para empezar de cero. Arrastra imágenes dentro del formulario para añadir adjuntos. Las imágenes soltadas sobre el lienzo cambian el fondo.
3. **Elige el diseño.** Alterna entre Twitter/X y Substack sin volver a importar. Si se obtuvo una captura de la inserción original, puedes conservarla o desactivar **Captura original** para modificar su interior. Cuando solo hay datos estructurados, Substack usa una recreación identificada en el panel.
4. **Personaliza la imagen.** En el modo experto, los paneles permiten cambiar fondo, color HEX, degradado, ruido, desenfoque, márgenes, sombra, escala, fuente y elementos visibles. Para colocar la tarjeta en un lateral selecciona una proporción fija.
5. **Ajusta el formato.** En Automático, la imagen crece con el contenido. Para un formato fijo, StackShot conserva las dimensiones y reduce la tarjeta si es necesario. El zoom del editor no cambia los píxeles de salida.
6. **Guarda el resultado.** En Exportación, selecciona tipo y resolución. Pulsa **Descargar imagen** o **Copiar imagen**. El portapapeles recibe un PNG y puede requerir permiso del navegador.

### Importación y fidelidad

La importación por enlace depende de lo que Substack habilite públicamente. StackShot valida la ruta, consulta la vista pública y analiza los metadatos, los datos estructurados y el HTML con Cheerio. Intenta representar la inserción de la nota en un contexto aislado de Chromium. Sharp prepara copias locales de las imágenes disponibles.

Si el enlace falla, busca **Compartir → Embed note** en la versión web de Substack. Copia el [código de inserción de la nota](https://support.substack.com/hc/en-us/articles/25665267911572) y pégalo en el mismo campo de StackShot. Si incluye el texto completo, puede procesarse localmente. Los recursos remotos todavía requieren conexión. Los scripts pegados no se ejecutan.

- No se usan cuentas, cookies personales ni mecanismos para superar restricciones de acceso. Utiliza contenido propio o con permiso y respeta las [condiciones de Substack](https://substack.com/tos).
- Si faltan estadísticas, una fecha, una foto o una cita, no se inventan. Un cero explícito sí aparece. Un resumen de metadatos puede estar incompleto. Comprueba los avisos antes de compartir.
- La captura original refleja la inserción disponible, que puede diferir de la página completa. Se guarda como imagen. Para cambiar el texto, la tipografía o elementos individuales se utiliza la versión editable.
- Los cambios de contenido de una nota importada se identifican con **Versión editada**. Para recuperar la importación, pulsa **Editar contenido → Restaurar original → Aplicar**. El enlace original se conserva en el formulario. La imagen exportada es estática.
- Los GIF se convierten en una imagen fija. Los vídeos no se reproducen dentro de una captura.

## Formatos y resolución

| Lienzo | Tamaño a 1x |
| --- | --- |
| Automático | Según ancho, escala, márgenes y contenido |
| Cuadrado 1:1 | 1080 × 1080 px |
| Horizontal 16:9 | 1920 × 1080 px |
| Vertical 4:5 | 1080 × 1350 px |
| Historias 9:16 | 1080 × 1920 px |
| Twitter/X 2:1 | 1600 × 800 px |
| Personalizado | Entre 160 y 8000 px por lado |

El indicador izquierdo muestra el tamaño base. El selector de la derecha abre las opciones de salida. Con 2x, un cuadrado de 1080 px se convierte en una imagen de 2160 × 2160 px.

- **Alta calidad** es el valor predeterminado. Chromium local reutiliza el componente del lienzo y espera a que se carguen las fuentes e imágenes. Sharp convierte la salida a JPG o WebP.
- **Exportación rápida** usa html-to-image en el navegador actual. Algunas fuentes, sombras y filtros pueden variar. Úsala como alternativa si Chromium no está disponible.
- PNG conserva la transparencia y es sin pérdida. WebP también admite transparencia. JPG aplana sobre blanco. La calidad es configurable para JPG y WebP.
- Para evitar errores de memoria se admiten hasta 48 millones de píxeles, 16 000 px por lado tras aplicar la escala y 48 MiB de datos de exportación. Si una nota supera estos límites, reduce resolución, escala o tamaño del texto. No se recorta automáticamente el final.

## Historial, plantillas y privacidad

**Guardar diseño** crea una plantilla reutilizable o una captura con contenido. Ambas se pueden marcar como favoritas, duplicar y eliminar. Por defecto, las importaciones y exportaciones se añaden al historial. Puedes desactivar ese comportamiento desde **Configuración**.

El historial, las plantillas y el último proyecto se guardan en IndexedDB. Las preferencias de interfaz, historial y exportación rápida se guardan en LocalStorage. Estos datos pertenecen al navegador, perfil y dirección local utilizados. No se sincronizan entre equipos. El modo privado y la limpieza del navegador pueden eliminarlos.

El JSON de configuración guarda el estilo y, si existe, la imagen de fondo personalizada. Comprueba ese archivo antes de compartirlo. No contiene el texto de la nota ni sustituye una copia del historial. Para eliminar proyectos, plantillas y preferencias, usa **Configuración → Borrar todos los datos locales**. Las imágenes y los JSON descargados quedan fuera de ese borrado.

El servidor solo escucha en `127.0.0.1:4317`. La interfaz, las fuentes y el procesamiento son locales. No hay telemetría ni proxies públicos. La edición manual y la exportación funcionan sin Internet una vez instaladas las dependencias. Al importar, se contacta con Substack y sus servidores de recursos permitidos. Los enlaces incluidos en el texto no se visitan. Se comprueban las redirecciones, las direcciones IP y el tamaño de respuesta. El identificador de parada se guarda temporalmente en `.stackshot/`, fuera de Git.

## Atajos

| Teclas | Acción |
| --- | --- |
| Ctrl + Z | Deshacer |
| Ctrl + Mayús + Z o Ctrl + Y | Rehacer |
| Ctrl + S | Guardar diseño |
| Ctrl + Intro | Descargar |
| Ctrl + Mayús + C | Copiar imagen |
| Ctrl + K | Seleccionar el campo de enlace |
| E | Editar contenido |
| +, − y 0 | Acercar, alejar y ajustar |
| ? | Ver los atajos |

Los atajos del editor se desactivan al escribir en un campo. En macOS usa ⌘ en lugar de Ctrl.

## Desarrollo

Se utiliza React con TypeScript, Vite, Tailwind CSS y componentes locales con la estructura de shadcn/ui sobre Radix. Lucide aporta los iconos, Framer Motion las transiciones y Zustand el estado. El servidor usa Node.js, Express, Cheerio, Playwright y Sharp. Zod valida los datos compartidos.

| Ruta | Contenido |
| --- | --- |
| `src/components/` | Controles y componentes de interfaz |
| `src/designs/` | Tarjeta, lienzo, fondos y estilos compartidos con la exportación |
| `src/features/` | Editor, importación, descargas, historial y plantillas |
| `src/stores/` y `src/lib/` | Estado, preferencias, archivos y almacenamiento |
| `shared/` | Esquemas, normalización de enlaces, análisis de inserciones y encuadre |
| `server/routes/` | API del editor |
| `server/services/` | Importación, Chromium y generación de archivos |
| `server/security/` | Control de solicitudes externas |
| `scripts/` | Inicio, parada y comprobación con una nota real |
| `tests/` | Pruebas unitarias y de navegador |
| `public/` | Logotipo local |

| Comando | Función |
| --- | --- |
| `npm install` | Instalar dependencias |
| `npm run setup` | Instalar Chromium y compilar |
| `npm run dev` | Ejecutar Express con Vite y actualización de la interfaz |
| `npm run build` | Comprobar tipos y generar `dist/` y `dist-server/` |
| `npm start` | Servir el proyecto local compilado |
| `npm run build:web` | Generar la edición independiente para GitHub Pages |
| `npm run preview:web` | Revisar la edición web en [127.0.0.1:4318/StackShot/](http://127.0.0.1:4318/StackShot/) |
| `npm run test:web` | Comprobar la edición web compilada con Chromium |
| `npm run typecheck` | Validar TypeScript |
| `npm run lint` | Ejecutar ESLint |
| `npm test` | Ejecutar las pruebas unitarias |
| `npm run test:e2e` | Probar el proyecto compilado con Chromium |
| `npm run test:live -- "URL"` | Comprobar una nota pública concreta e informar de los campos obtenidos |

Para las pruebas de navegador, ejecuta primero `npm run build` y libera el puerto 4317. La suite arranca su propio servidor. Comprueba ambos estilos, los formatos y dimensiones reales, el contenido de las imágenes, el portapapeles, la persistencia, la interfaz móvil y los errores de consola.

Las pruebas de análisis con entradas controladas no verifican la disponibilidad de Substack. Para la comprobación en línea sustituye `URL` por un enlace de una nota pública autorizada. El comando distingue el éxito (0), el error (1) y la importación con avisos (2). Comprueba el resultado frente a la publicación original, especialmente las imágenes y citas.

## Problemas frecuentes

| Síntoma | Qué hacer |
| --- | --- |
| Windows no encuentra Node.js | Instala Node.js LTS, vuelve a abrir la terminal y comprueba `node --version` y `npm --version`. |
| Chromium no arranca | Vuelve a ejecutar `npm run setup` con conexión. Mientras tanto, activa Exportación rápida. |
| El puerto está ocupado | Abre la dirección local para comprobar si StackShot ya está activo. Usa `detener.bat` desde la misma carpeta antes de reiniciar. |
| El enlace no carga o devuelve un resumen | Comprueba el acceso público. Prueba con la inserción oficial o el modo manual. |
| Falta una imagen | Puede estar alojada fuera de los dominios admitidos, ser privada o demasiado grande. Añádela desde tu equipo si tienes permiso. |
| El texto queda demasiado pequeño | Cambia a Automático o ajusta el margen exterior, la escala y el ancho. |
| El navegador no permite pegar o copiar | Usa Ctrl + V en el campo o descarga la imagen y revisa los permisos del portapapeles. |
| No se guarda el historial | Comprueba el espacio de almacenamiento del navegador y que usas el mismo perfil y la misma dirección. |

## Alcance de las comprobaciones

La revisión inicial se realizó en Linux con Chromium local. Se comprobó el análisis de un código de inserción público real. La red de ese entorno no permitió completar la consulta directa por URL a Substack ni descargar el navegador desde el servidor oficial de Playwright. La fidelidad de la captura original en vivo, la instalación mediante doble clic y la apertura automática del navegador en Windows requieren una comprobación en el equipo de destino.
