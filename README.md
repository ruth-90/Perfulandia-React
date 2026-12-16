# Perfulandia-React

Frontend de la tienda online **Perfulandia**, desarrollado con React y Vite. Se conecta mediante API REST al backend de microservicios Spring Boot: [Perfulandia-Backend](https://github.com/ruth-90/Perfulandia-Backend).

## Integrantes del equipo

- Ruth
- Darling
- Polette

## Tecnologías

React 19, Vite, React Router, Bootstrap 5 (diseño responsivo), Axios, Vitest y React Testing Library.

## Funcionalidades

### Tienda
- Inicio con carruseles y productos destacados, catálogo con búsqueda y filtro por categoría, y detalle de cada perfume.
- Catálogo y stock leídos desde el backend (`GET /api/v1/productos`).
- Carrito con control de cantidades según el stock real.
- Compra que crea el pedido en el backend (`POST /api/v1/pedidos`). El servidor calcula precios, despacho y total.
- Mis pedidos (`GET /api/v1/pedidos/mis-pedidos`).
- Formulario de contacto conectado al backend (`POST /api/v1/contactos`).
- Páginas informativas: Nosotros y Blog.

### Cuentas y sesión
- Registro (`POST /api/v1/usuarios/registro`) e inicio de sesión con JWT (`POST /api/v1/auth/login`).
- La sesión se guarda en `sessionStorage`, se mantiene al recargar la página y se cierra al cerrar la pestaña o al pulsar Cerrar sesión.
- Un interceptor de Axios agrega `Authorization: Bearer <token>` a las solicitudes privadas.
- **Manejo de tokens vencidos:**
  - El frontend lee la fecha de vencimiento (`exp`) del JWT; un token vencido no se envía y la sesión se cierra con el aviso "Tu sesión expiró".
  - Dos minutos antes del vencimiento, si el usuario estuvo activo, el token se renueva automáticamente con `POST /api/v1/auth/renovar`. Tras 15 minutos de inactividad no se renueva.
  - Si el backend responde 401, la sesión se cierra con el mismo aviso.

### Roles y restricciones de acceso
| Rol | Al iniciar sesión | Puede | No puede |
| --- | --- | --- | --- |
| Cliente | Catálogo | Comprar y ver sus pedidos | Entrar al panel de administración |
| Vendedor | Pedidos | Ver la lista y el detalle de productos (con su stock) y de pedidos | Ver cualquier otra sección: su menú solo muestra Productos y Pedidos |
| Administrador | Panel | Administrar productos y usuarios, confirmar inventario de pedidos | — |

- Las rutas protegidas usan el componente `RutaProtegida`: sin sesión envían al login y, con un rol sin permiso, muestran **"Acceso denegado"**.
- La interfaz oculta las acciones que el rol no puede usar (las secciones visibles por rol están en `src/services/permisos.js`). El backend vuelve a validar cada permiso (401/403).

### Panel administrativo
- Panel con indicadores del inventario.
- Productos: listado, búsqueda, creación, edición y eliminación con la API (`/api/v1/productos`).
- **Usuarios: mantenedor conectado a la API** (`GET/POST /api/v1/admin/usuarios`, `GET/PUT/DELETE /api/v1/admin/usuarios/{id}`). El administrador elige el tipo de usuario (Cliente, Vendedor o Administrador). La cuenta con la que inició sesión está protegida, también en el backend.
- Pedidos: confirmación de inventario (`PUT /api/v1/pedidos/{id}/confirmacion`).

## Validaciones (iguales en frontend y backend)

| Formulario | Reglas |
| --- | --- |
| Registro | Nombre ≤ 50, apellidos ≤ 100, RUT con dígito verificador, correo ≤ 100 solo `@duoc.cl`, `@profesor.duoc.cl` o `@gmail.com`, contraseña de 8 a 72 caracteres (≤ 72 bytes), mayor de 18 años |
| Mantenedor de usuarios | Mismas reglas del registro, más el tipo de usuario. Al editar, la contraseña vacía conserva la actual |
| Contacto | Nombre ≤ 100, comentario ≤ 500, correo opcional (≤ 100) solo de los dominios permitidos |

Las reglas compartidas están en `src/services/validacionesUsuario.js`. Cada campo usa etiquetas asociadas, `autocomplete` y mensajes de error junto al campo.

## Estructura

```text
src/
├── components/   # Componentes reutilizables (Navbar, tarjetas, formularios, RutaProtegida)
├── pages/        # Páginas de la tienda
│   └── admin/    # Vistas del panel administrativo
├── services/     # API (Axios), sesión JWT, renovación del token y validaciones
├── data/         # Configuración de regiones, comunas y datos de apoyo
├── styles/       # Hojas de estilo CSS
├── test/         # Configuración y utilidades de pruebas
├── App.jsx       # Rutas, sesión y carrito
└── main.jsx      # Punto de entrada
```

## Ejecución

**Recomendado (todo el sistema con Docker):** clona este repositorio y [Perfulandia-Backend](https://github.com/ruth-90/Perfulandia-Backend) en la misma carpeta y, desde la carpeta del backend, ejecuta:

```powershell
powershell -ExecutionPolicy Bypass -File .\evaluar.ps1
```

El script levanta los microservicios, el API Gateway y este frontend en http://localhost:5173.

**Solo el frontend (con el backend ya en ejecución):**

```bash
npm install
npm run dev
```

En desarrollo, el frontend usa `http://localhost:8080/api/v1` (API Gateway). Para otro origen, define `VITE_API_URL` antes de compilar.

## Cuentas de prueba

Se crean automáticamente en el backend al iniciar con `evaluar.ps1`.

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | adminprueba@perfulandia.cl | AdminDemo26 |
| Vendedor | vendedorprueba@perfulandia.cl | VentaDemo26 |
| Cliente | camila.rojas.demo@duoc.cl | ClienteDemo26 |
| Cliente | diego.soto.demo@duoc.cl | ClienteDemo26 |
| Cliente | valentina.vega.demo@duoc.cl | ClienteDemo26 |

## Pruebas automatizadas

Pruebas unitarias y de componentes con **Vitest** (integrado con Vite) y React Testing Library. Las llamadas a la API se simulan con `vi.mock`.

```bash
npm run test:run        # ejecutar todas las pruebas
npm run test:coverage   # ejecutar con informe de cobertura
```

Últimos resultados verificados: **33 archivos y 226 pruebas aprobadas**.

| Cobertura | Porcentaje |
| --- | --- |
| Sentencias | 88,57 % |
| Ramas | 81,45 % |
| Funciones | 89,14 % |
| Líneas | 89,98 % |

Las pruebas cubren, entre otros, la sesión y el vencimiento del JWT, la renovación automática del token, las restricciones por rol, el mantenedor de usuarios con la API y las validaciones de los formularios.
