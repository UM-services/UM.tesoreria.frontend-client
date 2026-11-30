import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermisoDirective } from '@tesoreria/ui-layout';

@Component({
  selector: 'app-pendientes-home',
  standalone: true,
  imports: [RouterModule, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Sede / Pendientes</p>
        <h1 class="um-page-title">Pendientes</h1>
        <p class="um-page-desc">
          Alumnos inscriptos o preinscriptos que todavía no tienen chequera.
        </p>
      </header>

      <div class="mt-6 grid gap-4 md:grid-cols-2">
        <a
          *uiPermiso="'chequeras.pendientes.grado'"
          routerLink="/pendientes/grado"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Pendientes de Grado</h2>
          <p class="mt-1 text-sm text-um-muted">
            Alumnos de grado sin chequera por facultad, lectivo, sede y curso.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermiso="'chequeras.pendientes.preuniversitario'"
          routerLink="/pendientes/preuniversitario"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Pendientes Preuniversitario</h2>
          <p class="mt-1 text-sm text-um-muted">
            Alumnos preuniversitarios sin chequera por facultad, lectivo y sede.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>
      </div>
    </section>
  `,
})
export class PendientesHomeComponent {}
