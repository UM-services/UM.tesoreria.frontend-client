import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { mensajeDeError } from '@tesoreria/shared-api';
import { FechaPipe, InputFechaComponent, PermisoDirective } from '@tesoreria/ui-layout';
import { AjusteResultado } from '../models/contratados.models';
import { ContratoService } from '../data-access/contrato.service';

const NUMERO = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function hoy(): string {
  return new Date().toLocaleDateString('en-CA');
}

/**
 * Ajuste masivo de cánones (legacy `frmContratoAjustar`): previsualiza y aplica el
 * porcentaje sobre los contratos ajustables vigentes a la fecha de referencia. El canon se
 * recalcula sobre el valor sin ajuste; los períodos ya generados no se modifican.
 */
@Component({
  selector: 'app-ajustes',
  standalone: true,
  imports: [InputFechaComponent, FechaPipe, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Contratados / Ajustes</p>
        <h1 class="um-page-title">Ajuste de contratos</h1>
        <p class="um-page-desc">
          Aplica un porcentaje sobre el canon sin ajuste de los contratos con cláusula vigentes a
          la fecha de referencia. No recalcula los períodos ya generados.
        </p>
      </header>

      <div class="um-card mt-6">
        <div class="grid gap-4 md:grid-cols-3">
          <div>
            <label class="um-label" for="ajusteReferencia">Fecha de referencia</label>
            <ui-input-fecha
              inputId="ajusteReferencia"
              [valor]="referencia()"
              (valorChange)="referencia.set($event)"
            />
          </div>
          <div>
            <label class="um-label" for="ajustePorcentaje">Ajuste (%)</label>
            <input
              id="ajustePorcentaje"
              class="um-input mt-1"
              type="number"
              step="0.01"
              min="0"
              [value]="porcentaje() ?? ''"
              (input)="porcentaje.set(+$any($event.target).value)"
            />
          </div>
          <div class="flex items-end gap-2">
            <button
              type="button"
              class="um-btn-secondary"
              [disabled]="!puedeCalcular()"
              (click)="previsualizar()"
            >
              Ver contratos
            </button>
            <button
              *uiPermiso="'contratados.ajuste.ejecutar'"
              type="button"
              class="um-btn-primary"
              [disabled]="!preview() || aplicando()"
              (click)="aplicar()"
            >
              {{ aplicando() ? 'Aplicando…' : 'Ajustar' }}
            </button>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap items-center gap-4">
          <button
            *uiPermiso="'contratados.ajuste.exportar'"
            type="button"
            class="um-btn-secondary"
            [disabled]="exportando()"
            (click)="generarRio()"
          >
            {{ exportando() ? 'Generando…' : 'Generar Río' }}
          </button>
          <p class="text-sm text-um-muted">
            La planilla de alta de beneficiarios usa los contratos vigentes a la fecha indicada.
          </p>
        </div>
      </div>

      @if (error(); as error) {
        <div class="um-alert um-alert-error mt-4">{{ error }}</div>
      }
      @if (aviso(); as aviso) {
        <div class="um-alert um-alert-success mt-4">{{ aviso }}</div>
      }

      @if (preview(); as preview) {
        <div class="um-card mt-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-semibold text-um-ink">
                Contratos ajustables ({{ preview.cantidad }})
              </h2>
              <p class="mt-1 text-sm text-um-muted">
                Total antes {{ formato(preview.totalAntes) }} · después
                {{ formato(preview.totalDespues) }}
              </p>
            </div>
          </div>
          @if (preview.items.length > 0) {
            <div class="mt-4 overflow-x-auto">
              <table class="um-table" aria-label="Contratos ajustables">
                <thead>
                  <tr>
                    <th>Legajo</th>
                    <th>Período</th>
                    <th class="text-right">Canon actual</th>
                    <th class="text-right">Sin ajuste</th>
                    <th class="text-right">Nuevo canon</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of preview.items; track item.contratoId) {
                    <tr>
                      <td>{{ item.personaId }} / {{ item.documentoId }}</td>
                      <td>{{ item.desde | umFecha }} – {{ item.hasta | umFecha }}</td>
                      <td class="text-right">{{ formato(item.canonActual) }}</td>
                      <td class="text-right">{{ formato(item.canonSinAjuste) }}</td>
                      <td class="text-right font-semibold">{{ formato(item.canonNuevo) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <p class="mt-3 text-sm text-um-muted">No hay contratos ajustables a esa fecha.</p>
          }
        </div>
      }
    </section>
  `,
})
export class AjustesComponent {
  private readonly contratoService = inject(ContratoService);

  readonly referencia = signal(hoy());
  readonly porcentaje = signal<number | null>(null);
  readonly preview = signal<AjusteResultado | null>(null);
  readonly aplicando = signal(false);
  readonly exportando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  puedeCalcular(): boolean {
    return !!this.referencia() && !!this.porcentaje() && (this.porcentaje() ?? 0) !== 0;
  }

  formato(valor: number | null | undefined): string {
    return NUMERO.format(valor ?? 0);
  }

  previsualizar(): void {
    if (!this.puedeCalcular()) {
      return;
    }
    this.error.set(null);
    this.aviso.set(null);
    this.contratoService
      .previewAjuste(`${this.referencia()}T00:00:00Z`, this.porcentaje() ?? 0)
      .subscribe({
        next: (preview) => this.preview.set(preview),
        error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
      });
  }

  aplicar(): void {
    if (!this.puedeCalcular()) {
      return;
    }
    this.aplicando.set(true);
    this.error.set(null);
    this.contratoService
      .aplicarAjuste(`${this.referencia()}T00:00:00Z`, this.porcentaje() ?? 0)
      .subscribe({
        next: (resultado) => {
          this.aplicando.set(false);
          this.preview.set(resultado);
          this.aviso.set(`Ajuste aplicado a ${resultado.cantidad} contratos.`);
        },
        error: (error: unknown) => {
          this.aplicando.set(false);
          this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
        },
      });
  }

  generarRio(): void {
    this.exportando.set(true);
    this.error.set(null);
    this.contratoService.generarRio(`${this.referencia()}T00:00:00Z`).subscribe({
      next: () => {
        this.exportando.set(false);
        this.aviso.set('Planilla de beneficiarios descargada.');
      },
      error: (error: unknown) => {
        this.exportando.set(false);
        this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
      },
    });
  }
}
