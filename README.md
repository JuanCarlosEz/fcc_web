# Mueblería web

Aplicación Next.js con PostgreSQL y Prisma 7.

## Inicio de sesión y roles

La autenticación usa Auth.js con credenciales guardadas como hash bcrypt en PostgreSQL. Los roles disponibles son `ADMINISTRADOR` y `VENDEDOR`.

Rutas disponibles: `/inicio`, `/clientes`, `/productos`, `/ventas`, `/inventario`, `/finanzas`, `/reportes` y `/usuarios`. Todas requieren iniciar sesión; `/usuarios` y `/usuarios/nuevo` son exclusivas de `ADMINISTRADOR`. La lista permite filtrar por nombre, rol y estado, y activar o desactivar usuarios. No permite desactivar la cuenta propia ni dejar el sistema sin administradores activos. Desde ella, el administrador puede abrir el formulario para crear vendedores. El rol `VENDEDOR` se asigna en el servidor y la contraseña se guarda con hash bcrypt.

El módulo `/clientes` permite registrar, consultar, editar y eliminar clientes con nombre o razón social, tipo y número de documento (DNI/RUC) y teléfono. El documento es único, y las rutas y acciones están disponibles para Administrador y Vendedor. La acción de eliminación muestra un mensaje si PostgreSQL rechaza el borrado por una relación existente. Al momento, los modelos de cotizaciones, pedidos y ventas aún no están definidos en el esquema.

El módulo `/productos` permite registrar, consultar, editar y eliminar productos para Administrador y Vendedor. El producto guarda código, nombre, categoría, descripción, características, dimensiones y precio; los colores se guardan como registros separados relacionados con el producto. La eliminación y el retiro de colores muestran un mensaje si PostgreSQL rechaza la operación por referencias. Los modelos de inventario, cotizaciones, pedidos y ventas aún no están definidos en el esquema.

Las demás rutas muestran una pantalla inicial; todavía no implementan operaciones de negocio.

Variables locales requeridas en `.env`:

```env
DATABASE_URL="postgresql://USUARIO:CONTRASEÑA@localhost:5432/feria_camas_db?schema=public"
AUTH_SECRET="secreto-largo-y-aleatorio"
ADMIN_EMAIL="admin@muebleria.local"
ADMIN_PASSWORD="contraseña-de-prueba"
```

Con PostgreSQL iniciado, instala dependencias y prepara la base:

```bash
npm install
npx prisma migrate dev --name add_auth_users
npx prisma generate
npm run db:seed
npm run dev
```

El usuario administrador se crea con `ADMIN_EMAIL` y `ADMIN_PASSWORD`. El seeder puede ejecutarse otra vez: actualiza esa cuenta y conserva el resto de usuarios.
