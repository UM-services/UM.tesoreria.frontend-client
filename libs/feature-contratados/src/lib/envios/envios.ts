import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { mensajeDeError } from '@tesoreria/shared-api';
import { FechaPipe, InputFechaComponent, PermisoDirective } from '@tesoreria/ui-layout';
import { ContratoEnvioResumen } from '../models/contratados.models';
import { FacturaService } from '../data-access/factura.service';
import { EnvioSantanderService } from '../data-access/envio-santander.service';
import { reportBase } from '../data-access/api.tokens';

const NUMERO = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function hoy(): string {
  return new Date().toLocaleDateString('en-CA');
}

/**
 * Contratos enviados (legacy `frmContEnvios`): envíos acreditados por rango de fechas, con el
 * detalle en PDF y la anulación del envío.
 */
@Component({
  selector: 'app-envios',
  standalone: true,
  imports: [InputFechaComponent, FechaPipe, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Contratados / Envíos</p>
        <h1 class="um-page-title">Contratos enviados</h1>
        <p class="um-page-desc">Envíos de acreditación ya generados, por rango de fechas.</p>
      </header>

      <div class="um-card mt-6">
        <div class="grid gap-4 md:grid-cols-4">
          <div>
            <label class="um-label" for="enviosDesde">Desde</label>
            <ui-input-fecha
              inputId="enviosDesde"
              [valor]="desde()"
              (valorChange)="desde.set($event)"
            />
          </div>
          <div>
            <label class="um-label" for="enviosHasta">Hasta</label>
            <ui-input-fecha
              inputId="enviosHasta"
              [valor]="hasta()"
              (valorChange)="hasta.set($event)"
            />
          </div>
          <div class="flex items-end gap-2">
            <button type="button" class="um-btn-secondary" (click)="duplicar()">›</button>
            <button type="button" class="um-btn-primary" (click)="consultar()">Consultar</button>
          </div>
        </div>
      </div>

      @if (error(); as error) {
        <div class="um-alert um-alert-error mt-4">{{ error }}</div>
      }
      @if (aviso(); as aviso) {
        <div class="um-alert um-alert-success mt-4">{{ aviso }}</div>
      }

      <div class="um-card mt-6">
        @if (envios().length === 0) {
          <p class="text-sm text-um-muted">Sin envíos en el rango consultado.</p>
        } @else {
          <div class="overflow-x-auto">
            <table class="um-table" aria-label="Envíos">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Envío</th>
                  <th class="text-right">Cantidad</th>
                  <th class="text-right">Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (envio of envios(); track envio.acreditacion + '-' + envio.envio) {
                  <tr>
                    <td>{{ envio.acreditacion | umFecha }}</td>
                    <td>{{ envio.envio }}</td>
                    <td class="text-right">{{ envio.cantidad }}</td>
                    <td class="text-right">{{ formato(envio.total) }}</td>
                    <td class="flex gap-3">
                      <button
                        type="button"
                        class="um-link-btn"
                        (click)="imprimir(envio)"
                      >
                        Consultar
                      </button>
                      <button
                        *uiPermiso="'contratados.santander.anular'"
                        type="button"
                        class="um-link-btn"
                        (click)="anular(envio)"
                      >
                        Anular
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </section>
  `,
})
export class EnviosComponent {
  private readonly facturaService = inject(FacturaService);
  private readonly envioService = inject(EnvioSantanderService);
  private readonly reportBase = reportBase();

  readonly desde = signal(hoy());
  readonly hasta = signal(hoy());
  readonly envios = signal<ContratoEnvioResumen[]>([]);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  formato(valor: number | null | undefined): string {
    return NUMERO.format(valor ?? 0);
  }

  duplicar(): void {
    this.hasta.set(this.desde());
  }

  consultar(): void {
    this.error.set(null);
    this.facturaService
      .envios(`${this.desde()}T00:00:00Z`, `${this.hasta()}T23:59:59Z`)
      .subscribe({
        next: (envios) => this.envios.set(envios),
        error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
      });
  }

  imprimir(envio: ContratoEnvioResumen): void {
    window.open(
      `${this.reportBase}/contratados/envios/${encodeURIComponent(envio.acreditacion)}/${envio.envio}`,
      '_blank',
    );
  }

  anular(envio: ContratoEnvioResumen): void {
    if (
      !confirm('¿Anular el envío? Las facturas vuelven a quedar pendientes.') ||
      !confirm('¿Está seguro?') ||
      !confirm('¿Realmente seguro?')
    ) {
      return;
    }
    this.error.set(null);
    this.envioService.anular(envio.acreditacion, envio.envio).subscribe({
      next: () => {
        this.aviso.set('Envío anulado.');
        this.consultar();
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }
}
