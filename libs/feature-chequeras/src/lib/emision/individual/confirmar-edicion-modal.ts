import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * Detalle ya formateado de la cuota que se va a editar.
 * El componente padre arma los textos para no duplicar formatos en el modal.
 */
export interface EdicionCuotaDetalle {
  clave: string;
  periodo: string;
  importe1: string;
  importe2: string;
  importe3: string;
  vencimiento1: string;
  vencimiento2: string;
  vencimiento3: string;
}

/**
 * Confirmación a medida para editar una cuota bloqueada por origen manual.
 *
 * No ejecuta nada: sólo emite `confirmado` o `cancelado`. Se usa desde la Emisión
 * Individual cuando el usuario tiene `chequeras.emision.editarImportes` y la cuota
 * viene bloqueada desde la chequera real.
 */
@Component({
  selector: 'app-confirmar-edicion-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (abierto && detalle) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmar-edicion-title"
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
          <h2 id="confirmar-edicion-title" class="mt-1 text-xl font-bold text-um-ink">
            Editar cuota
          </h2>
          <p class="mt-2 text-sm text-um-muted">
            La cuota <strong>{{ detalle.clave }}</strong> ({{ detalle.periodo }}) está marcada
            como <strong>manual</strong> en la chequera. Vas a cambiar sus importes y/o
            vencimientos. La cuota seguirá marcada como manual.
          </p>

          <dl class="mt-4 grid gap-2 text-sm">
            <div class="flex items-start justify-between gap-4">
              <dt class="text-um-muted">1.er importe</dt>
              <dd class="text-right font-medium text-um-ink">{{ detalle.importe1 }}</dd>
            </div>
            <div class="flex items-start justify-between gap-4">
              <dt class="text-um-muted">2.º importe</dt>
              <dd class="text-right font-medium text-um-ink">{{ detalle.importe2 }}</dd>
            </div>
            <div class="flex items-start justify-between gap-4">
              <dt class="text-um-muted">3.er importe</dt>
              <dd class="text-right font-medium text-um-ink">{{ detalle.importe3 }}</dd>
            </div>
            <div class="flex items-start justify-between gap-4">
              <dt class="text-um-muted">Vencimientos</dt>
              <dd class="text-right font-medium text-um-ink">
                {{ detalle.vencimiento1 }} / {{ detalle.vencimiento2 }} / {{ detalle.vencimiento3 }}
              </dd>
            </div>
          </dl>

          <div class="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" class="um-btn-secondary" (click)="cancelar()">
              Cancelar
            </button>
            <button
              type="button"
              class="um-btn-primary"
              data-testid="confirmar-edicion"
              (click)="confirmar()"
            >
              Guardar cambios
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmarEdicionModalComponent {
  @Input() abierto = false;
  @Input() detalle: EdicionCuotaDetalle | null = null;
  @Output() readonly confirmado = new EventEmitter<void>();
  @Output() readonly cancelado = new EventEmitter<void>();

  confirmar(): void {
    this.confirmado.emit();
  }

  cancelar(): void {
    this.cancelado.emit();
  }
}
