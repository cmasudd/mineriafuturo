# Mineria para el Futuro

Sitio integrador del diplomado con tres entregas de estudiantes.

## Estructura

- `index.html`: portada general.
- `case-a.html`, `case-b.html`, `case-c.html`: navegacion comun del diplomado.
- `cases/a/`: entrega original del grupo A (Salar de Pular), con sus archivos asociados.
- `cases/b/index.html`: entrega original del grupo B (Chupiquina).
- `cases/c/index.html`: entrega original del grupo C (Santa Juana).
- `assets/`: imagenes de portada y franja institucional.

## Publicar en GitHub Pages

1. Crear un repositorio en GitHub.
2. Subir el contenido de esta carpeta a la rama `main`.
3. Ir a **Settings > Pages**.
4. En **Build and deployment**, elegir **Deploy from a branch**.
5. Elegir `main` y `/ (root)`.

## Nota tecnica

Los trabajos de los alumnos se conservaron separados para evitar conflictos entre sus estilos y scripts. Las paginas `case-a.html`, `case-b.html` y `case-c.html` los muestran dentro de un marco comun de navegacion.

El Caso A utiliza Leaflet desde `unpkg.com`; el Caso B utiliza Google Fonts. Por ello, algunas funciones o tipografias requieren conexion a internet aunque el repositorio este correctamente publicado.
