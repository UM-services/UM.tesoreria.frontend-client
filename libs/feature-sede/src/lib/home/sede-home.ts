import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermisoAlgunoDirective } from '@tesoreria/ui-layout';

/**
 * Dashboard del módulo Sede. Sólo expone accesos a secciones implementadas y los
 * filtra por permiso: no debe haber tarjetas de módulos inexistentes ni
 * placeholders que no naveguen.
 */
@Component({
  selector: 'app-sede-home',
  standalone: true,
  imports: [RouterModule, PermisoAlgunoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Sede / Dashboard</p>
        <h1 class="um-page-title">Operación de Sede</h1>
        <p class="um-page-desc">Accesos a los módulos disponibles.</p>
      </header>

      <div class="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <a
          *uiPermisoAlguno="permisosChequera"
          routerLink="/chequera"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Chequera</h2>
          <p class="mt-1 text-sm text-um-muted">
            Emisión individual, carga manual de pago y baja de chequera.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermisoAlguno="permisosPendientes"
          routerLink="/pendientes"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Pendientes</h2>
          <p class="mt-1 text-sm text-um-muted">
            Alumnos de grado y preuniversitarios que todavía no tienen chequera.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermisoAlguno="permisosConsultas"
          routerLink="/consultas"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Consultas</h2>
          <p class="mt-1 text-sm text-um-muted">
            Chequeras emitidas, registro de pagos y alumnos deudores.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a
          *uiPermisoAlguno="permisosFacturas"
          routerLink="/facturas"
          class="um-card block transition hover:bg-um-surface"
        >
          <h2 class="text-lg font-semibold text-um-ink">Facturas</h2>
          <p class="mt-1 text-sm text-um-muted">
            Facturas de compras, costos, órdenes de pago, libro mayor, anulaciones y proveedores.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>

        <a routerLink="/personas" class="um-card block transition hover:bg-um-surface">
          <h2 class="text-lg font-semibold text-um-ink">Personas</h2>
          <p class="mt-1 text-sm text-um-muted">
            Consulta y administración de las personas del sistema.
          </p>
          <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
        </a>
      </div>
    </section>
  `,
})
export class SedeHomeComponent {
  readonly permisosChequera = [
    'chequeras.emision.individual',
    'chequeras.cobranzas.pagoManual',
    'chequeras.cobranzas.baja',
    'chequeras.estado.consultar',
    'chequeras.porPersona.consultar',
    'chequeras.estadoSinPersona.consultar',
    'chequeras.eliminar',
    'chequeras.modificar',
    'chequeras.reemplazo.consultar',
    'chequeras.reemplazo.ejecutar',
    'chequeras.reemplazo.deshacer',
  ];
  readonly permisosPendientes = [
    'chequeras.pendientes.grado',
    'chequeras.pendientes.preuniversitario',
  ];
  readonly permisosConsultas = [
    'chequeras.consultas.emitidas',
    'chequeras.consultas.registroPagos',
    'chequeras.consultas.deudores',
  ];
  readonly permisosFacturas = [
    'pagos.factura.consultar',
    'pagos.costos.asignar',
    'pagos.orden_pago.consultar',
    'pagos.orden_pago.anular',
    'contable.mayor.consultar',
  ];
}
