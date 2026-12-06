import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * Detalle ya formateado de la cuota sobre la que se va a aplicar P.A.
 * El componente padre arma los textos para no duplicar formatos en el modal.
 */
export interface PoliticaManualDetalle {
  clave: string;
  periodo: string;
  importe3: string;
  vencimiento3: string;
  nuevoVencimiento3: string;
}

/**
 * Confirmación a medida para aplicar P.A. sobre una cuota manual.
 *
 * No ejecuta nada: sólo emite `confirmado` o `cancelado`. Se usa desde la
 * Emisión Individual cuando el backend marca la cuota como manual.
 */
@Component({
  selector: 'app-aplicar-politica-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (abierto && detalle) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="politica-manual-title"
        tabindex="-1"
        (click)="cancelar()"
        (keydown.escape)="cancelar()"
      >
        <div
          class="um-card w-full max-w-lg"
          tabindex="-1"
          (click)="$event.stopPropagation()"
          (keydown)="$event.stopPropagation()"
        >
          <p class="um-eyebrow">Cuota manual</p>
          <h2 id="politica-manual-title" class="mt-1 text-xl font-bold text-um-ink">
            Aplicar P.A.
          </h2>
          <p class="mt-2 text-sm text-um-muted">
            La cuota <strong>{{ detalle.clave }}</strong> ({{ detalle.periodo }}) está marcada
            como <strong>manual</strong>. Aplicar P.A. sanea los importes desde el diseño y los
            contrasta con la cuota de referencia del período. También mueve el 3.er vencimiento a
            10 días. La cuota seguirá marcada como manual.
          </p>

          <dl class="mt-4 grid gap-2 text-sm">
            <div class="flex items-start justify-between gap-4">
              <dt class="text-um-muted">3.er importe actual</dt>
              <dd class="text-right font-medium text-um-ink">{{ detalle.importe3 }}</dd>
            </div>
            <div class="flex items-start justify-between gap-4">
              <dt class="text-um-muted">3.er vencimiento actual</dt>
              <dd class="text-right font-medium text-um-ink">{{ detalle.vencimiento3 }}</dd>
            </div>
            <div class="flex items-start justify-between gap-4">
              <dt class="text-um-muted">Nuevo 3.er vencimiento</dt>
              <dd class="text-right font-medium text-um-ink">{{ detalle.nuevoVencimiento3 }}</dd>
            </div>
          </dl>

          <div class="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" class="um-btn-secondary" (click)="cancelar()">
              Cancelar
            </button>
            <button
              type="button"
              class="um-btn-primary"
              data-testid="confirmar-politica"
              (click)="confirmar()"
            >
              Aplicar P.A.
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class AplicarPoliticaModalComponent {
  @Input() abierto = false;
  @Input() detalle: PoliticaManualDetalle | null = null;
  @Output() readonly confirmado = new EventEmitter<void>();
  @Output() readonly cancelado = new EventEmitter<void>();

  confirmar(): void {
    this.confirmado.emit();
  }

  cancelar(): void {
    this.cancelado.emit();
  }
}
