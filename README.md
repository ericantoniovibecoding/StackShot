<div align="center">

# StackShot

Convierte notas públicas de Substack y textos propios en imágenes para compartir. Personaliza el diseño, comprueba el resultado en el lienzo y descarga un PNG, JPG o WebP.

**[Abrir StackShot en la web](https://ericantoniovibecoding.github.io/StackShot/)** · [Instalar y usar en local](USO_LOCAL.md) · [Descargar el proyecto en ZIP](https://github.com/ericantoniovibecoding/StackShot/archive/refs/heads/main.zip)

<p>
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/react/react-original.svg" width="30" height="30" alt="React" title="React">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/typescript/typescript-original.svg" width="30" height="30" alt="TypeScript" title="TypeScript">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/html5/html5-original.svg" width="30" height="30" alt="HTML5" title="HTML5">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/css3/css3-original.svg" width="30" height="30" alt="CSS3" title="CSS3">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/tailwindcss/tailwindcss-original.svg" width="30" height="30" alt="Tailwind CSS" title="Tailwind CSS">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/vitejs/vitejs-original.svg" width="30" height="30" alt="Vite" title="Vite">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/nodejs/nodejs-original.svg" width="30" height="30" alt="Node.js" title="Node.js">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/playwright/playwright-original.svg" width="30" height="30" alt="Playwright" title="Playwright">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/githubactions/githubactions-original.svg" width="30" height="30" alt="GitHub Actions" title="GitHub Actions">
</p>

</div>

## Crea tu primera imagen

1. **Añade el post.** Escribe o pega el texto en la pantalla de inicio y pulsa **Continuar**. Para añadir fotos, autor o una cita desde el principio, elige **Modo manual** y pulsa **Aplicar**.
2. **Elige cómo editar.** Prueba la guía o abre el editor completo. Puedes cambiar de modo desde la barra superior sin perder el contenido ni los ajustes.
3. **Revisa y comparte.** En **Exportación**, selecciona PNG, JPG o WebP y la resolución. Descarga la imagen o cópiala al portapapeles.

Para importar una nota de Substack, ve a **Compartir → Embed note** y pega el [código de inserción](https://support.substack.com/hc/en-us/articles/25665267911572) en el campo inicial. Si pegas solo el enlace en la versión web, completa el texto en el formulario y pulsa **Aplicar**.

## ¿Qué modo te conviene?

| Modo | Para quién | Cómo funciona |
| --- | --- | --- |
| 🧭 **Guía** | Si es tu primera captura o quieres publicar rápido. | Elige un fondo, prueba el estilo de la tarjeta, ajusta las proporciones y descarga. Puedes volver atrás y ver cada cambio en el lienzo. |
| 🎛️ **Experto** | Si creas publicaciones con frecuencia o necesitas mantener un estilo propio. | Accede al editor completo con tipografía, márgenes, sombras, degradados, elementos visibles, historial y plantillas. |

Al descargar en **Modo guía**, elige **Volver al menú** o **Crear otra imagen**. Ambas opciones llevan al inicio. La segunda coloca el cursor en el campo vacío para escribir el siguiente post. Cierra la ventana si quieres seguir editando.

**Modo manual** sirve para introducir el contenido. Después puedes diseñarlo en cualquiera de los dos modos. Para retomar tu último proyecto o probar el ejemplo, pulsa **Abrir editor** en el inicio. Pulsa el logotipo de StackShot para volver al inicio.

## Elegir versión

| Función | Web | [Local](USO_LOCAL.md) |
| --- | --- | --- |
| Instalación | Ninguna | Node.js y Chromium |
| Edición manual y código de inserción | Sí | Sí |
| Pegar solo la URL | Completar el contenido a mano | Intenta recuperar la vista pública |
| Diseño Substack | Recreación editable | También captura original cuando la inserción está disponible |
| Exportación | En el navegador | Chromium y Sharp o exportación en el navegador |
| Historial, plantillas y favoritos | En el navegador | En el navegador |
| Trabajo sin Internet | Requiere cargar el sitio | Edición y exportación tras instalar |

Los datos de cada versión se guardan por separado. Para trasladar un diseño, usa **Configuración → Exportar configuración JSON** e impórtalo en el otro editor. El archivo incluye el fondo personalizado si lo hay. El contenido de la nota y el historial se quedan en el navegador.

## Herramientas

En **Diseño → Color del logo de Substack**, elige **Logo negro** o **Naranja (original)**. La elección se conserva al alternar entre Twitter/X y Substack y se incluye en la descarga. Si usas una captura original, elegir un color activa la tarjeta editable.

- **20 fondos** y controles de degradado, color HEX, transparencia, ruido, desenfoque y sombra.
- **Siete formatos** con altura automática, 1:1, 16:9, 4:5, 9:16, 2:1 y tamaño personalizado.
- **PNG, JPG y WebP** con resolución de 1x a 4x. PNG y WebP admiten transparencia. El zoom del lienzo no cambia la resolución.
- **Edición reversible** con deshacer, rehacer y restauración del original. Al cambiar una nota importada aparece «Versión editada».
- **Atajos** para editar con `E`, guardar con `Ctrl + S` y descargar con `Ctrl + Intro`. Pulsa `?` para ver el resto.

## Privacidad y atribución

StackShot procesa el diseño en tu dispositivo. La versión web lee el código de inserción como texto sin ejecutar sus scripts ni descargar las imágenes externas. Puedes añadir las fotos que tengas permiso para usar. Los datos ausentes se dejan en blanco. La atribución a Substack se conserva en las tarjetas.

La web se distribuye con GitHub Pages. Los proyectos, el historial y las preferencias permanecen en el almacenamiento del navegador. Evita guardar contenido sensible en un perfil compartido. Puedes eliminar los datos desde **Configuración**.

## Tecnologías

| Parte | Tecnologías y función |
| --- | --- |
| Interfaz | React y TypeScript para los componentes, Tailwind CSS y CSS para el diseño, Radix UI para los diálogos y Lucide para los iconos. |
| Edición | Zustand gestiona los cambios y el historial de deshacer. IndexedDB guarda los proyectos en el navegador mediante idb. |
| Imágenes | html-to-image genera archivos en el navegador. En local, Playwright controla Chromium y Sharp procesa las imágenes. |
| Servidor local | Node.js y Express sirven la aplicación. Cheerio analiza las notas y Zod valida los datos. |
| Desarrollo y publicación | Vite compila las dos versiones. Playwright prueba los recorridos y GitHub Actions publica la web en GitHub Pages. |

## Desarrollo

El mismo proyecto React, TypeScript y Vite genera las dos versiones. El destino web se compila con `npm run build:web` en `dist-web/` y funciona bajo `/StackShot/`. Puedes revisarlo con `npm run preview:web` y probarlo con `npm run test:web`.

La [guía local](USO_LOCAL.md) incluye requisitos, instrucciones para Windows, comandos de desarrollo, arquitectura, pruebas y solución de problemas.

## Publicación

[GitHub Actions](https://github.com/ericantoniovibecoding/StackShot/actions/workflows/pages.yml) comprueba los cambios de `main`, genera la web y actualiza la rama `gh-pages`. GitHub Pages sirve la raíz de esa rama. El servidor local, las dependencias de desarrollo y los datos del usuario quedan fuera del sitio público.
