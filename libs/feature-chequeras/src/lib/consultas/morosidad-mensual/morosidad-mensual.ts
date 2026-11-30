import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ConsultasCatalogosService } from '../data-access/consultas-catalogos.service';
import { ConsultasService } from '../data-access/consultas.service';
import { ConsultaReporte, MESES } from '../models/consultas.models';
import { ConsultaReporteTablaComponent } from '../shared/consulta-reporte-tabla';
import { mensajeConsulta } from '../shared/consulta-error';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';

@Component({
  selector: 'app-morosidad-mensual',
  standalone: true,
  imports: [RouterModule, ConsultaReporteTablaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './morosidad-mensual.html',
})
export class MorosidadMensualComponent implements OnInit {
  private readonly servicio = inject(ConsultasService);
  readonly catalogos = inject(ConsultasCatalogosService);

  readonly meses = MESES;
  readonly facultadId = signal<number | null>(null);
  readonly lectivoId = signal<number | null>(null);
  readonly anho = signal(new Date().getFullYear());
  readonly mes = signal(new Date().getMonth() + 1);
  readonly plazo = signal(30);
  readonly reporte = signal<ConsultaReporte | null>(null);
  readonly cargando = signal(false);
  readonly descargando = signal(false);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.catalogos.cargar().subscribe({
      next: () => {
        this.facultadId.set(this.catalogos.facultades()[0]?.facultadId ?? null);
        this.lectivoId.set(this.catalogos.lectivos()[0]?.lectivoId ?? null);
      },
      error: (error) => this.error.set(mensajeConsulta(error)),
    });
  }

  cambiarFacultad(valor: string): void {
    this.facultadId.set(this.numero(valor));
    this.limpiar();
  }

  cambiarLectivo(valor: string): void {
    this.lectivoId.set(this.numero(valor));
    this.limpiar();
  }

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

  consultar(): void {
    const url = this.url();
    if (!url) {
      this.error.set('Seleccioná unidad académica, lectivo, año, mes y plazo.');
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
            'morosidad-mensual.xlsx',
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
    const facultadId = this.facultadId();
    const lectivoId = this.lectivoId();
    if (facultadId === null || lectivoId === null) {
      return null;
    }
    return this.servicio.urlMorosidadMensual(
      facultadId,
      lectivoId,
      this.anho(),
      this.mes(),
      this.plazo(),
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
