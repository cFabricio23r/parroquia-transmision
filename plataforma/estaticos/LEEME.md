# estaticos/

Archivos propios de la plataforma que se sirven tal cual (hoy: las imágenes y las letras de la página de inicio, en `sitio/`).
`herramientas/copiar-vicaria.mjs` los copia a `public/` después de copiar `vicaria/`, porque `public/` se borra en cada `dev`, `build` y `test`. Este archivo no se copia.
