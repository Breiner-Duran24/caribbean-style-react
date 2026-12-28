# Caribbean Style Barber Shop · versión React (ACA Desarrollo Web)

Sistema de reservas para la barbería. **Frontend:** React 18 + Vite + Tailwind CSS 4 + React Router.
**Backend:** Supabase (PostgreSQL, API REST, Auth, funciones SQL, Edge Function). **Pruebas:** Vitest + Testing Library.

## Cómo abrirlo en Visual Studio Code
1. Instala [Node.js](https://nodejs.org) (versión 20 o superior) y VS Code.
2. `Archivo > Abrir carpeta…` y elige `caribbean-style-react`. Acepta instalar las extensiones recomendadas.
3. Abre la terminal (`Ctrl + ñ`) y ejecuta:

```bash
npm install      # solo la primera vez
npm run dev      # abre http://localhost:5173
npm test         # 50 pruebas automatizadas
npm run build    # compila para publicar (carpeta dist)
```

El archivo `.env` ya trae la URL y la clave **pública** (publishable) del proyecto. Nunca pongas claves `sb_secret_` ni `service_role`.

## Estructura
```
src/pages/        una pantalla por archivo (Inicio, Servicios, Reservar, MiCita, Resenas, Login, admin/, barbero/)
src/components/   piezas reutilizables (Navbar, Tarjeta, Campo, Boton, ServicioCard, RutaAdmin, RutaBarbero...)
src/services/     llamadas a la API de Supabase (única capa que habla con el backend)
src/context/      sesión y rol del usuario
src/hooks/        useCargar (estado cargando / error) y useMisCitas (citas del barbero)
src/utils/        validaciones y formato
src/styles/       CSS (Tailwind + colores de la marca)
supabase/         scripts SQL (migraciones) y Edge Function crear-barbero
docs/             esquema del trabajo (PDF)
```

## Qué incluye
Inicio, servicios, reserva con validaciones, mi cita (con cancelación con motivo), reseñas, acceso del personal y listado de reservas del administrador (protegido por rol) y panel del barbero (agenda, servicios y estadísticas).

## Qué falta migrar desde el sitio original (HTML/JS)
Recuperación de contraseña, calendario semanal y mensual, horarios, administración de servicios, estadísticas y reportes PDF/Excel.

## Git
```bash
git init && git add . && git commit -m "Proyecto ACA"
```
Cada integrante debe hacer sus propios commits (el formato de la ACA lo exige).
