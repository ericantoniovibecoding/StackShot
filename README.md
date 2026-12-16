# StackShot

Convierte notas públicas de Substack y textos propios en imágenes para compartir. Personaliza el diseño, comprueba el resultado en el lienzo y descarga un PNG, JPG o WebP.

**[Abrir StackShot en la web](https://ericantoniovibecoding.github.io/StackShot/)** · [Instalar y usar en local](USO_LOCAL.md) · [Descargar el proyecto en ZIP](https://github.com/ericantoniovibecoding/StackShot/archive/refs/heads/main.zip)

## Empezar en el navegador

1. Abre el editor y elige **Modo manual** para escribir tu nota. Si ya tienes una en Substack, abre **Compartir → Embed note**, copia el [código de inserción](https://support.substack.com/hc/en-us/articles/25665267911572) y pégalo en la barra superior.
2. Pulsa **Generar captura**. Si pegas solo un enlace, la web recupera el usuario y la dirección que contiene. Se abrirá un formulario para completar el texto y añadir imágenes desde tu dispositivo.
3. En **Diseño**, elige Twitter/X o Substack. Ajusta el fondo, la tarjeta, la tipografía y los elementos visibles. Puedes arrastrar una imagen al lienzo para usarla de fondo.
4. Escoge **Formato** y **Exportación**. Descarga el archivo o cópialo al portapapeles. Para un texto largo, utiliza **Automático** y revisa la vista previa antes de compartir.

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

- **20 fondos** y controles de degradado, color HEX, transparencia, ruido, desenfoque y sombra.
- **Siete formatos** con altura automática, 1:1, 16:9, 4:5, 9:16, 2:1 y tamaño personalizado.
- **PNG, JPG y WebP** con resolución de 1x a 4x. PNG y WebP admiten transparencia. El zoom del lienzo no cambia la resolución.
- **Edición reversible** con deshacer, rehacer y restauración del original. Al cambiar una nota importada aparece «Versión editada».
- **Atajos** para editar con `E`, guardar con `Ctrl + S` y descargar con `Ctrl + Intro`. Pulsa `?` para ver el resto.

## Privacidad y atribución

StackShot procesa el diseño en tu dispositivo. La versión web lee el código de inserción como texto sin ejecutar sus scripts ni descargar las imágenes externas. Puedes añadir las fotos que tengas permiso para usar. Los datos ausentes se dejan en blanco. La atribución a Substack se conserva en las tarjetas.

La web se distribuye con GitHub Pages. Los proyectos, el historial y las preferencias permanecen en el almacenamiento del navegador. Evita guardar contenido sensible en un perfil compartido. Puedes eliminar los datos desde **Configuración**.

## Desarrollo

El mismo proyecto React, TypeScript y Vite genera las dos versiones. El destino web se compila con `npm run build:web` en `dist-web/` y funciona bajo `/StackShot/`. Puedes revisarlo con `npm run preview:web` y probarlo con `npm run test:web`.

La [guía local](USO_LOCAL.md) incluye requisitos, instrucciones para Windows, comandos de desarrollo, arquitectura, pruebas y solución de problemas.

## Publicación

[GitHub Actions](https://github.com/ericantoniovibecoding/StackShot/actions/workflows/pages.yml) comprueba los cambios de `main`, genera la web y actualiza la rama `gh-pages`. GitHub Pages sirve la raíz de esa rama. El servidor local, las dependencias de desarrollo y los datos del usuario quedan fuera del sitio público.
