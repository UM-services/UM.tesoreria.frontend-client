# Repository Instructions

## Workspace

- This is an Nx 24.1.1 monorepo using Angular 22.3.3, TypeScript 6.0.3, Vitest 5.1.2, ESLint 10.17, and npm 11.6.2; use Node.js 24.15+ (the minimum supported by Angular CLI 22).
- Install from the lockfile with `npm ci`; do not use another package manager.
- Applications live under `apps/`: `compras`, `pagos`, `chequeras`, `administrador`, `contable`, `contratados`, `guarani`, `externo-consulta`, and `sede`. Apps are thin shells: root component with `<ui-shell>`, `app.config.ts`, and `app.routes.ts` only. Feature views never live inside `apps/<app>/src/app/`.
- Shared libraries live under `libs/`: `shared-api`, `ui-auth`, `ui-layout`, `feature-proveedores`, `feature-gastos`, `feature-pedido-compra`, `feature-guarani`, `feature-externo-consulta`, `feature-chequeras` (módulo Chequeras; Cobranzas → `cobranzaRoutes`, Emisión → `emisionRoutes`, Consultas → `consultaRoutes` y el subconjunto de la app Sede → `chequeraRoutes`), `feature-sede` (módulo Sede: dashboard y, a medida que se migran, Pendientes/Consultas de sede), `feature-contable` (módulo Contable; hoy Cuentas bancarias → `CUENTAS_BANCARIAS_ROUTES`, `/cuentas-bancarias`), and `feature-pagos` (módulo Pagos: comprobantes → `PAGOS_ROUTES`, facturas → `FACTURAS_ROUTES`, costos → `COSTOS_ROUTES`, órdenes de pago → `ORDENES_PAGO_ROUTES`, directas → `ORDENES_PAGO_DIRECTAS_ROUTES`, valores → `VALORES_ROUTES` y anulaciones → `ANULACIONES_ROUTES`). Each app's views belong in its feature libraries, which export their routes (`lib.routes.ts`, e.g. `GUARANI_ROUTES`) and are mounted with `loadChildren`/`loadComponent`.
- Libraries must not import `apps/**/environments/*`; anything configuration-driven (API bases, debug flags) comes through injection tokens (`API_URL`, `EXTERNO_API_BASE`, `EXTERNO_ENABLE_DEBUG` in `@tesoreria/shared-api`) provided by the host app's `app.config.ts`. Because feature libs are lazy-loaded, `@nx/enforce-module-boundaries` forbids statically importing them anywhere else than route loaders.
- Use the configured `@tesoreria/*` path aliases for shared libraries and import public symbols through each library's `src/index.ts`. Nx ESLint enforces module boundaries using project tags (`type:*` and `scope:*`) and dependency direction rules.
- `apps/compras-e2e` and `apps/chequeras-e2e` are Playwright projects; their generated `e2e` targets start the corresponding app server.

## Commands

- Run one app with `npx nx serve <app>`; configured ports are compras 4201, pagos 4202, chequeras 4203, administrador 4204, contable 4205, contratados 4206, guarani 4207, externo-consulta 4208, and sede 4209.
- Run all local app servers with `npm run serve:all`.
- Build one project with `npx nx build <project>` or all projects with `npx nx run-many -t build`.
- Lint one project with `npx nx run <project>:lint` or all lint targets with `npx nx run-many -t lint`.
- Test one project with `npx nx test <project>` or all test targets with `npx nx run-many -t test`; use `npx nx show project <project>` to inspect available targets.
- Run E2E with `npx nx e2e compras-e2e` or `npx nx e2e chequeras-e2e`; set `BASE_URL` to test an already deployed app.
- Format uses Prettier with 100-column width, single quotes, and Angular parsing for HTML; repository indentation is two spaces.
- Routes use standalone `loadComponent` lazy loading for shared login and feature components where configured; preserve this instead of reintroducing eager imports.
- UI design follows the shared J2 theme: tokens and component utilities live in `libs/ui-layout/src/styles/tokens.css`, every app shell is `@tesoreria/ui-layout`'s `<ui-shell>`, and views use `um-*` classes (`.um-input`, `.um-btn-primary`, `.um-table`, ...) instead of ad-hoc palettes or one-off class strings.
- **Branding is «Universidad de Mendoza» — never another university.** This system belongs to the Universidad de Mendoza (UM, Argentina); do not "localize" the name or guess a similar institution. Every user-visible string (login footer, titles, breadcrumbs, PDFs, emails, README/CHANGELOG copy) must say `Universidad de Mendoza`. The login footer is defined once in `libs/ui-auth/src/lib/login.html` and rendered by all eight apps, so an error there leaks to every screen. It was already written once as «Universidad de Montevideo» (fixed in 0.37.1): do not reintroduce that or any other university name.
- **Prototypes are content references, never UI references.** HTML prototypes (e.g. `superprogramawebdecompras/`) define _what data_ a screen needs, not _how it looks_. Never copy their markup, styles or layout. Build every view with the design system: `um-page-header`/`um-eyebrow`/`um-page-title`/`um-page-desc`, `um-card`, `um-section`, `um-label`/`um-input`, `um-btn-primary`/`um-btn-secondary`/`um-link-btn`, `um-alert`/`um-alert-error|warn|success`, `um-table`, `um-badge`, plus the `@tesoreria/ui-layout` widgets (search components). Use `feature-proveedores` and `feature-gastos` as structural references.

## Verification And Deployment

- TypeScript and Angular template checking are strict (`strict`, `strictTemplates`, strict injection parameters); preserve those checks rather than loosening compiler options.
- Production builds enforce initial bundle limits of 500 kB warning / 1 MB error and component-style limits of 4 kB warning / 8 kB error.
- All applications, including `guarani` and `externo-consulta`, build from the shared multistage `docker/app.Dockerfile` with `--build-arg APP=<app>`: the Node stage runs `npm ci` and `npx nx build <app> --configuration=production`, and the Nginx stage copies that build. Images depend only on source, never on a local `dist/apps/`, so do not reintroduce runtime-only Dockerfiles that `COPY dist/`. Keep `node_modules`, `dist`, `.angular`, `.nx` and `.git` out of the build context in `.dockerignore`. Rebuilding through Compose requires `--build` (or `npm run docker:app -- <app>`) because `up -d` reuses an existing image without looking at the source.
- CI criteria (shared with um.haberes.frontend-client): PRs to `main` run affected lint/test/build via `ci.yml`; `develop`/`staging` and `main` flows run through the reusable `.github/workflows/deploy-pipeline.yml`, whose thin callers (`deploy-develop.yml`, `deploy-staging.yml`, `docker-publish.yml`) pass `apps`, `environment`, `deploy`, `deployRunners`/`deployScript`, and `publishLatest`. On PRs the full `nx build` in the verify job is the pre-merge compile check; on pushes it is omitted because the multistage image build already compiles every app. Image tags: full commit sha on every push, plus `latest` only for main.
- Each app registers the shared `authInterceptor` and `errorInterceptor`: authenticated API requests receive a bearer token. **HTTP 401** (identity missing/expired) clears the session and navigates to `/login?motivo=sesion-expirada`; **HTTP 403 is an authorization result, not a session failure** — it must NOT clear the session nor navigate. The interceptor publishes it through `AccesoDenegadoService`, the shell shows a dismissible `um-alert-warn` banner, and guards redirect to the public `sin-acceso` screen.
- The docs workflow runs on pushes to `main` or `master`, generates an Nx graph and dashboard, and deploys GitHub Pages; generated `docs-site`, `dist`, and Nx/Angular caches are not source files.

## Standard Search Components (Buscadores Compartidos)

- Every screen that looks up a person, provider, or accounting account MUST reuse the shared widgets from `@tesoreria/ui-layout`: `<ui-buscador-persona>` (with `persona-busqueda` helpers), `<ui-buscador-proveedor>`, and `<ui-buscador-cuenta-contable>`. Do not re-implement search pipelines (debounce/keyboard/dropdown wiring) inside feature libraries or apps, and do not add persona/proveedor/account search methods to feature services.
- Exact-key lookups (legajo/DNI) belong in their own editable form fields firing on ENTER and blur, not inside the search widget. Exception: the external portal's person search (`feature-externo-consulta`) queries by assigned-faculty semantics via its own `ChequerasService`; keep that backend contract as-is and route its UI through the shared `BuscadorPersonaComponent`.

## Sidebar Navigation & Dashboard

- **Only implemented destinations may appear in the UI.** Never add sidebar items, route placeholders or dashboard cards for planned modules (for example `Emisión` or `Consultas` in Chequeras) until their routes and screens exist. A menu item that falls through the wildcard back to `/` is a bug.
- **Grouped features use collapsible submenus in the sidebar**, not only landing cards. `ShellMenuItem` supports an optional `children: ShellMenuItem[]` (`@tesoreria/ui-layout`): the parent label navigates to the group landing and its chevron expands/collapses the children. The group auto-expands when a descendant route is active and the expansion state is remembered in `localStorage` (`ui-shell:expanded-groups`).
- Landing cards inside the group page (e.g. `/cobranzas`) are **complementary**, not a replacement for the sidebar submenu.
- Every child item that maps to a permission-gated screen must declare `permiso` (`modulo.accion`). Children are filtered by permission and a group whose children are all hidden disappears entirely.
- The dashboard (`/`) must only link to implemented, permission-gated sections. Use `*uiPermiso` for a single key and `*uiPermisoAlguno` for a group landing that requires any of several keys. No non-clickable cards and no "Próximamente" placeholders for modules that do not exist.

## Rich Text Editors (Texto Enriquecido)

- **Convention:** any view that needs **rich/long-form text** (specifications, descriptions, notes, observations, etc.) MUST use the shared WYSIWYG editor **`<ui-editor-enriquecido>`** from `@tesoreria/ui-rich-text` (Quill 2 via `ngx-quill@31`) instead of ad-hoc `<textarea>`, `contenteditable`, or a hand-rolled Markdown editor. Do not re-implement toolbars in feature libraries. This applies **everywhere it is needed across the workspace**.
- For **read-only** rendering of stored rich text use **`<ui-texto-enriquecido>`** from `@tesoreria/ui-layout` (renders sanitized HTML, collapses long content). Do not bind stored HTML with `[innerHTML]` directly.
- **Storage format is HTML** in the existing text column; it is sanitized with DOMPurify (the render component already does it). Legacy plain text keeps working (line breaks preserved).
- `<ui-editor-enriquecido>` exposes `[(html)]`. It lazily loads `quill`/`ngx-quill` (~205 kB): import it **only from lazy feature libraries**, never from an eagerly-loaded app shell, so it stays out of the initial bundle. Its theme CSS (`node_modules/quill/dist/quill.snow.css`) must be added to the consuming app's global `styles`.
- **Do not** store HTML in short, structured, or backend-constrained fields (e.g., rejection/discard reasons stored as `varchar(500)` and rendered in notifications): those stay as plain inputs.

## Date Inputs (Fechas)

- **Convention:** every editable date field MUST use **`<ui-input-fecha>`** from `@tesoreria/ui-layout` instead of a native `<input type="date">`. The native control renders with the machine/browser locale (an English machine shows `MM/dd/yyyy`) and that cannot be forced with CSS or attributes; `ui-input-fecha` always shows `dd/mm/aaaa`.
- It is a `ControlValueAccessor` and `Validator`: the form value stays ISO `yyyy-MM-dd` (or `''`), and an impossible date such as `31/02/2026` reports the `fechaInvalida` error while an empty value stays valid for `Validators.required` to decide.
- Use it with `formControlName`/`[(ngModel)]`, or with `[valor]`/`(valorChange)` for signal bindings; pass `inputId` so `<label for="...">` keeps pointing at the internal input.
- For **read-only** display of stored dates keep using the `umFecha` pipe.

## Catálogos y Controles de Selección (Selects)

- **Regla dura — los catálogos nunca se escriben a mano.** Todo dato que identifica una entidad del sistema (lectivo, facultad, tipo de chequera, arancel, alternativa, sede, curso, etc.) se elige con un `<select>`/widget alimentado por su endpoint de catálogo. Nunca con `input[type=number]`, ni con un valor hardcodeado (por ejemplo el año actual como lectivo).
- **Selecciones obligatorias en Chequeras:**

  | Dato                          | Control                 | Fuente                                                                         |
  | ----------------------------- | ----------------------- | ------------------------------------------------------------------------------ |
  | Lectivo                       | `<select>`              | `GET /lectivo/reverse`                                                         |
  | Facultad (con diseño)         | `<select>`              | `GET /facultad/disenho/{lectivoId}/{geograficaId}`                             |
  | Tipo de chequera (con diseño) | `<select>`              | `GET /tipochequeralectivosede/disenho/{facultadId}/{lectivoId}/{geograficaId}` |
  | Arancel                       | `<select>`              | `borrador.arancelTipos`                                                        |
  | Alternativa de pago           | `<select>`              | `borrador.alternativas`                                                        |
  | Sede del usuario              | texto readonly          | `AuthService.currentUserSignal().geograficaId/sede`                            |
  | Persona                       | `<ui-buscador-persona>` | widget compartido                                                              |
  | Fechas                        | `<ui-input-fecha>`      | widget compartido                                                              |

- Los catálogos existen porque el legacy usaba combos con datos; si el legacy muestra un catálogo, la migración muestra un catálogo. Sólo quedan como inputs numéricos los importes y porcentajes (no son entidades).
- **Definición de terminado de una pantalla:** recorrer cada `<select>`, `<input type="number">` y campo de fecha y verificar contra esta tabla (o contra el catálogo real) que el control y la fuente sean los correctos. Un `input[type=number]` para una entidad es un defecto, no un detalle.
- **Test de contrato:** las pantallas con catálogos deben tener al menos un test de componente que verifique que el control es un `<select>` y que sus opciones vienen del servicio (`HttpTestingController` o servicio mockeado). El test debe fallar si alguien vuelve a poner un número.

## Nomenclature & Legacy VB6 Strict Ban (Limpieza de UI)

- NEVER expose Visual Basic 6 legacy artifacts in user-facing UI: no `.frm`/`.vbp` extensions in titles, tables, or badges, and no phrases like "migración desde VB6", "formulario VB6", or legacy project names (`prjGestion.vbp`, `prjChequera.vbp`).
- Use clean domain terminology in copy and statuses: "Módulo de Chequeras", "Pendientes Pre Guaraní", "Orden de Compra", "Módulo en Desarrollo"; status indicators read "Planificado en Desarrollo", never "Pendiente de migración".
- Internal fields or routing names kept for backend protocol mapping are acceptable in TypeScript data structures, but they MUST NEVER be rendered into HTML templates or exposed to users.

## Permissions (Feature Gating)

- The backend exposes the permission catalog/assignment and the effective bundle per user (`GET /api/tesoreria/core/permisoEfectivo/usuario/{userId}`). The permission key is a contract: convention `modulo.accion` (e.g. `pagos.reembolsos`).
- Current status: **frontend gating is implemented** — `permisoGuard(clave)` (`@tesoreria/shared-api`), `ShellMenuItem.permiso` and the `*uiPermiso` directive (`@tesoreria/ui-layout`). The effective bundle loads at login through `PermisosService` and fails closed (empty) when unavailable, so items/actions that declare a `permiso` stay hidden.
- **Catalog is read-only:** the source of truth is `tesoreria-core/src/main/resources/permisos.yaml`. `/catalogo` only lists the inventory and can trigger the sync (`POST /permiso/sync`, dry-run preview + apply); it does not create keys. Add new keys to that YAML in the same PR that wires them.
- **Denial UX:** guards deny to the public `sin-acceso` route (`NoAccesoComponent`) and a 403 from an API action shows the shell banner; neither clears the session. `NoAccesoComponent` offers Volver / Ir al inicio / Solicitar acceso / Cerrar sesión (secondary).
- **Access requests:** `SolicitudAccesoService` (`@tesoreria/shared-api`) posts to `POST /api/tesoreria/core/solicitudAcceso/`; the admin inbox is `/solicitudes` in `feature-permisos` (`SolicitudesAccesoComponent`). Approving records the decision only — the actual grant is still done in the Usuarios screen.
- **Idle notice:** `<ui-inactividad>` (mounted by `<ui-shell>`) is non-destructive: it warns, but never logs out on its own. Real expiry needs the JWT `exp` from M3.
- The management screens live in `libs/feature-permisos` (routes `/permisos`, `/roles`, `/catalogo`, `/simulador`), all behind `administradorGuard` in the `administrador` app.
- When adding a new view or action that requires a permission:
  1. Register the key in the versioned manifest `tesoreria-core/src/main/resources/permisos.yaml` in the same PR. The Catálogo screen is read-only: it no longer creates keys.
  2. Wire it: route with `permisoGuard('<clave>')`, menu item with `permiso: '<clave>'`, button with `*uiPermiso="'<clave>'"`.
- **Legacy rule:** never add or change gating on existing routes/screens, and never alter behavior the legacy system relies on. Gating applies to new features only; when in doubt, stop and ask.
- Anti-pattern "phantom permission": do not register keys that no code reads; declare the key in the same change that wires the feature.

## graphify

This project has a knowledge graph at `graphify-out/` with god nodes, community structure, and cross-file relationships covering the Nx apps, the `libs/` feature libraries and the shared design system.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- When `graphify-out/graph.json` exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than `GRAPH_REPORT.md` or raw grep output.
- Dirty `graphify-out/` files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If `graphify-out/wiki/index.md` exists, use it for broad navigation instead of raw source browsing.
- Read `graphify-out/GRAPH_REPORT.md` only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- The graph rebuilds itself; do not add a file watcher. Git hooks installed with `graphify hook install` (post-commit, post-merge, post-checkout, post-rewrite) re-derive the graph **only** on commit, merge, branch switch and rebase, detached in the background with resource limits. Per-clone hooks live in `.git/hooks/` (not versioned), so re-run `graphify hook install` after a fresh clone. `graphify-out/` is gitignored: the graph is local, never committed.

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

## General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->
