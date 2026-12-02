# feature-sede

Vistas del módulo **Sede**. Contiene el dashboard `/` y los grupos **Pendientes** y **Consultas**;
las pantallas de Chequera y Facturas viven en `@tesoreria/feature-chequeras` y
`@tesoreria/feature-pagos` y la app `sede` las monta por separado, junto con **Libro Mayor**
(`MAYOR_ROUTES` de `@tesoreria/feature-contable`, `/mayor`) y **Usuarios**
(`UsuariosComponent` de `@tesoreria/feature-administrador`, `/usuarios`).

- Rutas: `sedeRoutes` (`/`), montadas desde `apps/sede` con `loadChildren`.
- `/` (`SedeHomeComponent`): tarjetas a Chequera, Pendientes, Consultas, Facturas y Personas,
  cada una con `*uiPermisoAlguno` sobre las claves de su grupo.
- `/pendientes`: `pendientesRoutes` de `@tesoreria/feature-chequeras` (grado y
  preuniversitario), detrás de `permisoAlgunoGuard` con `chequeras.pendientes.grado` y
  `chequeras.pendientes.preuniversitario`.
- `/consultas` (`consultasRoutes`): chequeras emitidas, registro de pagos, alumnos deudores,
  morosidad mensual y global, chequeras de grado por carrera y por curso, bajas por carrera,
  deudores por período y auditoría de envíos. Cada ruta reutiliza el componente de
  `@tesoreria/feature-chequeras` y exige su permiso `chequeras.consultas.*`, salvo la
  auditoría, que usa `chequeras.auditoria.consultar` y entra en el `permisoAlgunoGuard` de la
  raíz de consultas.

## Running unit tests

Run `nx test feature-sede` to execute the unit tests.
