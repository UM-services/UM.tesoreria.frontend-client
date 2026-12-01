import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermisoDirective } from '@tesoreria/ui-layout';

/** Portada del módulo: sólo accesos a pantallas implementadas y habilitadas por permiso. */
@Component({
  selector: 'app-contratados-landing',
  standalone: true,
  imports: [RouterModule, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Contratados</p>
        <h1 class="um-page-title">Contratos de personal contratado</h1>
        <p class="um-page-desc">
          Contratos, ajustes de canon, facturación, exclusiones y envíos de acreditación.
        </p>
      </header>

      <div class="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <a
          *uiPermiso="'contratados.contrato.consultar'"
          routerLink="/contratos"
          class="um-card block transition hover:border-um-primary"
        >
          <h2 class="text-lg font-semibold text-um-ink">Contratos</h2>
          <p class="mt-1 text-sm text-um-muted">
            Alta, edición y baja de contratos y de los cursos asignados.
          </p>
        </a>
        <a
          *uiPermiso="'contratados.ajuste.ejecutar'"
          routerLink="/ajustes"
          class="um-card block transition hover:border-um-primary"
        >
          <h2 class="text-lg font-semibold text-um-ink">Ajustes</h2>
          <p class="mt-1 text-sm text-um-muted">
            Ajuste porcentual masivo del canon y planilla de alta de beneficiarios.
          </p>
        </a>
        <a
          *uiPermiso="'contratados.planilla.descargar'"
          routerLink="/planilla"
          class="um-card block transition hover:border-um-primary"
        >
          <h2 class="text-lg font-semibold text-um-ink">Planilla mensual</h2>
          <p class="mt-1 text-sm text-um-muted">Contratados por período, en Excel.</p>
        </a>
        <a
          *uiPermiso="'contratados.factura.consultar'"
          routerLink="/facturas"
          class="um-card block transition hover:border-um-primary"
        >
          <h2 class="text-lg font-semibold text-um-ink">Facturación</h2>
          <p class="mt-1 text-sm text-um-muted">
            Carga de facturas por contrato, anulación y delegación de beneficiario.
          </p>
        </a>
        <a
          *uiPermiso="'contratados.factura.consultar'"
          routerLink="/facturas/pendientes"
          class="um-card block transition hover:border-um-primary"
        >
          <h2 class="text-lg font-semibold text-um-ink">Facturas pendientes</h2>
          <p class="mt-1 text-sm text-um-muted">Pendientes por facultad y sede.</p>
        </a>
        <a
          *uiPermiso="'contratados.excluidos.editar'"
          routerLink="/excluidos"
          class="um-card block transition hover:border-um-primary"
        >
          <h2 class="text-lg font-semibold text-um-ink">Excluidos</h2>
          <p class="mt-1 text-sm text-um-muted">
            Personas con facturas pendientes que no se acreditan.
          </p>
        </a>
        <a
          *uiPermiso="'contratados.santander.generar'"
          routerLink="/envios/santander"
          class="um-card block transition hover:border-um-primary"
        >
          <h2 class="text-lg font-semibold text-um-ink">Generación Santander</h2>
          <p class="mt-1 text-sm text-um-muted">
            Archivo de acreditación, con preview de aceptados y rechazos.
          </p>
        </a>
        <a
          *uiPermiso="'contratados.factura.consultar'"
          routerLink="/envios"
          class="um-card block transition hover:border-um-primary"
        >
          <h2 class="text-lg font-semibold text-um-ink">Contratos enviados</h2>
          <p class="mt-1 text-sm text-um-muted">Consulta y anulación de envíos acreditados.</p>
        </a>
      </div>
    </section>
  `,
})
export class ContratadosLandingComponent {}
