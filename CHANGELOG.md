# Changelog

## [0.80.0] - 2026-12-19

### Added

- feat(contable): pantalla **Asignación de cuentas** en la app contable (`/ingresos/asignacion-cuentas`, menú Ingresos), equivalente a Gestión → Ingresos → Asignación de Cuentas Contables del VB6 (#335). Selects de lectivo, facultad y tipo de chequera pedidos con geográfica 0 (todas las sedes, sin selector), grilla con todos los productos del lectivo para el tipo (`lectivototal`) y su cuenta, contadores y filtro de productos sin cuenta o a revisar. Asignar o cambiar la cuenta de un producto con el buscador de cuentas y confirmación con cuenta anterior y nueva; antes de escribir relee la asignación del producto y da de alta (`POST /lectivototalimputacion/`) o reemplaza la misma fila (`PUT /lectivototalimputacion/{id}`), y si cambió desde que se mostró no guarda y recarga. Las lecturas cortan a los 20 s si el core no responde y muestran el error con Reintentar, en vez de dejar el combo en «Cargando…»; las escrituras no tienen tope. Con una cuenta elegida sin guardar, cambiar de combo o de producto pide el descarte en la misma pantalla («Descartar y seguir» / «Seguir editando»). Estados de la grilla como badges de un mismo lenguaje que no se parten, «—» en la columna Cuenta cuando falta, filtros en dos columnas con el tipo de chequera a lo ancho, foco visible en los selects y la opción segura («Seguir editando») como primaria en el descarte. No borra asignaciones ni regenera asientos ([asignacion-cuentas.ts], [asignacion-cuentas.html], [asignacion-cuentas.service.ts], [lib.routes.ts], [app.routes.ts], [app.ts]).
- feat(shared-api): `alcanceGeografico`, `esUsuarioCentral` y `usuarioCentralGuard`: como Gestión, la pantalla es sólo para usuarios de Central (geográfica nula, 0 o 1). Un usuario con geográfica mayor a 1 no ve el menú y la ruta directa lo lleva a `sin-acceso`, aunque sea administrador; si hay un `GET /me` en curso decide con su respuesta (nuevo `AuthService.revalidacionPendiente`), una sesión sin el dato se revalida con `/me` y, si el perfil no responde, sigue sin dato o la sesión se cerró, no autoriza, y la siguiente navegación vuelve a consultar `/me` en vez de aceptar la geográfica guardada (`AuthService.perfilSinVerificar`). Cuando el perfil no se pudo verificar, `sin-acceso` (`NoAccesoComponent`, motivo `perfil` de `AccesoDenegadoService`) muestra «No pudimos verificar tu perfil» con Reintentar y sin Solicitar acceso; el motivo viaja en la URL de `sin-acceso` (`?motivo=perfil&volver=<ruta>`, sólo rutas internas) para sobrevivir a una recarga; el rechazo de un usuario de sede no cambia ([sede-usuario.ts], [module-access.guard.ts], [auth.service.ts]).

### Tests

- `asignacion-cuentas.spec.ts` cubre el cruce de productos y cuentas (orden, faltantes, cuenta nula con ID, casos a revisar), los selects alimentados por el core con geográfica 0, el error de una lista sin grilla parcial, el alta con POST, el reemplazo con PUT, el conflicto sin escritura, el error de guardado sin reintento, el descarte en pantalla al cambiar de combo (sin diálogo del navegador), el corte por tiempo de las lecturas de facultades y de la grilla con Reintentar y la ausencia de acciones para un usuario de sede. `sede-usuario.spec.ts` y `module-access.guard.spec.ts` cubren la regla de Central y la guard.

## [0.79.1] - 2026-12-17

### Added

- feat(contable): pantalla **Coeficiente inflación** en la app contable (`/asientos/inflacion/coeficientes`, menú Asientos), equivalente a `frmCoefInflacion` del VB6: ficha por mes y año, botones `<` y `>` que cruzan el año, coeficiente con cuatro decimales (acepta coma o punto) y Guardar. Un mes sin registro muestra `0,0000`. No guarda con mes o año fuera de rango ni con coeficiente que no sea mayor a 0 ([coeficiente-inflacion.ts], [coeficiente-inflacion.html], [coeficiente-inflacion.service.ts], [lib.routes.ts], [app.routes.ts], [app.ts]).

### Tests

- test(contable): `coeficiente-inflacion.spec.ts` cubre la navegación de meses, el parseo del coeficiente, la consulta inicial y sin registro, el guardado, las validaciones, el descarte de respuestas viejas y los errores de consulta y guardado.
## [0.79.0] - 2026-12-17

### Added

- **feat(chequeras)**: Gestión Facturación Electrónica muestra el panel global **Estado de envío de facturas** (total, pendientes, enviando, enviadas, errores transitorios/definitivos, reenvíos prioritarios, próximo intento, pendiente más antiguo, último enviado y tabla de últimos errores con código/mensaje) desde `GET /chequera/facturacionElectronica/envio/resumen`.
- **feat(chequeras)**: la tabla de recibos muestra estado de envío, intentos, próximo intento, fecha de envío y error; al seleccionar un recibo se muestra un detalle ampliado (estado, intentos, próximo intento, envío, actualización, CAE, CUIT, importe, fecha, código y mensaje de error).
- **feat(chequeras)**: el botón de envío usa `POST /chequera/facturacionElectronica/envio/{id}/reenviar`, cambia su texto a **Reenviar** cuando corresponde y se deshabilita si el recibo está `ENVIANDO`.

### Changed

- **refactor(chequeras)**: los modelos de recibo reemplazan `enviada`/`retries` por los campos detallados del nuevo slice de envío; el servicio agrega `resumenEnvios()`.
- **refactor(chequeras)**: se elimina la opción **Pendientes Preuniversitario** de las apps chequeras y sede (entrada de menú lateral en ambas apps, tarjeta en `PendientesHome`, tarjeta y permiso del dashboard de Sede, ruta `/pendientes/preuniversitario`, componente y método `PendientesService.preuniversitario`); `/pendientes` queda sólo con **Pendientes de Grado** y los enlaces viejos redirigen a `/pendientes`. Se retiraron también del core el endpoint `/persona/pendientes/preuniversitario`, su caso de uso y la clave `chequeras.pendientes.preuniversitario`.
- docs: `README.md` y `docs/architecture.md` documentan el estado de envío de facturación electrónica y actualizan la versión a **0.79.0**; `README.md`, `docs/architecture.md` y los README de `feature-chequeras` y `feature-sede` reflejan el retiro de Pendientes Preuniversitario.

### Tests

- `facturacion-electronica.spec.ts` cubre el resumen, el detalle, el texto/estado del reenvío y el bloqueo de reenvío mientras está `ENVIANDO`; `facturacion-electronica.service.spec.ts` verifica las rutas nuevas de reenvío y resumen.

### Requisitos

- El core debe exponer `GET /chequera/facturacionElectronica/envio/resumen` y `POST /chequera/facturacionElectronica/envio/{facturacionElectronicaId}/reenviar`; el detalle de recibos debe devolver `estadoEnvio`, `intentosEnvio`, `proximoIntentoEnvio`, `enviadoAt`, `errorEnvioCodigo`, `errorEnvioMensaje` y `actualizadoEnvio`.

## [0.78.0] - 2026-12-16

### Added

- feat(chequeras): **Facturación Automática** en la app chequeras (`/facturacion-electronica/automatica`, `chequeras.facturacionElectronica.consultar`), con tarjeta en la home de Facturación Electrónica y entrada **Facturación Automática** en el grupo del menú lateral. La pantalla muestra el resumen de la cola electrónica (pendientes, en proceso, emitidas, requieren revisión, error transitorio, rechazadas, total y último emitido), lista los trabajos paginados y filtrables por estado (pendiente, en proceso, emitida, error transitorio, rechazada y requiere revisión) con sus intentos, factura, próximo intento y último error, y ofrece **Actualizar**, **Procesar ahora** (`chequeras.facturacionElectronica.procesar`), **Reintentar** trabajos no emitidos ni en proceso (`chequeras.facturacionElectronica.reintentar`), **Reconciliar** trabajos en revisión (`chequeras.facturacionElectronica.reconciliar`) y **Encolar pendientes históricos (backfill)** con rango de fechas `ui-input-fecha` y límite validado (`chequeras.facturacionElectronica.backfill`); informa el resultado del lote (incluido el circuit breaker abierto de AFIP) y los errores del backend ([facturacion-electronica-automatica.ts], [facturacion-electronica-automatica.html], [facturacion-electronica.service.ts], [facturacion-electronica.models.ts], [facturacion-electronica.routes.ts], [facturacion-electronica-home.ts], [navigation.ts]).
- feat(shared-api): `@tesoreria/shared-api` exporta los helpers `esSedeBloqueada` y `resolverSedeSeleccionada` y `AuthService.whenPerfilListo()` para esperar a que termine el `GET /me/{userId}` en curso —con el usuario almacenado como respaldo si falla— antes de resolver la sede y cargar catálogos; un operador de sede no administrador con `geograficaId > 1` queda fijado a su sede asignada y nunca cae a la primera del catálogo ([sede-usuario.ts], [auth.service.ts], [index.ts]).

### Fixed

- fix(chequeras): **Eliminación**, **Estado sin persona**, **Chequeras emitidas**, **Registro de pagos**, **Deudores**, **Pendientes de grado y preuniversitarios**, **Generación masiva**, **Chequeras incompletas**, **Envío** y el servicio de catálogos de **Consultas** esperan el perfil hidratado con `whenPerfilListo()` y resuelven la sede con `esSedeBloqueada`/`resolverSedeSeleccionada`; los selectores de sede marcan la opción activa, rechazan cambios de sede a usuarios bloqueados y, si la sede asignada no está en el catálogo, muestran el aviso «La sede asignada no está disponible en el catálogo.» en lugar de consultar con otra sede ([eliminacion-chequera.ts], [sin-persona.ts], [chequeras-emitidas.ts], [registro-pagos.ts], [deudores.ts], [pendientes-grado.ts], [pendientes-preuniversitario.ts], [generacion.ts], [incompletas.ts], [envio.ts], [consultas-catalogos.service.ts]).

### Changed

- docs: `README.md` y `docs/architecture.md` documentan Facturación Automática y los helpers de sede/perfil, y actualizan la versión a **0.78.0**.

### Tests

- test(chequeras): `facturacion-electronica-automatica.spec.ts` cubre carga de resumen y trabajos, filtro por estado, procesar, reintentar, reconciliar, error de reconciliación y validación de backfill; `consultas-catalogos.service.spec.ts` verifica la espera del perfil y la resolución de sede; `pendientes-preuniversitario.spec.ts` cubre la hidratación tardía del perfil, la sede bloqueada y el selector habilitado para administradores; `dashboard.component.spec.ts` y `facturacion-electronica-home.spec.ts` suman la nueva ruta y tarjeta; `envio.spec.ts`, `generacion.spec.ts` e `incompletas.spec.ts` se adaptan a `whenPerfilListo`.
- test(shared-api): `sede-usuario.spec.ts` cubre `esSedeBloqueada` y `resolverSedeSeleccionada`, y `auth.service.revalidation.spec.ts` suma los casos de `whenPerfilListo` (perfil hidratado, fallo de `/me` y ausencia de sesión).

### Requisitos

- El core debe exponer bajo `GET/POST /chequera/facturacionElectronica/automatica`: `GET /estado`, `POST /trabajos`, `POST /procesar`, `POST /trabajo/{trabajoId}/reintentar`, `POST /trabajo/{trabajoId}/reconciliar` y `POST /backfill`, y `permisos.yaml` debe registrar `chequeras.facturacionElectronica.procesar`, `chequeras.facturacionElectronica.reintentar`, `chequeras.facturacionElectronica.reconciliar` y `chequeras.facturacionElectronica.backfill`.

## [0.77.1] - 2026-12-16

### Fixed

- fix(chequeras): las fechas de recibos, pagos y vencimientos en **Gestión Facturación Electrónica** se formatean con el helper `fecha` de `@tesoreria/shared-api` directamente desde el texto ISO, sin pasar por `Date`, para mostrar el día calendario UTC sin corrimiento horario (antes `umFecha` podía mostrarlas como el día anterior en zonas UTC−) ([facturacion-electronica.ts], [facturacion-electronica.html], [formato-consulta.ts]).

### Tests

- test(chequeras): `facturacion-electronica.spec.ts` suma un caso que verifica el formateo de días calendario UTC (`2026-12-15T00:00:00Z`, `2002-12-20T00:00:00Z`, `2026-12-15T00:00:00+0000` y `null`).

## [0.77.0] - 2026-12-16

### Added

- feat(chequeras): **Facturación Electrónica** en la app chequeras (`/facturacion-electronica`, `facturacionElectronicaRoutes`), con grupo en el menú lateral y tarjetas en la home filtrados por permiso. **Gestión Facturación Electrónica** (`/facturacion-electronica/gestion`, `chequeras.facturacionElectronica.consultar`) busca a la persona por documento exacto o por apellido y nombre con los buscadores compartidos, o una chequera por número (`facultad/tipo/serie`) o por `id MercadoPago`, y lista las chequeras de la persona en el lectivo elegido con sede, tipo de chequera, tipo de arancel, número y marca de baja. Al seleccionar una chequera consulta su detalle —delegación, recibos emitidos y pagos realizados—, permite guardar y eliminar los datos fiscales (CUIT, razón social, domicilio, e-mail validado y condición IVA) con `chequeras.facturacionElectronica.delegar`/`eliminar`, reenviar el recibo seleccionado con `chequeras.facturacionElectronica.enviar` y descargar su PDF desde el sender. **Detalle Recibos Emitidos** (`/facturacion-electronica/recibos-emitidos`, `chequeras.facturacionElectronica.recibosEmitidos`) descarga la planilla de recibos emitidos (libro IVA) para un rango de fechas indicado con `ui-input-fecha` ([facturacion-electronica.ts], [facturacion-electronica.html], [detalle-recibos-emitidos.ts], [detalle-recibos-emitidos.html], [facturacion-electronica.service.ts], [facturacion-electronica.models.ts], [facturacion-electronica.routes.ts], [navigation.ts], [app.routes.ts]).
- docs: `README.md` y `docs/architecture.md` documentan Facturación Electrónica, suman sus rutas y componentes a los diagramas de la app/librería Chequeras y actualizan la versión a **0.77.0**.

### Tests

- test(chequeras): `facturacion-electronica.service.spec.ts` cubre catálogos y domicilio, detalle/delegación/envío, PDF del recibo desde el sender, planilla por POST, búsquedas sin resultado y validación de e-mail; `facturacion-electronica.spec.ts` cubre catálogos con `<select>`, carga de persona con domicilio y chequeras con bajas, selección de chequera, búsqueda por número y MercadoPago, delegación con validación de condición IVA y e-mail y confirmación, eliminación, reenvío y descarga de PDF; `facturacion-electronica-home.spec.ts` verifica las dos tarjetas y su filtrado por permiso; `detalle-recibos-emitidos.spec.ts` cubre fechas por defecto, copia Desde→Hasta, descarga y error; `dashboard.component.spec.ts` suma las rutas, hijos y permisos en navegación.

### Requisitos

- El core debe exponer `GET /chequera/facturacionElectronica/{facultadId}/{tipoChequeraId}/{chequeraSerieId}`, `PUT` y `DELETE .../delegacion`, `POST .../recibo/{facturacionElectronicaId}/enviar` y `POST .../recibos-emitidos`, además de los endpoints de lectivo reverse, documento, domicilio unique, persona, chequeraSerie, baja, chequeraPago y `/tool/mailvalidate`; el sender debe exponer `GET /recibo/pdf/{facturacionElectronicaId}`. `permisos.yaml` debe registrar `chequeras.facturacionElectronica.consultar`, `chequeras.facturacionElectronica.recibosEmitidos`, `chequeras.facturacionElectronica.delegar`, `chequeras.facturacionElectronica.eliminar` y `chequeras.facturacionElectronica.enviar`.

## [0.76.1] - 2026-12-14

### Changed

- chore(deps): actualización del toolchain y dependencias: Angular `22.3.3`, `@angular/build`/`@angular/cli`/`@angular-devkit/*` `22.3.1`, Nx y `@nx/*` `24.1.1`, `@analogjs/vite-plugin-angular`/`@analogjs/vitest-angular` `3.1.0`, Vitest `5.1.2`, ESLint `10.17.0`/`@eslint/js` `10.0.1`, `angular-eslint` `22.8.0`, `typescript-eslint` y `@typescript-eslint/utils` `8.75.0`, Playwright `1.66.0`, jsdom `30.1.3`, `@types/node` `24.19.5`, `concurrently` `10.1.0`, Tailwind CSS y `@tailwindcss/postcss` `4.3.5`, PostCSS `8.5.35`, Prettier `3.10.2`, SWC `1.16.30`/`1.12.1` y `tslib` `^2.9.1`; se retiran `@oxc-project/runtime`, `@vitest/coverage-v8` y `@vitest/ui`. Sin cambios en el código de la aplicación.
- refactor(build): configuración de Nx 24 inferida por plugins (`@nx/eslint/plugin` y `@nx/vitest`) en `nx.json`; se eliminan los ejecutores explícitos de lint/test en los `project.json`, se actualizan los inputs de lint, los outputs de cobertura de test, `readyWhen.signal` en `serve`/`serve-static`, `serve-static` depende de `build` y `affected.legacy: true`. Los `vite.config.mts` usan `resolve.tsconfigPaths: true` en lugar de `nxViteTsPaths` y dejan de copiar assets Markdown (`nxCopyAssetsPlugin`).
- fix(deploy): `docker/app.Dockerfile` usa un cache mount propio de npm con `sharing=locked` para evitar carreras entre builds paralelos de Compose y valida tras `npm ci` que los binarios nativos `rolldown` y `oxc-parser` se puedan cargar.
- docs: `README.md` registra la versión **0.76.1** y actualiza las insignias y la tabla de tecnologías (Angular 22.3.3, Nx 24.1.1, Tailwind CSS 4.3.5, Vitest 5.1.2); `AGENTS.md` refleja las versiones del workspace.

## [0.76.0] - 2026-12-12

### Added

- feat(chequeras): **Habilitación de deudor** en las apps Sede y Chequeras (`/chequera/habilitacion`, permiso `chequeras.habilitarDeudor`). Se busca la persona con el buscador compartido, se listan sus chequeras —con filtro opcional por ciclo lectivo, tolerante a que falle el catálogo— y al elegir una se consultan la deuda actual y el estado manual de la persona en esa facultad. El formulario replica «Habilitado a Rendir» y «Fecha Tope»: checkbox de habilitación, fecha tope y observaciones (ambas obligatorias), confirmación antes de guardar y mensajes de éxito o de error (403 «sin permisos», 404 «no se encontró la chequera», 502 «la facultad no respondió» o el mensaje del core). Al cargar, una chequera sin deuda arranca marcada como habilitada (paridad con el legacy) y después de guardar se respeta el valor devuelto; el estado se guarda por persona y facultad con histórico. Usa `GET`/`PUT /chequera/estado/{facultadId}/{tipoChequeraId}/{chequeraSerieId}/habilitacionDeudor` ([habilitacion-deudor.ts], [habilitacion-deudor.html], [chequera-sede.service.ts], [chequera-sede.models.ts]); se llega desde las tarjetas de las homes de Chequera y desde el sidebar de ambas apps.
- feat(guarani): **Matriculados** (`/matriculados`, permiso `guarani.matriculados.consultar`) lista los alumnos matriculados por facultad, sede, ciclo lectivo, tipo de propuesta y carrera, con opción de incluir pasivos. El resultado resume el total (con y sin materias) y muestra documento, apellido y nombre, carrera, tipo, plan, sede, fecha de inscripción, estado (Matriculado, Matriculado sin materias, Aspirante, Pasivo, Rechazado), arancel sugerido y cantidad de materias expandible al detalle de cada materia (comisión, período, fecha de inscripción, año de la carrera y estado). El arancel sugerido por semestre (Completo/Parcial/S/D) se calcula en lote con el core para los alumnos con documento. Consume `POST /guarani/matriculados/search`, `GET /guarani/matriculados/lectivos`, los catálogos de facultad, sede y tipo de propuesta y `POST /arancel/calculo/lote` ([matriculados.component.ts], [matriculados.service.ts], [matriculados.models.ts]).
- feat(guarani): las rutas y el menú de Guaraní se protegen con `permisoGuard`: `guarani.pendientes.consultar`, `guarani.ubicaciones.administrar`, `guarani.beneficios.consultar`, `guarani.matriculados.consultar` y `guarani.datos_personales.consultar`. Ubicaciones y beneficios conservan además el guard de sede principal; Matriculados queda disponible para operadores de sede: sin `guarani.alcance.global` el usuario sólo ve su facultad (claim `guaraniResponsableAcademica` del JWT) y las sedes Guaraní asociadas a su `geograficaId` ([lib.routes.ts], [apps/guarani/src/app/app.ts]).

### Changed

- fix(shared-api): `authInterceptor` agrega `Authorization: Bearer` sólo a las solicitudes dirigidas a la API (origen de `API_URL`, o rutas que empiezan con `/api/` o `api/`) y deja de enviar el header `X-User-Id`; la identidad de la sesión viaja únicamente en el token ([auth.interceptor.ts]).
- feat(shared-api): `LoginResponse` documenta los claims `facultadId` y `guaraniResponsableAcademica` que aporta el JWT para el alcance de las pantallas de Guaraní ([auth.models.ts]).
- docs: `README.md` registra la versión **0.76.0**, suma Matriculados a la app y a la lib Guaraní y la Habilitación de deudor a `feature-chequeras`; `docs/architecture.md` suma ambos componentes a los diagramas de módulos, documenta el alcance de Matriculados y actualiza el interceptor de autenticación (Bearer sólo para la API, sin `X-User-Id`).

### Tests

- test(chequeras): `habilitacion-deudor.spec.ts` cubre ocho casos (carga de chequeras al elegir la persona, deuda y estado al seleccionar, arranque marcado sin deuda, guardado con confirmación, rechazo sin observaciones, rechazo sin fecha tope, filtro por ciclo lectivo y no re-marcar tras una baja con deuda cero), y `chequera-sede.service.spec.ts` verifica el `GET` y el `PUT` del estado de habilitación con el body esperado. `apps/guarani/src/app/app.spec.ts` suma `/matriculados` al menú de la sede principal y al de sedes con alcance.
- test(guarani): `matriculados.service.spec.ts` cubre la búsqueda por body, el catálogo de ciclos lectivos y las carreras de la facultad; `matriculados.component.spec.ts` cubre carga de catálogos con el primer ciclo lectivo, búsqueda con el filtro compuesto, validación sin tipo ni carrera, limpieza al cambiar un filtro y las etiquetas de estado, arancel y año de la materia.

### Requisitos

- El core debe exponer `GET`/`PUT /chequera/estado/{facultadId}/{tipoChequeraId}/{chequeraSerieId}/habilitacionDeudor` (respuesta con `existe`, `tesoreriaEstadoId`, `deudaActual`, `manual`, `fechaTope` y `observaciones`; la escritura persiste `tesestado` y su histórico en la base de la facultad) y registrar `chequeras.habilitarDeudor` en `permisos.yaml`.
- La fachada de Guaraní debe exponer `GET /responsableAcademica/`, `GET /ubicacion/tipo/3`, `GET /propuestaTipo/`, `GET /matriculados/lectivos`, `GET /propuestaResponsableAcademica/responsableAcademica/{id}` y `POST /matriculados/search`; el core, `GET /guaraniUbicacion` y `POST /arancel/calculo/lote`. `permisos.yaml` debe registrar `guarani.pendientes.consultar`, `guarani.ubicaciones.administrar`, `guarani.beneficios.consultar`, `guarani.matriculados.consultar`, `guarani.datos_personales.consultar` y `guarani.alcance.global`, y el JWT debe incluir `facultadId` y `guaraniResponsableAcademica`.

## [0.75.0] - 2026-12-11

### Added

- Cobranzas / Importar: canal "Santander Efectivo" (archivo `.xlsx`).
- feat(chequeras): **Aplicar P.A.** en la **Emisión individual** consulta primero `POST /emision/chequera/borradores/{borradorId}/politica/preview/{productoId}/{alternativaId}/{cuotaId}`. Si la cuota no tiene referencia en su tipo de chequera —no hay cuota actual en la misma serie ni diseño `lectivo_cuota` en el lectivo corriente— abre un modal para elegir el **tipo de chequera de referencia** de la misma facultad y sede, con el importe de cada tipo y los que no tienen diseño deshabilitados. El modal muestra la clave y el período de la cuota, el 3.er importe y vencimiento actuales y el nuevo 3.er vencimiento, y advierte cuando la cuota está marcada como manual, porque Aplicar P.A. sanea los importes y reemplaza el ajuste. Al confirmar pide `POST .../politica/{productoId}/{alternativaId}/{cuotaId}/referencia/{tipoChequeraReferenciaId}`. Si la cuota no requiere elegir referencia, el flujo anterior (confirmación de la cuota manual o aplicación directa) no cambia ([emision-individual.ts], [emision-individual.html], [politica-referencia-modal.ts], [emision.service.ts], [emision.models.ts]).

### Tests

- test(chequeras): `politica-referencia-modal.spec.ts` cubre seis casos (cerrado, detalle y tipos, preselección del primer tipo disponible, cambio a otro disponible, tipo sin diseño deshabilitado y cancelación), y `emision-individual.spec.ts` suma cuatro casos (abre la referencia sin llamar a la P.A., aplica con el tipo elegido, avisa y no aplica sin `puedeElegirReferencia`, y no aplica al cancelar).

### Requisitos

- El core debe exponer `POST /emision/chequera/borradores/{borradorId}/politica/preview/{productoId}/{alternativaId}/{cuotaId}` (respuesta con `requiereSeleccionReferencia`, `puedeElegirReferencia`, `motivo`, `referenciaActual` y `tiposReferencia`) y `POST .../politica/{productoId}/{alternativaId}/{cuotaId}/referencia/{tipoChequeraReferenciaId}`. La decisión de mostrar el selector llega en `puedeElegirReferencia` según el permiso que define el core.

## [0.74.0] - 2026-12-11

### Added

- feat(chequeras): la **Emisión individual** permite editar las cuotas bloqueadas por origen manual a quien el core habilita en el contexto con `permisos.puedeEditarImportes`: junto a **Aplicar P.A.** aparece **Editar** (un mismo renglón puede ofrecer ambas acciones) y, al guardar, un modal de confirmación muestra la clave de la cuota, el período, los tres importes y los tres vencimientos, aclarando que la cuota seguirá marcada como manual; sólo al confirmar se envía `PUT /emision/chequera/borradores/{borradorId}`. Una cuota pagada, de baja o compensada sigue sin edición ([emision-individual.ts], [emision-individual.html], [confirmar-edicion-modal.ts], [emision.models.ts]).
- feat(chequeras): la **Baja de chequeras** busca la persona por documento (campo «Documento» junto a «Apellido y nombre») y completa el documento al elegir la persona por nombre (`ChequeraConsultaService.personaPorDocumento()`).

### Fixed

- fix(chequeras): la baja envía `egresado: 0` en `POST /processBaja/make`, que respondía 500 por `egresado` nulo.

### Tests

- test(chequeras): `emision-individual.spec.ts` suma cuatro casos (la cuota manual con permiso muestra Editar y Aplicar P.A., se puede seleccionar, pide confirmación antes de guardar —sin llamar al core hasta confirmar— y la cuota editable guarda sin confirmación), y el contexto de prueba incorpora `puedeEditarImportes`.

### Requisitos

- El core debe enviar `permisos.puedeEditarImportes` en el contexto de emisión; la clave de permiso asociada es `chequeras.emision.editarImportes`. La cuota bloqueada por origen manual llega con `editable: false` y `politicaAplicable: true`, y la edición se persiste con `PUT` del borrador.

## [0.73.0] - 2026-12-10

### Added

- feat(chequeras): **Consultas › Consolidado de emisión** (`/consultas/consolidado-emision`) descarga en Excel o PDF el consolidado de chequeras emitidas y cobradas por facultad, lectivo, tipo de chequera y sede para un año y mes, considerando cobradas las cuotas pagadas dentro del plazo indicado en días. Pide `GET /api/tesoreria/report/chequeras/consolidado/{anho}/{mes}/{plazo}/xlsx` o `.../pdf` y guarda el archivo con el nombre del `Content-Disposition` o `consolidado-emision-{anho}-{mes}.{formato}`; mientras genera deshabilita ambos botones y valida año (1900–2200), mes y plazo antes de pedir. Exige `chequeras.consultas.consolidado` y se llega desde la tarjeta de la home de Consultas ([consolidado-emision.ts], [consultas.service.ts]).
- feat(emision): la **tabla de cuotas** del wizard individual muestra y suma sólo las cuotas de la alternativa de pago elegida, con una leyenda que aclara qué alternativa se emite; antes se listaban las de todas las alternativas y el total podía mostrar el de otra (por ejemplo, preuniversitario con Arancel $0 y Visa $150.000). El paso de confirmación muestra la alternativa y el total, y **Emitir chequera** queda deshabilitado hasta marcar «Revisé la alternativa de pago y el total que se va a emitir»; el pedido envía `alternativaConfirmada: true` y la confirmación se vuelve a pedir al cambiar de alternativa o de paso. El resultado informa la alternativa emitida ([emision-individual.ts], [emision-individual.html], [emision.models.ts]).
- feat(auditoria): la **Auditoría de envíos** marca la beca de cada copia impresa con el porcentaje (`Beca 50 %`), y el detalle suma la resolución y la fecha o «Sin beca aplicada» ([auditoria.models.ts], [auditoria.html]).

### Fixed

- fix(emision): la beca del borrador se reinicia en cero al cambiar de persona o de lectivo, al crear una chequera nueva y al reiniciar el wizard, para no arrastrar la beca de una serie a otra; **Limpiar beca** sigue guardando el cambio ([emision-individual.ts]).

### Tests

- test(chequeras): spec nueva de `ConsultasService` para el consolidado (XLSX y PDF desde `report`, con año, mes, plazo y `responseType: 'blob'`); `emision-individual.spec.ts` suma cinco casos (cuotas y total acotados a la alternativa, confirmación obligatoria antes de emitir, y beca reiniciada al cambiar persona, lectivo, reiniciar y crear chequera nueva); `auditoria.spec.ts` cubre el rótulo de beca en la fila y en el detalle.

### Requisitos

- report-service con `GET /api/tesoreria/report/chequeras/consolidado/{anho}/{mes}/{plazo}/{xlsx|pdf}` y la clave `chequeras.consultas.consolidado` en `permisos.yaml`; el core envía `becaPorcentaje`, `becaResolucion` y `becaFecha` en las impresiones de la auditoría y acepta `alternativaConfirmada` en la emisión del borrador.

## [0.72.0] - 2026-12-07

### Added

- feat(contable): **Consultas › Movimientos** (`/consultas/movimientos`) lista las líneas contables de un rango de fechas sin agrupar, con comprobante, proveedor, CUIT y los totales del core (`POST /movimientoConsulta/movimientos`). Filtro con selector de **Ejercicio** (`GET /ejercicio/`) y fechas, rango validado antes de pedir (desde posterior a hasta, más de 400 días) y paginación de líneas en el cliente (100, 250 o 500) ([movimientos.ts], [filtro-rango.ts]).
- feat(contable): **Consultas › Diferencia** (`/consultas/diferencia`) muestra los asientos del rango cuyo debe no es igual al haber, con totales y la diferencia que informa el core (`POST /movimientoConsulta/noCuadrados`); cada asiento despliega sus líneas. Sin asientos descuadrados lo dice ([diferencia.ts]).
- feat(contable): **Consultas › Asiento** (`/consultas/asiento/{yyyy-MM-dd}/{orden}`) muestra un asiento con sus líneas, cuentas, proveedores y totales, y lo marca si está descuadrado (`GET /movimientoConsulta/asiento/{fecha}/{orden}`). Se abre desde el encabezado de cada asiento del **Libro Diario**, desde el número de asiento en **Movimientos** y en **Diferencia**, o se busca por fecha y número; el 404 del core se muestra con su mensaje ([asiento.ts], [libro-diario.html]).
- feat(contable): **Plan de cuentas** suma **Recalcular grados** (`POST /cuenta/recalcularGrados`), con confirmación previa porque reescribe el plan, y muestra cuántas cuentas cambiaron de grado y cuántos nombres se limpiaron. Solo lo ve quien tiene `contable.recalcular_grados` (`*uiPermiso`) ([plan-cuentas.ts], [plan-cuentas.service.ts]).

### Tests

- test(contable): specs de `MovimientoConsultaService`, `rango-consulta`, Diferencia, Movimientos y Asiento (contrato del selector de ejercicio, pedidos, paginación, enlaces al asiento y rechazos 404/409 del core); Plan de cuentas cubre el permiso, la confirmación, el resultado y el 409; Sumas y saldos cubre los 409 `FUERA_DE_EJERCICIO` y `DESDE_POSTERIOR` del Excel leídos del blob; Libro Diario cubre el enlace al asiento.

### Requisitos

- Core con `/movimientoConsulta/noCuadrados`, `/movimientos` y `/asiento` (core#571, core#573, core#567) y `POST /cuenta/recalcularGrados` con la clave `contable.recalcular_grados` en `permisos.yaml` (core#572). Las consultas nuevas no llevan permiso.
## [0.71.0] - 2026-12-07

### Added

- **feat(gastos)**: botón **Descargar Excel** en la pantalla Gastos, junto a "Nuevo Gasto". Pide `GET /api/tesoreria/report/compras/gastos/excel` (blob, lo arma report-service) y baja `gastos.<fecha>.xlsx` con todos los gastos, sin importar la página ni la búsqueda. Mientras genera, el botón se deshabilita y muestra "Generando Excel..."; si falla avisa "Error al generar el Excel de gastos." (el 403 lo muestra la franja del shell). Visible con el permiso `compras.gastos.crear` (el mismo que "Nuevo Gasto"); no se crea un permiso aparte.

### Tests

- test(gastos): `gastos.spec.ts` suma 3 casos (descarga, un solo pedido a la vez, error y 403); la spec queda en 21 en verde.

### Requisitos

- report-service con `GET /api/tesoreria/report/compras/gastos/excel`. Sin permisos nuevos (usa `compras.gastos.crear`).

## [0.70.0] - 2026-12-06

### Added

- feat(contable): favoritos de grupos de cuentas en **Mayor**. En el modo «Cuentas elegidas» se puede guardar el grupo armado con un nombre, volver a cargarlo tocando su chip y borrarlo con la ×. Los favoritos son de cada usuario y se guardan en el core (`GET/POST /balance/mayor/favorito`, `DELETE /balance/mayor/favorito/{id}`).
- feat(contable): `MayorService` suma `favoritos()`, `guardarFavorito()` y `eliminarFavorito()`.

### Tests

- test(contable): `mayor.spec.ts` cubre la carga de favoritos (con la pantalla operativa si falla), el guardado con nombre, la validación sin cuentas o sin nombre, el aviso de nombre duplicado, el uso y la eliminación de un favorito y su visibilidad sólo en «Cuentas elegidas».

### Requisitos

- Core con `GET/POST /balance/mayor/favorito` y `DELETE /balance/mayor/favorito/{id}`, y el script V449 aplicado. Sin permisos nuevos.

## [0.69.1] - 2026-12-06

### Changed

- chore(ci): `ci.yml`, `deploy-pipeline.yml` y `generate-docs.yml` pasan a `actions/checkout@v7` y `actions/setup-node@v7`, y el pipeline de documentación a `actions/upload-pages-artifact@v5` y `actions/deploy-pages@v5`. Sin cambios de código, dependencias ni contratos de la aplicación.

### Requisitos

- Sin cambios de endpoints, permisos ni versiones de dependencias del proyecto; sólo se actualizan las actions de GitHub Actions.

## [0.69.0] - 2026-12-06

### Added

- feat(chequeras): **Generar archivos** (Cobranzas) muestra las **inconsistencias de la generación** como tabla operativa con facultad, tipo, chequera, lugar, lectivo, persona, documento, producto, cuota, vencimiento e importe, más la **causa** (`Código de barras`, `Datos de la cuota` o `Exclusión`), la **severidad** (`BLOQUEANTE`/`ADVERTENCIA`), el contador de bloqueantes y un **filtro** por persona, documento, facultad, chequera, producto o detalle. Las inconsistencias se toman de la vista previa y también del cuerpo del **422** que bloquea la generación ([generacion.models.ts], [generar-proceso.ts], [generar-proceso.html]).
- feat(chequeras): desde esa tabla se puede **recalcular el código de barras** de una cuota (`POST /chequeraCuota/{chequeraCuotaId}/recalcular-barras`), **recalcular en lote** las cuotas distintas con causa `CODIGO_BARRAS` (`POST /chequeraCuota/recalcular-barras/lote`, con confirmación y resumen de procesadas, recalculadas y omitidas), **editar la cuota** con sus tres vencimientos y tres importes (`GET` y `PUT /chequeraCuota/{chequeraCuotaId}`, el backend recalcula el código de barras al guardar) y **ver la chequera** con la persona y el número precargados ([generacion.service.ts], [generar-proceso.ts], [generar-proceso.html]).
- feat(chequeras): la consulta de chequeras (`/chequeras` del portal externo y de sede) acepta `facultadId`, `tipoChequeraId`, `chequeraSerieId`, `dni` y `documentoId` por query params. Con la terna de la chequera busca por **número**, resolviendo persona y lectivo desde la propia chequera; sin esa terna precarga la búsqueda **por documento** y la ejecuta cuando terminan de cargar los catálogos ([chequeras-busqueda.store.ts], [chequeras.component.ts]).
- feat(chequeras): la **Emisión individual** ofrece **Aplicar P.A.** sobre cuotas **manuales** o bloqueadas por origen y pide confirmación en un modal propio (`app-aplicar-politica-modal`) que muestra clave, período, 3er importe y 3er vencimiento actuales y el nuevo 3er vencimiento a 10 días; las cuotas pagadas, de baja o compensadas siguen sin acción ([emision-individual.ts], [emision-individual.html], [aplicar-politica-modal.ts], [emision.models.ts]).

### Changed

- feat(chequeras): `BorradorCuota` suma `politicaAplicable` (false sólo para cuotas pagadas, de baja o compensadas) y `politicaRequiereConfirmacion` (true para cuotas manuales), que la emisión individual usa para habilitar **Aplicar P.A.** y decidir si pide confirmación ([emision.models.ts], [emision-individual.ts]).
- fix(chequeras): el mensaje de cuota «No modificable» de la emisión individual ya no incluye a las cuotas manuales, porque esas ahora admiten **Aplicar P.A.** ([emision-individual.html]).

### Tests

- test(chequeras): `generar-proceso.spec.ts` cubre el 422 con inconsistencias estructuradas (dueño, chequera y acciones), el filtro por persona, la causa y la disponibilidad del recálculo, el recálculo unitario y el recálculo en lote de las cuotas distintas.
- test(chequeras): `emision-individual.spec.ts` cubre Aplicar P.A. en cuota manual y su ausencia en cuota pagada, el modal de confirmación, la cancelación y el detalle de importe y vencimientos; `aplicar-politica-modal.spec.ts` cubre el modal cerrado, el detalle y sus eventos de confirmar y cancelar.
- test(externo-consulta): `chequeras-busqueda.store.spec.ts` verifica que `prefiltrarPorNumero` arma el número y resuelve persona y lectivo de la chequera.

### Requisitos

- Core con `GET /cobranza/generacion/inconsistencias/{desde}/{hasta}`, `GET` y `PUT /chequeraCuota/{chequeraCuotaId}`, `POST /chequeraCuota/{chequeraCuotaId}/recalcular-barras` y `POST /chequeraCuota/recalcular-barras/lote`, y el cuerpo `422` con `inconsistencias` tipadas. Sin permisos nuevos.

## [0.68.1] - 2026-12-03

### Fixed

- fix(chequeras): la **emisión individual** vuelve a tipar la persona al retomar un borrador: `abrirBorrador` completa `cuit: ''` en `PersonaBusqueda`, campo que el contexto de emisión no trae y esta pantalla no muestra, y que la proyección con CUIT de 0.68.0 volvió obligatorio ([emision-individual.ts]).
- fix(ui-layout): el aviso de **sin acceso** lee `detalle.clave` dentro del bloque ya protegido por `@if (detalle?.clave)`, sin el encadenamiento opcional redundante ([no-acceso.ts]).

### Requisitos

- Sin cambios de endpoints ni de permisos: se corrigen tipos y template con los contratos de 0.68.0.

## [0.68.0] - 2026-12-03

### Added

- feat(contratados): **Facturación** identifica a la persona por **documento** y **CUIT** en lugar del legajo, suma la búsqueda exacta por documento (`<ui-persona-exacta>`) junto al buscador por apellido y nombre, y lista los contratos apilados con selección por radio, estado derivado de las fechas (**Vigente**, **Finalizado** o **Próximo**), cargo, facultad, sede y meses ([facturas.ts], [facturas.html]).
- feat(ui-layout): `PersonaBusqueda` proyecta **`cuit`** además de `uniqueId`, `personaId`, `documentoId`, `apellido` y `nombre`; el buscador de persona y `ui-persona-exacta` lo entregan a las pantallas que muestran la ficha de la persona ([persona-busqueda.ts]).

### Changed

- feat(contratados): los catálogos de **cursos** y **tipos de cargo** pasan a consultarse contra tesorería-core (`GET /contratado/catalogo/curso/{facultadId}/{geograficaId}`, `POST /contratado/catalogo/curso/{facultadId}/{geograficaId}/buscar` y `GET /contratado/catalogo/cargotipo`) en lugar de haberes-core; la app contratados ya no provee `HABERES_API_URL` y `CursoService` no depende de un servicio ajeno ([curso.service.ts], [api.tokens.ts], [app.config.ts]).
- fix(contratados): si falla la carga de los catálogos de cursos o cargos, **Contratos** muestra un aviso propio y deshabilita **Agregar curso**, sin bloquear el resto de la pantalla ni perder el formulario ([contratos.ts], [contratos.html]).
- fix(contratados): la ficha de persona del alta de contratos muestra **Documento** y **CUIT** (con «Sin datos» cuando falta) en lugar de rotular el número como legajo ([contratos.html]).
- fix(shared-api): `errorInterceptor` sólo cierra la sesión o reporta acceso denegado cuando la respuesta 401/403 proviene de una API de Tesorería; un error de un servicio ajeno (por ejemplo haberes) queda para la pantalla que hizo la llamada ([error.interceptor.ts]).

### Tests

- test(contratados): `facturas.spec.ts` verifica la búsqueda exacta por documento, la ficha con documento y CUIT sin legajo, y la lista apilada de contratos con estado, facultad y sede; `contratos.spec.ts` cubre los catálogos desde tesorería-core y el aviso que deshabilita **Agregar curso**; `curso.service.spec.ts` fija los endpoints de `/contratado/catalogo`.
- test(shared-api): `error.interceptor.spec.ts` verifica que un 401 y un 403 de un servicio ajeno no cierran la sesión ni se reportan como permiso de Tesorería.
- test(ui-layout): los specs de `buscador-persona`, `persona-busqueda` y `persona-exacta` incluyen `cuit` en las personas proyectadas.

### Requisitos

- Core con `GET /contratado/catalogo/curso/{facultadId}/{geograficaId}`, `POST /contratado/catalogo/curso/{facultadId}/{geograficaId}/buscar` y `GET /contratado/catalogo/cargotipo`. La app contratados deja de proveer el token `HABERES_API_URL`, que permanece en `@tesoreria/shared-api` sin uso desde esta app. Sin permisos nuevos.

## [0.67.0] - 2026-12-03

### Added

- feat(chequeras): **Generar archivos** suma el canal **Santander Efectivo** (`/cobranzas/generar/santander-efectivo`), la planilla XLSX de publicación de deuda en efectivo de Santander. Se previsualiza y se descarga como los demás canales; el archivo baja como `.xlsx` ([generacion.models.ts], [generar-proceso.ts]).
- feat(chequeras): en Santander Efectivo se puede **probar con una sola persona**: el buscador de persona (`<ui-buscador-persona>`) es opcional y, si se elige, la vista previa y el archivo traen sólo las cuotas de esa persona (DNI o legajo y tipo de documento) dentro del período; con «Quitar» o sin elegir se generan todas. `SolicitudGeneracion` suma `personaId` y `documentoId` opcionales, que los demás canales no envían ([generacion.models.ts], [generar-proceso.ts], [generar-proceso.html]).
- feat(chequeras): en Santander Efectivo se elige el **tipo de publicación** (`ONLINE` por defecto o `BATCH`) en un selector; el core lo escribe en la celda B11 de la planilla. `SolicitudGeneracion` suma `tipoPublicacion`, que los demás canales no envían. Con `BATCH` la pantalla avisa que reemplaza lo ya publicado ([generacion.models.ts], [generar-proceso.ts], [generar-proceso.html]).
- feat(pagos): **Facturas de compras** consulta la factura por su clave natural al salir de prefijo o número (`GET /pagos/factura/comprobante/{proveedorId}/{comprobanteId}/{prefijo}/{numero}`); si ya existe la carga en modo lectura con aviso y bloquea el alta duplicada, permite **editar artículos** antes de registrar, autocompleta el concepto con el nombre del artículo y **reimprime** la factura en PDF.
- feat(pagos): **Órdenes de pago** autocompletan **correo del proveedor**, **correo interno** y **titular de los valores** desde `GET /proveedor/{id}` (editables; el titular cae en la razón social) y permiten reimprimir la OP registrada en PDF.
- feat(pagos): **Órdenes de pago directas** suman **titular de los valores** y la reimpresión de la OP en PDF.
- feat(pagos): **Valores de OP** muestran el **asiento propuesto** antes de guardar (`POST /pagos/ordenPago/{id}/valores/preview`), avisan si los valores vigentes más los nuevos superan el total de la OP y permiten elegir la **fecha del contra-asiento** al anular.
- feat(pagos): **Asignación de costos** permite elegir **varias ubicaciones** y repartir el pendiente en partes iguales, muestra las **asignaciones registradas** con su asiento y suma **Depurar gastos**, **Recalcular asignado** y **Eliminar asignación**; el rango por defecto pasa a 6 meses y un botón copia «desde» a «hasta».
- feat(pagos): el menú de la app agrupa **Compras** (facturas, costos, órdenes de pago, directas y valores) como submenú y suma **Anulación de OP**.

### Changed

- refactor(pagos): el alta de valores usa `POST /pagos/ordenPago/{id}/valores` en lugar de `POST /compra/addValores/{id}`; los endpoints legacy de `/compra` y `/costo` siguen disponibles para el VB6.
- fix(pagos): la reimpresión de comprobantes acepta **facturas de compra** además de órdenes de pago (`report` resuelve el tipo).
- fix(pagos): las altas de valores ocultan los tipos de categoría **Cheque** y Valores de OP quita las columnas CUIT y letras, porque el circuito de cheques quedó fuera de alcance; los valores históricos se siguen consultando.

### Tests

- test(pagos): los specs cubren la consulta por clave y el bloqueo de duplicados, la edición de artículos, los correos y el titular en OP y OP directas, la exclusión de cheques, el preview de asiento, la distribución entre ubicaciones y las acciones sobre asignaciones registradas.

### Requisitos

- Core con `GET /pagos/factura/comprobante/...`, `POST /pagos/ordenPago/{id}/valores`, `POST /pagos/ordenPago/{id}/valores/preview`, `POST /entrega/detalle`, `POST /entregaDetalle/proveedorMovimiento`, `POST /cuentaMovimiento/entregaDetalle`, `GET /costo/depurarGastosProveedor/{proveedorId}/{geograficaId}`, `GET /costo/recalcularAsignado/{proveedorArticuloId}` y `GET /costo/deleteDesignacion/{entregaId}`; el reporte imprime facturas y órdenes de pago. Sin permisos nuevos.

## [0.66.1] - 2026-12-03

### Fixed

- fix(chequeras): la **emisión individual** retoma la **beca** de la serie al elegir una chequera existente: `usarSerie` precarga porcentaje, resolución y fecha desde `SerieEmision` antes de crear el borrador (antes quedaba en 0 y las cuotas pendientes se mostraban a precio completo). Sigue el criterio del legacy al seleccionar la fila (`frmImpChequera:1023`).
- fix(chequeras): `SerieEmision` declara `becaPorcentaje`, `becaResolucion` y `becaFecha` para tipar los datos de beca que la pantalla ya consume de la serie.

### Tests

- test(chequeras): `emision-individual.spec.ts` verifica que `usarSerie` preselecciona la beca (50 %, resolución y fecha) y que el borrador se crea con `becaPorcentaje: 0.5`.

### Requisitos

- Sin cambios de endpoints ni de permisos: la pantalla reutiliza los datos de serie y borrador que ya consumía.

## [0.66.0] - 2026-12-02

### Added

- feat(chequeras): el **dashboard** de la app chequeras suma la tarjeta **Emisión** y deriva todas sus tarjetas, junto con el menú lateral, de `navigation.ts`; cada tarjeta se muestra si el usuario tiene permiso de al menos uno de los hijos del grupo. **Personas** queda como ítem suelto sin permiso.
- feat(chequeras): la landing de **Emisión** (`/emision`) muestra una tarjeta por pantalla filtrada con `*uiPermisoAlguno` e incluye **Auditoría de envíos**, que antes no aparecía.

### Changed

- fix(chequeras): `emisionRoutes` protege la landing con `permisoAlgunoGuard` sobre los permisos de sus pantallas (`emision.individual`, `generacion.borradores`, `incompletas.consultar`, `envio.consultar`, `auditoria.consultar` y `proceso.consultar`); antes `permisoGuard('chequeras.emision.individual')` dejaba afuera a los operadores de generación, envío, auditoría o procesos aunque el menú les mostrara los ítems.
- refactor(chequeras): `apps/chequeras/src/app/navigation.ts` centraliza `NAV_GROUPS`, `NAV_ITEMS_SUELTOS`, `permisosDeGrupo` y `construirMenu`, y `AppComponent` y `DashboardComponent` dejan de duplicar el menú y las listas de permisos. Los permisos de la tarjeta **Chequera** (`chequeras.modificar`, `chequeras.reemplazo.ejecutar` y `chequeras.reemplazo.deshacer`) y de **Consultas** (`chequeras.consultas.detalleCuotasBorrador`) se declaran como `permisosLanding` para conservar el acceso que daba el dashboard anterior.

### Tests

- test(chequeras): `dashboard.component.spec.ts` verifica que las tarjetas se derivan de `NAV_GROUPS`, que Emisión aparece con un permiso propio de sus pantallas, que Consultas acepta los permisos de morosidad, carrera, curso y deudores por período, que un grupo sin permisos de sus hijos se oculta y que el menú lateral coincide con el dashboard.

### Requisitos

- Sin cambios de backend ni de permisos: se reutilizan las claves existentes en `permisos.yaml`.

## [0.65.0] - 2026-12-02

### Added

- feat(chequeras): la **Auditoría de envíos** suma el campo de **documento exacto** con `<ui-persona-exacta>` junto al buscador por apellido y nombre (`<ui-buscador-persona>`); los dos caminos convergen en `elegirPersona` y la consulta envía `documentoId` sólo mientras el documento en pantalla siga siendo el de la persona elegida. El documento tipeado a mano se valida como numérico antes de buscar.
- feat(chequeras): cada chequera de la auditoría muestra **facultad**, **tipo de chequera** y **lectivo por nombre** (`facultadNombre`, `lectivoNombre`), con reserva al identificador cuando el core no devuelve el nombre, en lugar del `lectivoId` y el tipo crudos.
- feat(chequeras): el **reenvío** desde la auditoría sigue el estado de la solicitud por polling cada 5 s, con tope de 2 minutos. Al llegar a un estado terminal (enviado, fallido u omitido por sin correos, sin cuotas o retenida) muestra el resultado por chequera; si se agota el tope avisa que sigue en proceso. Los avisos distinguen éxito, advertencia y error, el de éxito se oculta a los 6 s y el polling se cancela al cambiar el documento, el lectivo o la búsqueda.
- feat(ui-layout): `ui-persona-exacta` expone `documento` como `model` (`[(documento)]`), así la pantalla conoce lo tipeado antes de que el `blur` resuelva la persona; el widget sigue siendo el dueño de la búsqueda exacta.

### Changed

- refactor(chequeras): `AuditoriaEnvio` incorpora `facultadNombre`, `lectivoNombre` y `solicitudEstado`; `estadoVisible` prioriza la solicitud en curso sobre el flag histórico `serie.enviado`, y `esEstadoTerminalSolicitud` centraliza el cierre del polling.

### Tests

- test(chequeras): `auditoria.spec.ts` cubre los widgets de documento y apellido/nombre, el lectivo del catálogo, la búsqueda por persona y por documento tipeado, la visualización de facultad, tipo y lectivo, el polling con éxito, fallo y tope de tiempo, y la cancelación al iniciar otra búsqueda.
- test(ui-layout): `persona-exacta.spec.ts` cubre la emisión de `documentoChange` mientras se tipea y la recepción de un documento desde la pantalla sin disparar el `GET`.

### Requisitos

- Core con la auditoría de envíos devolviendo `facultadNombre`, `lectivoNombre` y `solicitudEstado`; se reutilizan `POST /api/tesoreria/core/envio/chequera/auditoria` y `/auditoria/reenviar` de 0.64.0.

## [0.64.0] - 2026-12-02

### Added

- feat(chequeras): **Auditoría de envíos** (`/emision/auditoria` en la app chequeras y `/consultas/auditoria` en sede, permiso `chequeras.auditoria.consultar`): búsqueda por documento con lectivo opcional y, por chequera, estado del envío, destinatarios, último envío y línea de tiempo con los eventos del ledger de envío, los jobs masivos, las confirmaciones del sender y la copia de lo impreso; cada evento abre el detalle con las cuotas enviadas. Consume `POST /envio/chequera/auditoria` y `POST /envio/chequera/auditoria/reenviar`; la sede efectiva la acota el core según el usuario.
- feat(chequeras): la auditoría permite **reenviar** una chequera desde la línea de tiempo, con confirmación previa que muestra los destinatarios; la acción sólo se muestra con `chequeras.envio.ejecutar`.
- feat(chequeras): el reenvío de la emisión individual y de la auditoría pasa por el core (`POST /envio/chequera/reenvio`) en lugar de llamar directo al sender: el core reactiva la solicitud antes de publicar, así una chequera que ya figura enviada se puede reenviar. La descarga del PDF sigue saliendo de `tesoreria-sender`.
- feat(sede): el grupo Consultas suma el ítem **Auditoría de envíos** (`/consultas/auditoria`, permiso `chequeras.auditoria.consultar`) y la clave entra en el `permisoAlgunoGuard` de la raíz de consultas.

### Changed

- feat(chequeras): la emisión individual pide confirmación antes de reenviar una chequera cuyo envío ya se solicitó en la pantalla (evita el doble clic), el botón pasa a «Reenviar por correo» y el aviso de resultado pasa a «Solicitud de envío en proceso», coherente con el circuito asincrónico del core.

### Tests

- test(chequeras): `entrega.service.spec.ts` verifica que el correo se pide al core y que el PDF se descarga del sender; `emision-individual.spec.ts` cubre el primer envío sin confirmación y el reenvío con confirmación aceptada o cancelada.

### Requisitos

- Core con `POST /api/tesoreria/core/envio/chequera/auditoria`, `POST /api/tesoreria/core/envio/chequera/auditoria/reenviar` y `POST /api/tesoreria/core/envio/chequera/reenvio`.
- Permiso nuevo `chequeras.auditoria.consultar` en `permisos.yaml`; el reenvío reutiliza `chequeras.envio.ejecutar`.

## [0.63.1] - 2026-12-01

### Changed

- chore(ci): `ci.yml`, `deploy-pipeline.yml` y `generate-docs.yml` pasan a `actions/setup-node@v5` con `node-version: '24'`, alineando la CI con la etapa `node:24-alpine` de `docker/app.Dockerfile` y con el mínimo que exige Angular CLI 22.
- chore(workspace): `package.json` declara `engines.node` `>=24.15.0` y `package-lock.json` replica el requisito en `packages[""]`, así `npm ci` avisa a quien esté por debajo de ese mínimo.
- docs: `README.md` actualiza el badge de Node.js a 24.15+, el requisito de Node y la versión actual; `AGENTS.md` documenta Node.js 24.15+ como mínimo del workspace. La nota de testing explica que la CI y el Dockerfile usan Node 24, donde el `localStorage` nativo no está activo, y que con Node 25 o superior hay que correr `NODE_OPTIONS=--no-webstorage`.

### Requisitos

- Node.js 24.15 o superior (mínimo de Angular CLI 22). El `node_modules` y los artefactos ya generados no cambian: es un requisito de la toolchain de desarrollo, la CI y la construcción de imágenes.

## [0.63.0] - 2026-12-01

### Added

- feat(contratados): nueva librería `@tesoreria/feature-contratados` (`CONTRATADOS_ROUTES`) montada por la app `contratados` con `loadChildren` en la raíz protegida; la app deja de usar el contenedor vacío. El landing muestra tarjetas sólo de las pantallas implementadas y cada ruta exige su permiso con `permisoGuard`.
- feat(contratados): **Contratos** (`/contratos`, `contratados.contrato.consultar`): búsqueda de la persona con `<ui-buscador-persona>`, alta/edición/baja de contratos por el facade `contratotool` (el core calcula letras, totales, primer vencimiento y períodos), cálculo de meses inclusivos entre `desde` y `hasta`, asignación de cursos de haberes con cargo y horas semanales (alta y baja), descarga del contrato en PDF del reporte y acciones de edición detrás de `contratados.contrato.editar`.
- feat(contratados): **Ajustes** (`/ajustes`, `contratados.ajuste.ejecutar`): fecha de referencia y porcentaje con vista previa de los contratos ajustables y aplicación masiva sobre el canon sin ajuste, sin tocar los períodos ya generados; descarga de la planilla de alta de beneficiarios («Generar Río») con `contratados.ajuste.exportar`.
- feat(contratados): **Planilla mensual** (`/planilla`, `contratados.planilla.descargar`): selección de año y mes y descarga XLSX de contratados por período desde `GET /sheet/generateContratados/{anho}/{mes}`.
- feat(contratados): **Carga de facturas** (`/facturas`, `contratados.factura.consultar`): persona, contrato, comprobante, fecha y selección de períodos del contrato con edición de su importe; el alta usa `POST /contratotool/addfactura`, y la edición (`contratados.factura.editar`) permite anular, eliminar y delegar el beneficiario (`/personaBeneficiario`).
- feat(contratados): **Facturas pendientes** (`/facturas/pendientes`) y **Cargar excluidos** (`/excluidos`, `contratados.excluidos.editar`): la primera lista pendientes por facultad y sede desde el reporte y resuelve contrato y persona por factura; la segunda busca la persona, marca o quita la exclusión de sus facturas pendientes y enlaza el reporte de excluidos.
- feat(contratados): **Generación Santander** (`/envios/santander`, `contratados.santander.generar`): fecha, número de envío, año y mes; primero previsualiza aceptados y rechazos con sus motivos y recién al generar descarga el archivo y marca las facturas. La anulación del envío queda detrás de `contratados.santander.anular`.
- feat(contratados): **Contratos enviados** (`/envios`): envíos acreditados por rango de fechas, detalle en PDF del reporte y anulación del envío.
- feat(ui-layout): nuevo widget compartido `<ui-persona-exacta>` (`PersonaExactaComponent`) para elegir una persona por número de documento exacto: consulta `GET /persona/bypersonaId/{documento}` en ENTER o blur, valida que el documento sea numérico, evita el doble GET de ENTER + blur, descarta respuestas fuera de orden, sincroniza el campo con la persona de la pantalla y proyecta la respuesta con `normalizarPersonaExacta` (sólo `uniqueId`, `personaId`, `documentoId`, `apellido` y `nombre`).
- feat(chequeras): la emisión individual de chequeras suma el campo **Documento** con `<ui-persona-exacta>` al lado del buscador por apellido y nombre; ambos caminos convergen en `elegirPersona`, que ahora completa el texto del buscador con la persona elegida.
- feat(shared-api): token de inyección `HABERES_API_URL` (por defecto `/api/haberes/core`) para los catálogos de cursos y cargos del módulo Contratados; la app `contratados` lo provee desde su `environment.haberesApiUrl`.

### Changed

- feat(contratados): el sidebar de la app suma **Contratos**, **Ajustes**, **Planilla** y los grupos desplegables **Facturación** (carga de facturas, pendientes y excluidos) y **Envíos** (generación Santander y contratos enviados), con un ítem por permiso; los grupos usan `soloGrupo` y no navegan.
- refactor(ui-layout): `normalizarPersonasBusqueda` y `normalizarPersonaExacta` comparten la proyección de la fila cruda de persona, así el buscador y el campo de documento descartan los mismos campos sensibles.
- docs: `README.md` y `docs/architecture.md` describen la librería, las pantallas, los permisos y el diagrama del módulo Contratados, además del widget `ui-persona-exacta` y el token `HABERES_API_URL`.

### Tests

- test(contratados): `contratos.spec.ts` cubre los meses inclusivos y la carga de facultades, sedes y cargos desde los catálogos; `facturas.spec.ts` verifica que los tipos de factura sean un `<select>` alimentado por el servicio; `contrato.service.spec.ts` prueba listado, guardado por el facade, preview del ajuste con fecha y porcentaje en el body y descarga de la planilla; `curso.service.spec.ts` prueba cursos sin filtro y por palabras, cargos, alta y baja de asignaciones contra haberes y core.
- test(ui-layout): `persona-exacta.spec.ts` cubre el GET único con ENTER, la búsqueda al salir del campo, la ausencia de doble GET, los campos vacío y no numérico, el 400 de documento inexistente, el error genérico, el descarte de respuestas fuera de orden y la sincronización con el buscador. `persona-busqueda.spec.ts` agrega la proyección de `normalizarPersonaExacta` y sus casos nulos.
- test(chequeras): `emision-individual.spec.ts` verifica que convivan el campo de documento y el buscador, y que elegir por documento cargue la persona y dispare el contexto con el lectivo.

### Requisitos

- Core de tesorería con `/contrato`, `/contrato/persona/{personaId}/{documentoId}`, `/contratotool/savecontrato|deletecontrato|reset/marca/temporal|savecurso|deleteCurso|addfactura|deletefactura|rio|ajuste|ajuste/preview|acreditacion/preview|acreditacion/generar|acreditacion/{fecha}/{envio}`, `/contratoperiodo/contrato/{contratoId}` y `/contratoperiodo/{contratoPeriodoId}`, `/contratofactura/contrato|pendientefacultad|pendientepersona|excluidopersona|envios`, `/contratofactura/{contratofacturaId}`, `/contratoexcluido/`, `/cursocargocontratado/cursos/contrato/{contratoId}/periodo/{anho}/{mes}/persona/{personaId}/{documentoId}`, `/personaBeneficiario` (`GET` por unique, `POST`, `PUT` y `DELETE`), `/persona/unique/{personaId}/{documentoId}`, `/persona/bypersonaId/{documento}`, `/facultad/`, `/geografica/` y `/comprobante/tipoTransaccion/3`.
- `haberes-core` con `/curso/geograficasinfiltro/{facultadId}/{geograficaId}`, `POST /curso/geografica/{facultadId}/{geograficaId}` y `/cargotipo/`.
- `report` con `/contratados/contrato/{contratoId}/{ajuste}`, `/contratados/envios/{acreditacion}/{envio}`, `/contratados/facturas/pendientes/{facultadId}/{geograficaId}` y `/contratados/excluidos`.
- Permisos nuevos en `permisos.yaml`: `contratados.contrato.consultar`, `contratados.contrato.editar`, `contratados.ajuste.ejecutar`, `contratados.ajuste.exportar`, `contratados.planilla.descargar`, `contratados.factura.consultar`, `contratados.factura.editar`, `contratados.excluidos.editar`, `contratados.santander.generar` y `contratados.santander.anular`.

## [0.62.0] - 2026-12-01

### Added

- feat(sede): `/mayor` monta `MAYOR_ROUTES` de `@tesoreria/feature-contable` con `permisoGuard('contable.mayor.consultar')`, y `/usuarios` monta `UsuariosComponent` de `@tesoreria/feature-administrador` con `administradorGuard`.
- feat(sede): el sidebar suma **Consulta de Libro Mayor** al grupo Facturas y reemplaza el ítem suelto Personas por el grupo colapsable **Mantenimiento** (Personas y Agregar usuario, este último con `permiso: 'administrador.panel'`); la tarjeta Facturas del dashboard y su permiso `permisoAlguno` incorporan `contable.mayor.consultar`.
- feat(chequeras): el detalle de chequera (`ChequeraDetalleModalComponent`) gana un panel de acciones del operador con **observaciones** (carga la serie completa y guarda el `PUT` con las observaciones nuevas), **Recalcular pagado** y **Suspender/Reactivar chequera**, cada acción con confirmación, mensaje de resultado y refresco del estado. El panel sólo aparece cuando la ruta pasa `data: { acciones: true }` (lo hacen `chequeraRoutes` de la app `sede` y `chequeraAdminRoutes` de la app `chequeras`, ambas en `/chequera/estado`) y el usuario tiene el permiso `chequeras.modificar`; el portal externo monta la misma pantalla sin el panel.
- feat(externo-consulta): `ChequerasService` agrega `serie` (`GET /chequeraSerie/unique/{facultadId}/{tipoChequeraId}/{chequeraSerieId}`), `guardarObservaciones` (`PUT /chequeraSerie/{chequeraId}` con la serie completa), `suspension` (`GET /personaSuspendido/unique/{personaId}/{documentoId}`, devuelve `null` ante 400/404), `suspender` (`POST /personaSuspendido/`), `desuspender` (`DELETE /personaSuspendido/{id}`) y `recalcularPagado` (`POST /chequera/estado/{facultadId}/{tipoChequeraId}/{chequeraSerieId}/recalcularPagado`). Los modelos nuevos son `ChequeraSerie`, `PersonaSuspendido`, `SolicitudSuspension` y `RecalcularPagadoResultado`.
- feat(contable): la consulta **Mayor** se muda desde `apps/contable` a `@tesoreria/feature-contable` como `MAYOR_ROUTES` y la app `contable` la monta en `/consultas/mayor` con `loadChildren`.

### Changed

- refactor(shared-api): `PlanCuentasService` y los formateadores de las consultas contables (`fecha`, `importe`, `soloDia`) pasan de `apps/contable` a `@tesoreria/shared-api`, con sus pruebas; los usan Mayor, Sumas y saldos, Libro Diario y Plan de Cuentas.
- chore(ci): `deploy-develop.yml`, `deploy-staging.yml` y `docker-publish.yml` agregan la app `sede` a la matriz de imágenes construidas y desplegadas.
- docs: `README.md`, `libs/feature-contable/README.md`, `libs/feature-chequeras/README.md`, `libs/feature-sede/README.md` y `docs/architecture.md` describen el Mayor compartido, las rutas nuevas de Sede y el panel de acciones del detalle de chequera.

### Tests

- test(externo-consulta): `chequera-detalle-modal.component.spec.ts` cubre que el panel no aparece sin `acciones`, que se oculta sin `chequeras.modificar`, y el guardado de observaciones, el recálculo del pagado y la suspensión/reactivación con los servicios mockeados. `chequeras.service.spec.ts` verifica la serie por `unique`, el `PUT` con la serie completa, la suspensión ausente como `null` y los endpoints de suspender, desuspender y recalcular pagado.
- test(contable): `mayor.spec.ts` y `plan-cuentas.spec.ts` siguen la mudanza a `feature-contable`/`shared-api`; el formato mantiene su prueba en `shared-api/src/lib/formato-consulta.spec.ts`.

### Requisitos

- Core con `GET /chequeraSerie/unique/{facultadId}/{tipoChequeraId}/{chequeraSerieId}`, `PUT /chequeraSerie/{chequeraId}`, `GET /personaSuspendido/unique/{personaId}/{documentoId}`, `POST /personaSuspendido/`, `DELETE /personaSuspendido/{personaSuspendidoId}` y `POST /chequera/estado/{facultadId}/{tipoChequeraId}/{chequeraSerieId}/recalcularPagado`.
- Permisos nuevos en `permisos.yaml`: `contable.mayor.consultar` y `administrador.panel`. El panel de acciones del detalle reutiliza `chequeras.modificar`, ya existente.

## [0.61.0] - 2026-11-30

### Added

- feat(chequeras): nuevo grupo **Chequera** en la app `chequeras` (`/chequera`, `chequeraAdminRoutes` exportado desde `@tesoreria/feature-chequeras`): landing con tarjetas filtradas por permiso y rutas de **Eliminación de chequera** (`/chequera/eliminacion`, `chequeras.eliminar` o `chequeras.modificar`), **Reemplazo de chequera** (`/chequera/reemplazo`, `chequeras.reemplazo.consultar|ejecutar|deshacer`), **Chequeras emitidas** (`/chequera/emitidas`, `chequeras.consultas.emitidas`), **Estado de chequera** (`/chequera/estado`, `chequeras.estado.consultar`, reutiliza `ChequerasComponent` de `@tesoreria/feature-externo-consulta`), **Chequeras por persona** (`/chequera/por-persona`, `chequeras.porPersona.consultar`) y **Estado sin persona** (`/chequera/sin-persona`, `chequeras.estadoSinPersona.consultar`). La raíz autoriza con `permisoAlgunoGuard` sobre las nueve claves del grupo y cada ruta exige la suya; la pantalla de emitidas ofrece volver a `/chequera`.
- feat(chequeras): nuevo grupo **Pendientes** (`/pendientes`, `pendientesRoutes`) con landing, **Pendientes de Grado** (`/pendientes/grado`, permiso `chequeras.pendientes.grado`) y **Pendientes Preuniversitario** (`/pendientes/preuniversitario`, permiso `chequeras.pendientes.preuniversitario`). Ambas pantallas eligen facultad, lectivo y sede (con la sede del usuario por defecto y bloqueada para usuarios no administradores de otra sede) en `<select>`, y Grado suma el curso; los listados salen de `GET /persona/pendientes/grado/{facultadId}/{lectivoId}/{geograficaId}/{curso}` y `GET /persona/pendientes/preuniversitario/{facultadId}/{lectivoId}/{geograficaId}`.
- feat(chequeras): **Registro de pagos** (`/consultas/registro-pagos`, permiso `chequeras.consultas.registroPagos`): planilla por facultad, tipo de chequera, lectivo y sede desde `GET {report}/chequeras/planilla/pagos/facultad/{facultadId}/tipoChequera/{tipoChequeraId}/lectivo/{lectivoId}/geografica/{geograficaId}`, con descarga XLSX. Se repite en la app `sede` en la misma ruta.
- feat(chequeras): **Alumnos deudores** (`/consultas/deudores`, permiso `chequeras.consultas.deudores`): facultad, lectivo, sede, cantidad de cuotas y tipo de chequera; lista los deudores con `GET /persona/deudores/detalle/{facultadId}/{lectivoId}/{geograficaId}/{cuotas}/tipo/{tipoChequeraId}`, muestra el total adeudado y permite exportar el listado a CSV.
- feat(chequeras): **Morosidad mensual** (`/consultas/morosidad-mensual`) y **Morosidad global** (`/consultas/morosidad-global`), ambas con el permiso `chequeras.consultas.morosidad`: la mensual filtra facultad, lectivo, año, mes y plazo (`GET /consultas/morosidad/mensual/{facultadId}/{lectivoId}/{anho}/{mes}/{plazo}`) y la global filtra facultad, lectivo y plazo (`GET /consultas/morosidad/global/{facultadId}/{lectivoId}/{plazo}`). El resultado se muestra como tabla y se descarga en XLSX.
- feat(chequeras): **Chequeras de grado por carrera** (`/consultas/grado-carrera`, permiso `chequeras.consultas.porCarrera`, `GET /consultas/chequeras/carrera/{lectivoId}/{geograficaId}`), **Bajas de chequeras de grado por carrera** (`/consultas/bajas-carrera`, permiso `chequeras.consultas.bajasCarrera`, `GET /consultas/chequeras/bajas-carrera/{lectivoId}/{geograficaId}`) y **Chequeras de grado por curso** (`/consultas/grado-curso`, permiso `chequeras.consultas.porCurso`, `GET /consultas/chequeras/curso/{lectivoId}`), con lectivo y, cuando corresponde, sede en `<select>` y descarga XLSX de cada planilla.
- feat(chequeras): **Deudores por período** (`/consultas/deudores-periodo`, permiso `chequeras.consultas.deudoresPeriodo`): año, mes, sede y la casilla **Detalle por cuota** desde `GET /consultas/deudores/periodo/{anho}/{mes}/{geograficaId}/{detalle}`, con tabla y descarga XLSX.
- feat(chequeras): **Chequeras emitidas** (`/consultas/chequeras-emitidas`, permiso `chequeras.consultas.emitidas`): facultad, lectivo, sede y tipos de chequera de la sede (`GET /tipochequerasede/lectivo/{lectivoId}/{facultadId}/{geograficaId}/SCheque`), casilla **Sólo deudores** y descarga XLSX con `POST /sheet/generatedeuda/{facultadId}/{lectivoId}/{soloDeudores}` y el arreglo de tipos en el body. La misma pantalla se monta en `/chequera/emitidas` y en la app `sede` como `/consultas/chequeras-emitidas`.
- feat(chequeras): **Control de envíos** (`/emision/bandeja`, permiso `chequeras.envio.consultar`): resumen por unidad académica y sede (total, enviadas, pendientes, sin correo, fallidas y omitidas, último envío y estado del job) desde `POST /envio/chequera/bandeja/resumen`, y detalle paginado por chequera con estado, motivo, fecha, origen, intentos y último error desde `POST /envio/chequera/bandeja/items`; filtra por lectivo, facultad, sede, estado y texto. Ambos endpoints son de sólo lectura y usan `POST` porque el filtro es compuesto.
- feat(chequeras): servicios compartidos de las consultas: `ConsultasService` (`consultas/data-access/consultas.service.ts`) resuelve los catálogos (`/facultad/`, `/geografica/`, `/lectivo/reverse`, `/tipochequerasede/...`), las planillas de emitidas y pagos, los deudores y las URLs de morosidad, chequeras por carrera/curso y deudores por período, derivando la base del core desde `API_URL` sin `/auth` y la de `report` desde la raíz del gateway; `ConsultasCatalogosService` carga facultades, sedes y lectivos una sola vez y bloquea la sede del usuario cuando no es administrador. Los modelos viven en `consultas/models/consultas.models.ts` y el componente compartido `app-consulta-reporte-tabla` (`consultas/shared/consulta-reporte-tabla.ts`) muestra las planillas y dispara la descarga.
- feat(sede): la app `sede` monta desde `sedeRoutes` el grupo **Pendientes** (`/pendientes`, `pendientesRoutes` de `feature-chequeras`, detrás de `permisoAlgunoGuard`) y el grupo **Consultas** (`/consultas`, `consultasRoutes` local) con chequeras emitidas, registro de pagos, alumnos deudores, morosidad mensual y global, chequeras de grado por carrera y por curso, bajas por carrera y deudores por período; cada pantalla reutiliza los componentes de `@tesoreria/feature-chequeras` y cada ruta exige su permiso.

### Changed

- feat(chequeras): el sidebar de la app `chequeras` suma los grupos colapsables **Chequera** y **Pendientes**, **Control de envíos** dentro de Emisión y las ocho consultas nuevas dentro de Consultas, cada ítem con su `permiso`; el dashboard suma las tarjetas **Chequera** y **Pendientes** con `*uiPermisoAlguno` y actualiza el texto de **Consultas**.
- feat(sede): el sidebar y el dashboard de la app `sede` suman los grupos **Pendientes** y **Consultas** con sus tarjetas filtradas por permiso.
- refactor(chequeras): la home de Consultas de `feature-chequeras` pasa de una tarjeta fija a un arreglo `AccesoConsulta` con `*uiPermisoAlguno`, y `lib.routes.ts` exporta `chequeraAdminRoutes`, `pendientesRoutes` y los componentes de consultas para que la app `sede` los monte con `loadChildren`/`loadComponent`.
- docs: `README.md`, `libs/feature-chequeras/README.md`, `libs/feature-sede/README.md` y `docs/architecture.md` describen los grupos nuevos, las pantallas de Consultas/Pendientes y la bandeja de envíos.

### Tests

- test(chequeras): `bandeja.spec.ts` cubre la carga del resumen al iniciar, el detalle paginado al elegir un alcance, el filtro por estado y que el detalle no se pida sin alcance seleccionado, con los servicios mockeados. Las pantallas nuevas de Consultas y Pendientes no tienen spec propia todavía: la prueba de punta a punta contra el core es aparte.

### Requisitos

- Core con `/api/tesoreria/core/facultad/`, `/geografica/`, `/lectivo/reverse`, `/tipochequerasede/lectivo/{lectivoId}/{facultadId}/{geograficaId}/SCheque`, `/persona/deudores/detalle/{facultadId}/{lectivoId}/{geograficaId}/{cuotas}/tipo/{tipoChequeraId}`, `/persona/pendientes/grado/{facultadId}/{lectivoId}/{geograficaId}/{curso}`, `/persona/pendientes/preuniversitario/{facultadId}/{lectivoId}/{geograficaId}`, `/consultas/morosidad/mensual/{facultadId}/{lectivoId}/{anho}/{mes}/{plazo}`, `/consultas/morosidad/global/{facultadId}/{lectivoId}/{plazo}`, `/consultas/chequeras/carrera/{lectivoId}/{geograficaId}`, `/consultas/chequeras/bajas-carrera/{lectivoId}/{geograficaId}`, `/consultas/chequeras/curso/{lectivoId}`, `/consultas/deudores/periodo/{anho}/{mes}/{geograficaId}/{detalle}`, `GET {url}/xlsx` para las descargas, `POST /sheet/generatedeuda/{facultadId}/{lectivoId}/{soloDeudores}` y `POST /envio/chequera/bandeja/resumen|items`.
- `report` con `GET /report/chequeras/planilla/pagos/facultad/{facultadId}/tipoChequera/{tipoChequeraId}/lectivo/{lectivoId}/geografica/{geograficaId}`.
- Permisos nuevos en `permisos.yaml`: `chequeras.consultas.emitidas`, `chequeras.consultas.registroPagos`, `chequeras.consultas.deudores`, `chequeras.consultas.morosidad`, `chequeras.consultas.porCarrera`, `chequeras.consultas.bajasCarrera`, `chequeras.consultas.porCurso`, `chequeras.consultas.deudoresPeriodo`, `chequeras.pendientes.grado` y `chequeras.pendientes.preuniversitario`.
- La bandeja de envíos delega en el core el acotado de la sede según el usuario; las pantallas de Consultas y Pendientes bloquean el `<select>` de sede para usuarios no administradores con `geograficaId` propia.

## [0.60.0] - 2026-11-30

### Added

- feat(sede): nueva aplicación `sede` (`apps/sede`, puerto 4209, scope `type:app`/`scope:sede`) con el shell compartido `<ui-shell moduleName="Sede">`, login de `@tesoreria/ui-auth`, la ruta pública `sin-acceso` y el wildcard a `/`. Todas las rutas privadas usan `authGuard` + `usuarioInternoGuard`, y las de pagos suman `permisoGuard`.
- feat(sede): dashboard `/` (`libs/feature-sede`, `sedeRoutes`) con tarjetas a Chequera, Facturas y Personas; Chequera y Facturas usan `*uiPermisoAlguno` con sus claves y no se muestran si el usuario no tiene ninguna.
- feat(sede): sidebar con el grupo colapsable **Chequera** (emisión individual, carga manual de pago, baja, eliminación, reemplazo, estado, por persona y estado sin persona), el grupo **Facturas** (facturas de compras, asignación de costos, órdenes de pago, anulación de comprobantes y proveedores) y **Personas**, cada ítem con su `permiso` y el grupo sin ítems visibles oculto.
- feat(sede): monta en la app `sede` las pantallas ya migradas de `feature-pagos` (`/facturas` con `pagos.factura.consultar`, `/costos` con `pagos.costos.asignar`, `/ordenes-pago` con `pagos.orden_pago.consultar`, `/anulaciones` con `pagos.orden_pago.anular`), `PersonasComponent` (`/personas`) y `ProveedoresComponent` (`/proveedores`).
- feat(chequeras): `chequeraRoutes` (`libs/feature-chequeras/src/lib/chequera/chequera.routes.ts`), exportado desde `lib.routes.ts` y montado por la app `sede` en `/chequera`: landing con tarjetas por permiso, emisión individual, carga manual de pago y baja reutilizan las pantallas existentes de Emisión y Cobranzas, y `estado` reutiliza `ChequerasComponent` de `feature-externo-consulta`. La ruta raíz del grupo usa `permisoAlgunoGuard` con las claves del grupo y la landing filtra cada tarjeta con `*uiPermisoAlguno`.
- feat(chequeras): **Chequeras por persona** (`/chequera/por-persona`, permiso `chequeras.porPersona.consultar`): busca con el widget compartido `<ui-buscador-persona>` y lista las series de la persona (`GET /chequeraSerie/personaextended/{personaId}/{documentoId}`) con persona, unidad académica, tipo, sede y lectivo.
- feat(chequeras): **Estado sin persona** (`/chequera/sin-persona`, permiso `chequeras.estadoSinPersona.consultar`): filtros de unidad académica, sede (por defecto la del usuario), tipo de chequera y lectivo en `<select>` con catálogos del core, búsqueda por número (`GET /chequeraSerie/bynumber/{facultadId}/{chequeraSerieId}`) y descarga del estado en PDF (`GET {report}/chequeras/estado/facultad/{facultadId}/tipoChequera/{tipoChequeraId}/chequeraSerie/{chequeraSerieId}/alternativa/{alternativaId}`).
- feat(chequeras): **Eliminación de chequera** (`/chequera/eliminacion`, permiso `chequeras.eliminar` o `chequeras.modificar`): busca por unidad académica y número, carga los pagos de la serie (`GET /chequeraPago/chequera/{facultadId}/{tipoChequeraId}/{chequeraSerieId}`), **Eliminar** queda habilitado sólo sin pagos (`DELETE /chequera/eliminar/{facultadId}/{tipoChequeraId}/{chequeraSerieId}`) y **Desasignar** quita el titular (`POST /chequera/desasignar/...`), ambos con confirmación.
- feat(chequeras): **Reemplazo de chequera** (`/chequera/reemplazo`, permisos `chequeras.reemplazo.consultar|ejecutar|deshacer`): elige persona con `<ui-buscador-persona>` y lectivo, marca la chequera de origen y la de destino entre las series de la persona, ejecuta `POST /chequera/reemplazo` y lista los reemplazos del lectivo (`GET /chequera/reemplazo/reemplazadas/{personaId}/{documentoId}/{lectivoId}`) con **Deshacer** (`POST /chequera/reemplazo/deshacer/{chequeraReemplazoId}`), con confirmación en ambas acciones.
- feat(chequeras): `ChequeraSedeService` (`chequera/data-access/chequera-sede.service.ts`) resuelve catálogos (`/facultad/`, `/geografica/`, `/lectivo/reverse`, `/tipochequera/facultad/{facultadId}/geografica/{geograficaId}` y `/tipochequera/`) y las operaciones anteriores, derivando la base del core desde `API_URL` sin el sufijo `/auth` y la de `report` desde la raíz del gateway; los modelos de catálogo y reemplazo viven en `chequera/models/chequera-sede.models.ts`.
- feat(sede): la app comparte el `docker/app.Dockerfile` multistage (`--build-arg APP=sede`) y trae `entrypoint.sh`/`nginx.conf` propios con el reemplazo de `BACKEND_URL_PLACEHOLDER`, `ENV_NAME_PLACEHOLDER` y `APP_VERSION_PLACEHOLDER`.

### Changed

- chore(workspace): `tsconfig.base.json` agrega el alias `@tesoreria/feature-sede`; `package.json` suma `sede --port 4209` a `serve:all`, y `AGENTS.md` documenta la app `sede`, la lib `feature-sede` y el nuevo subconjunto `chequeraRoutes` de Chequeras.
- refactor(chequeras): el grupo `chequeraRoutes` vive en `feature-chequeras` para que la app `sede` lo monte con `loadChildren`, reutiliza los guards `permisoGuard`/`permisoAlgunoGuard` y los catálogos por `<select>` en lugar de entradas numéricas, y `/chequera/estado` comparte `ChequerasComponent` con `externo-consulta` sin duplicar su lógica de asignaciones.

### Tests

- test(sede): `app.spec.ts` y `sede-home.spec.ts` crean la app y el dashboard con `provideRouter`, `provideHttpClient` y el token `API_URL`. Las pantallas de Chequera de la app Sede no tienen spec propia todavía: la prueba de punta a punta contra el core es aparte.

### Requisitos

- Core con `/api/tesoreria/core/chequeraSerie/personaextended/{personaId}/{documentoId}`, `/chequeraSerie/bynumber/{facultadId}/{chequeraSerieId}`, `/chequeraPago/chequera/{facultadId}/{tipoChequeraId}/{chequeraSerieId}`, `/chequera/reemplazo`, `/chequera/reemplazo/reemplazadas/{personaId}/{documentoId}/{lectivoId}`, `/chequera/reemplazo/deshacer/{chequeraReemplazoId}`, `/chequera/eliminar/...` y `/chequera/desasignar/...`; `report` con `/report/chequeras/estado/facultad/{facultadId}/tipoChequera/{tipoChequeraId}/chequeraSerie/{chequeraSerieId}/alternativa/{alternativaId}`.
- Permisos nuevos en `permisos.yaml`: `chequeras.estado.consultar`, `chequeras.porPersona.consultar`, `chequeras.estadoSinPersona.consultar`, `chequeras.reemplazo.consultar`, `chequeras.reemplazo.ejecutar`, `chequeras.reemplazo.deshacer`, `chequeras.eliminar` y `chequeras.modificar`.
- El usuario que opera la app `sede` necesita `geograficaId` en la sesión para que los filtros de sede arranquen en su sede (si no, se usa la primera del catálogo).

## [0.59.0] - 2026-11-29

### Added

- feat(chequeras): nueva pantalla **Emitir y enviar por lote** (`libs/feature-chequeras/src/lib/emision/procesos`, `/emision/procesos`, permiso `chequeras.proceso.consultar`): por cada unidad académica y sede seleccionada el core emite los borradores abiertos, extiende los débitos y envía las chequeras no enviadas. El selector de lectivo se alimenta de `/lectivo/reverse` (`EnvioService.lectivos`) y la tabla de alcances sale de `EmisionService.resumenBorradores(lectivoId)` (`GET /emision/chequera/borradores/resumen/lectivo/{lectivoId}`), con la unidad académica, la sede y la cantidad de borradores abiertos. La selección es fila por fila o con **Seleccionar todos** / **Quitar selección**, y el encabezado muestra los alcances y borradores seleccionados.
- feat(chequeras): el lote se lanza con **Emitir y enviar N alcances** (`POST /proceso/chequera/procesos` con `{ lectivoId, pares: [{ facultadId, geograficaId }], soloNoEnviadas, codigoBarras }`) después de una confirmación con el total de borradores y alcances. Dos casillas ajustan el pedido: **Sólo chequeras no enviadas** (activa por defecto) e **Incluir código de barras en la chequera**.
- feat(chequeras): la pantalla sigue los procesos creados con polling cada 2 s (`GET /proceso/chequera/procesos/{procesoId}`) y muestra por fila el número, la unidad académica y la sede, el estado (**Pendiente**, **Emitiendo borradores**, **Extendiendo débitos**, **Enviando chequeras**, **Completado**, **Cancelado**, **Error**), el estado de cada job hijo —emisión, débitos y envío— con sus contadores ok/omitidas/error, y el mensaje del core. Al abrir la pantalla carga el historial del lectivo (`GET /proceso/chequera/procesos/lectivo/{lectivoId}`) y retoma el polling de los procesos no terminados, que se detiene solo cuando no queda ninguno activo.
- feat(chequeras): **Cancelar** los procesos no terminados (`POST /proceso/chequera/procesos/{procesoId}/cancelar`, con confirmación) y **Reanudar** los terminados que no completaron (`POST /proceso/chequera/procesos/{procesoId}/reanudar`); ambos botones quedan detrás del permiso `chequeras.proceso.ejecutar`.
- feat(chequeras): nueva entrada **Emitir y enviar por lote** en el grupo Emisión del sidebar y tarjeta homónima en la landing `/emision`. La ruta usa `permisoGuard('chequeras.proceso.consultar')`.

### Changed

- feat(chequeras): `ProcesosService` (`emision/procesos/data-access/procesos.service.ts`) consume `POST /proceso/chequera/procesos`, `GET /procesos/pendientes`, `GET /procesos/lectivo/{lectivoId}`, `GET /procesos/{procesoId}`, `POST /procesos/{procesoId}/cancelar` y `POST /procesos/{procesoId}/reanudar`, derivando la base de `API_URL` sin el sufijo `/auth`. Los modelos `ProcesoEstado`, `ProcesoParRequest`, `ProcesoRequest`, `Proceso`, `ProcesoDetalle`, `ESTADOS_TERMINALES`, `procesoTerminado()`, `etiquetaEstado()` y `clavePar()` viven en `emision/procesos/models/procesos.models.ts`.

### Tests

- test(chequeras): `procesos.spec.ts` cubre la carga de los alcances con borradores para el lectivo por defecto, que **Emitir y enviar** queda deshabilitado sin selección, y el pedido de inicio con los pares seleccionados, `soloNoEnviadas` y `codigoBarras`. Son pruebas con servicios mockeados: la prueba de punta a punta contra el core es aparte.

### Requisitos

- Core con `/api/tesoreria/core/proceso/chequera/procesos` (`POST` de alta por pares y `GET` de pendientes), `/procesos/lectivo/{lectivoId}`, `/procesos/{procesoId}`, `/procesos/{procesoId}/cancelar` y `/procesos/{procesoId}/reanudar`; el proceso encadena los jobs hijos de emisión, débitos y mailing.
- Permisos `chequeras.proceso.consultar` y `chequeras.proceso.ejecutar` en `permisos.yaml`.

## [0.58.0] - 2026-11-28

### Added

- feat(chequeras): pantalla **Generación masiva** (`libs/feature-chequeras/src/lib/emision/generacion`, `/emision/generacion`, permiso `chequeras.generacion.borradores`): filtros de lectivo, sede, unidad académica y clase de chequera en `<select>` alimentados por `/lectivo/reverse`, `/geografica/`, `/facultad/facultades` y `/clasechequera/`, opción «Sólo no enviadas» y **Revisar padrón** contra `POST /emision/chequera/generacion/preview`, con documento, persona, tipo de chequera, curso, arancel, número de chequera, marca de enviada y borrador abierto. La tabla permite seleccionar fila por fila, todas o invertir la selección, y **Generar borradores** (`POST /emision/chequera/generacion/borradores`) pide confirmación antes de encolar el job.
- feat(chequeras): la generación masiva sigue el job del core con polling cada 1,5 s (`GET /emision/chequera/generacion/job/{jobId}`), muestra el avance ok/omitidas/errores/pendientes, permite cancelarlo (`POST .../job/{jobId}/cancelar`) y lista los borradores creados o reutilizados con **Revisar** (abre el wizard individual) e **Imprimir** (PDF con la leyenda BORRADOR, con el aviso de «sin cuotas adeudadas»). La etapa termina con un resumen y, si hubo omisiones o errores, la tabla de detalle por chequera.
- feat(chequeras): emisión previa al envío desde la misma pantalla: **Emitir N borradores** (`POST /emision/chequera/generacion/job/{jobId}/emision` con `borradorIds`, `forzarDeuda` y `motivoOverride`) con el permiso `chequeras.generacion.emision`. Si no se selecciona ninguno se emiten todos; la emisión regenera cuotas, totales, alternativas y débitos, y deja las series como no enviadas. **Forzar emisión con deuda excedida** exige un motivo y el permiso `chequeras.emision.forzar`.
- feat(chequeras): **Envío por facultad y sede** suma la tarjeta **Generación previa desde borradores**: cuenta los borradores abiertos del lectivo, unidad académica y sede (`GET /emision/chequera/borradores/count/facultad/{facultadId}/lectivo/{lectivoId}/geografica/{geograficaId}`), enlaza a la generación masiva con el filtro precargado (`lectivo`, `facultad`, `sede`) y **Generar chequeras desde borradores** (`POST /emision/chequera/generacion/emision`). Al terminar el job refresca el padrón para que las series reemitidas aparezcan como no enviadas; las acciones quedan ocultas sin `chequeras.generacion.borradores` o `chequeras.generacion.emision`.
- feat(chequeras): **Borradores abiertos** (antes «Borradores pendientes») pasa a mostrar los borradores de cualquier usuario con filtros de lectivo y de unidad académica con sede. El resumen por destino sale de `GET /emision/chequera/borradores/resumen/lectivo/{lectivoId}` (con la cantidad entre paréntesis en el selector) y el listado liviano y paginado de 20 por página sale de `POST /emision/chequera/borradores/listado`, con persona y documento, tipo de chequera, lectivo, número, alternativa, total, **creado por** y última actualización. Al descartar un borrador se recargan la página y el resumen.
- feat(chequeras): nueva entrada **Generación masiva** en el grupo Emisión del sidebar y tarjeta homónima en la landing `/emision`. El renombre a **Borradores abiertos** se aplica al menú, a la landing y al título de la pantalla.

### Changed

- refactor(chequeras): `EmisionService` suma `resumenBorradores()`, `listarBorradores()` y `contarBorradores()` con los modelos `FacultadSedeBorradorResumen`, `BorradorListadoItem`, `BorradorListado` y `BorradorListadoRequest`, y `EnvioService` suma `contarBorradores()`. El listado de borradores deja de traer las cuotas: la pantalla usa la fila liviana y el wizard individual sigue resolviendo el detalle.
- fix(chequeras): **Envío por facultad y sede** deja de retener chequeras por deuda: se quitan del front el umbral de tres cuotas impagas (`umbralCuotasDeuda`), la columna **Retenida**, el campo `retenida` de `ChequeraEnvioAlta` y los avisos de notificación de deuda. El envío manda siempre la chequera y el texto de la pantalla lo dice explícitamente.

### Tests

- test(chequeras): `generacion.spec.ts` verifica que los cuatro filtros son `<select>` con opciones del servicio y que no hay `input[type=number]`, el pedido del padrón con el filtro elegido, la generación de borradores con confirmación y polling, y la emisión con la selección y el motivo de override. `envio.spec.ts` cubre la tarjeta de borradores abiertos y la generación previa. `borradores-pendientes.spec.ts` cubre el listado por unidad y sede con el creador, la recarga al cambiar de destino, la impresión y el descarte con recarga del listado y del resumen. Son pruebas con servicios mockeados: la prueba de punta a punta contra el core es aparte.

### Requisitos

- Core con `/api/tesoreria/core/emision/chequera/generacion/**` (`preview`, `borradores`, `emision`, `job/{jobId}`, `job/{jobId}/emision` y `job/{jobId}/cancelar`), las tablas `chequera_generacion_job` y `chequera_generacion_job_tarea`, y `/emision/chequera/borradores/resumen/lectivo/{lectivoId}`, `/borradores/listado` y `/borradores/count/facultad/{facultadId}/lectivo/{lectivoId}/geografica/{geograficaId}`.
- Permisos `chequeras.generacion.borradores`, `chequeras.generacion.emision` y `chequeras.emision.forzar` en `permisos.yaml`.
- `tesoreria-sender` con el envío de chequeras sin retención por deuda: la decisión de retener deja de existir en el contrato del job de mailing.

## [0.57.0] - 2026-11-25

### Added

- feat(contable): pantalla **Libro Diario** (`/consultas/libro-diario`, entrada **Consultas › Libro Diario**). Consulta `POST /movimientoConsulta/libroDiario` con `{desde, hasta}` a medianoche UTC; por defecto, el mes actual. Muestra los asientos del rango en una sola `um-table` con un `<tbody>` por asiento (encabezado con fecha y número, líneas y totales), y arriba un resumen con el rango que devuelve el core, la cantidad de asientos, los totales de debe y haber del core y cuántos asientos están descuadrados.
- feat(contable): el Libro Diario se muestra por páginas de asientos en el cliente (50 por página; selector de 25, 50 o 100). Los controles (primera, anterior, «Página X de Y», siguiente, última y el tamaño) van en un `uiStickyFooter` fuera del contenedor con scroll. La cabecera de columnas queda fija con clases locales.
- feat(contable): un asiento con `totalDebe` ≠ `totalHaber` se marca con una insignia «Descuadrado: diferencia X» en su encabezado y en sus totales; la comparación se hace en centavos enteros.
- feat(contable): validación del rango antes de consultar: desde posterior a hasta, o más de 400 días contando los dos extremos (igual que el core: `hasta − desde + 1`), avisa en pantalla y no llama al core. Mientras consulta, el botón y los filtros quedan deshabilitados y se ve el texto del rango consultado, con aviso de espera si supera 31 días; salir de la pantalla cancela el pedido. Un rechazo del core muestra su `message` (con `mensajeDeError`) y no deja el resultado anterior.
- feat(contable): selector de **Ejercicio** en los filtros del Libro Diario, alimentado por `GET /ejercicio/` (más nuevo primero). Al elegir uno, las fechas pasan a su inicio y su fin y se pueden acotar; si se edita una fecha a mano, el selector queda sin elegir. Si el catálogo no carga, el selector queda deshabilitado y las fechas se escriben a mano. Equivale a los botones de ejercicio anterior, actual y siguiente de `frmLibroDiario`.
- feat(contable): accesibilidad: `caption` y `scope="col"` en la tabla, región `aria-live` que anuncia la página, `aria-busy` en «Consultar», `aria-label` en los botones de página y controles de 44 px de alto mínimo.

### Changed

- refactor(contable): `importe()`, `fecha()`, `soloDia()` y el formato es-AR pasan de `mayor.ts` y `sumas-saldos.ts` a `apps/contable/src/app/consultas/formato.ts`, y el Mayor, Sumas y saldos y el Libro Diario lo usan. No cambia lo que se ve en el Mayor ni en Sumas y saldos.

### Tests

- test(contable): `libro-diario.spec.ts` cubre C1 a C9 de la issue #208, el límite de 400 días inclusivo, la paginación de 27.000 asientos con el DOM limitado a la página, el cambio de tamaño, el doble clic, la cancelación al salir, los nulos del core y los contratos de interfaz (una tabla con un `<tbody>` por asiento, `caption`, `aria-live`, pie fuera del contenedor). `formato.spec.ts` cubre `importe()` y `fecha()`. Son pruebas con respuestas armadas a mano: la prueba de punta a punta contra el core es aparte.

### Requisitos

- Core 12.12.0 o posterior, con `POST /api/tesoreria/core/movimientoConsulta/libroDiario` (core#562).

## [0.56.0] - 2026-11-25

### Added

- feat(chequeras): la pantalla **Emisión individual** suma el botón **Guardar datos de contacto**, que persiste los mails personal e institucional en el domicilio de la persona: `EmisionService.domicilio()` lee el registro completo (`GET /domicilio/unique/{personaId}/{documentoId}`) y `actualizarDomicilio()` lo graba (`PUT /domicilio/{domicilioId}`) para no pisar calle, teléfono ni el resto de los campos; `emailPagador`, que es transitorio, se omite del request. Al continuar a la confirmación los mails también se guardan automáticamente si cambiaron, y el nuevo modelo `DomicilioCompleto` describe la respuesta.
- feat(chequeras): los correos que usa el envío son los del domicilio y no los del borrador; al retomar un borrador o cargar el contexto se sincronizan desde el domicilio (`sincronizarMailsDesdeDomicilio`), de modo que un borrador viejo no pisa el mail actual. Los mails se envían recortados (`trim`) en los payloads de alta y actualización.
- fix(chequeras): se quita la columna **Mail pagador** de la tarjeta **Situación de la persona** —el pagador es transitorio y no forma parte del domicilio persistible— y el texto de ayuda del paso de contacto explica la nueva semántica: guardar los mails los persiste en el domicilio y al continuar se guardan solos.
- test(chequeras): el spec de la pantalla verifica que un borrador con mails viejos no pisa los mails actuales del domicilio.

### Requisitos

- Core con `GET /api/tesoreria/core/domicilio/unique/{personaId}/{documentoId}` y `PUT /api/tesoreria/core/domicilio/{domicilioId}` aceptando el domicilio completo sin `emailPagador`; `tesoreria-sender` toma los correos del domicilio para el envío de la chequera.

## [0.55.0] - 2026-11-24

### Added

- feat(chequeras): la pantalla **Detalle de cuotas por facultad y sede** suma el selector **Origen**: «Chequeras emitidas» (comportamiento anterior) y «Borradores abiertos» (`ABIERTO` de cualquier usuario). `DetalleCuotasService` consume `GET /emision/chequera/borradores/resumen/lectivo/{lectivoId}` y envía `origen` (`CHEQUERAS`/`BORRADORES`) en el body del ZIP de `tesoreria-report`; al cambiar de origen se limpia la selección y se recarga el resumen. La tabla rotula la columna como **Borradores** y el vacío dice «No hay borradores abiertos para el lectivo seleccionado».
- feat(chequeras): la opción **Borradores abiertos** sólo aparece con el permiso `chequeras.consultas.detalleCuotasBorrador`; la ruta usa `permisoAlgunoGuard` con las dos claves y la tarjeta de Consultas y el dashboard usan `uiPermisoAlguno`. Si el usuario sólo tiene la clave de borradores, la pantalla abre directamente en ese origen.
- test(chequeras): los specs de `DetalleCuotasService` y de la pantalla cubren el resumen de borradores, el envío de `origen` en el ZIP, el cambio de origen con recarga y limpieza de la selección, el origen inicial según permisos, el vacío propio de borradores y la opción oculta sin `chequeras.consultas.detalleCuotasBorrador`.

### Requisitos

- Core con `GET /api/tesoreria/core/emision/chequera/borradores/resumen/lectivo/{lectivoId}`, el permiso `chequeras.consultas.detalleCuotasBorrador` en `permisos.yaml` y el body `{ lectivoId, formato, origen, destinos }` aceptado por `POST /api/tesoreria/report/chequeras/planilla/detalle/zip`.

## [0.54.1] - 2026-11-23

### Fixed

- fix(deploy): los `nginx.conf` de las ocho aplicaciones (`compras`, `pagos`, `chequeras`, `administrador`, `contable`, `contratados`, `guarani` y `externo-consulta`) fijan `proxy_connect_timeout 15s` y `proxy_send_timeout`/`proxy_read_timeout` de `300s` en el proxy de `/api/` hacia `tesoreria-gateway-service:8301`. Con el timeout por defecto de 60 s Nginx devolvía **504** en las operaciones contables largas —la regeneración del asiento de ingreso tarda ~1 min— aunque el core terminara bien la transacción.

## [0.54.0] - 2026-11-21

### Added

- feat(chequeras): pantalla **Envío por facultad y sede** (`libs/feature-chequeras/src/lib/emision/envio`, `/emision/envio`): filtros de **lectivo, sede y unidad académica** en `<select>` alimentados por `/lectivo/reverse`, `/geografica/` y `/facultad/facultades`, opción «Sólo no enviadas» y padrón de `GET /envio/chequera/altas/{lectivoId}/{facultadId}/{geograficaId}` con documento, persona, tipo de chequera, arancel, número, correos personal e institucional con su validez y marcas de enviada/retenida.
- feat(chequeras): tres operaciones masivas como job del core —«Capturar correos» (`CAPTURAR_CORREOS`), «Extender débitos» (`EXTENDER_DEBITOS`) y «Enviar» (`MAILING`) contra `POST /envio/chequera/jobs`— con progreso por polling cada 1,5 s, cancelación, reintento de fallidas o de todas y resumen ok/omitidas/errores/pendientes con el detalle de omitidas y errores. Las series con más de tres cuotas impagas del lectivo quedan **retenidas** y reciben una notificación de deuda en lugar de la chequera; el envío incluye la opción «Incluir código de barras».
- feat(chequeras): ítem de menú **Envío por facultad y sede** en el grupo Emisión con `permiso: 'chequeras.envio.consultar'`, ruta con `permisoGuard('chequeras.envio.consultar')` y acciones con `*uiPermiso="'chequeras.envio.ejecutar'"`.
- test(chequeras): `envio.spec.ts` verifica que los tres filtros son `<select>` con opciones del servicio, que no hay `input[type=number]` para entidades, el padrón con enviadas y sin correo válido, el filtro de ya enviadas, el pedido del job con operación y filtros, y las acciones ocultas sin permiso de ejecución.
- feat(contable): pantalla **Asiento contable manual** (`ASIENTO_MANUAL_ROUTES`, `/asientos/manual`, legacy `frmAsiento`): fecha con `<ui-input-fecha>`, número manual opcional, concepto, líneas de cuenta con Debe/Haber e importe, totales y aviso de cuadre, importación desde planilla XLS (`POST /asientoManual/importar`), consulta por fecha y orden (`GET /asientoManual/{fecha}/{orden}`), alta (`POST /asientoManual`) y baja (`DELETE /asientoManual/{fecha}/{orden}`).
- feat(contable): pantalla **Asiento de apertura** (`/asientos/apertura`, legacy `frmAsientoApertura`): toma un asiento de cierre del ejercicio anterior como referencia (`POST /asientoApertura/{ejercicioId}/preview`), invierte Debe/Haber, permite editar las líneas y genera el asiento (`POST /asientoApertura/{ejercicioId}`).
- feat(contable): pantallas **Cierre de resultado** (`/asientos/cierre/resultado`) y **Cierre activo-pasivo** (`/asientos/cierre/activo-pasivo`), migradas de `frmAsientoCierreRtdo` y `frmAsientoCierreActPas`: la variante llega por `data.modo`, el cálculo se pide a `GET /asientoCierre/{ejercicioId}/{variante}/preview` y la generación a `POST /asientoCierre/{ejercicioId}/{variante}`, con totales y aviso de cuadre.
- feat(contable): ítems de menú **Asientos › Manual, Apertura, Cierre resultado y Cierre activo-pasivo**; rutas con `permisoGuard('contable.asiento_manual.consultar')`, `permisoGuard('contable.asiento_apertura.calcular')` y `permisoGuard('contable.asiento_cierre.calcular')`, y acciones con `*uiPermiso` para crear, importar, eliminar, calcular y generar.
- feat(pagos): pantalla **Facturas de compras** (`FACTURAS_ROUTES`, `/facturas`, legacy `frmProvCompras`): alta y consulta por proveedor con el buscador compartido, comprobante en `<select>` del catálogo, prefijo/número, fechas con `<ui-input-fecha>`, neto, total y observaciones, artículos con búsqueda desde dos caracteres, cantidad, precio unitario y final, suma de artículos con aviso de cuadre y asiento generado por el core; la sede se toma de la sesión.
- feat(pagos): pantalla **Órdenes de pago** (`ORDENES_PAGO_ROUTES`, `/ordenes-pago`, legacy `frmOrdenPago`): cabecera con proveedor, comprobante de pago, fecha y concepto; facturas pendientes del proveedor por rango con importe a cancelar; valores entregados desde el catálogo `/valor/` con cuenta bancaria de origen cuando corresponde; preview del asiento con totales y bloqueo del alta hasta que los valores cuadren. El número manual sólo se muestra con `pagos.orden_pago.numero_manual`.
- feat(pagos): pantalla **Órdenes de pago directas** (`ORDENES_PAGO_DIRECTAS_ROUTES`, `/ordenes-pago-directas`): egreso sin proveedor ni facturas con beneficiario libre, grilla de gastos contra cuentas contables mediante el buscador compartido, valores entregados y preview del asiento; aplica las mismas validaciones y el mismo permiso de número manual que la orden de pago de proveedor.
- feat(pagos): pantalla **Traza contable** (`TRAZA_CONTABLE_ROUTES`, `/traza-contable`): resuelve la orden de pago por prefijo/número o por id de movimiento, analiza el diff entre los asientos propuestos y los existentes (`GET /pagos/trazaContable/{id}`, sin escribir) y reconstruye la traza de forma idempotente (`POST /pagos/trazaContable/{id}/reconstruir`); exige marcar «Forzar» cuando un asiento se comparte y `pagos.traza.reconstruir` para reconstruir.
- feat(pagos): pantalla **Asignación de costos** (`COSTOS_ROUTES`, `/costos`): facturas con saldo asignable por proveedor y rango, artículos de la factura, ubicación desde el catálogo de vínculos (`/ubicacionArticulo/`), importe por porcentaje o por el resto pendiente, preview con validación por fila y envío a `POST /costo/addAsignacion` con resultado individual.
- feat(pagos): pantalla **Valores de OP** (`VALORES_ROUTES`, `/valores`): consulta de los valores de una orden de pago, alta de valores nuevos (`POST /compra/addValores/{id}`), anulación con fecha contable de anulación (`GET /compra/anulateValor/{valorMovimientoId}/{fecha}`) y eliminación (`DELETE /compra/deleteValor/{valorMovimientoId}`); las operaciones destructivas siempre piden confirmación y usan `pagos.valores.anular` y `pagos.valores.eliminar`.
- feat(pagos): pantalla **Anulaciones** (`ANULACIONES_ROUTES`, `/anulaciones`): anula/elimina comprobantes mediante `DELETE /compra/comprobante/{id}` y anula órdenes de pago con `GET /compra/anulateOPago/{id}` sin borrar los registros; permite buscar por proveedor y rango, por id de movimiento o por prefijo/número, muestra los motivos cuando el core rechaza (`409`) y exige confirmación explícita. Anular una OP exige `pagos.comprobantes.anular_op` cuando el backend marca el privilegio.
- feat(pagos): ítems de menú **Órdenes de Pago, Órdenes de Pago Directas, Traza Contable, Asignación de Costos, Valores de OP, Anulaciones y Facturas de compras**, con las rutas protegidas por `permisoGuard` (`pagos.orden_pago.consultar|crear|anular`, `pagos.traza.consultar`, `pagos.costos.asignar`, `pagos.valores.editar` y `pagos.factura.consultar`).
- test(pagos): specs de servicio y de componente para el circuito nuevo: factura de compra (buscador de proveedor, comprobante `<select>`, fechas, artículos y alta con la sede de la sesión), orden de pago y orden directa (catálogos, rango de facturas, valores, preview, bloqueo por descuadre, `422` del core y número manual por permiso), traza contable (análisis, «Forzar» y reconstrucción), asignación de costos (facturas, artículos, ubicación, porcentaje y validación por fila), valores de OP (alta, anulación y eliminación con confirmación) y anulaciones (`409`, modo OP y permiso de privilegio).

### Requisitos

- Core con `/api/tesoreria/core/envio/chequera/**` (padrón `vw_chequera_alta`, jobs `CAPTURAR_CORREOS`, `EXTENDER_DEBITOS` y `MAILING`, acuse asincrónico del servicio de correo) y permisos `chequeras.envio.consultar` y `chequeras.envio.ejecutar`.
- Core con `/api/tesoreria/core/asientoManual/**`, `/asientoApertura/**` y `/asientoCierre/**` y permisos `contable.asiento_manual.consultar|crear|importar|eliminar`, `contable.asiento_apertura.calcular|generar` y `contable.asiento_cierre.calcular|generar`.
- Core con `/api/tesoreria/core/pagos/factura/**`, `/pagos/ordenPago/**`, `/pagos/ordenPagoDirecta/**`, `/pagos/trazaContable/**`, `/costo/addAsignacion`, `/compra/**`, `/proveedorMovimiento/**` y los catálogos `/valor/`, `/bancaria/`, `/ubicacionArticulo/` y `/articulo/search`.
- Permisos `pagos.factura.consultar|crear`, `pagos.orden_pago.consultar|crear|anular|numero_manual`, `pagos.traza.consultar|reconstruir`, `pagos.costos.asignar`, `pagos.valores.editar|anular|eliminar` y `pagos.comprobantes.anular_op`.

## [0.53.1] - 2026-11-19

### Fixed

- fix(chequeras): al retomar una chequera existente en el paso 1 del wizard de emisión individual, `usarSerie()` ahora preselecciona el **tipo de arancel** de la serie (`SerieEmision.arancelTipoId`), replicando el precargado del combo en el legacy (`frmImpChequera:1040`); el paso 2 arrancaba sin arancel y la emisión fallaba.
- fix(chequeras): el paso a confirmación valida que haya un tipo de arancel elegido y muestra «Seleccione el tipo de arancel» en lugar de enviar el borrador con `arancelTipoId` vacío.
- test(chequeras): `emision-individual.spec.ts` verifica que al usar una serie se fija su `arancelTipoId` y que `crear` recibe ese arancel junto con `chequeraSerieId`.

## [0.53.0] - 2026-11-18

### Added

- feat(chequeras): pantalla **Chequeras incompletas** (`libs/feature-chequeras/src/lib/emision/incompletas`) migrada de `frmIncompletas`, en `/emision/incompletas`. Filtra por **lectivo, sede, unidad académica y clase de chequera** (cuatro `<select>` alimentados por `/lectivo/reverse`, `/geografica/`, `/facultad/disenho/{lectivo}/{sede}` y `/clasechequera/`), con la opción «Sólo no enviadas», y lista las series del padrón `/chequeraSerie/incompletas/{lectivo}/{facultad}/{sede}/clase/{clase}` con documento, persona, tipo de chequera, tipo de arancel, número y estado de envío.
- feat(chequeras): reparación en **dos etapas como job del core**: «Generar borradores» (`POST /emision/chequera/incompletas/borradores`) completa las cuotas faltantes sin tocar la chequera y luego «Emitir» (`POST /emision/chequera/incompletas/job/{jobId}/emision`) escribe la chequera, con selección opcional de borradores (sin selección se emiten todos), progreso por polling cada 1,5 s, resumen ok/omitidas/errores/pendientes, detalle de omitidas y errores, y cancelación.
- feat(chequeras): **impresión del borrador** antes de emitir contra `tesoreria-sender` (`GET /chequera/borrador/{borradorId}`, `EntregaService.descargarBorrador`): PDF con la leyenda BORRADOR, sin código de barras ni datos de pago. Disponible en el paso de confirmación del wizard, en **Borradores pendientes** y en la tabla de borradores generados de Chequeras incompletas.
- feat(chequeras): **Borradores pendientes** se agrupa por unidad académica y sede, y muestra persona (apellido y nombre), documento, tipo de chequera y lectivo en lugar de los códigos sueltos. `BorradorChequera` suma `personaApellido`, `personaNombre`, `lectivoNombre`, `geograficaId` y `geograficaNombre`.
- feat(chequeras): ítem de menú **Chequeras incompletas** en el grupo Emisión con `permiso: 'chequeras.incompletas.consultar'` y ruta con `permisoGuard('chequeras.incompletas.consultar')`; las acciones de generar y emitir usan `*uiPermiso` con `chequeras.incompletas.generar`.
- test(chequeras): `impresion-borrador.spec.ts` (204 sin cuotas adeudadas y traducción de `409`/`404`), `borradores-pendientes.spec.ts` (agrupación por facultad y sede, datos de persona/tipo/lectivo e impresión) e `incompletas.spec.ts` (los cuatro filtros son `<select>` con opciones del servicio, sin `input[type=number]`, listado del padrón y acciones ocultas sin permiso).
- feat(contable): pantalla **Sumas y saldos** (`/consultas/sumas-saldos`, menú **Consultas › Sumas y saldos**) en `apps/contable/src/app/consultas/sumas-saldos`: se elige el **ejercicio** de una lista (`GET /ejercicio/`, por defecto el vigente) y las fechas desde/hasta con `<ui-input-fecha>`, acotadas a ese ejercicio. «Consultar» llama a `POST /balance/sumasysaldos/consulta` del core y muestra una fila por cuenta imputable (saldo inicial, débitos, créditos, saldo deudor y acreedor) y los totales tal cual los devuelve el core, sin recalcular. Un buscador por número o nombre y «Ocultar cuentas sin importes» sólo filtran lo mostrado.
- feat(contable): «Exportar a Excel» con `GET /balance/sumasysaldos/{desde}/{hasta}` del core (mismo cálculo que la consulta).
- test(contable): `sumas-saldos.spec.ts` con el contrato de UI (ejercicio en un `<select>` alimentado por el servicio, fechas con `ui-input-fecha`), el pedido, el rechazo de fechas fuera del ejercicio, los totales, el filtro, el error del core y el Excel.

### Requisitos

- Core con `/api/tesoreria/core/emision/chequera/incompletas/**` y el padrón `vw_chequera_incompleta`, con las etapas `BORRADORES` y `EMISION` del job.
- `tesoreria-sender` con `GET /chequera/borrador/{borradorId}` (responde `204` cuando el borrador no tiene cuotas adeudadas y `409`/`404` cuando no se puede imprimir).
- Permisos `chequeras.incompletas.consultar` y `chequeras.incompletas.generar`.

## [0.52.0] - 2026-11-17

### Added

- feat(contable): **Asiento de ingreso** (`libs/feature-contable/src/lib/asiento-ingreso`) migrado de `frmAsientoIngreso`: fecha de acreditación y tipo de pago, totales debe/haber con aviso de descuadre, lista de **Registrados**, grilla de **Cuentas Faltantes**, detalle del asiento y **Regenerar Ingresos**.
- feat(contable): **Regenerar Masivo** por rango de fechas como job del core, con progreso por polling, resumen por día, errores por tarea y cancelación; botón «Duplicar rango» (equivalente al `>` del legacy).
- feat(contable): ruta `/asientos/ingreso` y grupo **Asientos › Ingreso** en el menú, con `permisoGuard('contable.asiento_ingreso.consultar')`; las acciones usan `*uiPermiso` con `contable.asiento_ingreso.regenerar` y `.masivo`.
- test(contable): contrato de UI (tipo de pago como `<select>` alimentado por el servicio, tres `<ui-input-fecha>`, faltantes visibles, acciones ocultas sin permiso y polling que termina en estado final).

### Requisitos

- Core con `/api/tesoreria/core/asientoIngreso/**` y tablas `contable_asiento_ingreso_job*` (V425).
- Permisos `contable.asiento_ingreso.consultar|regenerar|masivo`.

### Notes

- «Ver Import/Cuentas» y «Ver Import/Cuentas-R» **no** se publican: los reportes Crystal quedan para una fase posterior.

## [0.51.0] - 2026-11-17

### Added

- feat(chequeras): módulo **Emisión** (`libs/feature-chequeras/src/lib/emision`) con el wizard de emisión individual (migración de `frmImpChequera`): paso 1 persona/chequera, paso 2 cuotas/beca/mails, paso 3 confirmación y paso 4 entrega.
- feat(chequeras): edición de cuotas (vencimientos e importes), “Calcular/Limpiar beca”, “Completar faltantes” con fuente diseño/plantilla/guardadas, “Aplicar P.A. (10 días)”, HPUM, código de barras y copia a facultad.
- feat(chequeras): entrega posterior sin reemitir: descarga de PDF y envío por correo contra `tesoreria-sender`.
- feat(chequeras): pantalla de **Borradores pendientes** con abrir y descartar, y rutas `/emision`, `/emision/individual`, `/emision/individual/:borradorId`, `/emision/borradores`.
- feat(chequeras): grupo **Emisión** en el menú con permisos `chequeras.emision.individual`.

### Requisitos

- Core con `/api/tesoreria/core/emision/chequera/**` y tablas `chequera_borrador*` (V423).
- Permiso `chequeras.emision.individual` (y `chequeras.emision.forzar` para el override de deuda).

### Fixed

- fix(chequeras): el paso 1 del wizard de emisión reemplaza el campo numérico de lectivo por un **desplegable con los lectivos del sistema** (`GET /lectivo/reverse`), con el más nuevo preseleccionado, igual que en Consultas › Detalle de cuotas. El lectivo elegido se conserva al abrir un borrador y el contexto se recarga al cambiarlo; `EmisionService.lectivos()` y su test cubren la carga.
- fix(chequeras): la **chequera nueva** del paso 1 ya no pide facultad y tipo de chequera por número. Ahora son desplegables alimentados por las vistas de diseño de la sede del usuario (`/facultad/disenho/{lectivo}/{sede}` y `/tipochequeralectivosede/disenho/{fac}/{lec}/{sede}`), con la sede mostrada como dato de sesión. Si no hay diseño cargado, el botón «Crear borrador» queda deshabilitado con el motivo a la vista.
- fix(chequeras): el **curso** deja de ser un `input[type=number]` editable; se muestra como dato de la chequera y, si no está, se resuelve por la inscripción al emitir (el backend devuelve `SIN_CURSO` si no puede).
- test(chequeras): `emision-individual.spec.ts` fija el contrato de UI del paso 1: lectivo como `<select>` con las opciones del catálogo (sin `input[type=number]`), facultad y tipo desde las vistas de diseño, y curso como texto de sólo lectura. `emision.service.spec.ts` cubre los endpoints de los dos catálogos nuevos.
- fix(chequeras): el wizard de emisión muestra **en qué paso está** («Paso N de 4 · …» y un indicador con el paso activo resaltado y los completados tildados).
- fix(chequeras): la tabla de chequeras del lectivo recupera los datos del legacy: **sede**, **arancel**, **última emisión** y **estado de baja**. Una chequera de baja se marca en rojo, muestra la fecha y el motivo, y no ofrece «Editar / emitir».
- fix(chequeras): el paso 1 del wizard muestra el **mail institucional** del domicilio junto al personal y al pagador, con su indicador de formato (sólo lectura), como en el legacy. El test del paso 1 cubre el valor y el label.
- fix(chequeras): la **confirmación** de la emisión deja de mostrar códigos sueltos: muestra el nombre de la **facultad** y del **tipo de chequera** que devuelve el core en el borrador (`facultadNombre`/`tipoChequeraNombre`, con el código como respaldo) y la **alternativa** como `id · título`. Tests nuevos para los nombres y para el respaldo por código.
- fix(chequeras): el paso 2 muestra la **facultad** y el **tipo de chequera por nombre** en el encabezado del borrador (con el código como respaldo si el core todavía no los envía).
- fix(chequeras): en el paso 2 las cuotas **pagadas, de baja, compensadas o manuales de la chequera real** ya no se pueden editar: la fila dice «No editable» en lugar de «Editar» y `seleccionarCuota` lo rechaza con un aviso, siguiendo el legacy. El candado lo decide el core (`CuotaDto.editable`) y además rechaza los cambios reales con `409 CUOTA_INMUTABLE`.
- fix(chequeras): **«Incluir código de barras» arranca destildado** en el borrador, como el legacy (`chkCodigoBarras = 0`); el core también crea el borrador con `incluyeBarras = false` cuando el pedido no lo envía.
- fix(shared-api, ui-layout): el **botón atrás del navegador** deja de devolver pantallas privadas ya cerradas. El logout del shell y del aviso de inactividad navegan a `/login` con `replaceUrl: true`, y el 401 del interceptor hace lo mismo (el login ya lo hacía). Al volver, el `authGuard` resuelve a `/login?returnUrl=…` sin rebotes.
- feat(shared-api): guard reutilizable **`confirmarSalida(pregunta)`** (`canDeactivate`) para pantallas con cambios sin guardar. Aplicado al wizard de emisión de chequeras: si hay un borrador abierto en los pasos 2/3, salir (enlace o atrás) pide confirmación. Tests del guard y de `hayCambiosSinGuardar()`.

## [0.50.0] - 2026-11-13

### Added

- feat(contable): nuevo grupo desplegable **Consultas** en el menú (solo encabezado, sin pantalla propia) con la consulta **Mayor** como hijo (`/consultas/mayor`, `MayorComponent` en `apps/contable/src/app/consultas/mayor`), con `authGuard` y `usuarioInternoGuard`. Sin clave de permiso nueva.
- feat(contable): el Mayor se consulta por **una cuenta**, un **rango de cuentas** o **cuentas elegidas**, entre dos fechas que pueden cruzar ejercicios (`POST /balance/mayor/consulta`). Muestra, por cuenta, saldo inicial, movimientos (con ejercicio por línea), totales y saldo final tal como los devuelve el core, sin recalcular. Cuando el core rechaza el pedido (`409`/`404`/`400`) muestra su `message`.
- feat(contable): **Exportar a Excel** con el mismo pedido contra report (`POST /report/contable/mayor/excel`, archivo `mayor.xlsx`) y **Exportar a PDF** (`POST /report/contable/mayor/pdf`, archivo `mayor.pdf`). Mientras genera, el botón dice «Generando…» y no admite pedidos duplicados; si report responde con error se muestra su `message`.
- feat(contable): `MayorService` (consulta, Excel y PDF).
- test(contable): `mayor.spec.ts` con casos con ficha.
- feat(pagos): botón **Imprimir** en el detalle del comprobante, junto a «Anular comprobante», y también por fila del listado (imprime el comprobante de esa fila aunque haya otro seleccionado). Pide a `report-service` (`GET /api/tesoreria/report/contable/comprobante/{proveedorMovimientoId}/pdf`) el PDF del comprobante y lo abre en una pestaña nueva. Está habilitado para cualquier comprobante y no exige permiso específico: qué se puede imprimir lo decide el servidor (hoy, órdenes de pago; con otro comprobante `409 COMPROBANTE_NO_SOPORTADO` y se muestra su mensaje). La pestaña se abre en el clic y recibe el PDF al llegar, para que el navegador no la bloquee; si el pedido falla se cierra y se muestra el `message` de report (`404`, `409`, `502`). Muestra «Generando…» y no admite pedidos duplicados.
- feat(pagos): `ComprobantesImpresionService` (`data-access/comprobantes-impresion.service.ts`) con `imprimirComprobante()`, que deriva la URL de report de la base del core como el Mayor, y el helper `mensajeDeErrorBlob`.
- feat(ui-layout): nueva directiva standalone `[uiStickyFooter]` (`StickyFooterDirective`) que convierte un contenedor en **barra de acciones fija al pie**: aplica la clase de tema `.um-sticky-footer` (`position: sticky` con `bottom: 0`, borde superior, fondo blanco translúcido con desenfoque y layout flex que envuelve en pantallas angostas). No tapa el final del contenido como `position: fixed` y las utilidades del consumidor pisan la capa de componentes. Se extrajo de **Control del Período** de `haberes-frontend` para reutilizarla; el uso previsto es comprobantes del módulo de pagos. Se exporta desde `@tesoreria/ui-layout`.
- test(ui-layout): `sticky-footer.directive.spec.ts` (aplica `um-sticky-footer`, conserva contenido, id y clases propias del consumidor).
- test(pagos): `comprobantes-imprimir.spec.ts` (pestaña abierta en el clic, `409` con `message`, doble clic, pestaña bloqueada, sin selección, impresión desde una fila).

### Changed

- docs(ui-layout): `libs/ui-layout/README.md` deja de ser el texto genérico de Nx y documenta la directiva `[uiStickyFooter]`, sus requisitos (`position: sticky`, último elemento del contenido que scrollea, sin ancestro con `overflow: hidden`/`auto`) y su ejemplo de uso.
- chore(pagos): se eliminó `data-access/comprobantes-impresion.service.spec.ts`, que era una copia del servicio con extensión `.spec.ts` (no contenía pruebas), y se renombró `comprobantes-imprimir.spec.ts.ts` a `comprobantes-imprimir.spec.ts`. `tsconfig.spec.json` ya no lista ese archivo por nombre: lo cubre el glob `src/**/*.spec.ts`.

### Requisitos

- Core con `POST /balance/mayor/consulta` (`MayorService.consultar`).
- report con `POST /contable/mayor/excel`, `POST /contable/mayor/pdf` y `GET /contable/comprobante/{proveedorMovimientoId}/pdf`.
- `soloGrupo` en `ShellMenuItem` (`@tesoreria/ui-layout`) para el encabezado desplegable sin pantalla propia.
- `package.json`, `package-lock.json` y `README.md` pasan a **0.50.0**. El CHANGELOG queda con una sola sección por versión: se corrigieron los encabezados duplicados `0.46.0` y `0.44.0` que dejó la resolución de conflictos de la rama del Mayor.

## [0.49.0] - 2026-11-11

### Added

- feat(pagos): nueva lib `@tesoreria/feature-pagos` (`type:feature`, `scope:pagos`) con `PAGOS_ROUTES` y la pantalla **Comprobantes de proveedor** en `/comprobantes` de la app `pagos`, montada con `loadChildren` y protegida por `authGuard`, `usuarioInternoGuard` y `permisoGuard('pagos.comprobantes.consultar')`. El ítem «Comprobantes» del menú declara el mismo permiso.
  - Filtro por proveedor con `<ui-buscador-proveedor>` y rango de fechas (inicial: hoy − 180 días a hoy), con un botón «›» que copia «Desde» en «Hasta». Sin filtro de sede (`geograficaId = 0`), igual que el formulario legacy que forzaba ese valor y mostraba todas las sedes.
  - Listado con Total, A Cta, Saldo y estado por fila (**Anulado**, **Con costos** o **Anulable**), más un detalle del comprobante: pagos aplicados cuando es factura y valores (concepto, número, emisión, importe, titular y cuenta) cuando es orden de pago.
  - Anulación con modal de confirmación y aviso explícito de que elimina el comprobante y sus asientos contables. El botón exige `pagos.comprobantes.anular` (`*uiPermiso`) y `puedeAnular`, que respeta `anulacion.habilitada` del backend y, cuando el comprobante es orden de pago (`requierePrivilegioOp`), exige además `pagos.comprobantes.anular_op`.
  - Los motivos que devuelve el backend se traducen con `textoMotivo` (`YA_ANULADA`, `COSTOS_ASIGNADOS`, `REQUIERE_PRIVILEGIO_OP`); un código sin texto se muestra crudo para no ocultar el motivo. Un `409` mantiene el modal abierto con la lista de motivos; cualquier otro error cierra el modal y muestra `mensajeDeError`.
  - `ComprobantesService` consume `GET /proveedorMovimiento/proveedor/{proveedorId}/{desde}/{hasta}/{geograficaId}`, `GET /proveedorMovimiento/{id}/detalle` y `DELETE /compra/comprobante/{id}`. Las fechas se normalizan al día completo en UTC (`T00:00:00Z` / `T23:59:59Z`).
- test: `libs/feature-pagos/src/lib/data-access/comprobantes.service.spec.ts` (URLs, métodos `GET`/`DELETE` y normalización de fechas a día completo en UTC).
- feat(ui-layout): nuevo `ui-input-fecha` (`InputFechaComponent`) que muestra **siempre** `dd/mm/aaaa` sin depender del locale del navegador ni del sistema. Es `ControlValueAccessor` y `Validator`, así que el formulario sigue recibiendo ISO `yyyy-MM-dd` (o `''`) y una fecha inexistente produce el error `fechaInvalida`. Formatea mientras se escribe (`31122026` → `31/12/2026`) conservando la posición del cursor, mantiene el calendario nativo oculto (`showPicker` con fallback a click) y admite binding directo con `[valor]`/`(valorChange)` y `[disabled]`.
- test: specs de `fecha-input.util` y de `InputFechaComponent` (formato al escribir, dígitos sin barras, fecha inexistente, vacío sin error, selección en calendario, binding directo, disabled y render del texto formateado).

### Changed

- refactor(ui): las fechas de **Facturas Pendientes** (app `pagos`), de **Cobranzas** (baja de chequera, generar, importar y pago manual) y de **Pedidos de compra** (consulta, alta y recepción) usan `ui-input-fecha` en lugar de `<input type="date">`. El valor de los formularios no cambia: sigue siendo ISO.
- docs: `README.md`, `docs/architecture.md`, `AGENTS.md` y `libs/feature-pagos/README.md` registran `feature-pagos` y `ui-input-fecha`. `package.json` y `README.md` pasan a **0.49.0**.

### Requisitos

- Core con los endpoints `GET /proveedorMovimiento/proveedor/{proveedorId}/{desde}/{hasta}/{geograficaId}`, `GET /proveedorMovimiento/{id}/detalle` y `DELETE /compra/comprobante/{id}`.
- Claves `pagos.comprobantes.consultar`, `pagos.comprobantes.anular` y `pagos.comprobantes.anular_op` registradas en `tesoreria-core/src/main/resources/permisos.yaml`. Sin `pagos.comprobantes.consultar`, el ítem del menú y la ruta quedan ocultos; sin `pagos.comprobantes.anular`, el botón de anulación no se muestra (fail-closed).

## [0.48.0] - 2026-11-10

### Added

- feat(contable): pantalla **Cuentas bancarias** (#98) en la app `contable`, ruta `/cuentas-bancarias` e ítem «Cuentas bancarias» en el menú. Usa `/bancaria` del core por el gateway: necesita el alias `/api/tesoreria/core/bancaria` (UM.tesoreria.core-service#515). No confundir con la tabla `cuentasBancarias`.
  - Lista con búsqueda local por banco, número, titular, CBU, CUIT (con o sin guiones) o cuenta contable.
  - Alta con banco, número, CBU, titular, CUIT y cuenta contable. La cuenta contable es obligatoria y se elige con `<ui-buscador-cuenta-contable>`.
  - Edición con `GET /bancaria/{id}` y un `PUT` que manda solo los campos que cambiaron, más `updated` como precondición. Nunca manda `proveedorId`: el core conserva `cub_prv_id`.
  - Validación inmediata de formato: textos de hasta 64 caracteres, CBU de 22 dígitos y CUIT de 11 dígitos con o sin guiones. En la edición, CUIT y CBU se validan solo si cambian: un valor histórico inválido no bloquea la edición de otros campos. Los dígitos verificadores y latin1 los controla el core.
  - Errores del core en el modal (`mensajeDeError`). Con `409 CAMBIO_CONCURRENTE`, la pantalla relee la cuenta y avisa. Con `404`, cierra el modal, avisa y recarga la lista. Con `403`, la pantalla no agrega aviso propio (lo muestra la franja del shell).
  - Baja: antes de confirmar, la pantalla consulta `GET /bancaria/{id}/uso`. Una cuenta libre pide confirmación. Una cuenta con valores o movimientos de libro banco no se puede borrar y la pantalla explica los conteos. Un `409 EN_USO` en el `DELETE` muestra el mensaje del core.
  - Límite de 30 s en cada pedido. Si el alta no responde, o el gateway responde `502`, `503`, `504` o nada, la pantalla cierra el modal, avisa que no se pudo confirmar si la cuenta quedó guardada y recarga la lista: así un segundo clic no duplica la cuenta. Si la edición no responde, avisa que no se pudo confirmar si los cambios quedaron guardados (el core puede aplicarlos tarde). Si la edición o la baja terminan con `502`, `503`, `504` o sin respuesta, la pantalla también avisa que no se pudo confirmar el resultado; la baja recarga la lista. Si la recarga también falla, el aviso lo dice y ofrece «Reintentar»; una recarga posterior que funciona quita esa parte del aviso. Después de una edición incierta, la lista se recarga y un `409` siguiente avisa que la cuenta cambió «quizás por su guardado anterior», sin culpar a otra persona.
  - Mientras guarda, el formulario y el botón de la cuenta contable quedan bloqueados. Escape cierra el modal también con el foco en un campo. Con el modal abierto, los botones de la lista no hacen nada. Un clic en el fondo cierra el modal solo si empieza y termina en el fondo: seleccionar texto con el mouse no lo cierra.
  - Si la lista no carga, el aviso ofrece «Reintentar» y la tabla dice «La lista no está disponible.» en lugar de «No hay cuentas bancarias cargadas.».
  - Sin permiso nuevo: la ruta usa `authGuard` y `usuarioInternoGuard`, como Ejercicios.
- feat: nueva lib `@tesoreria/feature-contable` (`type:feature`, `scope:contable`) con `CUENTAS_BANCARIAS_ROUTES`, montada con `loadChildren`. La pantalla queda en un chunk lazy propio.
- test: `libs/feature-contable/src/lib/cuentas-bancarias/cuentas-bancarias.spec.ts` (48 casos): alta (también con `502`/`503`/`504`/sin respuesta), `PUT` parcial sin `proveedorId`, CUIT y CBU históricos, cuenta histórica sin cuenta contable, formulario bloqueado al guardar, «Reintentar», `CUENTA_REQUERIDA`, `CUIT_INVALIDO`, `CBU_INVALIDO`, `CAMBIO_CONCURRENTE`, `404`, baja libre y bloqueada, `EN_USO`, `403` y límites de 30 s.
- docs: `README.md`, `docs/architecture.md` y `AGENTS.md` registran `feature-contable`. `package.json` y `README.md` pasan a **0.48.0**.

### Requisitos

- Core con el alias `/api/tesoreria/core/bancaria` en `BancariaController` (UM.tesoreria.core-service#515). Sin el alias, el gateway responde `404` y la pantalla no carga.
- Tabla `gestion_escritura_historial` (UM.tesoreria.core-service#404) aplicada en el ambiente. Sin la tabla, la lista carga pero el alta, la edición y la baja fallan (el core revierte la escritura). Hoy solo existe en dev.

## [0.47.0] - 2026-11-09

### Changed

- feat(gastos): la pantalla de **Gastos** (`libs/feature-gastos`, compartida por `compras`, `pagos` y `administrador`) se alinea con `frmGasto` de VB6 y con las reglas de core 8.0.0+ (#405), en el marco de #93. La **cuenta Directa/Puente pasa a ser opcional** (sin cuenta se manda `null`, como en VB6). El **nombre sigue siendo obligatorio** y ahora se rechaza también si sólo tiene espacios («Falta el nombre del gasto.»). El alta crea el gasto con `habilitado: 1` (VB6 lo creaba con `0`; ninguna lectura filtra por ese campo).
- feat(gastos): si el alta responde `409`, la pantalla lee `GET /articulo/{id}`. Si ese número ya tiene el mismo gasto (nombre, tipo, cuenta y directo), el alta anterior quedó guardada: cierra el modal y avisa «El gasto N.º {id} ya estaba guardado.». Si es otro gasto, pide un número nuevo con `GET /articulo/new`, conserva los datos y avisa para volver a guardar. Si la lectura falla, conserva el número y avisa «No se pudo confirmar si el gasto quedó guardado; vuelva a intentar.», para no duplicar el gasto.
- feat(gastos): al editar, vaciar la cuenta de un gasto que tenía cuenta no llama a la API y avisa «La cuenta no se puede quitar; elija otra o deje la actual.» (el `PUT` toma `null` como «sin cambios»).
- feat(gastos): mientras se guarda, el modal no se cierra (fondo, Esc, cruz y Cancelar). El botón dice «Guardando…» o «Comprobando…». Cada pedido del guardado tiene un límite de 30 s: en el alta se conserva el número y se avisa que no se pudo confirmar; en la edición se avisa «El servidor no respondió; vuelva a intentar.».
- feat(gastos): con el modal abierto, los avisos se muestran dentro del modal, fijos entre el encabezado y el formulario (`role="alert"`): error (`um-alert-error`) y advertencia (`um-alert-warn`) quedan hasta volver a guardar o cerrar; éxito (`um-alert-success`) se borra a los 5 s. Asignar una ubicación a un gasto sin guardar avisa «Guarde el gasto antes de asignarle ubicaciones.».
- feat(shared-api): nuevo `mensajeDeError(err, generico)` en `@tesoreria/shared-api`. Lee el `detail` de un `ProblemDetail` y, si no viene, el `message`. Gastos lo usa al guardar, asignar y eliminar (un `409` de baja muestra el motivo y no da la baja por exitosa). `feature-proveedores` lo reexporta en lugar de su versión, que sólo leía `message` y por eso mostraba el texto genérico con la fachada `compras`.
- test: `apps/compras/src/app/gastos/gastos.spec.ts` (alta sin cuenta, nombre vacío, `PUT` parcial, cuenta vaciada, las tres ramas del `409` en alta, aviso dentro del modal, modal bloqueado al guardar, límite de 30 s, baja con `409`, asignación sin guardar y con error), `libs/shared-api/src/lib/http-error.spec.ts`, dos casos de Proveedores con `{ detail }`, el `403` y el error de conexión en la lista de Gastos, y la cancelación entre página y búsqueda.
- feat(gastos): con un `403` al cargar la lista, la pantalla ya no muestra «Error de conexión con el servidor.». El aviso lo da sólo la franja del shell (`AccesoDenegadoService`), sin duplicarlo.
- fix(gastos): los avisos de la página se dibujan en el momento (la app es zoneless); antes el aviso de éxito podía borrarse antes de verse.
- fix(gastos): cargar la lista o buscar cancela el pedido de lista anterior. Antes, si la página 0 (unos 5 s) llegaba después de una búsqueda (unos 3 s), reemplazaba los resultados de la búsqueda.
- docs: `TODOS.md` registra pasar los otros lectores de `detail` a `mensajeDeError`. `package.json` y `README.md` pasan a **0.47.0**.

### Fixed

- fix(gastos): **editar un gasto ya no borra sus otros datos**. El `PUT /articulo/{id}` mandaba el artículo completo con `descripcion: ''`, `unidad: ''`, `precio: 0`, `habilitado: 0`, etc.; desde core 8.0.0 el `PUT` aplica cualquier valor explícito, así que esos valores pisaban lo guardado. Ahora manda sólo `nombre`, `numeroCuenta`, `directo` y `tipo`.

## [0.46.0] - 2026-11-09

### Added

- feat(administrador): la pantalla **Autorizantes de envío** consume el contexto independiente
  `compras/autorizanteEnvio` del core: `GET`/`PUT /usuario/{usuarioId}` para leer y reemplazar el
  conjunto, y `POST`/`DELETE` por dependencia disponibles en el servicio. Los cambios se acumulan
  en un borrador local y se persisten juntos con **Guardar cambios**; **Descartar** vuelve al
  conjunto original. `AutorizanteDependencias` pasa de `autorizanteId` a `usuarioId`.
- test(administrador): spec de `AutorizantesEnvioComponent` con carga del conjunto, guardado
  múltiple en un solo `PUT`, no-op sin cambios y descarte.

### Changed

- feat(administrador): el acceso a la pantalla y el ítem del menú pasan de `administradorGuard`
  a `permisoGuard('compras.autorizantes.configurar')`, para que un administrador de compras pueda
  gestionarla sin ser administrador del sistema.
- docs: `docs/architecture.md` documenta la pantalla con su permiso y el contexto
  `compras/autorizanteEnvio` del core (`usuarioId` + conjunto de dependencias).

## [0.45.0] - 2026-11-09

### Added

- feat(chequeras): nueva sección **Consultas** en `@tesoreria/feature-chequeras` (`consultaRoutes`, `/consultas/**`), montada con `loadChildren` y protegida por `authGuard` + `usuarioInternoGuard`. La pantalla `/consultas/detalle-cuotas` permite elegir un lectivo, ver las combinaciones facultad/sede con su cantidad de chequeras, seleccionarlas (checkbox maestro e «Invertir») y descargar un único ZIP con una planilla por fila.
- feat(chequeras): `DetalleCuotasService` consume `GET /lectivo/reverse`, `GET /chequeraSerie/resumen/lectivo/{lectivoId}` y `POST /api/tesoreria/report/chequeras/planilla/detalle/zip`; el formato viaja en mayúsculas (`HORIZONTAL`/`VERTICAL`) y las planillas las genera `tesoreria-report`.
- feat(chequeras): menú **Consultas**, home de la sección y tarjeta del dashboard, todas bajo el permiso `chequeras.consultas.detalleCuotas`.
- test(chequeras): specs de `DetalleCuotasService` y `DetalleCuotasFacultadSedeComponent`, más el smoke E2E `apps/chequeras-e2e/src/consultas.spec.ts` (sin sesión las rutas redirigen a `/login` con `returnUrl`).
- docs: `libs/feature-chequeras/README.md` y `docs/architecture.md` documentan la sección Consultas, sus rutas y contratos; `README.md` actualiza la versión **0.45.0**, la descripción de `feature-chequeras` y las insignias de tecnologías.
- feat(ui-layout): pipe **`umFecha`** (y el helper `formatearFechaUm`) para mostrar fechas siempre como `dd/MM/yyyy`; conserva `HH:mm` cuando el dato trae hora real (≠ `00:00`) y permite forzarla con `'siempre'` o quitarla con `'nunca'`. No depende del `LOCALE_ID` y no corre el día de un ISO sin zona (`...T00:00:00`).

### Changed

- fix(compras,administrador): las fechas de las pantallas de compras (lista de pedidos, bandeja de envío, revisión, presupuestos, formalización, recepción, consulta y detalle de pedido) y de la bandeja de **Solicitudes de acceso** usan el pipe `umFecha` en lugar de `date: 'short'`: se ven como `dd/MM/yyyy` y conservan la hora cuando el dato la trae.
- feat(compras): la **Bandeja de envío**, la **Revisión de compras**, la **Autorización de presupuesto**, la **Consulta de pedidos** y el **detalle del pedido** muestran al **Solicitante** como `nombre (login)`, con fallback al `solicitanteId`; el detalle agrega además **Dependencia** en la cabecera. Al aprobar o rechazar, la bandeja reemplaza la fila con el pedido que devuelve la acción, de modo que conserva la dependencia y el solicitante.
- feat(compras): la columna **Objeto / Bien / Servicio** reemplaza a «Bien / servicio» en la carga y el detalle del pedido, para dejar explícito que el ítem puede describir cualquiera de los tres.
- fix(administrador): la opción **Asignaciones de Chequeras** (menú, encabezado y enlace desde Usuarios) reemplaza a «Asignaciones», para distinguirla de la asignación de perfiles de autoridad.
- fix(administrador): el padrón de **Usuarios** se muestra en orden alfabético por login (nombre como desempate), tanto al listar como al buscar y después de un alta o una configuración.
- fix(compras): el filtro de estado de las bandejas sigue el orden del circuito (Borrador → Pendiente de envío → En revisión de compras → Pendiente de autorización de presupuesto → Autorizado) y deja los estados alternativos y terminales al final, en lugar de mezclarlos con el flujo principal.
- fix(compras): se elimina `PENDIENTE_ESTIMACION` del filtro y del circuito de la UI; el formulario y el detalle aclaran que el monto estimado es opcional y que lo cargará Compras durante la revisión. La etiqueta queda sólo para leer el historial previo.
- fix(compras): la **Bandeja de envío** muestra primero los pedidos urgentes y después el resto; dentro de cada grupo ordena del más antiguo al más nuevo por fecha.
- feat(compras,administrador): las pantallas muestran el **nombre del ejercicio** en lugar del `eje_id`. `EjerciciosService` (`@tesoreria/shared-api`) lee `GET /ejercicio/` una sola vez y cachea `id → nombre` (fallback `Ejercicio {id}`). En **Autoridades de presupuesto** los dos campos de ejercicio pasan a un select por nombre; los mensajes de límite (Autorización de presupuesto y detalle de pedido) y el campo **Ejercicio** del detalle de Orden de Compra usan el nombre.
- fix(administrador): al elegir un ejercicio en **Autoridades de presupuesto** se carga automáticamente su referencia; si no existe se muestra `0` con el aviso «Sin referencia cargada» y se elimina el botón **Cargar**.
- feat(administrador): la tabla de **Perfiles de autoridad** muestra en una columna **Usuarios** los usuarios asignados a cada perfil (nombre, con login en el tooltip y «Sin usuarios» cuando no hay). Consume `GET /compraAutoridadUsuario/asignaciones` y se refresca al asignar/quitar un perfil.
- feat(administrador): la **vista previa del límite** se calcula automáticamente al elegir el ejercicio (se elimina el botón «Calcular límite») y aclara que es una simulación. Se explicita que la asignación de perfiles es global y que el ejercicio sólo define la referencia.
- fix(administrador): la vista previa del límite llamaba a `/compraAutoridadUsuario/limite/{usuarioId}?ejercicioId=...` (405) en lugar de la ruta con el ejercicio en el path; ahora usa `/limite/{usuarioId}/{ejercicioId}` y muestra un error explícito si la consulta falla.
- refactor(compras): los servicios de `feature-pedido-compra` (`formalizacion`, `cotizacion-proceso`, `recepcion`) y la búsqueda de usuarios de `feature-administrador` dejan de usar query params: usan path variables o `POST /search` con body. Sin cambios funcionales.
- feat(administrador): la **vista previa de Presupuestos mínimos** ahora elige un ejercicio, carga su referencia real (la misma de Autoridades de presupuesto) y muestra una tabla con los tramos activos, la cantidad mínima a la izquierda y el tope a la derecha, con el rango de importes resultante. Avisa si falta la referencia o si no hay tramo sin tope. La misma prioridad (mínimo antes que tope) se aplica al formulario y a la tabla de tramos.
- feat(compras,administrador): la UI usa **Presupuestos** en lugar de **Cotizaciones** (menús, títulos, tablas y mensajes) y **Cantidad Presupuestos Mínima** en la configuración de tramos. Se mantienen rutas, permisos, endpoints y códigos técnicos.
- test(shared-api): spec de `EjerciciosService` (una sola petición, mapa `id → nombre` y fallback ante error).
- test(administrador): spec de `AutoridadesPresupuestoComponent` (carga automática, 404 → 0, limpieza de selección y descarte de respuestas viejas).
- test(administrador): spec de `CotizacionesMinimasComponent` (referencia por ejercicio, rangos resultantes, sin referencia y falta de tramo abierto).

## [0.44.0] - 2026-11-08

### Added

- feat(chequeras): nuevo módulo **Cobranzas** en `@tesoreria/feature-chequeras` (`cobranzaRoutes`, `/cobranzas/**`), montado por la app `chequeras` con `loadChildren` y protegido por `authGuard` + `usuarioInternoGuard`. La home agrupa las tarjetas por permiso y hay cinco pantallas: **Importar archivos** (PagoMisCuentas, PAGAR, Rapipago, Débito Directo, Débito VISA, PayPerTIC y Click de Pagos, con previsualización por línea, filtro «sólo problemas», selección de líneas, `permitirDuplicados` y período para PayPerTIC), **Importaciones** (historial por canal, no registrados, rechazos, reacreditación y eliminación con resumen), **Generar archivos** (previsualización, descarga del archivo y anulación/reprogramación de débitos), **Carga manual de pago** (alta y baja de pago con `ui-buscador-persona`) y **Baja de chequera** (alta y anulación de baja).
- feat(chequeras): servicios `CobranzaService`, `GeneracionService`, `PagoManualService` y `ChequeraConsultaService` sobre `/cobranza/**`, `/chequeraSerie`, `/chequeraCuota`, `/chequeraPago`, `/baja` y `/processBaja`, más los modelos de líneas, previsualizaciones, resultados, canales y cuotas/pagos. La lectura de archivos, el matching y la imputación quedan en el backend: el frontend sólo sube, muestra y confirma.
- feat(chequeras): dashboard propio (`DashboardComponent`) que reemplaza `NxWelcomeComponent`. El menú estrena el submenú colapsable **Cobranzas** con las claves `chequeras.cobranzas.importar`, `chequeras.cobranzas.generar`, `chequeras.cobranzas.pagoManual` y `chequeras.cobranzas.baja`, y deja de mostrar las entradas inexistentes `Emisión` y `Consultas`.
- feat(administrador): bandeja **`/solicitudes`** (`SolicitudesAccesoComponent`) para aprobar o rechazar pedidos de acceso, con observación por fila, doble envío bloqueado y el aviso de que aprobar no otorga la clave. `SolicitudAccesoService` (`@tesoreria/shared-api`) consume `POST /solicitudAcceso/`, `GET /solicitudAcceso/pendiente`, `GET /solicitudAcceso/usuario/{userId}` y `PUT /solicitudAcceso/{id}/resolver`.
- feat(ui-layout): modal **`ui-solicitar-acceso`** reutilizado por la pantalla `sin-acceso` y por el banner del shell; registra `userId`, clave, módulo y comentario sin modificar permisos.
- feat(ui-layout): aviso de inactividad **`ui-inactividad`** montado por `<ui-shell>` (25 minutos sin actividad y 2 minutos de gracia, configurables por `INACTIVIDAD_CONFIG`). Es no destructivo: ofrece «Seguir conectado» o «Cerrar sesión» y nunca expulsa al usuario por su cuenta.
- feat(ui-layout): directiva **`*uiPermisoAlguno`** para acciones que requieren al menos una de varias claves.
- feat(ui-layout): `ShellMenuItem.children` habilita submenús colapsables en escritorio y mobile, con `aria-expanded`/`aria-controls`, expansión automática del grupo activo y memoria en `localStorage` (`ui-shell:expanded-groups`). Los hijos también se filtran por `permiso` y un grupo sin hijos visibles desaparece completo.
- feat(shared-api): `AccesoDenegadoService` publica el último rechazo (`tipo`, `mensaje`, `clave`, `modulo`, `origen`) y deduplica reportes iguales dentro de 5 segundos.

### Changed

- feat(shared-api): `errorInterceptor` deja de tratar 401 y 403 igual. **401** cierra la sesión y navega a `/login?motivo=sesion-expirada&returnUrl=...`; **403** no toca la sesión ni navega: publica el aviso en `AccesoDenegadoService` con `detail`/`message`/`error` del body y extrae la clave de `Permiso requerido: <clave>`. Se excluyen `/auth/login` y `/permisoEfectivo/`.
- feat(shared-api): `permisoGuard`, `permisoAlgunoGuard`, `administradorGuard` y `usuarioInternoGuard` reportan el motivo de la denegación y siguen redirigiendo a la ruta pública `sin-acceso`; ninguno cierra la sesión.
- feat(ui-layout): `NoAccesoComponent` muestra el motivo y la clave faltante y ofrece **Volver**, **Ir al inicio**, **Solicitar acceso** y, como acción secundaria, **Cerrar sesión**. El shell muestra un `um-alert-warn` descartable ante un 403, con acceso directo a la solicitud.
- feat(ui-auth): el login compartido muestra «Tu sesión expiró. Volvé a ingresar para continuar.» cuando llega `motivo=sesion-expirada`.
- feat(permisos): el **Catálogo pasa a sólo lectura**: se eliminan el alta, la edición y la baja de claves y se agregan `POST /permiso/sync` en modo dry-run y aplicación, con `SyncPermisosResultado` (agregados, actualizados, retirados, sin cambios y claves afectadas). La fuente de verdad sigue siendo `permisos.yaml` del core.
- feat(externo-consulta): registra la ruta pública `sin-acceso` antes del wildcard, igual que el resto de las apps.
- test(chequeras): specs de `cobranza.service`, `generacion.service`, `pago-manual.service`, `chequera-consulta.service` y de los modelos, más el smoke E2E `apps/chequeras-e2e/src/cobranzas.spec.ts` (sin sesión cada ruta redirige a `/login` con `returnUrl`; una ruta desconocida cae en la home de Cobranzas).
- test(shared-api, ui-layout): casos nuevos en `error.interceptor.spec.ts`, `permiso.guard.spec.ts`, `inactividad.spec.ts`, `permiso-alguno.directive.spec.ts`, `no-acceso.spec.ts` y `ui-shell.spec.ts`.
- docs: `README.md` documenta `feature-chequeras`, las nuevas capacidades de `shared-api` y `ui-layout`, la versión **0.44.0** y las insignias de tecnologías; `docs/architecture.md` suma la estructura del módulo Chequeras y actualiza guards, denegación 403 y la bandeja de solicitudes; `libs/feature-chequeras/README.md` describe las pantallas y los canales actuales.

## [0.43.0] - 2026-11-04
 
### Added
 
- feat(contable): nueva pantalla **Ejercicios** (`/ejercicios`, `EjerciciosComponent` en `apps/contable/src/app/ejercicios`, entrada de menú «Ejercicios»), con `authGuard` y `usuarioInternoGuard`. Lista los ejercicios en el orden que entrega el core, con inicio y cierre en `dd/MM/aaaa` (sin corrimiento por zona horaria; el cierre de un año bisiesto se ve como `29/02`), estado Abierto/Bloqueado y órdenes contables.
- feat(contable): **alta** del ejercicio siguiente (`POST /ejercicio/` con cuerpo vacío: fechas, nombre y número los deriva el core), **baja** (`DELETE /ejercicio/{id}`) y **bloqueo/desbloqueo** (`PUT /ejercicio/{id}` con solo `bloqueado`, sin fechas, nombre ni órdenes contables). Cada acción pide confirmación, evita el doble envío y vuelve a leer el listado al terminar.
- feat(contable): cuando el core rechaza una operación (`409` con `{status, error, codigo, message}`: salto, duplicado, límite de alta, no es el último, no es futuro, en uso) la pantalla muestra su `message` y deja el listado como estaba. El botón de baja se ofrece en todas las filas a propósito: la regla la decide el core.
- feat(contable): `EjerciciosService` (`GET /ejercicio/`, `POST /ejercicio/`, `DELETE /ejercicio/{id}`, `PUT /ejercicio/{id}`).
- test(contable): `ejercicios.spec.ts` con 13 casos con ficha (listado y fechas, bisiesto, vacío, alta con confirmación, alta/baja rechazadas, baja, bloqueo y desbloqueo con cuerpo exacto, cancelar, doble envío, fallo de carga, error sin cuerpo).
> La pantalla no calcula fechas ni decide qué se puede crear o borrar, y no afirma qué operaciones frena el bloqueo: eso lo define y prueba el core.

## [0.15.0] - 2026-11-03
 
### Added
- **feat:** Nuevo endpoint `GET /api/tesoreria/report/contable/plan-cuentas/excel` que devuelve un `.xlsx` (`plan-de-cuentas.xlsx`) con todo el plan de cuentas del core ordenado por número: número de cuenta (como texto, para que Excel no lo pase a notación científica), nombre, sede, grado, integradora y visible. La primera fila queda fija y con filtro, para filtrar por sede o grado en Excel.
- Nuevos `GeneratePlanCuentasExcelUseCase`, puerto `PlanCuentasRepository`, clientes Feign `CuentaClient` y `SedeClient` (`GET /cuenta/` y `GET /geografica/` del core, este último para resolver el nombre de la sede) y adaptador, todo en el slice `hexagonal/contable`.
- Tests de `GeneratePlanCuentasExcelUseCaseImpl` (columnas, orden, sede, Sí/No, fila fija con filtro) y de `FeignPlanCuentasRepositoryAdapter`.
> El Excel no calcula ni valida nada del plan: presenta lo que informa el core. Trae siempre el plan completo; no recibe filtros.

## [0.41.0] - 2026-10-28
 
### Added
 
- feat(externo-consulta): el detalle de chequera del portal externo (`ChequeraDetalleModalComponent`) muestra la sección **«Materias inscriptas»**, debajo de la lista de productos. `ChequerasService.materiasInscriptas(chequera)` consume `GET /api/tesoreria/core/materiasInscriptas/{facultadId}/{tipoChequeraId}/{chequeraSerieId}`, un endpoint **aparte del estado de chequera** (así una fuente académica lenta no demora las cuotas): devuelve un elemento por fuente (`SIUM`, `GUARANI`) y `[]` si la chequera no es de grado. El modal lo pide en paralelo a las cuotas y la deuda (`cargarMaterias()`), y no espera su respuesta para mostrar el resto.
- feat(externo-consulta): cada fuente es un bloque con su etiqueta, la carrera (`plan / carrera`), el curso de la inscripción («Sin cursar» si es `0`, «—» si falta), las observaciones cuando existen y las materias agrupadas por curso y período (Anual, 1er Semestre, 2do Semestre, Sin período), en el orden que manda el core: el front no reordena. Una materia sin nombre se muestra como `materiaId - —`.
- feat(externo-consulta): `NO_DISPONIBLE` muestra «No se pudieron consultar las materias en {la facultad | Guaraní | <fuente>}.» y `SIN_INSCRIPCION` «Sin inscripción a materias en el lectivo.», sin botón de reintento propio. Una `fuente` o un `estado` desconocidos no rompen la pantalla: la fuente se muestra con su valor crudo y el estado se trata como `NO_DISPONIBLE`. Con la lista vacía, o un `404`, la sección no se renderiza; mientras carga tampoco; si la llamada falla (`5xx`, red) se muestra un aviso «Error N al cargar las materias inscriptas.» y las cuotas siguen visibles.
- feat(externo-consulta): modelos `MateriasEstado`, `CursoMaterias`, `PeriodoMaterias` y `MateriaInscripta` (`fuente`, `estado` y `periodo` como `string` para tolerar valores nuevos) y las utilidades `etiquetaFuente`, `etiquetaPeriodo`, `etiquetaCurso`, `etiquetaCursoInscripcion`, `estadoMaterias` y `leyendaMaterias`.
- test(externo-consulta): `chequeras/testing/materias-estado.fixture.ts` con el JSON de ejemplo del contrato de #481 (13 materias, datos ficticios); nuevos casos en `chequera-detalle-modal.component.spec.ts` (fixture completa en orden, datos nulos, sin nombre y sin curso, lista vacía, leyendas, valores desconocidos, dos fuentes, carga, fuente lenta que no demora las cuotas, error y 404 de materias, cambio de chequera y una llamada a cada endpoint), en `chequeras.service.spec.ts` (ruta del endpoint y respuesta nula) y en `chequeras.utils.spec.ts` (etiquetas). Cada test declara su ficha `protects / fails_when / no_claim`.
> Requiere un core con `GET /materiasInscriptas/...` (#481: #482 y #485 ya están; #487 lo conecta a SIUM). Hasta entonces el endpoint devuelve `[]` y la sección no aparece. Si el gateway no enruta `/api/tesoreria/core/materiasInscriptas/**`, la llamada falla y se ve el aviso de error. Cambio **aditivo** ⇒ incremento **minor** (`0.40.0` → `0.41.0`); la versión se vuelve a numerar al abrir el PR si `develop` avanzó. `docs/architecture.md` no cambia: no se agregan módulos, rutas ni dependencias.

## [0.40.0] - 2026-10-23

### Added

- feat(proveedores): la **cuenta contable pasa a ser opcional** en el alta y la edición de proveedores (`ProveedoresComponent`). `numeroCuenta` deja de tener `Validators.required`, el modelo lo declara `numeroCuenta?: number | null` y `guardar()` normaliza el valor vacío a `null` (nunca `0`, que el core rechaza por la FK a `plancta`) antes de enviar el `POST`/`PUT`. La etiqueta del formulario deja de mostrar el asterisco de obligatorio.
- feat(proveedores): la **validación de CUIT pasa a ser informativa**. El nuevo `cuitValido()` de `libs/feature-proveedores/src/lib/proveedores/cuit.util.ts` (exportado desde `@tesoreria/feature-proveedores`) reimplementa `modCUIT.validaCUIT` de VB6: exige 11 dígitos, acepta el CUIT «sin dato» `00-00000000-0` y verifica el dígito verificador con los pesos `5,4,3,2,7,6,5,4,3,2`. Si el CUIT cargado no valida, el formulario muestra el aviso ámbar «CUIT no validado (formato o dígito verificador incorrecto). Se puede guardar igual.» y el guardado sigue disponible; sólo se bloquea el CUIT vacío («Ingrese el CUIT.»). El `formatCuit()` de blur sigue normalizando a `XX-XXXXXXXX-X`.

### Changed

- feat(proveedores): el guardado deja de hacer el pre-chequeo `GET /proveedor/cuit/{cuit}` y lo resuelve el core: se envía el `POST` (alta) o el `PUT /proveedor/{proveedorId}` (edición) directamente y, si el CUIT está repetido, el `409` se muestra con el `message` que devuelve el core. El nuevo `mensajeDeError(err, generico)` (mismo `cuit.util.ts`) extrae `error.message` y cae al texto genérico («Error al guardar proveedor.» / «Error al eliminar proveedor.») cuando no hay body útil. La baja también muestra el motivo del `409` (por ejemplo, proveedor con movimientos asociados) en lugar del error genérico y ya no informa una eliminación exitosa. Requiere un core que valide el CUIT repetido con `409` y devuelva `{ status, error, message }`.
- test(compras): `apps/compras/src/app/proveedores/proveedores.spec.ts` usa `provideHttpClientTesting()` + `HttpTestingController` para fijar el contrato: guardar sin cuenta contable envía `numeroCuenta: null`, un CUIT mal formado sólo avisa (`cuitNoValidado`) y no dispara `GET /cuit/...`, la edición usa `PUT`, el `409` del core se muestra en `errorMessage` y la baja con `409` no se marca como exitosa. La librería lazy se resuelve con `import()` dinámico para respetar `@nx/enforce-module-boundaries`; nuevos bloques cubren `cuitValido` y `mensajeDeError`.
- docs: `CHANGELOG.md` documenta la release **0.40.0** y `README.md` registra la versión actual **0.40.0**. Los diagramas de `docs/architecture.md` no cambian: la estructura de módulos, rutas y dependencias se mantiene y el cambio queda dentro de `ProveedoresComponent` y su utilidad.

## [0.39.0] - 2026-10-22

### Added

- feat(administrador): el **alta de usuarios** (`/usuarios` del app `administrador`) ya no pide un login escrito a mano: se completa **Nombre** y **Apellido** y el login lo genera el core. `UsuarioAdminService.sugerirLogin(nombre, apellido)` consume `GET /usuario/login-sugerido/{nombre}/{apellido}` (ambos valores URL-encoded) y devuelve `LoginSugerido { login }`; la vista lo muestra en un `um-input` deshabilitado («Usuario (se genera automáticamente)») con el estado «Generando login…» mientras consulta y la ayuda «Si ya existe, se agregarán letras del nombre; no se podrá editar después». La sugerencia se pide con `debounceTime(300)` + `switchMap` (descarta respuestas viejas) y sólo cuando nombre y apellido tienen contenido; si el core falla, `catchError` deja la sugerencia vacía y el alta sigue disponible.

### Changed

- feat(administrador): el contrato de alta `UsuarioAltaRequest` (`usuario-admin.service.ts`) pasa a `apellido` obligatorio y `login` opcional; `guardarAlta` valida el apellido (mensaje «El apellido es requerido.»), ya no exige login y envía el request sin `login`. `FormUsuario` reemplaza el campo `login` por `apellido`; el nombre conserva la aclaración «Sólo nombres, sin títulos (Dr., Lic., etc.)». La configuración (`PUT /usuario/usuario/{id}/configuracion`) no cambia: sigue sin tocar login ni clave y deja `apellido` vacío en el formulario. Requiere un core cuyo `POST /usuario/usuario` acepte `apellido` sin `login` y que exponga `GET /usuario/login-sugerido/{nombre}/{apellido}`.
- test(administrador): nuevo `libs/feature-administrador/src/lib/usuarios/usuarios.spec.ts` con cuatro casos (sugerencia con debounce y render del login en el input, sin sugerencia si falta nombre o apellido, alta sin `login` y con `apellido`, y apellido obligatorio); `usuario-admin.service.spec.ts` suma la verificación del path URL-encoded de `login-sugerido` con tildes y espacios.
- docs: `CHANGELOG.md` documenta la release **0.39.0**, `README.md` registra la versión actual **0.39.0** y `docs/architecture.md` anota el login sugerido en el diagrama del módulo Administrador.

## [0.38.0] - 2026-10-22

### Added

- feat(compras): la **bandeja de envío** (`PedidoBandejaComponent`, `/pedido/bandeja`) suma la columna **Motivo/Urgencia**: cuando el pedido trae `urgente` muestra la insignia «Urgente» y, si existe, el `urgenciaMotivo` debajo; en caso contrario muestra un guion. La fila inline de rechazo pasa a `colspan="7"` para cubrir la columna nueva. Sin cambios de backend (los campos `urgente` y `urgenciaMotivo` ya formaban parte de `PedidoCompra`).
- feat(compras): la **bandeja del autorizante** explica una bandeja vacía por falta de asignación. `PedidoCompraService.bandeja` pasa a consumir `POST /pedido/bandeja` como `BandejaPedido` (`pedidos`, `dependenciaIds`, `sinDependencias`) en lugar de un arreglo de pedidos, y la vista muestra un `um-alert-warn` («Tu usuario no tiene dependencias habilitadas») con el camino **Administrador → Autorizantes de envío** cuando `sinDependencias` es verdadero. Requiere que la fachada `compras` devuelva el objeto nuevo.

### Changed

- feat(compras): las bandejas, listados y consultas de pedidos renderizan la **necesidad** y las **especificaciones** con `ui-texto-enriquecido` (`@tesoreria/ui-layout`) en lugar de texto plano, para respetar el HTML que se guarda desde `ui-editor-enriquecido` (disponible desde 0.31.0). Aplica a `PedidoBandejaComponent`, `PedidoConsultaComponent`, `PedidoListaComponent`, `PedidoPresupuestoComponent`, `PedidoRevisionComponent` y a la tabla de ítems de `CotizacionProcesoFormComponent`, que declaran `TextoEnriquecidoComponent` en sus `imports`. Sin cambios de contrato.
- docs: `CHANGELOG.md` documenta la release **0.38.0** y `README.md` registra la versión actual **0.38.0**.

### Fixed

- fix(compras): la **referencia web** del ítem del pedido pasa a ser opcional (`referenciaWeb?: string | null`). El detalle la muestra como enlace «Abrir referencia» con `target="_blank"` y `rel="noopener noreferrer"`: `PedidoDetalleComponent.enlaceReferencia` acepta sólo `http(s)`, antepone `https://` cuando falta el esquema y descarta esquemas peligrosos. El formulario agrega el placeholder `https://…` y la ayuda «Enlace del producto (opcional).», recorta el valor antes de enviarlo, rechaza las referencias de más de 4096 caracteres y muestra el `detail` del backend cuando falla el guardado en lugar del mensaje genérico.

## [0.37.1] - 2026-10-20

### Fixed

- fix(ui-auth): el pie del login compartido (`libs/ui-auth/src/lib/login.html`) decía «Universidad de **Montevideo** · Tesorería» y pasa a «Universidad de **Mendoza** · Tesorería». Como ese pie es el único de `ui-auth`, el nombre equivocado se mostraba en las ocho apps (compras, pagos, chequeras, administrador, contable, contratados, guarani, externo-consulta); sólo cambia el texto, sin tocar estilos ni layout. Los bundles viejos que todavía lo muestran están en `dist/` y `.nx/cache/` y desaparecen al reconstruir.

### Changed

- docs: `AGENTS.md` incorpora la regla de branding (el sistema pertenece a la Universidad de Mendoza, `libs/ui-auth/src/lib/login.html` define el pie de las ocho apps) para que el nombre no se vuelva a inventar; `README.md` registra la versión actual **0.37.1**.

## [0.37.0] - 2026-10-19

### Added

- feat(ci): el workflow reutilizable `deploy-pipeline.yml` admite **varios runners de despliegue**. El nuevo input `deployRunners` (lista JSON, por defecto `[]`) alimenta una matriz en el job `deploy` (`fail-fast: false`) con una pata por label: cada pata corre en `runs-on: [self-hosted, linux, <runner>]`, usa `environment.name` igual al label y el nombre del job indica el runner (`Deploy <environment> services (<runner>)`). Así un mismo push puede desplegarse en más de un host del mismo ambiente.

### Changed

- refactor(ci): `deployRunner` (string) se reemplaza por `deployRunners` (lista JSON) en el contrato de `deploy-pipeline.yml`. `deploy-develop.yml` pasa `'["develop"]'` y `deploy-staging.yml` pasa `'["staging", "staging-new"]'`, por lo que staging despliega el mismo commit tanto en `staging` como en `staging-new`; `docker-publish.yml` no lo envía (usa `deploy: false`). Los llamadores que sigan enviando `deployRunner` deben migrar al input nuevo, porque GitHub rechaza inputs no declarados en un `workflow_call`.
- docs: `README.md` registra la versión actual **0.37.0** y `AGENTS.md` describe el pipeline con `deployRunners` en lugar de `deployRunner`.

## [0.36.0] - 2026-10-17

### Added

- feat(externo-consulta): la pantalla de **detalle de chequera** del portal externo (`ChequeraDetalleModalComponent`) deja de calcular estados y subtotales en el cliente y consume `GET chequera/estado/{facultadId}/{tipoChequeraId}/{chequeraSerieId}/{alternativaId}` (`ChequerasService.estado`, que reemplaza a `cuotasConPagos`), la **misma fuente que el PDF «Estado de Chequera»**. Los modelos nuevos `EstadoChequera`, `ProductoEstado` y `CuotaEstado` traen los productos con su `total`, `pagado` y `deuda`, el `tituloCuota`/`totalCuotas` y, por cuota, el `estado` (`BAJA | COMPENSADA | PAGADA | A_DEFINIR | VENCIDA | PENDIENTE`), `primerVencimiento`, `importe`, `importePagado` y `referenciaPago`; la respuesta también declara los `debitos` (`DebitoEstado`), que la vista todavía no renderiza; se eliminan `agruparPorProducto`, `estadoCuota`, `ordenarCuotas` y `esVerdadero` de `chequeras.utils.ts`, la cuota etiquetada como «A definir» se resuelve por `estado === 'A_DEFINIR'` y la etiqueta legible por `etiquetaEstado`. La columna «Cuota» del listado pasa a mostrar `tituloCuota: n/totalCuotas`. Requiere que el core exponga `chequera/estado/...`. Cubierto por `chequeras.utils.spec.ts`, `chequeras.service.spec.ts`, `chequeras.component.spec.ts` y `chequera-detalle-modal.component.spec.ts`; se retiran `chequeras.utils.regression-1.spec.ts` y `chequeras.utils.regression-2.spec.ts`, ya cubiertos por el test de utilidades.

### Fixed

- fix(externo-consulta): en la tabla de cuotas del detalle de chequera se recalibran los anchos de columna (**Cuota** 12% → 16%, **Primer vencimiento** 17% → 15%, **Pagado** 29% → 27%) y el texto pasa a envolverse: el número/título de cuota usa `break-words` sobre una celda `min-w-0` y la etiqueta de estado con la marca «Próxima» queda en un bloque aparte, de modo que los títulos de cuota largos ya no desbordan la columna.

### Changed

- docs: `README.md` registra la versión actual **0.36.0** y actualiza el `curl` de prueba del portal externo a `GET chequera/estado/...`, porque el detalle de chequera ya no consulta `chequera/cuotas/pagos/...`.

## [0.35.0] - 2026-10-17

### Added

- feat(externo-consulta): la consulta de chequeras del portal externo marca con la **insignia «HPUM»** las chequeras con la marca `hpum` (`chequera_serie.hpum` del core, resuelta a booleano) tanto en la **lista de chequeras** como en la **cabecera del detalle** (modal y detalle inline) de `libs/feature-externo-consulta/src/lib/chequeras`. `ChequeraEstado` suma el campo opcional `hpum?: boolean | null`; la insignia sólo se muestra cuando el valor es verdadero, de modo que `null` o `false` no la muestran. Sin cambios de backend ni de esquema. Cubierto por `chequeras.component.spec.ts` y `chequera-detalle-modal.component.spec.ts`.

### Changed

- chore(graphify): se incorpora el grafo de conocimiento local del workspace: `.gitattributes` registra el merge driver `graphify` para `graphify-out/graph.json`, `.gitignore` excluye `/graphify-out/` (artefacto local que reconstruyen los hooks de git), `.opencode/plugins/graphify.js` agrega el plugin de OpenCode que recuerda consultar el grafo antes de explorar el código, y `AGENTS.md` documenta la sección `graphify` con sus reglas de uso.
- docs: `README.md` registra la versión actual **0.35.0**.

## [0.34.0] - 2026-10-16

### Added

- feat(compras): pantalla **Recepción** (`/recepcion`) en `feature-pedido-compra` (etapa 9 — `PLANIFICACION_COMPRAS.md` §18): **bandeja** de Órdenes de Compra con saldo pendiente (proveedor, monto e ítems con saldo) y **alta** de la entrega inline (fecha, remito, intervención de Patrimonio, observación general y, por ítem, cantidad recibida, resultado y observación), con el **tipo calculado** (Total cuando cubre todos los saldos) y validación de cliente (no exceder el saldo, al menos una cantidad mayor a cero); debajo, el **listado de recepciones registradas**. Nueva pantalla de **detalle** (`/recepcion/:compraFormalizacionId`) con el **saldo por ítem**, las entregas registradas y el **cierre manual con motivo** cuando el proveedor no completará el saldo. Servicio `RecepcionService` (`/api/tesoreria/compras/recepcion`); ruta y ítem de menú (`8. Recepción`) gateados con `permisoGuard`/`ShellMenuItem.permiso = 'compras.recepcionar'`.

## [0.33.0] - 2026-10-12

### Added

- feat(compras): pantalla **Formalización** (`/formalizacion`) en `feature-pedido-compra` (etapa 8 — `PLANIFICACION_COMPRAS.md` §17): **bandeja** de adjudicaciones pendientes de emitir la Orden de Compra (proveedor, monto, condiciones e ítems de la oferta adjudicada) y **alta** de la OC con condiciones editables, número externo opcional y objeto/alcance; debajo, el **listado de órdenes emitidas** con acceso al detalle. Nueva pantalla de **detalle de la OC** (`/formalizacion/:id`) con condiciones e ítems. Servicio `FormalizacionService` (`/api/tesoreria/compras/formalizacion`); ruta y ítem de menú (`7. Formalización`) gateados con `permisoGuard`/`ShellMenuItem.permiso = 'compras.formalizar'`.

## [0.32.0] - 2026-10-11

### Added

- feat(administrador): pantalla **Cotizaciones mínimas por monto** (`/cotizaciones-minimas`) en `feature-administrador`. Configura los **tramos** que definen cuántas cotizaciones deben solicitarse según el monto estimado del pedido: cada tramo fija un **tope en múltiplos de la referencia del ejercicio** (sin tope = último tramo) y una **cantidad mínima**. ABM completo (alta, edición en línea, baja) con validación de cliente (cantidad 1..10, topes únicos, un solo tramo sin tope) y **vista previa** del mínimo resultante para una referencia dada. Consume la fachada gateada `compras-service` (`/api/tesoreria/compras/cotizacion/tramos`, permiso `compras.cotizaciones.configurar`); la ruta y el ítem de menú se gatean con `permisoGuard` y `ShellMenuItem.permiso` respectivamente.
- feat(compras): el **mínimo de cotizaciones** del pedido se muestra en la **revisión de compras** (columna «Cotizaciones mín.») y en el **detalle** («Cotizaciones mínimas requeridas»), a partir del `cantidadCotizacionesMinima` que expone la fachada (snapshot al estimar, §14 fase 6A de `PLANIFICACION_COMPRAS.md`).
- feat(compras): pantalla **Cotizaciones** (`/cotizacion`) en `feature-pedido-compra` (etapa 6, fase B): **lista** de procesos, **armado** (selección de ítems de uno o varios pedidos —por pedido completo o sueltos— y alta de proveedores con el buscador compartido `ui-buscador-proveedor`) y **detalle** (ítems, documentos por proveedor, enviar/anular). El monto estimado y el mínimo se calculan en el backend por la suma de los pedidos combinados. Ruta y ítem de menú con `permisoGuard`/`ShellMenuItem.permiso = 'compras.cotizaciones.gestionar'`.
- feat(compras): en el detalle del proceso de cotización (etapa 6, fase C) se agrega la **carga de respuestas** por proveedor (cabecera + precio por ítem), el **No cotiza**, la **matriz de comparación** (ítems × proveedores) y la **recomendación** (proveedor + fundamento) con el cierre del proceso.
- feat(compras): pantalla **Cotizaciones pedidas** (`/cotizacion/pedidas`) en `feature-pedido-compra` (etapa 7, pieza A — `PLANIFICACION_COMPRAS.md` §15): **bandeja transversal** de los documentos de proveedor en estado `ENVIADA` de todos los procesos, para cargar sus valores sin entrar proceso por proceso. Reutiliza el endpoint de respuestas de la etapa 6C (cabecera + precio por ítem) y el «No cotiza», y ofrece el enlace al proceso. Consume el nuevo `GET /api/tesoreria/compras/cotizacion/proveedores-pendientes`; ruta e ítem de menú con `ShellMenuItem.permiso = 'compras.cotizaciones.gestionar'`.
- feat(compras): pantalla **Adjudicación** (`/cotizacion/adjudicacion`) en `feature-pedido-compra` (etapa 7, pieza B): bandeja de procesos `RECOMENDADA` con la cotización recomendada y su total, el **límite** visible y las acciones **Adjudicar** (elegir la oferta), **Devolver** y **No adjudicar**, con fundamento. Consume `/api/tesoreria/compras/cotizacion/adjudicacion/...`; ruta e ítem de menú (`6. Adjudicación`) con `permisoGuard`/`ShellMenuItem.permiso = 'compras.adjudicacion.autorizar'`. El `403` de límite excedido se muestra como aviso.

### Changed

- chore(compras): el **menú del módulo** se ordena según el **proceso temporal** del circuito y los pasos van **numerados**: `1. Pedidos`, `2. Bandeja de envío`, `3. Revisión de compras`, `4. Autorización de presupuesto`, `5. Cotizaciones`, `6. Adjudicación`. La consulta global y los maestros (`Consulta de pedidos`, `Gastos`, `Proveedores`) quedan al final, sin número. Se agrega **`Cotizaciones pedidas`** (bandeja transversal, sin número) junto a `5. Cotizaciones`.
- docs: `README.md` registra la versión actual **0.32.0** y suma las pantallas de cotizaciones y adjudicación a `@tesoreria/feature-pedido-compra` (montada también en `/cotizacion`) y la administración de cotizaciones mínimas a `@tesoreria/feature-administrador`; `docs/architecture.md` agrega los componentes de cotizaciones a los diagramas de componentes y de los módulos Compras y Administrador.

### Fixed

- fix(compras): la pantalla **Autorización de presupuesto** resuelve el límite del usuario para el **ejercicio en curso** con el nuevo `GET /pedido/presupuesto/limite` de la fachada (antes lo derivaba de los pedidos pendientes y, con la bandeja vacía, ni consultaba el límite y mostraba "no tenés un perfil de autoridad"). Ahora muestra el límite real aunque no haya pendientes, y distingue "no hay pedidos pendientes" de "sin perfil".

## [0.31.0] - 2026-10-10

### Added

- feat(compras/ui-rich-text): **Especificaciones enriquecidas de los ítems del pedido** con **editor WYSIWYG**. Nueva lib `@tesoreria/ui-rich-text` con `ui-editor-enriquecido`, un editor de texto enriquecido (Quill 2 vía `ngx-quill@31`) con barra estilo procesador de textos (títulos, negrita/itálica/subrayado, listas, indentación, alineación, cita y enlaces). `feature-pedido-compra` edita las especificaciones de cada ítem y el campo *necesidad* en un **modal** con ese editor; la celda de especificaciones del formulario es un **bloque clickeable** con vista previa (o placeholder «Agregar especificaciones…» si está vacía) y el detalle muestra el preview. El contenido se guarda como **HTML** y se renderiza con el componente **`ui-texto-enriquecido`** de `@tesoreria/ui-layout`, que **sanitiza con DOMPurify** antes de inyectarlo (y respeta el texto plano legacy convirtiendo sus saltos de línea). El editor vive en una lib propia para que `quill`/`ngx-quill` (~205 kB) y DOMPurify queden en **chunks lazy** y no en el bundle inicial. Sin cambios de esquema ni de backend. Plan: `tesoreria-compras/specs/2026-10-10-especificaciones-item-pedido/`.

### Changed

- chore(deps): **Actualización mayor del frontend a Angular 22.1.8 + Nx 23.3 + TypeScript 6.0** (vía `nx migrate latest`). Paquetes: `@angular/*`, `@angular/build`, `@angular-devkit/*`, `@angular/cli` 21 → 22; `nx` y `@nx/*` 22.7 → 23.3; `typescript` 5.9 → 6.0; `angular-eslint` 21 → 22.5; `@analogjs/vite-plugin-angular`/`vitest-angular` 2.1 → 2.6; `typescript-eslint` y `@typescript-eslint/utils` 8.40 → 8.71. La migración: (a) reescribió `ChangeDetectionStrategy.Default` → `ChangeDetectionStrategy.Eager` en los componentes con estrategia explícita (Angular 22 cambió el default a **OnPush**; `Eager` preserva el comportamiento previo), (b) agregó `withXhr()` a `provideHttpClient` (Angular 22), (c) reemplazó `vitest.workspace.ts` por `vitest.config.ts` (Nx 23) y (d) ajustó imports de plugins. La regla nueva `@angular-eslint/prefer-on-push-component-change-detection` se deja en **`warn`** (migrar los componentes afectados a OnPush es una tarea aparte). Verificado con `nx run-many -t lint test build` (8 apps + libs) en verde.
- feat(compras): en el formulario de inicio de pedido, **Monto estimado** y **Fuente de estimación** sólo se muestran si está marcado «¿Conoce el monto estimado?»; al desmarcarlo se limpian y se envían como `null`.
- docs: `README.md` registra la versión actual **0.31.0**, actualiza la tabla de tecnologías (Angular 22.1.8, Nx 23.3.0, TypeScript 6.0.3) y suma la lib `@tesoreria/ui-rich-text` y el render `ui-texto-enriquecido`; `docs/architecture.md` agrega `@tesoreria/ui-rich-text` a los diagramas de componentes y de los módulos Compras, y el pipeline de documentación (`generate-docs.yml`) cita Angular 22.

## [0.30.0] - 2026-10-10

### Changed

- refactor(compras): las pantallas de compras dejan de usar query params y se alinean al contrato nuevo de `tesoreria-compras`: `PedidoCompraService.bandeja/consulta/revision` pasan a `POST` con el filtro en el cuerpo y `limite(ejercicioId)` a `GET /presupuesto/limite/{ejercicioId}`; `feature-gastos` y `feature-proveedores` piden su página con `POST .../page` enviando `{page,size}`. Sin cambios de UI.
- docs: `README.md` registra la versión actual **0.30.0** y actualiza las descripciones de `@tesoreria/feature-pedido-compra` (revisión y autorización de presupuesto) y `@tesoreria/feature-administrador` (usuarios y autoridades de presupuesto); `docs/architecture.md` suma los nuevos componentes a los diagramas de componentes y de los módulos Compras y Administrador, y el flag `debeCambiarClave` a `LoginResponse`.

### Added

- feat(shared-api/ui-layout): **Cambio de clave forzado**. Si la sesión trae `debeCambiarClave = 1` (clave provisoria puesta por un administrador), `ui-shell` abre el modal de cambio de clave y no permite cerrarlo hasta cambiarla; al cambiar la clave, `change-password` limpia el flag y la sesión se actualiza. Aplica a todas las apps que usan el shell.
- feat(administrador): Nueva pantalla **Usuarios** (`UsuariosComponent`, ruta `/usuarios` e ítem del menú, detrás de `[authGuard, usuarioInternoGuard, administradorGuard]`) con `UsuarioAdminService`: padrón incluyendo inactivos (`GET /usuario/searchTodos[/{texto}]`), alta (`POST /usuario/usuario`), configuración de datos y flags sin tocar la clave (`PUT .../configuracion`), habilitar/deshabilitar (`PUT .../activo/{valor}`) y reset de clave (`PUT .../password`), con enlaces a Permisos y Asignaciones. La lib `feature-administrador` suma target de test (`@nx/vitest:test`) y `usuario-admin.service.spec.ts`.
- feat(compras): **Autorización previa por monto** en el circuito de pedidos. La lib `feature-pedido-compra` suma las pantallas **Revisión de compras** (`PedidoRevisionComponent`, ruta `/pedido/revision`, permiso `compras.estimar`; carga/confirma el valor estimado) y **Autorización de presupuesto** (`PedidoPresupuestoComponent`, ruta `/pedido/presupuesto`, permiso `compras.presupuesto.autorizar`; muestra el límite efectivo y autoriza —fail-closed por monto— o rechaza). El detalle suma las acciones de estimar y de autorizar/rechazar presupuesto, y `PedidoCompraService` los métodos `revision`, `estimar`, `presupuestoBandeja`, `limite`, `autorizarPresupuesto` y `rechazarPresupuesto`. Los estados nuevos (`EN_REVISION_COMPRAS`, `PENDIENTE_AUTORIZACION_PRESUPUESTO`, `AUTORIZADO_PRESUPUESTO`) se agregan a `ESTADOS_PEDIDO`, etiquetas y badges; el menú de la app compras suma "Revisión de compras" y "Autorización de presupuesto".
- feat(administrador): Nueva pantalla "Autoridades de presupuesto" (`AutoridadesPresupuestoComponent`, ruta `/autoridades-presupuesto` e ítem del menú, detrás de `[authGuard, usuarioInternoGuard, administradorGuard]`) con `AutoridadPresupuestoService`: carga el valor de referencia por ejercicio (`compraReferencia`), administra los perfiles de autoridad con su múltiplo (`compraAutoridadPerfil`, CRUD) y los asigna a los usuarios (`compraAutoridadUsuario`), con vista previa del límite efectivo (`GET .../limite/{usuarioId}?ejercicioId=`).
- feat(compras): Las opciones "Gastos" y "Proveedores" dejan de ser "siempre visibles" y pasan a estar gateadas por las claves `compras.gastos` y `compras.proveedores`: `permiso` en el `ShellMenuItem` de `apps/compras/src/app/app.ts` y `permisoGuard` en las rutas `/gastos` y `/proveedores`. Dentro de cada pantalla, `*uiPermiso` oculta las acciones por botón: Gastos → `compras.gastos.crear` (Nuevo Gasto), `.editar`, `.eliminar` y `.imputar` (Asignar imputación); Proveedores → `compras.proveedores.crear` (Nuevo Proveedor), `.editar`, `.eliminar` y `.descargar` (Descargar Planilla). Los feature libs `feature-gastos` y `feature-proveedores` importan `PermisoDirective` desde `@tesoreria/ui-layout`; `apps/compras/src/app/proveedores/proveedores.spec.ts` provee `API_URL`/`provideHttpClient`/`provideRouter` para el árbol de DI que agrega la directiva. Las claves se registran en el catálogo del core (`docs/sql/V406__compras_gastos_proveedores.sql`).
- feat(compras): Las pantallas Gastos y Proveedores dejan de llamar a `/api/tesoreria/core/**` y consumen la **fachada gateada** de `tesoreria-compras` (`/api/tesoreria/compras/articulo|ubicacion|ubicacionArticulo|proveedor|sheet`), que exige permiso en el servidor (`403`/`401`). Así el gating no depende solo de la UI, sin tocar los endpoints del core que usa el legacy. Los buscadores compartidos (`ui-buscador-cuenta-contable`, `ui-buscador-proveedor`) siguen consultando core.

## [0.29.0] - 2026-10-08

### Added

- feat(shared-api): Nuevo `permisoAlgunoGuard(claves)`, guard por permiso con alternativa (**OR**): autoriza si el usuario tiene **al menos una** de las claves, con la misma semántica que `permisoGuard` (espera `ensureLoaded`, sin sesión redirige a `/login?returnUrl=` y denegar redirige a `sin-acceso`). Pensado para vistas compartidas por roles distintos, como el detalle de un pedido. Se exporta desde `@tesoreria/shared-api` y se cubre con `permiso-alguno.guard.spec.ts` (permite con una clave, deniega a `sin-acceso` sin ninguna y manda a `/login` sin sesión).
- feat(compras): El circuito de pedidos suma la **bandeja del autorizante** (`PedidoBandejaComponent`, ruta `/pedido/bandeja`, permiso `compras.enviar_pedido`) para aprobar el envío a compras o rechazarlo con motivo sobre los pedidos de las dependencias habilitadas, y la **consulta global** (`PedidoConsultaComponent`, ruta `/pedido/consulta`, permiso `compras.consultar_pedidos`) con filtros por estado, dependencia y rango de fechas.
- feat(compras): El detalle del pedido (`PedidoDetalleComponent`) muestra acciones según el estado y los permisos del usuario —presentar para envío, editar y descartar (solicitante, `compras.iniciar_pedido`) y aprobar/rechazar (autorizante, `compras.enviar_pedido`)— y una línea de tiempo con el historial de estados (`GET /compras/pedido/{id}/historial`). El formulario pasa a soportar edición en `/pedido/:id/editar` (precarga un borrador o rechazado y lo actualiza), la lista enlaza a la edición y los estados se muestran con etiquetas y badges legibles.
- feat(administrador): Nueva pantalla "Autorizantes de envío" (`AutorizantesEnvioComponent`, ruta `/autorizantes-envio` e ítem del menú, detrás de `[authGuard, usuarioInternoGuard, administradorGuard]`) con `AutorizanteEnvioService`: habilita por usuario las dependencias sobre las que puede aprobar o rechazar el envío de pedidos, sobre el slice `compraPedidoAutorizante` del core (`GET .../dependencias/{userId}`, `POST .../` y `DELETE .../{userId}/{dependenciaId}`), con búsqueda de usuarios (mínimo 2 caracteres, `debounce` 300 ms) y checkboxes de aplicación inmediata.
- feat(administrador): La asignación de usuarios suma las acciones masivas "Asignar todas" / "Quitar todas" para sedes, clases de chequera y facultades, con confirmación previa y ejecución en paralelo (`forkJoin`).

### Changed

- feat(compras): El gating de `/pedido` baja del padre a cada ruta hija (el padre queda con `[authGuard, usuarioInternoGuard]`): `''`, `nuevo` y `:id/editar` con `permisoGuard('compras.iniciar_pedido')`, `bandeja` con `compras.enviar_pedido`, `consulta` con `compras.consultar_pedidos` y `:id` con `permisoAlgunoGuard` (visible para los tres roles). El menú de la app compras agrega "Bandeja de envío" y "Consulta de pedidos".
- feat(compras): `PedidoCompraService` suma `bandeja`, `consulta`, `historial`, `descartar`, `aprobar`, `rechazar` y `dependencias`; los modelos incorporan `PedidoCompraHistorial`, `PedidoCompraFiltro` y `DependenciaResumen`, campos de envío/rechazo/descarte en `PedidoCompra` y los helpers `ESTADOS_PEDIDO`, `estadoLabel` y `estadoBadgeClass`.
- docs: `README.md` registra la versión actual **0.29.0** y actualiza las descripciones de `@tesoreria/feature-pedido-compra` y `@tesoreria/feature-administrador` (bandeja, consulta, edición e historial; autorizantes de envío); `docs/architecture.md` suma `permisoAlgunoGuard` al nodo de `shared-api`, los nuevos componentes a los diagramas de componentes y de los módulos Compras y Administrador, y documenta el guard alternativo en "Gating de permisos".

## [0.28.0] - 2026-10-07

### Added

- feat(shared-api): Gating de permisos en el frontend: `PermisosService` carga el bundle efectivo del usuario (`GET /permisoEfectivo/usuario/{userId}`) al iniciar sesión y lo limpia al cerrar; si el endpoint falla o no hay sesión el bundle queda vacío (**fail-closed**). `permisoGuard(clave)` filtra rutas por la convención `modulo.accion` y, cuando el bundle aún no se cargó, espera `ensureLoaded` antes de decidir; denegar redirige a `sin-acceso` (nunca a `/login`, para no generar bucles). El `authInterceptor` agrega el header `X-User-Id` con el `userId` de la sesión como identidad transitoria para el PEP de las fachadas hasta el JWT de M2, y `LoginResponse` suma el campo opcional `dependenciaId`.
- feat(ui-layout): `PermisoDirective` (`*uiPermiso="'modulo.accion'"`) muestra o retira el contenido de forma reactiva según el bundle de permisos, y `ShellMenuItem.permiso` permite ocultar ítems del menú que el usuario no posee; `UiShellComponent.visibleMenuItems` filtra los ítems con `permiso` y mantiene visibles los que no lo declaran (retrocompatible con los menús existentes).
- feat(permisos): Nueva librería `@tesoreria/feature-permisos` con las pantallas de seguridad del core: `/permisos` (asigna roles y excepciones usuario×permiso y muestra el bundle efectivo), `/roles` (ABM de roles y matriz rol × permiso con guardado inmediato por celda), `/catalogo` (ABM del catálogo de claves) y `/simulador` (lectura que explica si cada permiso efectivo proviene de un rol, de una excepción individual o del puente de flags legacy). Se montan de forma perezosa en la app administrador detrás de `[authGuard, usuarioInternoGuard, administradorGuard]`.
- feat(administrador): Nueva librería `@tesoreria/feature-administrador` con `DependenciasComponent` y `AsignacionUsuariosComponent` (junto a `UsuarioChequeraService`), extraídos de la app administrador; sus rutas `/dependencias` y `/asignaciones` los cargan con `loadComponent` desde `@tesoreria/feature-administrador`.
- feat(compras): Nueva librería `@tesoreria/feature-pedido-compra` (`pedidoCompraRoutes` con lista, alta y detalle) que consume la fachada `tesoreria-compras` (`/compras/pedido`) para iniciar, editar, enviar y consultar pedidos de compra; la app `compras` monta `/pedido` protegido por `permisoGuard('compras.iniciar_pedido')`.
- test: Specs de `PermisosService` y `permisoGuard` en `shared-api` (carga del bundle al iniciar sesión, fail-closed, espera de carga y redirección) y de `PermisoDirective` en `ui-layout` (render y retiro reactivos según el permiso), más `permisos.service.spec.ts` de `feature-permisos`.

### Changed

- feat(compras): El circuito de compras pasa de "Compras" (`/orden-compra`, `feature-orden-compra`) a "Pedidos" (`/pedido`, `feature-pedido-compra`); el ítem del menú se llama "Pedidos" y declara `permiso: 'compras.iniciar_pedido'`.
- refactor(administrador): Las rutas `/dependencias` y `/asignaciones` cargan los componentes desde `@tesoreria/feature-administrador` en lugar de componentes locales; se eliminan `apps/administrador/src/app/shared/buscador-cuenta/` y las vistas locales de dependencias y asignaciones.
- chore(workspace): `tsconfig.base.json` reemplaza el alias `@tesoreria/feature-orden-compra` por `@tesoreria/feature-pedido-compra` y agrega los alias `@tesoreria/feature-administrador` y `@tesoreria/feature-permisos`.
- docs: `AGENTS.md` documenta el gating de permisos (convención `modulo.accion`, fail-closed, pantallas de `feature-permisos` y la regla legacy de no modificar gating existente); `README.md` y `docs/architecture.md` reflejan las librerías `feature-pedido-compra`, `feature-administrador` y `feature-permisos`, el `X-User-Id` del interceptor y el nuevo esquema de guards.

### Removed

- `feature-orden-compra`: se elimina la librería completa (dashboard, alta multi-paso, detalle, servicio y modelos) junto con su alias `@tesoreria/feature-orden-compra`, la ruta `/orden-compra` de la app `compras` y la opción "Compras" del menú lateral. El circuito vigente de compras pasa a ser "Pedidos" (`feature-pedido-compra`, ruta `/pedido`). Se actualizan `AGENTS.md`, `README.md` y `docs/architecture.md`.

### Fixed

- `feature-pedido-compra`: el botón "Volver" de "Iniciar pedido de compra" no navegaba porque `PedidoFormComponent` usaba `routerLink` en su plantilla sin importar la directiva `RouterLink` (Angular lo trataba como atributo estático y el `<a>` quedaba sin navegación). Se agrega `RouterLink` a los `imports` del componente standalone.

## [0.27.1] - 2026-10-04

### Changed

- docs: README registra la versión actual **0.27.1**. Los diagramas de `docs/architecture.md` (`CambioClaveModalComponent`, `ChangePasswordRequest` y `AuthService.changePassword`) siguen siendo exactos tras el cambio, por lo que no se modifican.

### Fixed

- fix(ui-auth): `CambioClaveModalComponent.onSubmit` elimina el rechazo client-side de las cuentas cuyo `login` empieza con `admin` ("ERROR: NO se puede Cambiar ESTA Clave") y delega esa regla al backend: el modal siempre envía `AuthService.changePassword` (`POST auth/change-password`) y, si el servidor la rechaza, el error se muestra por el camino ya existente de `HttpErrorResponse` (texto plano, `message` o el genérico "ERROR: No se pudo cambiar la clave."). Las únicas validaciones client-side que quedan son los campos de contraseña obligatorios y la coincidencia de `newPassword` con `reClaveNueva`. El spec retira el caso de bloqueo de cuentas `admin` y el diff se completa con reformateo Prettier (imports multilínea del componente y `providers` en una línea). La API pública del componente (`selector`, `@Input isOpen`, `@Output closed`) y el modelo `ChangePasswordRequest` no cambian.

## [0.27.0] - 2026-10-03

### Added

- feat(workspace): Nuevas librerías compartidas `@tesoreria/feature-guarani` y `@tesoreria/feature-externo-consulta` (registradas en los alias `@tesoreria/*` de `tsconfig.base.json`). La app `guarani` monta su módulo con `loadChildren` sobre `GUARANI_ROUTES` (`libs/feature-guarani/src/lib/lib.routes.ts`), que incluye las vistas pendientes-pre-guarani, guarani-ubicaciones, guarani-beneficios y datos-personales junto al guard `guaraniSedePrincipalGuard`; `externo-consulta` carga `/chequeras` con `loadComponent` desde la lib. Ambas apps quedan como shells delgados (componente raíz, `app.config.ts` y `app.routes.ts`) y se retira `apps/guarani/src/app/blank.component.ts` y las vistas locales.
- feat(shared-api): Nuevos tokens de inyección exportados desde `@tesoreria/shared-api`: `EXTERNO_API_BASE` (base del gateway del portal público sin sufijo `/core/auth`, con factory por defecto `/api/tesoreria`) y `EXTERNO_ENABLE_DEBUG` (log de plantillas de endpoint al fallar, sin datos personales; factory por defecto `false`). El host `externo-consulta` los provee desde su `environment` (`apiBase`, `enableDebug`) en `app.config.ts`; `ChequerasService` deriva de ellos sus bases core/report y `ChequerasBusquedaStore` habilita el log de depuración, de modo que la lib no importa `apps/**/environments/*`.
- feat(ui-auth): `LoginComponent` sale del login si ya hay sesión: `ngOnInit` navega al `returnUrl` cuando `AuthService.isLoggedIn()`. El `returnUrl` de la query se sanea (acepta sólo rutas que empiezan con `/`, nunca `//` ni `/login`; caso contrario cae en `/`) y la navegación usa `replaceUrl`.
- test(e2e): `compras-e2e` y `chequeras-e2e` reemplazan el `example.spec.ts` generado por un smoke de acceso real en `login.spec.ts`: sin sesión el guard redirige a `/login` y el formulario renderiza los campos de usuario y clave sin necesitar backend.

### Changed

- refactor(ui-auth): La lib se aplana de `libs/ui-auth/ui-auth/` a `libs/ui-auth/` (el alias `@tesoreria/ui-auth` ahora resuelve a `libs/ui-auth/src/index.ts`, `index.ts` exporta `cambio-clave` desde su ruta local y se suma `test-setup.ts`); el selector de `LoginComponent` pasa de `ui-auth-login` a `lib-login`.
- chore: Se elimina el remanente del scaffold inicial de Angular en la raíz del workspace (`src/`, `project.json` raíz, `tsconfig.app.json`, `tsconfig.spec.json`, `public/favicon.ico`); el `tsconfig.json` raíz ahora extiende `tsconfig.base.json` y `nx.json` fija `defaultBase: "main"`.
- ci: `deploy-develop.yml`, `deploy-staging.yml` y `docker-publish.yml` se convierten en llamadores delgados del nuevo workflow reutilizable `deploy-pipeline.yml` (`workflow_call`), que recibe `environment`, `apps`, `deploy`, `deployRunner`/`deployScript` y `publishLatest`, unificando criterios con um.haberes.frontend-client: en PR el verify corre lint + test + `nx build`; en push se omite el build de Nx porque el Dockerfile multistage compila cada app dentro de la imagen; la imagen se etiqueta con el SHA completo y `latest` sólo en main (`docker-publish.yml`, renombrado "Deploy main", ya no despliega).
- fix(e2e): Las configuraciones de Playwright de `compras-e2e` y `chequeras-e2e` apuntan al puerto real de cada app (`4201` y `4203`) en `baseURL` y en el `webServer`, en lugar del `4200` por defecto.
- docs: README y `docs/architecture.md` reflejan las nuevas libs `feature-guarani`/`feature-externo-consulta` y los tokens `EXTERNO_*` en sus diagramas; la "Referencia viva" del sistema J2 y la estrategia del buscador apuntan a `libs/feature-externo-consulta/src/lib/chequeras`; README registra la versión actual **0.27.0**. `AGENTS.md` documenta la regla de apps como shells delgados, la inyección de configuración vía tokens, los buscadores compartidos obligatorios, la prohibición de artefactos VB6 en UI y los criterios de CI.

### Fixed

- fix(ui-auth): El error de login deja de volcar el objeto crudo de la respuesta (`err.error || 'Error: Usuario NO Válido'`): un `HttpErrorResponse` 401 muestra "Usuario o contraseña incorrectos."; un body de error `string` no vacío se muestra tal cual; cualquier otro fallo usa el genérico "No se pudo iniciar sesión. Intente de nuevo.". La clave se resetea en todos los intentos. El spec de `LoginComponent` se reescribe con cuatro casos: el 401 con mensaje propio y reseteo de la clave, el genérico ante error con objeto, la salida con sesión activa y el reemplazo del login en el historial tras ingresar.

## [0.26.4] - 2026-09-30

### Fixed

- El estado de chequera en PDF incluye los débitos automáticos de todos los tipos al consultar la nueva ruta de `report` con los cuatro identificadores de la chequera, sin filtrar por tipo de débito.

## [0.26.3] - 2026-09-30

### Fixed

- fix(externo-consulta): La descarga "Estado (PDF)" del detalle de chequera pasa del endpoint del core `chequera/generateEstadoPdf/...` al servicio `report` del gateway: `GET report/chequeras/estado/facultad/{facultadId}/tipoChequera/{tipoChequeraId}/chequeraSerie/{chequeraSerieId}/alternativa/{alternativaId}/debitoTipo/{debitoTipoId}` (débito directo por CBU por defecto, `debitoTipoId = 2`). El generador del PDF de estado migró del core a `report`, así que el botón deja de depender del endpoint pendiente que respondía 404 y se retira el aviso dedicado "El PDF de estado de chequera todavía no está disponible en el servidor."; ese error cae ahora en el genérico de `mensajeErrorPdf` ("No se pudo generar el PDF.", o el `message` del blob cuando el servidor lo envía).

### Changed

- refactor(externo-consulta): Los environments suman el campo `apiBase` (mismo `BACKEND_URL_PLACEHOLDER`, reemplazado en runtime por el `entrypoint.sh` de la app junto con `apiUrl`) y `ChequerasService` deriva de él `coreBaseUrl` (`{apiBase}/core`) y el nuevo `reportBaseUrl` (`{apiBase}/report`), en lugar de quitar el sufijo `/auth` a `apiUrl`; las URLs de los endpoints del core quedan equivalentes.
- test: `ChequerasService` especifica la nueva URL `report/chequeras/estado/...` del PDF de estado, y el spec del modal valida el fallback genérico ante 404.
- docs: README lista el servicio `report` del gateway como prerequisito de la prueba local de `/chequeras` y registra la versión actual **0.26.3**.

## [0.26.2] - 2026-09-28

### Changed

- ci: `docker-publish.yml` instala las dependencias con `npm ci` en lugar de `npm install --legacy-peer-deps`, siguiendo la política del repositorio de instalar desde el lockfile; era el último workflow que usaba `npm install` (`ci.yml`, `deploy-develop.yml`, `deploy-staging.yml` y `generate-docs.yml` ya usaban `npm ci`).
- ci: Las imágenes de `docker-publish.yml` se etiquetan ahora también con el SHA completo del commit (`type=raw,value=${{ github.sha }}`) además de la etiqueta corta `type=sha` y `latest`, para poder fijar el despliegue a una imagen exacta.
- docs: README registra la versión actual **0.26.2** y `AGENTS.md` actualiza su nota de instalación, que afirmaba que los workflows de CI usaban `npm install`.

## [0.26.1] - 2026-09-28

### Fixed

- fix(externo-consulta): Red de seguridad local en `/chequeras`: el nuevo computed `chequerasAsignadas` de `ChequerasBusquedaStore` descarta las filas de facultades o sedes geográficas no asignadas —incluidas las que llegan con `geograficaId` nulo— aunque el core las devuelva, y `chequerasFiltradas` (de la que derivan `chequerasVisibles`, `resumen` y `titular`) se construye sobre esa lista; el catálogo `sedes` queda expuesto como signal para poder validar esa dimensión. La clase de chequera no puede validarse en el frontend (la fila trae `tipoChequeraId`, no la clase), por lo que ese tramo sigue garantizado por el filtro del core sobre `/asignaciones`.
- test: Dos specs nuevas en `ChequerasBusquedaStore`: oculta chequeras de facultades o sedes no asignadas aunque la API las devuelva, y la vista "con deuda" y el `resumen` usan sólo las chequeras asignadas.

### Changed

- docs: README documenta la red de seguridad local de `/chequeras` junto a la nota del filtro por asignaciones y registra la versión actual **0.26.1**.

## [0.26.0] - 2026-09-28

### Added

- feat(externo-consulta): La consulta `/chequeras` se limita ahora por las **tres dimensiones de asignación** del usuario —facultad, sede geográfica y clase de chequera— en lugar de sólo la facultad: el store carga los catálogos `sedesUsuario` y `clasesUsuario` junto a `facultadesUsuario` y las chequeras llegan del core ya filtradas por la intersección de las asignaciones. Rige la decisión "vacío = nada" en cada dimensión: si falta alguna, la consulta queda bloqueada con un mensaje terminal que indica cuál (prioridad del mensaje: facultad > sede > clase), igual que antes con las facultades.
- feat(externo-consulta): Nuevos métodos `ChequerasService.sedesUsuario(userId)` (`GET core/usuarioChequeraGeografica/user/{userId}`) y `ChequerasService.clasesUsuario(userId)` (`GET core/usuarioChequeraClaseChequera/user/{userId}`), con los modelos `SedeAsignada` y `ClaseChequeraAsignada` en `chequeras.models.ts`, normalizados con `normalizarLista` como el resto de catálogos.
- test: Specs de las nuevas dimensiones en `ChequerasBusquedaStore` (bloqueo terminal por sede o por clase con su `dimension`, y error de catálogo que informa qué asignación falló con su status), de `ChequerasService` (URLs de `usuarioChequeraGeografica`/`usuarioChequeraClaseChequera` sin `/auth/` y consulta de chequeras sobre `.../asignaciones`) y del componente (mocks de sedes y clases para el arranque de la vista).

### Changed

- refactor(externo-consulta): El estado terminal de catálogos pasa de `sinFacultades` a `sinAsignaciones` con el campo `dimension` (`DimensionAsignacion = 'facultad' | 'sede' | 'clase'`), y la vista muestra en plural el nombre de la dimensión faltante ("facultades" / "sedes" / "clases de chequera") vía `nombreDimension()` en lugar del literal fijo de facultades.
- refactor(externo-consulta): La consulta de chequeras pasa de `GET chequeraSerie/usuario/{userId}/lectivo/{lectivoId}` a `GET chequeraSerie/usuario/{userId}/lectivo/{lectivoId}/asignaciones` (documentado en el modelo `ChequeraEstado`), y el helper `sinDuplicados` deduplica las filas de las tres asignaciones que el core puede devolver repetidas.
- docs: README actualiza "Probar externo-consulta localmente" con el endpoint `/asignaciones`, los dos catálogos nuevos de asignaciones y el bloqueo por cualquiera de las tres dimensiones, y registra la versión actual **0.26.0**.

## [0.25.0] - 2026-09-27

### Added

- feat(ui-layout): Nuevo `BuscadorPersonaComponent` (`<ui-buscador-persona>`) exportado desde `@tesoreria/ui-layout`, buscador de personas compartido para todos los módulos que porta el mecanismo del legacy (`tesoreria.vb6`: `frmEstChequera.frm` → `frmSearchNew` → `clsREPPersona.collectionSearch`): el texto se parte en palabras (términos de mínimo 2 letras, hasta 4) y se envía como array JSON a `POST persona/search` del core —`LIKE` por término combinado con AND, tope fijo 50, sin filtro de facultades ni de usuario— con demora de 300 ms y reordenamiento por relevancia que ignora tildes (`ordenarSugerencias`). Componente OnPush sin estado de página: `texto` en doble vía (`model()`) con `effect` que refleja cambios externos en el campo sin re-consultar, inputs `label`/`placeholder`/`disabled`/`limite`/`inputId`, navegación por teclado (flechas con envoltura, Enter, Escape que cierra la lista), selección por doble clic o Enter sobre la opción resaltada que emite `seleccionada` y escribe "Apellido, Nombre" en el campo, y estados de carga, sin coincidencias, aviso de tope alcanzado y error que no bloquea la búsqueda siguiente. La base del core se deriva del token `API_URL` de la app quitando el sufijo `/auth`.
- feat(ui-layout): Helpers exportados en `persona-busqueda.ts`: `PersonaBusqueda`, proyección "lista blanca" de `PersonaKey` (`uniqueId`, `personaId`, `documentoId`, `apellido`, `nombre`) para que `cuit`, `cbu`, `password` y el campo `search` de la respuesta cruda no lleguen al estado ni a la UI, más `terminosBusqueda` y `normalizarPersonasBusqueda` (acepta lista cruda o envuelta como `{ content: [...] }` y descarta filas sin `personaId` o con `documentoId` inválido).
- feat(guarani): "Datos Personales" consulta alumnos por **apellido y nombre** con `<ui-buscador-persona>`: la persona elegida completa el número de documento (`personaId`) y lanza la consulta guaraní, equivalente al `fillPersona` del VB6; se mantiene la consulta directa por documento y escribir un documento a mano limpia el nombre de la persona buscada. La vista deja de usar `FormsModule` (enlace manual del input).
- docs: Nueva `docs/estrategia-buscador-persona.md` con la estrategia de porting de la búsqueda por palabras del legacy: referencias exactas de `tesoreria.vb6` (`txtPersona_KeyPress`, `collectionSearch`, `findSearch`/`fillPersona`), el contrato del backend (`PersonaController.findByStrings` sobre `vw_persona_key`, AND de `LIKE`, tope 50) y las decisiones de descartar el filtro por facultades y el `GET persona/sugerencias/usuario/{userId}`, y de usar el patrón de buscador de `ui-layout` en lugar de replicar la ventana modal `frmSearchNew`.
- test: Specs de `buscador-persona` (consulta con las palabras tras la demora, nada con menos de dos letras, selección por teclado y por click emitiendo sólo los campos seguros, Escape, aviso sin coincidencias y de tope, error que no bloquea la siguiente búsqueda, cambio externo del texto sin re-consultar, base derivada de `API_URL` y doble vía) y de `persona-busqueda` (términos desde "apellido, nombre", relevancia sin tildes con desempates, proyección lista blanca, listas envueltas y filas inservibles); nueva spec de `DatosPersonalesComponent` (render del buscador compartido, selección que completa documento y consulta, escritura manual que limpia el nombre, validación conservada).

### Changed

- refactor(externo-consulta): "Apellido y nombre" de `/chequeras` usa el `ui-buscador-persona` compartido y la vista eliminó su maquinaria de sugerencias propia: se quitan `ChequerasService.sugerirPersonas` (`GET persona/sugerencias/usuario/{userId}`), el modelo `PersonaSugerida`, el estado de sugerencias del store (`EstadoSugerencias`, `escribirNombre`, `cerrarSugerencias`, `MINIMO_SUGERENCIA`, demora interna de 300 ms) y el combobox con navegación por teclado del template; `elegirPersona` sigue completando documento, tipo de documento y nombre y ejecutando la búsqueda, y `terminosBusqueda`/`ordenarSugerencias` pasan de `chequeras.utils` a `@tesoreria/ui-layout`. Semántica de búsqueda alineada al legacy: global contra `POST persona/search` sin filtro de las facultades del usuario, desde 2 letras por término (antes 3 alfanuméricos) con tope de 50 (antes 8). Actualizadas las specs de store, servicio, utils, componente y rutas.
- docs: README agrega `buscador-persona` a los buscadores de `@tesoreria/ui-layout`, documenta la consulta por persona en guarani y actualiza la versión; `docs/architecture.md` suma `BuscadorPersonaComponent` al nodo `@tesoreria/ui-layout` y la relación `Datos Personales → BuscadorPersona Component` en el diagrama de Guaraní.

## [0.24.0] - 2026-09-26

### Added

- feat(shared-api): `LoginResponse` incorpora los flags del perfil devueltos por el backend (`administrador`, `usuarioExterno`, `activo`, `imprimeChequera`, `numeroOpManual`, `habilitaOpEliminacion`, `eliminaChequera`, `modificaChequera`, `lastLog`, `googleMail`), todos opcionales para tolerar sesiones guardadas antes del deploy. Nuevos helpers `esFlagActiva`, `esAdministrador` y `esUsuarioExterno` en `auth.flags.ts` (un único punto de parseo del contrato 1/0).
- feat(shared-api): Guards de acceso por módulo en `module-access.guard.ts`: `administradorGuard` habilita el app **administrador** sólo con `administrador = 1`, y `usuarioInternoGuard` bloquea los apps internos cuando `usuarioExterno = 1` (esos usuarios sólo operan **externo-consulta**). Si la sesión en storage aún no trae el flag (sesión previa al deploy o `/login` que devuelve sólo el token), la guardia **espera a `GET /me/:userId`** antes de decidir, en vez de evaluar datos viejos y bloquear la primera navegación; `administradorGuard` falla cerrado ante error de perfil y `usuarioInternoGuard` mantiene el comportamiento histórico. Ambas redirigen a la ruta pública `sin-acceso` y, sin sesión, a `/login` con `returnUrl`. Se exporta `SIN_ACCESO_RUTA` para registrar la ruta en cada app sin duplicar literales.
- fix(shared-api): `AuthService.getUser` deduplica la solicitud en curso (`shareReplay`) para que constructor, post-login y guards compartan un único `GET /me/:userId`, amplía la condición de persistencia del merge a respuestas con `userId` aunque no traigan `login`, y **excluye el `token` de `/me`** de la sesión: si el backend responde con un JWT de placeholder (p. ej. `dummy-jwt-token-replace-later`) no invalida el token real emitido por `/login`.
- feat(ui-layout): Nuevo `NoAccesoComponent` (`<ui-no-acceso>`), pantalla pública de "acceso restringido" con botón de cierre de sesión, registrada en las rutas `sin-acceso` de administrador, compras, pagos, chequeras, contable, contratados y guarani antes del wildcard (evita el bucle `/login ↔ ruta protegida` porque `LoginComponent` re-navega si hay sesión).
- feat(administrador): Nueva pantalla "Asignaciones" (`AsignacionUsuariosComponent`, ruta perezosa `/asignaciones` protegida con `[authGuard, usuarioInternoGuard, administradorGuard]` e ítem en el menú del shell) para asignar/desasignar sedes geográficas, clases de chequera y facultades a un usuario: búsqueda de usuarios vía `GET /usuario/search?q=` (mínimo 2 caracteres, `debounce` 300 ms) y checkboxes que aplican cada cambio de inmediato sobre los slices `usuarioChequeraGeografica` / `usuarioChequeraClaseChequera` / `usuarioChequeraFacultad` (GET/POST/DELETE) mediante el nuevo `UsuarioChequeraService`, con mensajes de éxito/error que se ocultan automáticamente a los 5 s.

### Changed

- feat(shared-api): La sesión se revalida contra `GET /auth/me/{userId}` al hidratar `localStorage` y también después de un `login` exitoso: el backend es la fuente de verdad de los flags de acceso y un `currentUser` alterado a mano se sobreescribe al arrancar la app (la defensa real sigue siendo la autorización 401/403 en el gateway, ya cubierta por `errorInterceptor`).
- feat(administrador): `dependencias`, `proveedores` y `gastos` exigen ahora `[authGuard, usuarioInternoGuard, administradorGuard]`.
- feat(apps): `compras`, `pagos`, `chequeras`, `contable`, `contratados` y `guarani` encadenan `usuarioInternoGuard` a sus rutas protegidas, preservando `guaraniSedePrincipalGuard` en su orden. `externo-consulta` permanece sin cambios.
- docs: `docs/architecture.md` actualiza el diagrama de secuencia de autenticación, el modelo `LoginResponse` y documenta las guards de acceso por módulo.
- test: Specs de `auth.flags`, `administradorGuard`/`usuarioInternoGuard` (permitido, bloqueado, flag ausente y sesión nula), de revalidación de sesión (flags adulterados en storage se sobreescriben con `/me` y `/login` hidrata flags), y de `NoAccesoComponent`.

## [0.23.0] - 2026-09-24

### Added

- feat(ui-auth): Nuevo `CambioClaveModalComponent` (`<lib-cambio-clave-modal>`) exportado desde `@tesoreria/ui-auth`: modal de cambio de clave autoatendido que precarga `login` y `nombre` de la sesión (si la sesión no tiene `login`, lo completa vía `AuthService.getUser`), valida campos de contraseña obligatorios y que `newPassword` coincida con `reClaveNueva`, rechaza cambios para cuentas cuyo `login` empieza con `admin`, muestra estado de carga, alertas de error (texto plano, `message` o genérico desde `HttpErrorResponse`) y de éxito ("Cambio REALIZADO") con autocierre; publica `closed` al cerrar por backdrop, botón X o "Salir" y resetea el formulario cada vez que se abre.
- feat(shared-api): `AuthService.changePassword(data)` (`POST auth/change-password`) que fusiona la respuesta con la sesión existente (conserva el token si la respuesta no trae uno) y actualiza `currentUser` en el storage, `currentUser$` y `currentUserSignal`. Nuevo modelo `ChangePasswordRequest` y campo opcional `login` en `LoginResponse`.
- feat(shared-api): `AuthService.getUser(userId)` (`GET auth/me/{userId}`) que refresca la sesión con los datos completos del usuario; el `login` de las credenciales se persiste en la sesión al hacer `login` cuando la respuesta no lo trae, y la rehidratación desde storage pide el perfil si el usuario guardado no tiene `login`.
- feat(ui-layout): `ui-shell` suma el botón "Cambiar clave" junto a logout en el sidebar de escritorio y en el header móvil, y renderiza `lib-cambio-clave-modal` controlado por la señal `isCambioClaveOpen`. Para esto `@tesoreria/ui-layout` pasa a depender de `@tesoreria/ui-auth` (misma `type:ui`/`scope:shared`).
- test: Specs de `cambio-clave-modal` (render condicionado a `isOpen`, precarga de datos, validación de coincidencia de claves, bloqueo de cuentas `admin`, éxito con mensaje y cierre, errores del backend y evento `closed`), de `auth.service` (`changePassword` actualiza sesión y storage) y de `ui-shell` (apertura y cierre del modal desde el sidebar).

### Changed

- chore(apps): Los `index.html` de las ocho aplicaciones estandarizan `lang="es"`, doctype en minúsculas y títulos legibles `"<Módulo> - Tesorería"`.
- refactor(externo-consulta): La raíz deja de pasar `logoUrl="/logo.png"` al shell y usa la marca de texto "UM · Tesorería" como el resto de las apps.
- docs: README y `docs/architecture.md` reflejan la dependencia `ui-layout → ui-auth` (modal de cambio de clave en el shell) y amplían los modelos de autenticación (`login` en `LoginResponse`, `getUser`/`changePassword` en `AuthService`, `ChangePasswordRequest`).

## [0.22.0] - 2026-09-24

### Added

- feat(ui-layout): Nuevo `UiShellComponent` (`<ui-shell>`), shell J2 de todas las aplicaciones que reemplaza la composición navbar + sidebar: sidebar oscuro con marca (texto "UM · Tesorería" o logo institucional vía `logoUrl`) y nombre del módulo, menú (`ShellMenuItem[]` con `label` y `path`, resaltado del ítem activo y `exact` en la raíz), badge de entorno con color por ambiente y tooltip con la versión, usuario con sede y logout que limpia la sesión y navega a `/login`. En pantallas chicas muestra un header compacto y pestañas de navegación horizontales; sin sesión solo renderiza el `router-outlet`.
- feat(ui-layout): Utilidades de componentes del tema J2 en `tokens.css`: nuevos tokens `--color-um-primary-hover` y `--color-um-btn-border`, base del `body` con tipografía y color de tinta UM, y clases en `@layer components` para los patrones repetidos: `.um-page-header`, `.um-eyebrow`, `.um-page-title`, `.um-page-desc`, `.um-section`, `.um-label`, `.um-input` (con `.um-input-invalid`), `.um-btn-primary`, `.um-btn-secondary`, `.um-link-btn`, `.um-alert` (+ `-error`/`-warn`/`-success`), `.um-card`, `.um-badge` y `.um-table` (encabezado, celdas y hover de filas). Las vistas usan estas clases en lugar de cadenas largas de utilities, y la paleta `um-*` es la única fuente de colores.
- test(ui-layout): Spec de `ui-shell` que cubre la marca con y sin `logoUrl`, el menú del sidebar con su etiqueta de sección, el badge de entorno (etiqueta, tooltip con versión, rojo para entornos desconocidos y ausencia sin `APP_ENV_INFO`), el usuario y su sede, el logout que limpia la sesión y navega, y el `router-outlet` pelado cuando no hay sesión.

### Changed

- refactor: Las raíces de las ocho aplicaciones (administrador, chequeras, compras, contable, contratados, guarani, pagos y externo-consulta) ahora solo renderizan `<ui-shell>` con su marca, nombre de módulo y menú; se eliminan las composiciones inline duplicadas y los `app.css` vacíos. Externo-consulta migra su sidebar piloto (con `/logo.png`) al shell compartido.
- refactor(ui-layout): Eliminados `NavbarComponent`, `SidebarComponent` y `UiLayoutComponent` con sus templates, CSS vacíos y specs; el badge de entorno pasa del navbar a `ui-shell` con estilo de anillo y color por ambiente. El `index.ts` exporta ahora el shell y los dos buscadores (`buscador-cuenta-contable`, `buscador-proveedor`).
- design: Migración a J2 del login (`ui-auth`) y de las vistas de las librerías de features (proveedores, gastos, orden de compra en sus tres vistas, buscador de cuenta, buscador contable y buscador de proveedor) y de las vistas de las apps (dependencias, facturas pendientes, welcome de chequeras, beneficios/ubicaciones/datos personales y pendientes pre-guaraní de guarani, chequeras y su modal de detalle en externo-consulta): se reemplazan colores sueltos (azules/grises) y cadenas largas de utilities por tokens y clases `um-*`, con formateo Prettier de los templates.
- docs: README documenta el sistema de diseño J2 (tokens, shell, utilidades y la vista de chequeras de externo-consulta como referencia viva) y actualiza el diagrama de arquitectura; `docs/architecture.md` reemplaza `NavbarComponent`/`SidebarComponent` por `UiShellComponent` en el nodo de `ui-layout`; AGENTS.md añade la convención de diseño UI (tema J2, `tokens.css`, `<ui-shell>`, clases `um-*`).

## [0.21.0] - 2026-09-24

### Added

- feat(externo-consulta): Nueva vista `/chequeras` ("Estado de Chequeras") para personal administrativo: consulta de chequeras de alumnos de las facultades asignadas al usuario, con el lenguaje visual de guarani y el orden de la pantalla "Estado de Chequera" del sistema de escritorio. Se busca por número y tipo de documento, por apellido y nombre con sugerencias mientras se escribe (a partir de 3 letras o dígitos sin contar signos, como exige el core; ordenadas por relevancia y navegables con teclado; si el core igual responde 400, la lista queda vacía en lugar de mostrar un error), o por número de chequera (`facultad/tipo/serie` o `facultad/serie`, sólo de facultades asignadas). El lectivo por defecto es el vigente según sus fechas (`lectivo/last` devuelve el próximo). Consume `GET chequeraSerie/usuario/{userId}/lectivo/{lectivoId}`, que devuelve sólo las chequeras de las facultades asignadas al usuario en `usuario_chequera_facultad`. Muestra titular, deuda vencida total, filtro local por unidad académica, tarjetas "Todas" / "Con deuda vencida", número de chequera como `facultad/tipo/serie` y paginación con "Ver más".
- feat(externo-consulta): Modal de detalle de chequera con tarjeta de deuda (`chequeraCuota/deuda`; el centinela de chequera inexistente se muestra como "Deuda no disponible") y cuotas con los campos del reporte "Estado de Chequera": agrupadas por producto, con Cuota n/total, Período, A pagar, Fecha de pago, Pagado con referencia (archivo o tipo de pago) y subtotales de producto, pagado y deuda (la deuda es el saldo de cada cuota impaga, así un recargo pagado en una cuota no descuenta deuda de otras). El "Primer vencimiento adeudado" sale de la primera cuota vencida e impaga, porque `vencimiento1`/`importe1` de `chequeraCuota/deuda` son de la primera cuota de la chequera aunque esté pagada. Cada cuota muestra su estado (Pagada, Pendiente, Vencida desde el primer vencimiento, Baja, Compensada y "A definir" para cuotas impagas con importe 0, como el arancel de diciembre a febrero antes de fijarse su importe) y se resalta la próxima. La única descarga es "Estado (PDF)" (`chequera/generateEstadoPdf/.../{debitoTipoId}` con débito directo por CBU, `debitoTipoId = 2`); es un endpoint nuevo del core que hasta publicarse responde 404, y la vista lo informa. Se cierra con Esc o con click en el fondo, mantiene el foco adentro y lo devuelve al botón que lo abrió.
- feat(externo-consulta): Formato `es-AR` (`LOCALE_ID`) para montos en pesos. Las fechas se muestran por día calendario para que un vencimiento en UTC no se corra un día.
- test(externo-consulta): Specs de utilidades de fechas y estados, focus trap, servicio (URLs, parámetros y blob del PDF de estado), store de búsqueda (cancelación, errores que no cortan búsquedas siguientes, paginación, filtro local, sugerencias por nombre con demora, mínimo de 3 letras o dígitos ("pe j", "o'r") y 400 como lista vacía, y búsqueda por número de chequera), componente (combobox navegable con teclado), modal (respuestas tardías de otra chequera, PDF inválido o con error) y rutas.

### Changed

- refactor(externo-consulta): La raíz y las rutas desconocidas redirigen a `/chequeras` (carga diferida con `authGuard`). Se eliminan el ítem "Inicio" y `BlankComponent`.
- design: La vista de chequeras usa la dirección J2 y los tokens compartidos de color, tipografía y espaciado, disponibles para las ocho aplicaciones.
- docs: README documenta la vista, cómo probarla localmente y la limitación de seguridad; la versión del README se actualiza a 0.21.0.

### Fixed

- fix(auth): El login muestra un error legible ante credenciales incorrectas, conserva la ruta de regreso y redirige a usuarios con sesión activa; los errores de otras solicitudes mantienen el `returnUrl` al volver al login.
- fix(externo-consulta): Una búsqueda por documento limpia el error anterior de búsqueda por número de chequera; los textos de ayuda mantienen el tratamiento de usted.

### Requisitos

- La vista requiere un core que incluya el commit `43ada0cb` (rama `feat/chequeras-por-usuario-y-sugerencias`, todavía sin mergear en `develop`), que agrega `chequeraSerie/usuario/{userId}/lectivo/{lectivoId}` y `persona/sugerencias/usuario/{userId}`. Con un core anterior, la búsqueda y las sugerencias responden 404.
- "Estado (PDF)" depende de `chequera/generateEstadoPdf/...`, que el core todavía no publicó. Hasta entonces el botón informa que el PDF no está disponible.

### Security

- El filtro por facultad depende del `userId` que envía el frontend y que hoy nadie verifica contra la sesión. No exponer la vista a usuarios externos reales hasta que el gateway vincule el `userId` a la sesión.
- Las sugerencias por nombre usan `GET persona/sugerencias/usuario/{userId}`, acotado en el core a las facultades del usuario y con campos mínimos. Hereda la misma limitación: el `userId` no se verifica contra la sesión.

## [0.20.0] - 2026-09-22

### Added

- feat(externo-consulta): Añadida la aplicación `externo-consulta` (puerto 4208) como módulo de consulta para usuarios externos: login con `@tesoreria/ui-auth`, ruta raíz protegida por `authGuard` con `BlankComponent` como contenedor, layout con `ui-navbar`/`ui-sidebar`, `Dockerfile`, `entrypoint.sh`, `nginx.conf` y proyectos de lint/test propios.
- feat(ui): Indicador de entorno en el navbar de `@tesoreria/ui-layout`: badge de color junto al nombre del usuario (LOCAL gris, DESARROLLO ámbar, STAGING violeta, PRODUCCIÓN verde, SIN DEFINIR rojo) cuyo tooltip expone `Entorno | Versión`. Solo se renderiza cuando `APP_ENV_INFO` está proveído.
- feat(shared-api): Añadida la API pública `env` (`libs/shared-api/src/lib/env.ts`): token `APP_ENV_INFO`, `provideAppEnvInfo` (provee la info y prefija el `document.title` con la etiqueta del entorno) y `getEnvDisplay`, que normaliza mayúsculas, espacios y guiones bajos y acepta sinónimos (`prod`, `dev`, `desarrollo`, `preproduccion`, `localhost`, etc.), devolviendo `unknown`/`SIN DEFINIR` para valores ausentes o no reconocidos.
- feat(deploy): Los `entrypoint.sh` de las ocho aplicaciones reemplazan ahora los placeholders `ENV_NAME_PLACEHOLDER` y `APP_VERSION_PLACEHOLDER` en los `.js` compilados con las variables de entorno `ENV_NAME` y `APP_VERSION` del contenedor; si la variable no está definida se inyectan `desconocido`/`sin-version` para evidenciar despliegues mal configurados con el badge rojo. La lógica de reemplazo se factorizó en la función `replace_placeholder`.
- feat(environments): Los `environment.ts` de producción de todas las apps exponen `env` y `version` sobre los placeholders, y los `environment.development.ts` fijan `env: 'local'` y `version: 'dev'`.
- build: Añadido `fileReplacements` a la configuración `development` de los `project.json` de las ocho aplicaciones para que `nx serve` use el `environment.development.ts` correspondiente.
- test: Añadida la spec de `getEnvDisplay` (mapeos, sinónimos, normalización de separadores y valores desconocidos/nulos) y extendida la spec de `NavbarComponent` para cubrir el badge (etiqueta, tooltip con versión, entorno desconocido en rojo) y su ausencia sin `APP_ENV_INFO`.
- ci: Las matrices de `docker-publish.yml`, `deploy-develop.yml` y `deploy-staging.yml` incluyen `externo-consulta`; el diagrama de arquitectura del workflow de documentación suma el nodo `externo-consulta :4208` con su conexión al gateway.

### Changed

- chore: `npm run serve:all` levanta ahora también `externo-consulta` en el puerto 4208.
- docs: README y AGENTS.md documentan la nueva aplicación, su puerto y su Dockerfile; el diagrama Mermaid del README incluye el nodo `EC` con sus dependencias a API, AUTH y LAYOUT.

## [0.19.0] - 2026-09-14

### Added

- feat(guarani): El modal de Datos Personales acepta ahora la entrada `persona` (`DatosPersonalesAlumno`), por lo que se puede abrir directamente desde la lista de Pendientes Pre Guaraní con el objeto de la persona sin volver a consultarla por documento.
- feat(guarani): El campo "Documento" del modal muestra el tipo como `descripción (abreviatura)` combinando `descripcion` y `descAbreviada` de `tipoDocumentoRel`, con fallback a cada valor por separado y `-` cuando ambos ausentan (`tipoDocumentoEtiqueta`).
- feat(guarani): La captura de datos personales processa ahora respuestas por alumno (`CreatePersonalesResponse[]` con `result`): mensaje de éxito si todos son correctos, aviso parcial con conteo (`X de Y alumnos`), error si ninguno se completó y mensaje distinto cuando no se encontraron alumnos. Tras un resultado total o parcial se recargan los datos.
- feat(guarani): El documento del buscador de Datos Personales admite letras y números (validación `^[0-9a-zA-Z]+$`) en lugar de solo dígitos; se eliminó el `inputmode="numeric"`.
- test(guarani): Añadidas pruebas de `DatosPersonalesService` (URLs de captura/preuniversitario, normalización de respuestas nulas, vacías o de objeto único y eliminación de elementos nulos) y de `DatosPersonalesModalComponent` (escenarios de captura total/parcial/nula/fallida, recarga tras crear preuniversitario y renderizado de `tipoDocumentoEtiqueta`).

### Changed

- feat(guarani): Tras crear el preuniversitario con éxito el modal recarga los datos del alumno automáticamente.
- refactor(guarani): Las URLs del `DatosPersonalesService` se construyen desde una `baseUrl` común y las respuestas de `capturar`/`crearPreuniversitario` se estandarizan con `normalizarLista`, que convierte `null` u objeto único en arreglo.
- refactor(guarani): `PropuestaAspira.personaRel` en Pendientes Pre Guaraní usa ahora el modelo `DatosPersonalesAlumno` en lugar de una estructura inline duplicada.

## [0.18.0] - 2026-09-04

### Added

- feat(guarani): Añadido el filtro obligatorio "Año académico" en Pendientes Pre Guaraní: entrada numérica de máximo 4 dígitos con saneo de caracteres no numéricos, se persiste en la sesión junto al resto de filtros y se añade al final de la consulta como `/anio/academico/{anio}`.
- feat(guarani): Añadida la columna "Año académico" en la tabla de resultados de Pendientes Pre Guaraní, a partir del nuevo campo opcional `anioAcademico` de `PropuestaAspira`.
- feat(guarani): Añadida la acción "Crear Preuniversitario" en el modal de Datos Personales, que invoca `GET /generate/preuniversitario/create/{documento}` y muestra mensajes de éxito o error. La función queda temporalmente deshabilitada (`preuniversitarioHabilitado = false`) durante su validación.
- test(guarani): Añadidas pruebas de Pendientes Pre Guaraní para la URL con año académico, el bloqueo de la consulta sin año académico y el descarte de caracteres no numéricos en el filtro.

### Changed

- feat(ui): Renombrada la etiqueta "Ciclo lectivo" a "Ciclo lectivo Chequera" en la sección de resultados de Pendientes Pre Guaraní.

### Fixed

- fix(deploy): Los `nginx.conf` de las siete aplicaciones usan ahora el resolver DNS interno de Docker (`127.0.0.11` con TTL de 10 s) y un `proxy_pass` dinámico sobre `$request_uri` para el proxy `/api/` al gateway, de modo que el nombre `tesoreria-gateway-service` se resuelve en cada petición y no queda cacheado tras reinicios del gateway.

## [0.17.1] - 2026-08-24

### Changed

- chore(ci): Ajustada la estrategia de tags Docker en los workflows de `develop` y `staging` para usar `type=raw,value=${{ github.sha }}` en lugar de `type=sha`, garantizando el uso del SHA completo del commit.

## [0.17.0] - 2026-08-24

### Added

- feat(ci): Añadidos workflows de despliegue automatizado para los entornos `develop` y `staging`. Cada pipeline verifica la aplicación (lint, test y build de todas las apps con Nx), construye las imágenes Docker de las siete aplicaciones, las publica en Docker Hub con tag de commit y las despliega en runners self-hosted mediante scripts de infraestructura.

## [0.16.0] - 2026-08-10

### Added

- feat(guarani): Datos Personales disponible para todas las sedes: la ruta `/datos-personales` ya no exige sede principal y el menú de las sedes secundarias lo incluye junto a Pendientes Pre Guaraní.

### Changed

- test(guarani): Actualizadas las pruebas del menú para cubrir el acceso de las sedes secundarias a Datos Personales.

### Fixed

- fix(guarani): La captura de datos personales apunta al endpoint del backend `/generate/personales/create/{documento}` en lugar de `/generate/personales/documento/{documento}`.

## [0.15.0] - 2026-08-08

### Added

- feat(guarani): Añadido control de acceso y filtrado de ubicaciones por `geograficaId` para limitar las opciones administrativas a la sede principal.
- test(guarani): Añadidas pruebas para el menú por sede, el guard de navegación y la carga de pendientes.

### Changed

- feat(guarani): Persistidos los filtros de pendientes en la sesión y restaurados al volver a la pantalla.
- fix(guarani): Robustecida la consulta de pendientes ante respuestas vacías, inválidas, lentas o con errores HTTP.
- refactor(auth): Ampliado `LoginResponse` con el identificador geográfico opcional de la sede.

## [0.14.2] - 2026-08-07

### Changed

- test: Actualizadas las pruebas de aplicaciones y componentes para usar los nombres y componentes standalone actuales.
- chore(ui-auth): Corregidas las rutas relativas de configuración, salida de compilación, caché y cobertura de la librería.

## [0.14.1] - 2026-08-07

### Changed

- refactor(ui): Migradas las vistas compartidas y de gestión al control flow moderno de Angular.
- style(ui): Actualizados los templates y reglas de lint para mantener el formato y los selectores de componentes consistentes.

### Fixed

- fix(ui): Mejorada la interacción por teclado y el cierre de modales y menús desplegables.

## [0.14.0] - 2026-08-07

### Added

- feat(guarani): Añadida la consulta de beneficios junto con los datos personales y la visualización del porcentaje asociado a cada requisito presentado.

### Changed

- chore(release): Sincronizadas las versiones de `package.json` y `package-lock.json` para que la instalación con `npm ci` del pipeline de GitHub sea reproducible.

## [0.13.1] - 2026-08-06

### Fixed

- fix(guarani): Limpia la búsqueda, selección y resultados de chequera al cambiar de propuesta, facultad o ubicación, y después de guardar una asociación.

## [0.13.0] - 2026-08-06

### Added

- feat(auth): Añadidos interceptores compartidos para enviar el token Bearer y gestionar respuestas 401/403.
- test(auth): Añadidas pruebas del interceptor de autenticación para solicitudes con y sin token.
- feat(ci): Añadida validación de lint, tests y builds de proyectos afectados en Pull Requests hacia `main`.

### Changed

- refactor(auth): El estado de sesión ahora se expone también mediante signals para el interceptor y el guard.
- refactor(routes): Login y funcionalidades compartidas se cargan de forma lazy en las aplicaciones configuradas.
- refactor(docker): Los Dockerfiles pasan a ser imágenes Nginx runtime-only; el build de Nx se ejecuta previamente y sus artefactos se reutilizan en la publicación.
- refactor(ci): El pipeline de imágenes construye las siete aplicaciones, comparte los artefactos `dist/apps` y publica la matriz incluyendo `guarani`.
- feat(guarani): Los resultados de pendientes muestran el porcentaje de beneficio asociado a la chequera.
- docs: Actualizados README, arquitectura Mermaid, versión y referencias al pipeline de documentación.

## [0.12.0] - 2026-08-06

### Added

- feat(guarani): Añadida la acción de captura de datos personales por documento desde el modal de consulta.
- feat(guarani): Añadida la consulta y visualización del número de chequera de cada inscripción preuniversitaria.

### Changed

- feat(guarani): La consulta de pendientes requiere ciclo lectivo y descarta respuestas obsoletas al cambiar los filtros.
- style(ui): Ajustada la escala tipográfica global de las aplicaciones a 87.5% para una interfaz más compacta.
- docs: Actualizados la versión, el diagrama de arquitectura y el pipeline para publicar los diagramas Mermaid renderizados.

## [0.11.0] - 2026-08-04

### Added

- feat(guarani): Nueva ruta protegida `/datos-personales` para consultar datos de alumnos por documento.
- feat(guarani): Modal de datos personales con información personal, contactos y requisitos presentados.
- feat(guarani): Acción para abrir los datos personales de cada alumno desde los resultados de pendientes.
- feat(guarani): Asociación, consulta y eliminación de tipos de chequera por propuesta y ciclo lectivo.

### Changed

- feat(guarani): Las propuestas se filtran por facultad y ubicación antes de habilitar la consulta de pendientes.
- docs: Actualizados README, arquitectura Mermaid y enlace del portal generado para reflejar los módulos actuales de Guaraní.

## [0.10.0] - 2026-08-02

### Added

- feat(guarani): Nueva aplicación Guaraní en el puerto `4207`.
- feat(guarani): Consulta de pendientes preuniversitarios por facultad, propuesta, ubicación y fecha.
- feat(guarani): Gestión de asociaciones entre sedes Guaraní y sedes Tesium.
- feat(guarani): Gestión de beneficios asociados a requisitos documentales.
- feat(guarani): Dockerfile, proxy Nginx y configuración de entorno para despliegue independiente.

### Changed

- refactor(ui-auth): Actualizado el barrel de `@tesoreria/ui-auth` para exportar el componente de login actual.
- refactor(workspace): Añadido `guarani` a `serve:all`, al pipeline de documentación y a la matriz de imágenes Docker.
- docs: Actualizados README y diagramas de arquitectura para incluir la aplicación Guaraní.

## [0.9.1] - 2026-07-10

### Added

- chore(ci): Nuevo workflow `docker-publish.yml` para build y push automático de imágenes Docker a Docker Hub
- chore(ci): Soporte de matrix strategy para construir las 6 aplicaciones en paralelo (administrador, chequeras, compras, contable, contratados, pagos)
- chore(ci): Integración de cache GHA para optimizar tiempos de build de Docker

## [0.9.0] - 2026-06-02

### Added

- feat(libs): Nueva librería `@tesoreria/feature-orden-compra` con módulo completo de Órdenes de Compra
- feat(compras): Nuevo módulo Órdenes de Compra con rutas `/orden-compra`, `/orden-compra/nueva`, `/orden-compra/oc/:id`
- feat(libs): Nuevo componente `BuscadorProveedorComponent` en `@tesoreria/ui-layout` para búsqueda de proveedores
- feat(compras): Integración de buscador de proveedores en formulario de proveedores
- feat(proveedores): Integración de `BuscadorProveedorComponent` en lugar de `BuscadorCuentaComponent`
- feat(orden-compra): Dashboard de OC con listado, simulación de roles y filtros por estado
- feat(orden-compra): Formulario multi-paso de creación de OC con carga de presupuestos, búsqueda de artículos, imputación contable y centros de costo
- feat(orden-compra): Flujo de aprobación por umbrales de monto con simulación de roles (Director de Compras, Administración, Rector, etc.)
- feat(orden-compra): Historial de tramitación tipo chat con adjuntos simulados (PDF)
- feat(orden-compra): Estados de OC: Pendiente Aprobación, Aprobada, Enviada, Cumplida, Anulada, Factura Parcial

### Changed

- refactor(ui-layout): Renombrado `BuscadorCuentaComponent` → `BuscadorCuentaContableComponent` para mayor claridad
- refactor(compras): Menú de navegación actualizado con entrada "Compras" para Órdenes de Compra
- refactor(proveedores): Reemplazado Buscador de Cuenta Contable por Buscador de Proveedor en formulario de proveedores
- refactor(docs): Pipeline de documentación mejorado con tabla de commits, PRs, métricas y copia de carpeta `docs/`
- refactor(deps): Actualizado `tsconfig.base.json` con path mapping para `@tesoreria/feature-orden-compra`

## [0.8.0] - 2026-05-09

### Added

- feat(libs): Nueva librería `@tesoreria/feature-gastos` con GastosComponent compartido
- feat(administrador): Añadido módulo Gastos con ruta `/gastos` y entrada en navegación
- feat(pagos): Añadido módulo Gastos con ruta `/gastos` y entrada en navegación

### Changed

- refactor(compras): Migrado GastosComponent a librería compartida `@tesoreria/feature-gastos`
- refactor(api): Cambiada URL base de API a `/api/tesoreria/core` en GastosComponent (independencia de environment)

## [0.7.0] - 2026-05-08

### Added

- feat(administrador): Añadido módulo Proveedores con ruta `/proveedores` y entrada en navegación
- feat(pagos): Añadido módulo Proveedores con ruta `/proveedores` y entrada en navegación
- feat(libs): Nueva librería `@tesoreria/feature-proveedores` para compartir ProveedoresComponent entre apps
- feat(ui-layout): BuscadorCuentaComponent ahora exportado desde `@tesoreria/ui-layout` como componente compartido

### Changed

- refactor(compras): Migrado ProveedoresComponent a librería compartida `@tesoreria/feature-proveedores`
- refactor(compras): Migrado BuscadorCuentaComponent a `@tesoreria/ui-layout`
- refactor(administrador): Migrado BuscadorCuentaComponent a `@tesoreria/ui-layout`
- refactor(api): Cambiada URL base de API a `/api/tesoreria/core` en ProveedoresComponent y BuscadorCuentaComponent (independencia de environment)
- refactor(docs): Simplificado pipeline de documentación reemplazando Compodoc por Nx Graph y dashboard interactivo
- refactor(docs): Eliminados triggers de PR en pipeline de documentación para optimizar ejecuciones

### Removed

- remove(compras): Eliminado `apps/compras/src/app/shared/buscador-cuenta/` (migrado a ui-layout)
- remove(administrador): Eliminado `apps/administrador/src/app/shared/buscador-cuenta/` (migrado a ui-layout)

## [0.6.0] - 2026-05-07

### Added

- feat(administrador): Nuevo módulo Dependencias con asignación de cuentas contables
- feat(administrador): Buscador de cuentas contables reutilizable (BuscadorCuentaComponent)
- feat(administrador): Ruta `/dependencias` con redirección desde raíz
- feat(administrador): Actualización del menú de navegación de "Inicio" a "Dependencias"

### Changed

- refactor(administrador): Eliminado uso de BlankComponent como ruta raíz, reemplazado por redirect a `/dependencias`

## [0.5.1] - 2026-05-07

### Fixed

- fix(compras): Eliminado mapeo redundante de `cuenta` a `numeroCuenta` en GastosComponent, ya que el backend retorna `numeroCuenta` correctamente

## [0.5.0] - 2026-05-07

### Added

- feat(pagos): Nueva aplicación pagos con módulo de facturas pendientes y descarga de planillas Excel
- feat(administrador): Nueva aplicación administrador (renombrada desde gestion)
- feat(contable): Nueva aplicación contable para módulo financiero
- feat(contratados): Nueva aplicación para gestión de contratados
- feat(ui-layout): Integración de logo institucional en sidebar (logo.png)
- feat(compras): Actualización de gastos con mejoras en formularios y validaciones

### Changed

- refactor(apps): Renombrado de gestion a pagos con nueva estructura de rutas y componentes
- refactor(compras): Actualización de componente de gastos con mejoras en UI y lógica
- refactor(ui-layout): Reemplazo de icono SVG por imagen de logo en sidebar
- refactor(docker): Actualización de Dockerfiles para nuevas aplicaciones (administrador, contable, contratados, pagos)

### Removed

- remove(gestion-e2e): Eliminada aplicación de pruebas e2e para gestion
- remove(gestion): Eliminada aplicación original, reemplazada por pagos y administrador

## [0.4.0] - 2026-05-05

### Added

- feat(compras): Nuevo módulo de Gastos con gestión de artículos y conceptos de gasto
- feat(compras): Integración de Gastos en el menú de navegación con icono SVG
- feat(compras): Buscador de gastos con debounce y paginación
- feat(compras): Formulario de gastos con asignación directa y selector de cuenta contable
- feat(compras): Modal de creación/edición de gastos con validación de formularios React Forms
- feat(compras): Integración de BuscadorCuentaComponent en módulo Gastos

### Changed

- refactor(compras): Búsqueda de proveedores con debounce automático y limpieza de código
- refactor(compras): Eliminación de console.log y comentarios innecesarios en ProveedoresComponent
- refactor(compras): Mejora en manejo de errores y detección de cambios con NgZone en GastosComponent
- fix(compras): Búsqueda de proveedores ahora acepta múltiples términos separados por espacios

## [0.3.0] - 2026-05-04

### Added

- feat(docker): Soporte SSL/TLS con certificados auto-firmados para todas las aplicaciones
- feat(docker): Proxy inverso en Nginx para rutas `/api/` hacia `tesoreria-gateway-service:8301`
- feat(docker): Redirección automática de HTTP (80) a HTTPS (443) en configuraciones Nginx
- feat(docker): Exposición del puerto 443 en todos los Dockerfiles de aplicaciones

### Changed

- refactor(docker): Actualización de configuraciones Nginx para escuchar en 443 SSL
- refactor(docker): Instalación de OpenSSL y generación de certificados en etapa de build de Docker
- refactor(docker): Adición de headers de proxy en configuración de Nginx para rutas `/api/`

## [0.2.0] - 2026-05-03

### Added

- feat: Docker support para todas las aplicaciones (compras, gestion, chequeras)
- feat: Multi-stage Dockerfiles con Node.js 24-alpine y Nginx
- feat: Configuración de Nginx para SPA routing en cada app
- feat: Entrypoint scripts para inicialización de entorno en contenedores
- feat: Actualización de configuraciones de entorno para producción

### Changed

- refactor(docs): Pipeline de documentación migrado de Node.js a Java/Maven para generación de dependency tree
- refactor(docs): Wiki simplificada para actuar como portal a la documentación principal
- refactor(docs): Eliminada generación de sitio HTML estático en favor de GitHub Pages
- fix(deps): Sincronización de package-lock.json con dependencias @emnapi

### Apps

- `compras` - Dockerfile, nginx.conf, entrypoint.sh añadidos
- `gestion` - Dockerfile, nginx.conf, entrypoint.sh añadidos
- `chequeras` - Dockerfile, nginx.conf, entrypoint.sh añadidos

## [0.1.0] - 2026-05-03

### Added

- feat: Inicialización de monorepo Angular con Nx workspace
- feat(compras): Módulo de proveedores con buscador de cuentas
- feat(compras): Sistema de autenticación con login y auth guard
- feat: Librería shared-api con servicios de autenticación y modelos
- feat: Librería ui-auth con componente de login
- feat: Librería ui-layout con navbar y sidebar
- feat: Aplicaciones gestion y chequeras configuradas
- feat: Configuración de testing con Vitest y Playwright
- feat: Integración de Tailwind CSS v4 y PostCSS
- feat: Configuración de ESLint y Prettier

### Apps

- `compras` - Gestión de compras con módulo de proveedores
- `gestion` - Aplicación de gestión administrativa
- `chequeras` - Gestión de chequeras

### Libs

- `@tesoreria/shared-api` - Servicios API compartidos y modelos de autenticación
- `@tesoreria/ui-auth` - Componentes de interfaz para autenticación
- `@tesoreria/ui-layout` - Componentes de layout (navbar, sidebar)
