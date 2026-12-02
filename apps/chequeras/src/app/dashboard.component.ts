import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermisoAlgunoDirective } from '@tesoreria/ui-layout';
import { NAV_GROUPS, NAV_ITEMS_SUELTOS, permisosDeGrupo } from './navigation';

/**
 * Dashboard del módulo Chequeras. Las tarjetas se derivan de `navigation.ts`, la
 * misma fuente que alimenta el menú lateral, para que ambos no puedan desfasarse.
 * Sólo hay accesos a secciones implementadas y filtrados por permiso.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterModule, PermisoAlgunoDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="text-um-ink">
      <header class="um-page-header">
        <p class="um-eyebrow">Chequeras / Dashboard</p>
        <h1 class="um-page-title">Dashboard de Chequeras</h1>
        <p class="um-page-desc">Accesos a los módulos disponibles.</p>
      </header>

      <div class="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        @for (acceso of accesos; track acceso.path) {
          <a
            *uiPermisoAlguno="acceso.permisos"
            [routerLink]="acceso.path"
            class="um-card block transition hover:bg-um-surface"
          >
            <h2 class="text-lg font-semibold text-um-ink">{{ acceso.label }}</h2>
            <p class="mt-1 text-sm text-um-muted">{{ acceso.descripcion }}</p>
            <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
          </a>
        }

        @for (item of itemsSueltos; track item.path) {
          <a [routerLink]="item.path" class="um-card block transition hover:bg-um-surface">
            <h2 class="text-lg font-semibold text-um-ink">{{ item.label }}</h2>
            <p class="mt-1 text-sm text-um-muted">{{ item.descripcion }}</p>
            <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
          </a>
        }
      </div>
    </section>
  `,
})
export class DashboardComponent {
  readonly accesos = NAV_GROUPS.map((grupo) => ({
    label: grupo.label,
    path: grupo.path,
    descripcion: grupo.descripcion,
    permisos: permisosDeGrupo(grupo),
  }));

  readonly itemsSueltos = NAV_ITEMS_SUELTOS;
}
