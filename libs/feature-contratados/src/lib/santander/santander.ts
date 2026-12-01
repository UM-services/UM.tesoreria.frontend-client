import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { mensajeDeError } from '@tesoreria/shared-api';
import { InputFechaComponent, PermisoDirective } from '@tesoreria/ui-layout';
import { AcreditacionPreview } from '../models/contratados.models';
import { EnvioSantanderService } from '../data-access/envio-santander.service';

const NUMERO = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function hoy(): string {
  return new Date().toLocaleDateString('en-CA');
}

/**
 * Archivo Santander de contratados (legacy `frmGenSantander`). Primero se previsualizan los
 * aceptados y rechazos; recién al generar se descarga el archivo y se marcan las facturas.
 */
@Component({
  selector: 'app-santander',
  standalone: true,
  imports: [InputFechaComponent, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Contratados / Envíos</p>
        <h1 class="um-page-title">Generación Santander</h1>
        <p class="um-page-desc">
          Archivo de acreditación de facturas de contratos a personas con CBU Santander. La vista
          previa no modifica datos; generar descarga el archivo y marca las facturas.
        </p>
      </header>

      <div class="um-card mt-6">
        <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label class="um-label" for="santanderFecha">Fecha de pago</label>
            <ui-input-fecha
              inputId="santanderFecha"
              [valor]="fecha()"
              (valorChange)="fecha.set($event)"
            />
          </div>
          <div>
            <label class="um-label" for="santanderMes">Mes</label>
            <div class="mt-1 flex items-center gap-2">
              <button type="button" class="um-btn-secondary" (click)="moverMes(-1)">‹</button>
              <select
                id="santanderMes"
                class="um-input"
                [value]="mes()"
                (change)="mes.set(+$any($event.target).value)"
              >
                @for (nombre of meses; track $index) {
                  <option [value]="$index + 1">{{ nombre }}</option>
                }
              </select>
              <button type="button" class="um-btn-secondary" (click)="moverMes(1)">›</button>
            </div>
          </div>
          <div>
            <label class="um-label" for="santanderAnho">Año</label>
            <input
              id="santanderAnho"
              class="um-input mt-1"
              type="number"
              min="2000"
              max="2100"
              [value]="anho()"
              (input)="anho.set(+$any($event.target).value)"
            />
          </div>
          <div>
            <label class="um-label" for="santanderEnvio">N.º de envío</label>
            <input
              id="santanderEnvio"
              class="um-input mt-1"
              type="number"
              min="1"
              [value]="envio()"
              (input)="envio.set(+$any($event.target).value)"
            />
          </div>
          <div class="flex items-end gap-2">
            <button
              *uiPermiso="'contratados.santander.generar'"
              type="button"
              class="um-btn-secondary"
              [disabled]="previsualizando()"
              (click)="previsualizar()"
            >
              {{ previsualizando() ? 'Calculando…' : 'Vista previa' }}
            </button>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap items-center gap-3">
          <button
            *uiPermiso="'contratados.santander.generar'"
            type="button"
            class="um-btn-primary"
            [disabled]="!preview() || (preview()?.cantidad ?? 0) === 0 || generando()"
            (click)="generar()"
          >
            {{ generando() ? 'Generando…' : 'Generar y descargar' }}
          </button>
          <button
            *uiPermiso="'contratados.santander.anular'"
            type="button"
            class="um-btn-secondary"
            [disabled]="anulando()"
            (click)="anular()"
          >
            {{ anulando() ? 'Anulando…' : 'Anular envío' }}
          </button>
          <p class="text-sm text-um-muted">Período {{ etiquetaPeriodo() }} · envío {{ envio() }}</p>
        </div>
      </div>

      @if (error(); as error) {
        <div class="um-alert um-alert-error mt-4">{{ error }}</div>
      }
      @if (aviso(); as aviso) {
        <div class="um-alert um-alert-success mt-4">{{ aviso }}</div>
      }

      @if (preview(); as preview) {
        <div class="mt-6 grid gap-6 xl:grid-cols-2">
          <div class="um-card">
            <h2 class="text-lg font-semibold text-um-ink">
              Aceptados ({{ preview.cantidad }})
            </h2>
            <p class="mt-1 text-sm text-um-muted">Total a acreditar {{ formato(preview.total) }}</p>
            @if (preview.aceptados.length > 0) {
              <div class="mt-4 overflow-x-auto">
                <table class="um-table" aria-label="Aceptados">
                  <thead>
                    <tr>
                      <th>Beneficiario</th>
                      <th>CUIL</th>
                      <th>CBU</th>
                      <th class="text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (aceptado of preview.aceptados; track aceptado.uniqueId) {
                      <tr>
                        <td>{{ aceptado.apellidoNombre }}</td>
                        <td>{{ aceptado.cuil }}</td>
                        <td>{{ aceptado.cbu }}</td>
                        <td class="text-right">{{ formato(aceptado.importe) }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="mt-3 text-sm text-um-muted">No hay facturas para acreditar.</p>
            }
          </div>

          <div class="um-card">
            <h2 class="text-lg font-semibold text-um-ink">
              Rechazos ({{ preview.rechazos.length }})
            </h2>
            @if (preview.rechazos.length > 0) {
              <div class="mt-4 overflow-x-auto">
                <table class="um-table" aria-label="Rechazos">
                  <thead>
                    <tr>
                      <th>Persona</th>
                      <th>Motivo</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (rechazo of preview.rechazos; track rechazo.uniqueId) {
                      <tr>
                        <td>{{ rechazo.apellidoNombre }}</td>
                        <td>{{ rechazo.motivo }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="mt-3 text-sm text-um-muted">Sin rechazos.</p>
            }
          </div>
        </div>
      }
    </section>
  `,
})
export class SantanderComponent {
  private readonly envioService = inject(EnvioSantanderService);

  readonly meses = MESES;
  readonly hoy = new Date();
  readonly fecha = signal(hoy());
  readonly mes = signal(this.hoy.getMonth() + 1);
  readonly anho = signal(this.hoy.getFullYear());
  readonly envio = signal(1);
  readonly preview = signal<AcreditacionPreview | null>(null);
  readonly previsualizando = signal(false);
  readonly generando = signal(false);
  readonly anulando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  readonly etiquetaPeriodo = computed(() => `${MESES[this.mes() - 1]} ${this.anho()}`);

  formato(valor: number | null | undefined): string {
    return NUMERO.format(valor ?? 0);
  }

  moverMes(desplazamiento: number): void {
    const fecha = new Date(this.anho(), this.mes() - 1 + desplazamiento, 1);
    this.mes.set(fecha.getMonth() + 1);
    this.anho.set(fecha.getFullYear());
    this.preview.set(null);
  }

  previsualizar(): void {
    this.previsualizando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.envioService
      .previsualizar(`${this.fecha()}T00:00:00Z`, this.envio(), this.anho(), this.mes())
      .subscribe({
        next: (preview) => {
          this.previsualizando.set(false);
          this.preview.set(preview);
        },
        error: (error: unknown) => {
          this.previsualizando.set(false);
          this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
        },
      });
  }

  generar(): void {
    if (!this.preview()?.cantidad) {
      return;
    }
    this.generando.set(true);
    this.error.set(null);
    this.envioService
      .generar(`${this.fecha()}T00:00:00Z`, this.envio(), this.anho(), this.mes())
      .subscribe({
        next: () => {
          this.generando.set(false);
          this.aviso.set('Archivo generado. Las facturas quedaron acreditadas.');
          this.preview.set(null);
        },
        error: (error: unknown) => {
          this.generando.set(false);
          this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
        },
      });
  }

  anular(): void {
    if (
      !confirm('¿Anular el envío? Las facturas vuelven a quedar pendientes.') ||
      !confirm('¿Está seguro?') ||
      !confirm('¿Realmente seguro?')
    ) {
      return;
    }
    this.anulando.set(true);
    this.error.set(null);
    this.envioService.anular(`${this.fecha()}T00:00:00Z`, this.envio()).subscribe({
      next: () => {
        this.anulando.set(false);
        this.aviso.set('Envío anulado: las facturas volvieron a pendiente.');
        this.preview.set(null);
      },
      error: (error: unknown) => {
        this.anulando.set(false);
        this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
      },
    });
  }
}
