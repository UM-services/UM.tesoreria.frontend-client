import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ConsultasService } from '../data-access/consultas.service';
import { MESES } from '../models/consultas.models';
import { mensajeConsulta } from '../shared/consulta-error';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';

type Formato = 'xlsx' | 'pdf';

@Component({
  selector: 'app-consolidado-emision',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './consolidado-emision.html',
})
export class ConsolidadoEmisionComponent {
  private readonly servicio = inject(ConsultasService);

  readonly meses = MESES;
  readonly anho = signal(new Date().getFullYear());
  readonly mes = signal(new Date().getMonth() + 1);
  readonly plazo = signal(30);
  readonly descargando = signal<Formato | null>(null);
  readonly error = signal<string | null>(null);

  cambiarAnho(valor: string): void {
    this.anho.set(Number(valor) || new Date().getFullYear());
    this.limpiar();
  }

  cambiarMes(valor: string): void {
    this.mes.set(Number(valor) || 1);
    this.limpiar();
  }

  cambiarPlazo(valor: string): void {
    this.plazo.set(Number(valor) || 0);
    this.limpiar();
  }

  descargar(formato: Formato): void {
    if (this.descargando() !== null) {
      return;
    }
    const anho = this.anho();
    const mes = this.mes();
    const plazo = this.plazo();
    if (anho < 1900 || anho > 2200 || mes < 1 || mes > 12 || plazo < 0) {
      this.error.set('Revisá el año, el mes y el plazo.');
      return;
    }

    this.descargando.set(formato);
    this.error.set(null);
    const peticion =
      formato === 'xlsx'
        ? this.servicio.descargarConsolidadoEmisionXlsx(anho, mes, plazo)
        : this.servicio.descargarConsolidadoEmisionPdf(anho, mes, plazo);

    peticion.subscribe({
      next: (respuesta) => {
        if (respuesta.body) {
          descargarBlob(
            respuesta.body,
            `consolidado-emision-${anho}-${mes}.${formato}`,
            respuesta.headers.get('Content-Disposition'),
          );
        }
        this.descargando.set(null);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.descargando.set(null);
      },
    });
  }

  private mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'No tiene permisos para generar este consolidado.';
      }
      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error;
      }
      if (error.error && typeof error.error.message === 'string' && error.error.message.trim()) {
        return error.error.message;
      }
    }
    return mensajeConsulta(error);
  }

  private limpiar(): void {
    this.error.set(null);
  }
}
