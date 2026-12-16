import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { InputFechaComponent } from '@tesoreria/ui-layout';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';
import { FacturacionElectronicaService } from '../data-access/facturacion-electronica.service';

function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}

@Component({
  selector: 'app-detalle-recibos-emitidos',
  standalone: true,
  imports: [RouterModule, InputFechaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './detalle-recibos-emitidos.html',
})
export class DetalleRecibosEmitidosComponent {
  private readonly servicio = inject(FacturacionElectronicaService);

  readonly fechaDesde = signal(hoy());
  readonly fechaHasta = signal(hoy());
  readonly descargando = signal(false);
  readonly error = signal<string | null>(null);

  duplicarDesde(): void {
    this.fechaHasta.set(this.fechaDesde());
  }

  descargar(): void {
    if (this.descargando()) {
      return;
    }
    const fechaDesde = this.fechaDesde();
    const fechaHasta = this.fechaHasta();
    if (!fechaDesde || !fechaHasta) {
      this.error.set('Ingresá las fechas Desde y Hasta.');
      return;
    }
    this.descargando.set(true);
    this.error.set(null);
    this.servicio.generarRecibosEmitidos(fechaDesde, fechaHasta).subscribe({
      next: (respuesta) => {
        if (respuesta.body) {
          descargarBlob(
            respuesta.body,
            `recibos-emitidos-${fechaDesde}-${fechaHasta}.xlsx`,
            respuesta.headers.get('Content-Disposition'),
          );
        }
        this.descargando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.descargando.set(false);
      },
    });
  }

  private mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'No tiene permisos para descargar la planilla de recibos emitidos.';
      }
      const detalle = error.error;
      if (typeof detalle === 'string' && detalle.trim().length > 0) {
        return detalle;
      }
      if (detalle && typeof detalle === 'object') {
        const cuerpo = detalle as { message?: unknown; detail?: unknown };
        if (typeof cuerpo.detail === 'string' && cuerpo.detail.trim()) {
          return cuerpo.detail;
        }
        if (typeof cuerpo.message === 'string' && cuerpo.message.trim()) {
          return cuerpo.message;
        }
      }
      return error.message;
    }
    return 'No se pudo descargar la planilla de recibos emitidos.';
  }
}
