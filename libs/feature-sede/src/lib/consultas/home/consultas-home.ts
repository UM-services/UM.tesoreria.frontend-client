import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermisoDirective } from '@tesoreria/ui-layout';

/**
 * Home de las consultas de chequeras de la app Sede (ex grupo Consultas de prjSede).
 */
@Component({
  selector: 'app-consultas-home',
  standalone: true,
  imports: [RouterModule, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Sede / Consultas</p>
        <h1 class="um-page-title">Consultas</h1>
        <p class="um-page-desc">Planillas y listados de chequeras, pagos y deudores.</p>
      </header>

      <div class="mt-6 grid gap-4 md:grid-cols-2">
        <a
          *uiPermiso="'chequeras.consultas.emitidas'"
          routerLink="/consultas/chequeras-emitidas"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Chequeras emitidas</h2>
          <p class="mt-1 text-sm text-um-muted">
            Planilla de chequeras emitidas por facultad, lectivo y tipo, con opción de sólo deudores.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermiso="'chequeras.consultas.registroPagos'"
          routerLink="/consultas/registro-pagos"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Registro de pagos</h2>
          <p class="mt-1 text-sm text-um-muted">
            Planilla de pagos registrados por facultad, lectivo, tipo de chequera y sede.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermiso="'chequeras.consultas.deudores'"
          routerLink="/consultas/deudores"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Alumnos deudores</h2>
          <p class="mt-1 text-sm text-um-muted">
            Alumnos con cuotas vencidas de chequera, con el importe adeudado al día de hoy.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermiso="'chequeras.consultas.morosidad'"
          routerLink="/consultas/morosidad-mensual"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Morosidad mensual</h2>
          <p class="mt-1 text-sm text-um-muted">
            Cuotas impagas de un período con más de N días de mora.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermiso="'chequeras.consultas.morosidad'"
          routerLink="/consultas/morosidad-global"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Morosidad global</h2>
          <p class="mt-1 text-sm text-um-muted">
            Cuotas impagas con más de N días de mora, sin filtrar por período.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermiso="'chequeras.consultas.porCarrera'"
          routerLink="/consultas/grado-carrera"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Chequeras de grado por carrera</h2>
          <p class="mt-1 text-sm text-um-muted">
            Chequeras de grado de un lectivo y sede con plan, carrera y curso.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermiso="'chequeras.consultas.bajasCarrera'"
          routerLink="/consultas/bajas-carrera"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Bajas de chequeras por carrera</h2>
          <p class="mt-1 text-sm text-um-muted">
            Chequeras dadas de baja en un lectivo y sede, con fecha y observaciones.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermiso="'chequeras.consultas.porCurso'"
          routerLink="/consultas/grado-curso"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Chequeras de grado por curso</h2>
          <p class="mt-1 text-sm text-um-muted">
            Chequeras de grado de un lectivo agrupadas por curso y carrera.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermiso="'chequeras.consultas.deudoresPeriodo'"
          routerLink="/consultas/deudores-periodo"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Deudores por período</h2>
          <p class="mt-1 text-sm text-um-muted">
            Alumnos con cuotas impagas de un mes y año, para una sede.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>
      </div>
    </section>
  `,
})
export class ConsultasHomeComponent {}
