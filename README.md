# Royal Barber Club — Sistema de Gestión Integral

Aplicación web para las sucursales Senkata y Villa Adela: portal de clientes con reservas y pago de adelanto por QR, y panel administrativo por roles.

- **Backend**: NestJS 11 · TypeORM · PostgreSQL 16 · JWT · Socket.IO · Swagger
- **Frontend**: React 19 · Vite · Tailwind CSS 4 · TanStack Query · Zustand · PWA sin conexión

Documentación: [análisis y arquitectura](docs/analisis-y-arquitectura.md) · [contratos de la API](docs/contratos-api.md) · [modelo entidad-relación](docs/modelo-entidad-relacion.md)

## Requisitos

- Node.js 22+
- Docker (para PostgreSQL y Mailpit)

## Puesta en marcha

```bash
docker compose up -d

cd backend
cp .env.example .env   # En PowerShell: Copy-Item .env.example .env
npm install
npm run migracion:ejecutar
npm run semilla
npm run start:dev

cd ../frontend
npm install
npm run dev
```

| Servicio | URL |
|---|---|
| Portal y panel | http://localhost:5173 |
| API | http://localhost:3000/api/v1 |
| Swagger | http://localhost:3000/api/docs |
| Correos de desarrollo (Mailpit) | http://localhost:8025 |

## Usuarios de demostración

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `Admin12345` |
| Encargado Senkata | `encargado.senkata` | `Barberia2026` |
| Encargado Villa Adela | `encargado.villaadela` | `Barberia2026` |
| Barbero | `jose.quispe` | `Barberia2026` |
| Cliente | `cliente.demo` | `Barberia2026` |

## Pruebas

```bash
cd backend
npm test
npm run test:e2e

cd ../frontend
npm test
```

Las pruebas e2e usan la base de datos local con las semillas cargadas.

## Scripts útiles del backend

| Script | Descripción |
|---|---|
| `npm run migracion:generar` | Genera una migración a partir de los cambios en las entidades |
| `npm run migracion:ejecutar` | Aplica las migraciones pendientes |
| `npm run migracion:revertir` | Revierte la última migración |
| `npm run semilla` | Carga sucursales, personal, servicios, combos y productos de ejemplo |
| `npm run lint` | Verificación de tipos |

## Variables de entorno (`.env`)

Los archivos `.env` están ignorados por Git (`.gitignore`) para evitar subir credenciales al repositorio. Solo las plantillas `.env.example` se suben a GitHub.

### ¿Qué `.env` necesita cada componente?

| Componente | ¿Requiere `.env`? | Detalle |
|---|---|---|
| **Backend** (`backend/`) | **Sí** (`backend/.env`) | Se crea copiando `backend/.env.example`. Carga configuración de servidor, PostgreSQL, JWT, SMTP, archivos y semillas. |
| **Frontend** (`frontend/`) | **No** | En desarrollo, `frontend/vite.config.ts` redirige `/api`, `/archivos` y `/socket.io` hacia `http://localhost:3000`, y la app usa rutas relativas (`/api/v1` y `/agenda`). |
| **Docker** (`docker-compose.yml`) | **No** | PostgreSQL (`barberia` / `barberia` / `royal_barber`) y Mailpit (`1025` / `8025`) ya están configurados en `docker-compose.yml` y coinciden con `backend/.env.example`. |
| **Documentación** (`docs/`) | **No** | Archivos Markdown estáticos; no utilizan variables de entorno. |

### Cómo crear `backend/.env`

En **Windows (PowerShell)**:

```powershell
cd backend
Copy-Item .env.example .env
```

En **Linux / macOS / Git Bash**:

```bash
cd backend
cp .env.example .env
```

Para **entornos compartidos o producción**, genera valores aleatorios distintos para `JWT_SECRETO_ACCESO` y `JWT_SECRETO_REFRESCO` con Node.js (ejecuta el comando dos veces):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Variables de `backend/.env`

| Grupo | Variable | Requerida | Valor de desarrollo / defecto | Descripción |
|---|---|---|---|---|
| **Servidor y CORS** | `PUERTO` | Opcional | `3000` | Puerto HTTP del backend (numérico) |
| | `ENTORNO` | **Sí** | `desarrollo` | `desarrollo`, `prueba` o `produccion` (en `produccion` activa cookies `secure` y `migrationsRun`) |
| | `URL_FRONTEND` | Opcional | `http://localhost:5173` | Orígenes CORS separados por coma y URL base para enlaces en correos |
| **Base de datos** | `BD_HOST` | **Sí** | `localhost` | Host de PostgreSQL |
| | `BD_PUERTO` | Opcional | `5432` | Puerto de PostgreSQL |
| | `BD_USUARIO` | **Sí** | `barberia` | Usuario de PostgreSQL (coincide con `docker-compose.yml`) |
| | `BD_CONTRASENA` | Recomendada | `barberia` | Contraseña de PostgreSQL (coincide con `docker-compose.yml`) |
| | `BD_NOMBRE` | **Sí** | `royal_barber` | Nombre de la base de datos |
| | `BD_REGISTRO` | Opcional | `false` | `true` muestra las consultas SQL de TypeORM en consola |
| **JWT y sesión** | `JWT_SECRETO_ACCESO` | **Sí** | — | Secreto para firmar tokens de acceso (15 min) |
| | `JWT_SECRETO_REFRESCO` | **Sí** | — | Secreto para tokens de refresco (cambiar en producción) |
| | `JWT_EXPIRACION_ACCESO` | Opcional | `15m` | Duración del token de acceso |
| | `JWT_DIAS_REFRESCO` | Opcional | `7` | Días de vigencia del token de refresco |
| | `REQUERIR_VERIFICACION_CORREO` | Opcional | `true` | Exige verificación de correo al iniciar sesión como `CLIENTE` |
| | `MAX_INTENTOS_LOGIN` | Opcional | `3` | Intentos fallidos antes del bloqueo temporal de cuenta |
| | `MINUTOS_BLOQUEO_LOGIN` | Opcional | `5` | Duración del bloqueo temporal tras superar los intentos |
| **Correo (SMTP)** | `SMTP_HOST` | Opcional | `localhost` | Servidor SMTP (`localhost` usa Mailpit de Docker) |
| | `SMTP_PUERTO` | Opcional | `1025` | Puerto SMTP (`1025` para Mailpit) |
| | `SMTP_SEGURO` | Opcional | `false` | `true` para conexión TLS (puerto `465`) |
| | `SMTP_USUARIO` | Opcional | *(vacío)* | Usuario SMTP (necesario en proveedores reales) |
| | `SMTP_CONTRASENA` | Opcional | *(vacío)* | Contraseña o clave de aplicación SMTP |
| | `SMTP_REMITENTE` | Opcional | `"Royal Barber Club <no-responder@royalbarber.bo>"` | Dirección del remitente |
| **Archivos** | `DIRECTORIO_ARCHIVOS` | Opcional | `uploads` | Carpeta relativa a `backend/` donde se guardan imágenes (servida en `/archivos`) |
| **Semillas** | `ADMIN_CORREO` | Opcional | `admin@royalbarber.bo` | Correo del usuario administrador inicial creado por `npm run semilla` |
| | `ADMIN_CONTRASENA` | Opcional | `Admin12345` | Contraseña del administrador inicial (cambiar en producción) |
| **WhatsApp** | `WHATSAPP_URL_API` | Opcional | *(vacío)* | Endpoint de WhatsApp Business API para confirmaciones y recordatorios |
| | `WHATSAPP_TOKEN` | Opcional | *(vacío)* | Token Bearer de WhatsApp Business API |

## Integraciones opcionales

- **WhatsApp Business**: definir `WHATSAPP_URL_API` y `WHATSAPP_TOKEN` en `backend/.env` para enviar confirmaciones y recordatorios.
- **SMTP real**: reemplazar `SMTP_HOST`, `SMTP_PUERTO`, `SMTP_SEGURO`, `SMTP_USUARIO` y `SMTP_CONTRASENA` en `backend/.env`.

## Contenedores (Docker y Kubernetes)

- **Todo el sistema con Docker**:
  ```bash
  docker compose up --build -d
  ```
  Levanta PostgreSQL, Mailpit, Backend (ejecutando migraciones y semillas automáticamente) y Frontend Nginx en `http://localhost:5173`.
- **Kubernetes**: los manifiestos y guía paso a paso están en [k8s/README.md](k8s/README.md).
