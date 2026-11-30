import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ConsultasCatalogosService } from '../data-access/consultas-catalogos.service';
import { ConsultasService } from '../data-access/consultas.service';
import { ConsultaReporte, MESES } from '../models/consultas.models';
import { ConsultaReporteTablaComponent } from '../shared/consulta-reporte-tabla';
import { mensajeConsulta } from '../shared/consulta-error';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';

@Component({
  selector: 'app-deudores-periodo',
  standalone: true,
  imports: [RouterModule, ConsultaReporteTablaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './deudores-periodo.html',
})
export class DeudoresPeriodoComponent implements OnInit {
  private readonly servicio = inject(ConsultasService);
  readonly catalogos = inject(ConsultasCatalogosService);

  readonly meses = MESES;
  readonly anho = signal(new Date().getFullYear());
  readonly mes = signal(new Date().getMonth() + 1);
  readonly geograficaId = signal<number | null>(null);
  readonly detalle = signal(true);
  readonly reporte = signal<ConsultaReporte | null>(null);
  readonly cargando = signal(false);
  readonly descargando = signal(false);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.catalogos.cargar().subscribe({
      next: () => this.geograficaId.set(this.catalogos.sedeUsuario()),
      error: (error) => this.error.set(mensajeConsulta(error)),
    });
  }

  cambiarAnho(valor: string): void {
    this.anho.set(Number(valor) || new Date().getFullYear());
    this.limpiar();
  }

  cambiarMes(valor: string): void {
    this.mes.set(Number(valor) || 1);
    this.limpiar();
  }

  cambiarSede(valor: string): void {
    this.geograficaId.set(this.numero(valor));
    this.limpiar();
  }

  cambiarDetalle(valor: boolean): void {
    this.detalle.set(valor);
    this.limpiar();
  }

  consultar(): void {
    const url = this.url();
    if (!url) {
      this.error.set('Seleccioná año, mes y sede.');
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.servicio.consultar<ConsultaReporte>(url).subscribe({
      next: (reporte) => {
        this.reporte.set(reporte);
        this.cargando.set(false);
      },
      error: (error) => {
        this.error.set(mensajeConsulta(error));
        this.reporte.set(null);
        this.cargando.set(false);
      },
    });
  }

  descargar(): void {
    const url = this.url();
    if (!url) {
      return;
    }
    this.descargando.set(true);
    this.error.set(null);
    this.servicio.descargar(url).subscribe({
      next: (respuesta) => {
        if (respuesta.body) {
          descargarBlob(
            respuesta.body,
            'deudores-periodo.xlsx',
            respuesta.headers.get('Content-Disposition'),
          );
        }
        this.descargando.set(false);
      },
      error: (error) => {
        this.error.set(mensajeConsulta(error));
        this.descargando.set(false);
      },
    });
  }

  private url(): string | null {
    const geograficaId = this.geograficaId();
    if (geograficaId === null) {
      return null;
    }
    return this.servicio.urlDeudoresPeriodo(
      this.anho(),
      this.mes(),
      geograficaId,
      this.detalle(),
    );
  }

  private limpiar(): void {
    this.reporte.set(null);
    this.error.set(null);
  }

  private numero(valor: string): number | null {
    const numero = Number(valor);
    return Number.isFinite(numero) && numero > 0 ? numero : null;
  }
}
