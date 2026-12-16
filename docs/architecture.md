# Arquitectura del Sistema

## Diagrama de Componentes

```mermaid
    flowchart LR
    subgraph "Frontend Client"
        subgraph "Apps"
            Compras["Compras App<br/>:4201"]
            Pagos["Pagos App<br/>:4202"]
            Chequeras["Chequeras App<br/>:4203"]
            Admin["Administrador App<br/>:4204"]
            Contable["Contable App<br/>:4205"]
            Contratados["Contratados App<br/>:4206"]
            Guarani["Guaraní App<br/>:4207"]
            ExternoConsulta["Externo Consulta App<br/>:4208"]
            Sede["Sede App<br/>:4209"]
        end

        subgraph "Libraries"
            SharedAPI["@tesoreria/shared-api<br/>AuthService, guards e interceptores<br/>PermisosService, permisoGuard<br/>y permisoAlgunoGuard<br/>confirmarSalida (canDeactivate)<br/>AccesoDenegadoService<br/>SolicitudAccesoService<br/>Models, tokens API_URL,<br/>HABERES_API_URL y EXTERNO_*"]
            UIAuth["@tesoreria/ui-auth<br/>LoginComponent<br/>CambioClaveModalComponent"]
            UILayout["@tesoreria/ui-layout<br/>UiShellComponent y submenús<br/>Buscadores compartidos<br/>PersonaExactaComponent<br/>InputFechaComponent<br/>TextoEnriquecidoComponent<br/>InactividadComponent<br/>SolicitarAccesoModalComponent<br/>PermisoDirective y PermisoAlgunoDirective<br/>StickyFooterDirective (uiStickyFooter)"]
            UIRichText["@tesoreria/ui-rich-text<br/>EditorEnriquecidoComponent"]
            FeatureProveedores["@tesoreria/feature-proveedores<br/>ProveedoresComponent"]
            FeatureGastos["@tesoreria/feature-gastos<br/>GastosComponent"]
            FeaturePedidoCompra["@tesoreria/feature-pedido-compra<br/>PedidoListaComponent<br/>PedidoFormComponent<br/>PedidoBandejaComponent<br/>PedidoRevisionComponent<br/>PedidoPresupuestoComponent<br/>PedidoConsultaComponent<br/>PedidoDetalleComponent<br/>CotizacionProcesoListaComponent<br/>CotizacionProcesoFormComponent<br/>CotizacionProcesoDetalleComponent<br/>CotizacionProcesoPedidasComponent<br/>CotizacionAdjudicacionComponent<br/>FormalizacionListaComponent<br/>FormalizacionDetalleComponent<br/>RecepcionListaComponent<br/>RecepcionDetalleComponent"]
            FeatureAdministrador["@tesoreria/feature-administrador<br/>DependenciasComponent<br/>UsuariosComponent<br/>AsignacionUsuariosComponent<br/>AutorizantesEnvioComponent<br/>AutoridadesPresupuestoComponent<br/>CotizacionesMinimasComponent"]
            FeaturePermisos["@tesoreria/feature-permisos<br/>PermisosComponent, RolesComponent<br/>CatalogoComponent (sólo lectura + sync)<br/>SolicitudesAccesoComponent<br/>SimuladorComponent"]
            FeatureGuarani["@tesoreria/feature-guarani<br/>GUARANI_ROUTES<br/>Pendientes, Matriculados, Ubicaciones<br/>Beneficios, Datos Personales<br/>permisoGuard y SedePrincipalGuard"]
            FeatureExterno["@tesoreria/feature-externo-consulta<br/>ChequerasComponent<br/>ChequerasBusquedaStore<br/>ChequerasService"]
            FeatureContable["@tesoreria/feature-contable<br/>CUENTAS_BANCARIAS_ROUTES<br/>CuentasBancariasComponent<br/>BancariaService<br/>ASIENTO_INGRESO_ROUTES<br/>AsientoIngresoComponent<br/>AsientoIngresoService<br/>MAYOR_ROUTES<br/>MayorComponent, MayorService"]
            FeatureChequeras["@tesoreria/feature-chequeras<br/>facturacionElectronicaRoutes, cobranzaRoutes,<br/>chequeraRoutes, chequeraAdminRoutes,<br/>pendientesRoutes, consultaRoutes, emisionRoutes<br/>FacturacionElectronicaHome, FacturacionElectronica,<br/>FacturacionElectronicaAutomatica, DetalleRecibosEmitidos,<br/>FacturacionElectronicaService<br/>CobranzasHome, Importar, Importaciones<br/>Generar, PagoManual, BajaChequera<br/>ChequeraAdminHome, Eliminacion, Reemplazo<br/>ChequerasPorPersona, HabilitacionDeudor,<br/>EstadoSinPersona<br/>PendientesHome, PendientesGrado,<br/>PendientesPreuniversitario<br/>ConsultasHome, DetalleCuotas, RegistroPagos,<br/>Deudores, Morosidad, GradoCarrera,<br/>BajasCarrera, GradoCurso, DeudoresPeriodo,<br/>ConsolidadoEmision, ChequerasEmitidas<br/>EmisionHome, EmisionIndividual<br/>BorradoresPendientes, Generacion<br/>Incompletas, Envio, Bandeja, Procesos<br/>EmisionService, EntregaService,<br/>IncompletasService, EnvioService,<br/>ProcesosService, ConsultasService"]
            FeatureContratados["@tesoreria/feature-contratados<br/>CONTRATADOS_ROUTES<br/>Contratos, Ajustes, Planilla<br/>Facturación y Envíos Santander"]
            FeatureSede["@tesoreria/feature-sede<br/>sedeRoutes<br/>SedeHome, Pendientes y Consultas"]
            FeaturePagos["@tesoreria/feature-pagos<br/>PAGOS_ROUTES, FACTURAS_ROUTES,<br/>COSTOS_ROUTES, ORDENES_PAGO_ROUTES,<br/>ORDENES_PAGO_DIRECTAS_ROUTES,<br/>VALORES_ROUTES, TRAZA_CONTABLE_ROUTES<br/>y ANULACIONES_ROUTES<br/>Comprobantes, Facturas, Costos,<br/>Órdenes de pago y directas, Valores,<br/>Traza contable y Anulaciones"]
        end
    end

    Compras --> SharedAPI
    Compras --> UIAuth
    Compras --> UILayout
    Compras --> FeatureProveedores
    Compras --> FeatureGastos
    Compras --> FeaturePedidoCompra

    Pagos --> SharedAPI
    Pagos --> UIAuth
    Pagos --> UILayout
    Pagos --> FeatureProveedores
    Pagos --> FeatureGastos
    Pagos -->|"loadChildren"| FeaturePagos
    FeaturePagos --> SharedAPI
    FeaturePagos --> UILayout

    Chequeras --> SharedAPI
    Chequeras --> UIAuth
    Chequeras --> UILayout
    Chequeras -->|"loadChildren"| FeatureChequeras
    FeatureChequeras --> SharedAPI
    FeatureChequeras --> UILayout

    Admin --> SharedAPI
    Admin --> UIAuth
    Admin --> UILayout
    Admin --> FeatureProveedores
    Admin --> FeatureGastos
    Admin --> FeatureAdministrador
    Admin --> FeaturePermisos

    Contable --> SharedAPI
    Contable --> UIAuth
    Contable --> UILayout
    Contable -->|"loadChildren"| FeatureContable
    FeatureContable --> SharedAPI
    FeatureContable --> UILayout

    Contratados --> SharedAPI
    Contratados --> UIAuth
    Contratados --> UILayout
    Contratados -->|"loadChildren"| FeatureContratados
    FeatureContratados --> SharedAPI
    FeatureContratados --> UILayout

    Guarani --> SharedAPI
    Guarani --> UIAuth
    Guarani --> UILayout
    Guarani -->|"loadChildren"| FeatureGuarani
    FeatureGuarani --> SharedAPI
    FeatureGuarani --> UILayout

    ExternoConsulta --> SharedAPI
    ExternoConsulta --> UIAuth
    ExternoConsulta --> UILayout
    ExternoConsulta -->|"loadComponent"| FeatureExterno
    FeatureExterno --> SharedAPI
    FeatureExterno --> UILayout

    Sede --> SharedAPI
    Sede --> UIAuth
    Sede --> UILayout
    Sede -->|"loadChildren"| FeatureSede
    Sede -->|"loadChildren"| FeatureChequeras
    Sede -->|"loadChildren"| FeaturePagos
    Sede -->|"loadChildren"| FeatureContable
    Sede -->|"loadComponent"| FeatureAdministrador
    FeatureSede --> SharedAPI
    FeatureSede --> UILayout

    FeaturePedidoCompra --> UIRichText

    UILayout -->|"modal cambio de clave"| UIAuth

    SharedAPI -->|"HTTP + Bearer"| BackendAPI["Backend API<br/>Tesorería"]
```

## Flujo de Autenticación

```mermaid
sequenceDiagram
    actor User
    participant Login as Login Component
    participant AuthService as AuthService
    participant AuthGuard as AuthGuard
    participant AuthInterceptor as Auth interceptor
    participant ErrorInterceptor as Error interceptor
    participant API as Backend API

    participant Cambio as Modal Cambiar Clave

    User->>Login: Ingresar credenciales
    Login->>AuthService: login(login, password)
    AuthService->>AuthInterceptor: POST /auth/login
    AuthInterceptor->>API: Solicitud con token si existe
    API-->>AuthService: LoginResponse {token, userId, login, nombre, sede, administrador, usuarioExterno, ...}
    AuthService->>API: GET /auth/me/{userId} (revalidar flags de acceso)
    AuthService-->>Login: Sesión almacenada con flags del backend
    Note over Login,Cambio: Si debeCambiarClave = 1, ui-shell abre el modal forzado y no permite cerrarlo hasta cambiar la clave
    Login->>AuthGuard: Navegar a ruta protegida
    AuthGuard->>AuthGuard: Verificar token
    AuthGuard-->>User: Acceso permitido
    User->>AuthInterceptor: Solicitud protegida
    AuthInterceptor->>API: Authorization: Bearer (sólo solicitudes a la API)
    API-->>ErrorInterceptor: 401 o 403
    ErrorInterceptor->>AuthService: logout()
    ErrorInterceptor-->>User: Navegar a /login
    User->>Cambio: Abrir Cambiar clave desde ui-shell
    Cambio->>AuthService: getUser(userId) para completar la sesión
    AuthService->>API: GET /auth/me/{userId}
    API-->>AuthService: LoginResponse con login
    Cambio-->>User: Sesión completada con login
    User->>Cambio: Completar clave anterior y clave nueva
    Cambio->>AuthService: changePassword(ChangePasswordRequest)
    AuthService->>API: POST /auth/change-password
    API-->>AuthService: LoginResponse actualizado
    AuthService-->>Cambio: Sesión y storage fusionados con la respuesta
    Cambio-->>User: Mensaje de éxito y cierre automático
```

`LoginResponse` incluye `debeCambiarClave` (1 = clave provisoria puesta por un administrador). Cuando la
sesión lo trae en 1, `ui-shell` (`@tesoreria/ui-layout`) abre el modal de cambio de clave y bloquea su
cierre hasta que el usuario la cambie; `POST /change-password` actualiza la sesión y limpia el flag, con
lo que el modal deja de reabrirse.

### Guards de acceso por módulo

`@tesoreria/shared-api` exporta, además de `authGuard` (sólo sesión), guards que leen
los flags de `LoginResponse` (`esAdministrador` / `esUsuarioExterno` en `auth.flags.ts`):

- `administradorGuard`: habilita las rutas del app **administrador** sólo con `administrador = 1`.
- `usuarioInternoGuard`: bloquea los módulos internos cuando `usuarioExterno = 1`,
  que sólo debe operar en **externo-consulta**.

Ambas redirigen a la ruta pública `sin-acceso` (`NoAccesoComponent` de `@tesoreria/ui-layout`),
que cada app registra antes del wildcard para evitar bucles con `/login`. Como el `localStorage`
es editable por el usuario, la sesión se revalida contra `GET /auth/me/{userId}` al arrancar la
app y tras el login: el backend es la fuente de verdad y debe denegar 401/403 en las APIs que
correspondan. El `errorInterceptor` distingue ambos casos: **401** cierra la sesión y vuelve al
login con `motivo=sesion-expirada`; **403** es un resultado de autorización y **no** cierra la
sesión, sólo publica el detalle en `AccesoDenegadoService` para que el shell muestre un aviso.
Mientras la revalidación `GET /auth/me/{userId}` está en curso, `AuthService.whenPerfilListo()`
permite a las pantallas de Chequeras esperar el perfil hidratado antes de pedir catálogos y
resolver la sede con `esSedeBloqueada`/`resolverSedeSeleccionada`: un operador de sede no
administrador con `geograficaId > 1` queda fijado a su sede asignada (nunca a la primera del
catálogo) y ve un aviso si esa sede no está disponible.

### Gating de permisos

`@tesoreria/shared-api` exporta `PermisosService` y `permisoGuard(clave)`. El servicio carga el bundle
efectivo del usuario (`GET /permisoEfectivo/usuario/{userId}`) al iniciar sesión y lo limpia al
cerrar; si la llamada falla el bundle queda vacío (**fail-closed**). La clave sigue la convención
`modulo.accion` (p. ej. `compras.iniciar_pedido`). `permisoGuard` espera `ensureLoaded` antes de
decidir y, al denegar, redirige a `sin-acceso` (nunca a `/login`, para no generar bucles).
`permisoAlgunoGuard(claves)` aplica la misma semántica con alternativa (**OR**): autoriza si el
usuario tiene al menos una de las claves, para vistas compartidas por roles distintos (p. ej. el
detalle de un pedido, que ven solicitante y autorizante). Cada app declara sus rutas gated junto a
los guards de acceso: `[authGuard, usuarioInternoGuard, administradorGuard, permisoGuard('<clave>')]`
o `permisoAlgunoGuard(['<clave>', ...])`. Toda denegación de guard reporta su motivo en
`AccesoDenegadoService` y redirige a `sin-acceso`; ninguna cierra la sesión.

En la UI, `@tesoreria/ui-layout` aporta `PermisoDirective` (`*uiPermiso="'modulo.accion'"`),
`PermisoAlgunoDirective` (`*uiPermisoAlguno="['<clave>', ...]"`) y el campo
`ShellMenuItem.permiso`; `UiShellComponent.visibleMenuItems` oculta los ítems sin permiso,
aplica el mismo filtro a los hijos de un submenú (`ShellMenuItem.children`) y mantiene visibles
los que no declaran `permiso`. `authInterceptor` agrega `Authorization: Bearer` sólo a las
solicitudes dirigidas a la API (el origen de `API_URL` o las rutas que empiezan con `/api/` o
`api/`) y ya no envía el header `X-User-Id`: la identidad de la sesión viaja únicamente en el
token. Las pantallas de
administración del catálogo, roles, asignaciones y simulador viven en `@tesoreria/feature-permisos`
(app administrador, detrás de `administradorGuard`). El **Catálogo es de sólo lectura**: la
fuente de verdad es `permisos.yaml` del core y la pantalla sólo consulta el inventario o dispara
`POST /permiso/sync` (dry-run o aplicación). Los pedidos de acceso enviados desde `sin-acceso`
o el banner del shell se resuelven en `/solicitudes`; aprobar registra la decisión, pero la
asignación efectiva se hace en la pantalla de Usuarios.

## Estructura de Módulos - Compras

```mermaid
    flowchart TD
    ComprasApp["Compras App"] --> AppRoutes["Rutas de la App"]
    AppRoutes --> Login["Login Component<br/>@tesoreria/ui-auth"]
    AppRoutes --> Blank["Blank Component<br/>Contenedor protegido"]
    AppRoutes --> Proveedores["Proveedores Component<br/>@tesoreria/feature-proveedores"]
    AppRoutes --> Gastos["Gastos Component<br/>@tesoreria/feature-gastos"]
    AppRoutes --> Pedidos["PedidoCompra Routes<br/>@tesoreria/feature-pedido-compra<br/>guards por ruta:<br/>iniciar, enviar, revisar,<br/>autorizar presupuesto y consultar"]
    AppRoutes --> Cotizaciones["Cotizacion Routes<br/>@tesoreria/feature-pedido-compra<br/>guards por ruta:<br/>gestionar cotizaciones<br/>y autorizar adjudicación"]
    AppRoutes --> Formalizacion["Formalizacion Routes<br/>@tesoreria/feature-pedido-compra<br/>guard por ruta: formalizar<br/>(emitir Orden de Compra)"]
    AppRoutes --> Recepcion["Recepcion Routes<br/>@tesoreria/feature-pedido-compra<br/>guard por ruta: recepcionar<br/>(entrega total o parcial y cierre manual)"]

    Proveedores --> BuscadorProveedor["BuscadorProveedor Component<br/>@tesoreria/ui-layout"]
    Gastos --> BuscadorCuentaContable["BuscadorCuentaContable Component<br/>@tesoreria/ui-layout"]
    Pedidos --> Bandeja["PedidoBandeja Component<br/>compras.enviar_pedido"]
    Pedidos --> Revision["PedidoRevision Component<br/>compras.estimar"]
    Pedidos --> Presupuesto["PedidoPresupuesto Component<br/>compras.presupuesto.autorizar"]
    Pedidos --> Consulta["PedidoConsulta Component<br/>compras.consultar_pedidos"]
    Pedidos --> Detalle["PedidoDetalle Component<br/>permisoAlgunoGuard"]
    Pedidos --> Editor["EditorEnriquecido Component<br/>@tesoreria/ui-rich-text"]
    Pedidos --> Texto["TextoEnriquecido Component<br/>@tesoreria/ui-layout"]
    Pedidos --> PedidoAPI["Fachada tesoreria-compras<br/>/compras/pedido"]
    Bandeja --> PedidoAPI
    Revision --> PedidoAPI
    Presupuesto --> PedidoAPI
    Consulta --> PedidoAPI
    Detalle --> PedidoAPI

    Cotizaciones --> CotizacionLista["CotizacionProcesoLista Component<br/>compras.cotizaciones.gestionar"]
    Cotizaciones --> CotizacionForm["CotizacionProcesoForm Component<br/>compras.cotizaciones.gestionar"]
    Cotizaciones --> CotizacionDetalle["CotizacionProcesoDetalle Component<br/>compras.cotizaciones.gestionar"]
    Cotizaciones --> CotizacionPedidas["CotizacionProcesoPedidas Component<br/>compras.cotizaciones.gestionar"]
    Cotizaciones --> CotizacionAdjudicacion["CotizacionAdjudicacion Component<br/>compras.adjudicacion.autorizar"]
    Cotizaciones --> BuscadorProveedor
    CotizacionLista --> CotizacionAPI["Fachada tesoreria-compras<br/>/compras/cotizacion"]
    CotizacionForm --> CotizacionAPI
    CotizacionDetalle --> CotizacionAPI
    CotizacionPedidas --> CotizacionAPI
    CotizacionAdjudicacion --> CotizacionAPI
    Formalizacion --> FormalizacionLista["FormalizacionLista Component<br/>compras.formalizar"]
    Formalizacion --> FormalizacionDetalle["FormalizacionDetalle Component<br/>compras.formalizar"]
    FormalizacionLista --> FormalizacionAPI["Fachada tesoreria-compras<br/>/compras/formalizacion"]
    FormalizacionDetalle --> FormalizacionAPI
    Recepcion --> RecepcionLista["RecepcionLista Component<br/>compras.recepcionar"]
    Recepcion --> RecepcionDetalle["RecepcionDetalle Component<br/>compras.recepcionar"]
    RecepcionLista --> RecepcionAPI["Fachada tesoreria-compras<br/>/compras/recepcion"]
    RecepcionDetalle --> RecepcionAPI
```

## Estructura de Módulos - Administrador

```mermaid
    flowchart TD
    AdminApp["Administrador App"] --> AppRoutes["Rutas de la App"]
    AppRoutes --> Login["Login Component<br/>@tesoreria/ui-auth"]
    AppRoutes --> Dependencias["Dependencias Component<br/>@tesoreria/feature-administrador"]
    AppRoutes --> Asignaciones["AsignacionUsuarios Component<br/>@tesoreria/feature-administrador"]
    AppRoutes --> Autorizantes["AutorizantesEnvio Component<br/>@tesoreria/feature-administrador<br/>compras.autorizantes.configurar"]
    AppRoutes --> Usuarios["Usuarios Component<br/>@tesoreria/feature-administrador<br/>alta con login sugerido, configuración y reset de clave"]
    AppRoutes --> Autoridades["AutoridadesPresupuesto Component<br/>@tesoreria/feature-administrador<br/>compraReferencia, compraAutoridadPerfil<br/>y compraAutoridadUsuario del core"]
    AppRoutes --> CotizacionesMinimas["CotizacionesMinimas Component<br/>@tesoreria/feature-administrador<br/>compras.cotizaciones.configurar"]
    AppRoutes --> Proveedores["Proveedores Component<br/>@tesoreria/feature-proveedores"]
    AppRoutes --> Gastos["Gastos Component<br/>@tesoreria/feature-gastos"]
    AppRoutes --> Permisos["Permisos Component<br/>@tesoreria/feature-permisos"]
    AppRoutes --> Roles["Roles Component<br/>@tesoreria/feature-permisos"]
    AppRoutes --> Catalogo["Catalogo Component<br/>@tesoreria/feature-permisos<br/>inventario de sólo lectura + POST /permiso/sync"]
    AppRoutes --> Simulador["Simulador Component<br/>@tesoreria/feature-permisos"]
    AppRoutes --> Solicitudes["SolicitudesAcceso Component<br/>@tesoreria/feature-permisos<br/>pedidos de acceso pendientes"]
    AppRoutes --> Redirect["Redirección a /dependencias"]

    Dependencias --> BuscadorCuentaContable["BuscadorCuentaContable Component<br/>@tesoreria/ui-layout"]
    Asignaciones --> PermisosAPI["API de seguridad del core<br/>usuario, rol, permiso y overrides"]
    Autorizantes --> AutorizantesAPI["Contexto compras/autorizanteEnvio del core<br/>usuarioId + conjunto de dependencias<br/>GET/PUT /usuario/{usuarioId}"]
    Usuarios --> UsuariosAPI["Slice usuario del core<br/>searchTodos, alta con login generado,<br/>login-sugerido, configuración, activo y password"]
    Autoridades --> AutoridadesAPI["Slices de presupuesto del core<br/>compraReferencia, compraAutoridadPerfil<br/>y compraAutoridadUsuario"]
    CotizacionesMinimas --> TramosAPI["Fachada tesoreria-compras<br/>/compras/cotizacion/tramos"]
    Permisos --> PermisosAPI
    Roles --> PermisosAPI
    Catalogo --> PermisosAPI
    Simulador --> PermisosAPI
    Solicitudes --> PermisosAPI
    Proveedores --> BuscadorProveedor["BuscadorProveedor Component<br/>@tesoreria/ui-layout"]
    Gastos --> BuscadorCuentaContable
```

## Estructura de Módulos - Chequeras

```mermaid
    flowchart TD
    ChequerasApp["Chequeras App"] --> AppRoutes["Rutas de la App"]
    AppRoutes --> Login["Login Component<br/>@tesoreria/ui-auth"]
    AppRoutes --> Dashboard["Dashboard Component<br/>tarjetas y menú desde navigation.ts<br/>accesos filtrados por permiso"]
    AppRoutes --> Personas["Personas Component<br/>@tesoreria/feature-personas"]
    AppRoutes --> Cobranzas["cobranzaRoutes<br/>@tesoreria/feature-chequeras<br/>permisoAlgunoGuard"]
    AppRoutes --> Chequera["chequeraAdminRoutes<br/>@tesoreria/feature-chequeras<br/>permisoAlgunoGuard"]
    AppRoutes --> Pendientes["pendientesRoutes<br/>@tesoreria/feature-chequeras<br/>permisoAlgunoGuard"]
    AppRoutes --> Consultas["consultaRoutes<br/>@tesoreria/feature-chequeras<br/>permisoAlgunoGuard"]
    AppRoutes --> Emision["emisionRoutes<br/>@tesoreria/feature-chequeras<br/>permisoAlgunoGuard"]
    AppRoutes --> FacturacionElectronica["facturacionElectronicaRoutes<br/>@tesoreria/feature-chequeras<br/>permisoAlgunoGuard"]

    FacturacionElectronica --> FacturacionHome["FacturacionElectronicaHome Component<br/>tarjetas por permiso<br/>chequeras.facturacionElectronica.consultar<br/>y chequeras.facturacionElectronica.recibosEmitidos"]
    FacturacionElectronica --> GestionFE["FacturacionElectronica Component<br/>chequeras.facturacionElectronica.consultar"]
    FacturacionElectronica --> AutomaticaFE["FacturacionElectronicaAutomatica Component<br/>chequeras.facturacionElectronica.consultar<br/>procesar, reintentar, reconciliar y backfill"]
    FacturacionElectronica --> DetalleFE["DetalleRecibosEmitidos Component<br/>chequeras.facturacionElectronica.recibosEmitidos"]

    Cobranzas --> CobranzasHome["CobranzasHome Component<br/>chequeras.cobranzas.*"]
    Cobranzas --> Importar["ImportarLista e ImportarProceso<br/>chequeras.cobranzas.importar"]
    Cobranzas --> Importaciones["ImportacionesHistorial Component<br/>chequeras.cobranzas.importar"]
    Cobranzas --> Generar["GenerarLista y GenerarProceso<br/>chequeras.cobranzas.generar"]
    Cobranzas --> PagoManual["PagoManual Component<br/>chequeras.cobranzas.pagoManual"]
    Cobranzas --> Baja["BajaChequera Component<br/>chequeras.cobranzas.baja"]

    Consultas --> ConsultasHome["ConsultasHome Component<br/>chequeras.consultas.*"]
    Consultas --> DetalleCuotas["DetalleCuotasFacultadSede Component<br/>origen chequeras/borradores<br/>chequeras.consultas.detalleCuotas*"]
    Consultas --> RegistroPagos["RegistroPagos Component<br/>chequeras.consultas.registroPagos"]
    Consultas --> Deudores["Deudores Component<br/>chequeras.consultas.deudores"]
    Consultas --> MorosidadMensual["MorosidadMensual Component<br/>chequeras.consultas.morosidad"]
    Consultas --> MorosidadGlobal["MorosidadGlobal Component<br/>chequeras.consultas.morosidad"]
    Consultas --> GradoCarrera["GradoCarrera Component<br/>chequeras.consultas.porCarrera"]
    Consultas --> BajasCarrera["BajasCarrera Component<br/>chequeras.consultas.bajasCarrera"]
    Consultas --> GradoCurso["GradoCurso Component<br/>chequeras.consultas.porCurso"]
    Consultas --> DeudoresPeriodo["DeudoresPeriodo Component<br/>chequeras.consultas.deudoresPeriodo"]
    Consultas --> ConsolidadoEmision["ConsolidadoEmision Component<br/>chequeras.consultas.consolidado"]
    Consultas --> ChequerasEmitidas["ChequerasEmitidas Component<br/>chequeras.consultas.emitidas"]

    Chequera --> ChequeraAdminHome["ChequeraAdminHome Component<br/>tarjetas por permiso"]
    Chequera --> Eliminacion["EliminacionChequera Component<br/>chequeras.eliminar o chequeras.modificar"]
    Chequera --> Reemplazo["ReemplazoChequera Component<br/>chequeras.reemplazo.*"]
    Chequera --> ChequerasEmitidas
    Chequera --> EstadoReuso["ChequerasComponent<br/>@tesoreria/feature-externo-consulta<br/>panel de acciones con data.acciones<br/>y chequeras.modificar"]
    Chequera --> PorPersona["ChequerasPorPersona Component<br/>chequeras.porPersona.consultar"]
    Chequera --> Habilitacion["HabilitacionDeudor Component<br/>chequeras.habilitarDeudor"]
    Chequera --> SinPersona["EstadoSinPersona Component<br/>chequeras.estadoSinPersona.consultar"]

    Pendientes --> PendientesHome["PendientesHome Component"]
    Pendientes --> PendientesGrado["PendientesGrado Component<br/>chequeras.pendientes.grado"]
    Pendientes --> PendientesPre["PendientesPreuniversitario Component<br/>chequeras.pendientes.preuniversitario"]

    Emision --> EmisionHome["EmisionHome Component<br/>tarjetas por permiso<br/>chequeras.emision.individual,<br/>generacion.borradores,<br/>incompletas.consultar, envio.consultar,<br/>auditoria.consultar y proceso.consultar"]
    Emision --> EmisionIndividual["EmisionIndividual Component<br/>wizard de 4 pasos<br/>chequeras.emision.individual"]
    Emision --> Borradores["BorradoresPendientes Component<br/>chequeras.emision.individual"]
    Emision --> Incompletas["IncompletasComponent<br/>chequeras.incompletas.consultar"]
    Emision --> Bandeja["BandejaEnvio Component<br/>control de envíos<br/>chequeras.envio.consultar"]
    Emision --> Auditoria["AuditoriaEnvio Component<br/>auditoría de envíos<br/>chequeras.auditoria.consultar"]
    Emision --> Procesos["ProcesosComponent<br/>emitir y enviar por lote<br/>chequeras.proceso.consultar"]

    Importar --> CobranzaAPI["Fachada de cobranzas del core<br/>/cobranza/importacion"]
    Importaciones --> CobranzaAPI
    Generar --> GeneracionAPI["/cobranza/generacion"]
    PagoManual --> PagoAPI["/cobranza/pago-manual"]
    Baja --> ChequeraAPI["/chequeraSerie, /chequeraCuota,<br/>/chequeraPago, /baja y /processBaja"]
    DetalleCuotas --> ResumenAPI["core: /chequeraSerie/resumen/lectivo/{lectivoId}"]
    DetalleCuotas --> ReportZip["report: /chequeras/planilla/detalle/zip"]
    PagoManual --> BuscadorPersona["BuscadorPersona Component<br/>@tesoreria/ui-layout"]
    Baja --> BuscadorPersona
    EmisionIndividual --> EmisionAPI["core: /emision/chequera<br/>borradores, contexto, cuotas,<br/>beca y emisión; /domicilio<br/>GET unique y PUT para los mails"]
    EmisionIndividual --> EntregaAPI["tesoreria-sender:<br/>PDF de la chequera<br/>PDF del borrador (BORRADOR)"]
    EmisionIndividual --> ReenvioAPI["core: /envio/chequera/reenvio<br/>solicitud y reenvío de correo<br/>(reactiva el ledger de envío)"]
    Borradores --> EmisionAPI
    Borradores --> EntregaAPI
    Incompletas --> IncompletasAPI["core: /emision/chequera/incompletas<br/>padrón y job de dos etapas<br/>(borradores y emisión)"]
    Incompletas --> EntregaAPI
    Procesos --> ProcesosAPI["core: /proceso/chequera<br/>procesos, pendientes, historial,<br/>cancelar y reanudar"]
    Procesos --> EmisionAPI
    Bandeja --> BandejaAPI["core: /envio/chequera/bandeja<br/>resumen e items (POST)"]
    Auditoria --> AuditoriaAPI["core: /envio/chequera/auditoria<br/>consulta (POST) y reenvío"]
    RegistroPagos --> PagosReport["report: /chequeras/planilla/pagos"]
    Deudores --> DeudoresAPI["core: /persona/deudores/detalle"]
    MorosidadMensual --> ConsultasAPI["core: /consultas/morosidad y<br/>/consultas/chequeras y /consultas/deudores"]
    MorosidadGlobal --> ConsultasAPI
    GradoCarrera --> ConsultasAPI
    BajasCarrera --> ConsultasAPI
    GradoCurso --> ConsultasAPI
    DeudoresPeriodo --> ConsultasAPI
    ChequerasEmitidas --> EmitidasAPI["core: POST /sheet/generatedeuda"]
    PendientesGrado --> PendientesAPI["core: /persona/pendientes"]
    PendientesPre --> PendientesAPI
    EmisionIndividual --> BuscadorPersona
    EmisionIndividual --> InputFecha["InputFecha Component<br/>@tesoreria/ui-layout"]
    GestionFE --> FacturacionAPI["core: /chequera/facturacionElectronica<br/>detalle, delegación GET/PUT/DELETE,<br/>envío de recibo y recibos-emitidos;<br/>/chequeraSerie, /baja, /chequeraPago,<br/>/domicilio, /lectivo, /documento,<br/>/persona y /tool/mailvalidate"]
    GestionFE --> FacturacionSender["tesoreria-sender:<br/>PDF del recibo<br/>/recibo/pdf/{facturacionElectronicaId}"]
    GestionFE --> BuscadorPersona
    GestionFE --> PersonaExacta["PersonaExacta Component<br/>@tesoreria/ui-layout"]
    DetalleFE --> FacturacionAPI
    DetalleFE --> InputFecha
```

## Estructura de Módulos - Contratados

```mermaid
    flowchart TD
    ContratadosApp["Contratados App"] --> ContratadosRoutes["Rutas de la App"]
    ContratadosRoutes --> LoginContratados["Login Component<br/>@tesoreria/ui-auth"]
    ContratadosRoutes --> NoAccesoContratados["NoAccesoComponent<br/>@tesoreria/ui-layout"]
    ContratadosRoutes --> Personas["PersonasComponent<br/>@tesoreria/feature-personas"]
    ContratadosRoutes --> Modulo["CONTRATADOS_ROUTES<br/>@tesoreria/feature-contratados<br/>loadChildren"]
    Modulo --> Landing["ContratadosLanding<br/>tarjetas por permiso"]
    Modulo --> Contratos["ContratosComponent<br/>contratados.contrato.consultar"]
    Modulo --> Ajustes["AjustesComponent<br/>contratados.ajuste.ejecutar"]
    Modulo --> Planilla["PlanillaComponent<br/>contratados.planilla.descargar"]
    Modulo --> Facturas["FacturasComponent<br/>contratados.factura.consultar"]
    Modulo --> Pendientes["PendientesComponent<br/>contratados.factura.consultar"]
    Modulo --> Excluidos["ExcluidosComponent<br/>contratados.excluidos.editar"]
    Modulo --> Santander["SantanderComponent<br/>contratados.santander.generar"]
    Modulo --> Envios["EnviosComponent<br/>contratados.factura.consultar"]

    Contratos --> BuscadorPersona["BuscadorPersona Component<br/>@tesoreria/ui-layout"]
    Contratos --> ContratoService["ContratoService<br/>core: /contrato, /contratotool,<br/>/contratoperiodo"]
    Contratos --> CursoService["CursoService<br/>core: /contratado/catalogo<br/>y /cursocargocontratado"]
    Ajustes --> ContratoService
    Planilla --> ContratoService
    Facturas --> FacturaService["FacturaService<br/>core: /contratofactura y /personaBeneficiario"]
    Pendientes --> FacturaService
    Excluidos --> FacturaService
    Santander --> EnvioSantanderService["EnvioSantanderService<br/>core: /contratotool/acreditacion"]
    Envios --> FacturaService

    ContratoService --> CoreAPI["API Core"]
    FacturaService --> CoreAPI
    EnvioSantanderService --> CoreAPI
    CursoService --> CoreAPI
    Contratos --> ReportAPI["Report<br/>/contratados/contrato"]
    Pendientes --> ReportAPI
    Excluidos --> ReportAPI
    Envios --> ReportAPI
```

## Estructura de Módulos - Sede

```mermaid
    flowchart TD
    SedeApp["Sede App"] --> SedeAppRoutes["Rutas de la App"]
    SedeAppRoutes --> LoginSede["Login Component<br/>@tesoreria/ui-auth"]
    SedeAppRoutes --> NoAcceso["NoAccesoComponent<br/>@tesoreria/ui-layout"]
    SedeAppRoutes --> SedeRoutes["sedeRoutes<br/>@tesoreria/feature-sede"]
    SedeAppRoutes --> ChequeraSede["chequeraRoutes<br/>@tesoreria/feature-chequeras"]
    SedeAppRoutes --> Facturas["FACTURAS_ROUTES<br/>@tesoreria/feature-pagos"]
    SedeAppRoutes --> Costos["COSTOS_ROUTES<br/>@tesoreria/feature-pagos"]
    SedeAppRoutes --> OrdenesPago["ORDENES_PAGO_ROUTES<br/>@tesoreria/feature-pagos"]
    SedeAppRoutes --> Anulaciones["ANULACIONES_ROUTES<br/>@tesoreria/feature-pagos"]
    SedeAppRoutes --> Mayor["MAYOR_ROUTES<br/>@tesoreria/feature-contable<br/>contable.mayor.consultar"]
    SedeAppRoutes --> Usuarios["UsuariosComponent<br/>@tesoreria/feature-administrador<br/>administradorGuard"]
    SedeAppRoutes --> Personas["PersonasComponent<br/>@tesoreria/feature-personas"]
    SedeAppRoutes --> Proveedores["ProveedoresComponent<br/>@tesoreria/feature-proveedores"]

    SedeRoutes --> SedeHome["SedeHome Component<br/>tarjetas por permiso"]
    SedeRoutes --> Pendientes["pendientesRoutes<br/>@tesoreria/feature-chequeras"]
    SedeRoutes --> Consultas["consultasRoutes<br/>chequeras.consultas.*"]

    Pendientes --> PendientesHome["PendientesHome Component"]
    Pendientes --> PendientesGrado["PendientesGrado Component<br/>chequeras.pendientes.grado"]
    Pendientes --> PendientesPre["PendientesPreuniversitario Component<br/>chequeras.pendientes.preuniversitario"]

    Consultas --> ConsultasHome["ConsultasHome Component"]
    Consultas --> ChequerasEmitidas["ChequerasEmitidas Component<br/>chequeras.consultas.emitidas"]
    Consultas --> RegistroPagos["RegistroPagos Component<br/>chequeras.consultas.registroPagos"]
    Consultas --> Deudores["Deudores Component<br/>chequeras.consultas.deudores"]
    Consultas --> Morosidad["MorosidadMensual y MorosidadGlobal<br/>chequeras.consultas.morosidad"]
    Consultas --> PorCarrera["GradoCarrera y BajasCarrera<br/>chequeras.consultas.porCarrera y bajasCarrera"]
    Consultas --> PorCurso["GradoCurso Component<br/>chequeras.consultas.porCurso"]
    Consultas --> DeudoresPeriodo["DeudoresPeriodo Component<br/>chequeras.consultas.deudoresPeriodo"]

    PendientesGrado --> PendientesAPI["core: /persona/pendientes/grado y preuniversitario"]
    PendientesPre --> PendientesAPI
    ChequerasEmitidas --> EmitidasAPI["core: POST /sheet/generatedeuda"]
    RegistroPagos --> PagosReport["report: /chequeras/planilla/pagos"]
    Deudores --> DeudoresAPI["core: /persona/deudores/detalle"]
    Morosidad --> ConsultasAPI["core: /consultas/morosidad,<br/>/consultas/chequeras y /consultas/deudores<br/>con descarga /xlsx"]
    PorCarrera --> ConsultasAPI
    PorCurso --> ConsultasAPI
    DeudoresPeriodo --> ConsultasAPI
    ChequeraSede --> ChequeraAPI["core: /chequeraSerie, /chequeraPago,<br/>/chequera/reemplazo, /chequera/eliminar,<br/>/chequera/desasignar, /personaSuspendido,<br/>/chequera/estado/.../recalcularPagado y<br/>/chequera/estado/.../habilitacionDeudor;<br/>report del estado"]
```

## Estructura de Módulos - Pagos

```mermaid
    flowchart TD
    PagosApp["Pagos App"] --> AppRoutes["Rutas de la App"]
    AppRoutes --> Login["Login Component<br/>@tesoreria/ui-auth"]
    AppRoutes --> Blank["Blank Component<br/>Contenedor protegido"]
    AppRoutes --> Pendientes["Facturas Pendientes Component"]
    AppRoutes --> Proveedores["Proveedores Component<br/>@tesoreria/feature-proveedores"]
    AppRoutes --> Gastos["Gastos Component<br/>@tesoreria/feature-gastos"]
    AppRoutes --> Modulo["@tesoreria/feature-pagos<br/>loadChildren"]

    Modulo --> Comprobantes["PAGOS_ROUTES<br/>/comprobantes"]
    Modulo --> Facturas["FACTURAS_ROUTES<br/>/facturas"]
    Modulo --> Costos["COSTOS_ROUTES<br/>/costos"]
    Modulo --> OrdenesPago["ORDENES_PAGO_ROUTES<br/>/ordenes-pago"]
    Modulo --> OrdenesPagoDirectas["ORDENES_PAGO_DIRECTAS_ROUTES<br/>/ordenes-pago-directas"]
    Modulo --> Valores["VALORES_ROUTES<br/>/valores"]
    Modulo --> Traza["TRAZA_CONTABLE_ROUTES<br/>/traza-contable"]
    Modulo --> Anulaciones["ANULACIONES_ROUTES<br/>/anulaciones"]

    Proveedores --> BuscadorProveedor["BuscadorProveedor Component<br/>@tesoreria/ui-layout"]
    Gastos --> BuscadorCuentaContable["BuscadorCuentaContable Component<br/>@tesoreria/ui-layout"]
    Pendientes --> BuscadorCuentaContable

    Comprobantes --> BuscadorProveedor
    Comprobantes --> InputFecha["InputFecha Component<br/>@tesoreria/ui-layout"]
    Comprobantes --> MovimientoAPI["core: /proveedorMovimiento<br/>DELETE /compra/comprobante/{id}"]
    Comprobantes --> ReportPDF["report: GET /contable/comprobante/{id}/pdf"]

    Facturas --> FacturaAPI["core: /pagos/factura<br/>y /pagos/factura/comprobante/..."]
    Facturas --> ReportPDF

    Costos --> CostosAPI["core: /costo, /entrega,<br/>/entregaDetalle y /cuentaMovimiento"]

    OrdenesPago --> OrdenesAPI["core: /pagos/ordenPago,<br/>/proveedor y /proveedorMovimiento"]
    OrdenesPago --> ReportPDF

    OrdenesPagoDirectas --> OrdenesDirectasAPI["core: /pagos/ordenPagoDirecta<br/>y /valor"]
    OrdenesPagoDirectas --> ReportPDF

    Valores --> ValoresAPI["core: /pagos/ordenPago/{id}/valores,<br/>/proveedorValor y /compra"]
    Anulaciones --> MovimientoAPI
    Traza --> MovimientoAPI
```

## Estructura de Módulos - Guaraní

```mermaid
flowchart TD
    GuaraniApp["Guaraní App<br/>Shell delgado"] -->|"loadChildren"| LibRoutes["GUARANI_ROUTES<br/>@tesoreria/feature-guarani<br/>permisoGuard('guarani.*')"]
    LibRoutes --> SedeGuard["GuaraniSedePrincipalGuard<br/>Rutas administrativas por sede"]
    LibRoutes --> Pendientes["Pendientes Pre Guaraní"]
    LibRoutes --> Matriculados["Matriculados Component<br/>guarani.matriculados.consultar"]
    LibRoutes --> Ubicaciones["Asociaciones de sedes Guaraní y Tesium"]
    LibRoutes --> Beneficios["Beneficios de requisitos y porcentajes"]
    LibRoutes --> Datos["Datos Personales y captura<br/>/datos-personales"]

    Pendientes --> GuaraniAPI["API Guaraní"]
    Pendientes --> SedeFilter["Filtrado de ubicaciones por sede"]
    Pendientes --> Chequeras["Consulta de números de chequera"]
    Pendientes --> CoreAPI
    Matriculados --> GuaraniAPI
    Matriculados --> CoreAPI
    Ubicaciones --> CoreAPI["API Core"]
    Beneficios --> CoreAPI
    Datos --> GuaraniAPI
    Datos --> Beneficios
    Datos --> Captura["Captura de datos personales"]
    Datos --> BuscadorPersona["BuscadorPersona Component<br/>@tesoreria/ui-layout"]
```

Las rutas de Guaraní exigen `permisoGuard('guarani.*')`: pendientes, matriculados, ubicaciones,
beneficios y datos personales declaran su clave, y ubicaciones y beneficios conservan además el
guard de sede principal. **Matriculados** queda disponible para operadores de sede: sin
`guarani.alcance.global` la vista acota facultad y sede con los claims `guaraniResponsableAcademica`
y `geograficaId` de la sesión, y el backend valida el alcance.

## Modelos de Datos - Autenticación

```mermaid
classDiagram
    class LoginRequest {
        +string login
        +string password
    }

    class LoginResponse {
        +string token
        +number userId
        +string login
        +string nombre
        +string sede
        +number geograficaId
        +number dependenciaId
        +number administrador
        +number usuarioExterno
        +number activo
        +number debeCambiarClave
        +number imprimeChequera
        +number numeroOpManual
        +number habilitaOpEliminacion
        +number eliminaChequera
        +number modificaChequera
        +string lastLog
        +string googleMail
    }

    class ChangePasswordRequest {
        +number userId
        +string login
        +string currentPassword
        +string newPassword
        +string reClaveNueva
        +string nombre
    }

    class AuthService {
        +login(login, password)
        +logout()
        +getUser(userId)
        +changePassword(request)
    }

    LoginRequest --> AuthService: envía credenciales
    ChangePasswordRequest --> AuthService: envía cambio de clave
    AuthService --> LoginResponse: retorna respuesta
```
