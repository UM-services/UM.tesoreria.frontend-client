import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ConsultasCatalogosService } from '../data-access/consultas-catalogos.service';
import { ConsultasService } from '../data-access/consultas.service';
import { ConsultaReporte } from '../models/consultas.models';
import { ConsultaReporteTablaComponent } from '../shared/consulta-reporte-tabla';
import { mensajeConsulta } from '../shared/consulta-error';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';

@Component({
  selector: 'app-grado-curso',
  standalone: true,
  imports: [RouterModule, ConsultaReporteTablaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './grado-curso.html',
})
export class GradoCursoComponent implements OnInit {
  private readonly servicio = inject(ConsultasService);
  readonly catalogos = inject(ConsultasCatalogosService);

  readonly lectivoId = signal<number | null>(null);
  readonly reporte = signal<ConsultaReporte | null>(null);
  readonly cargando = signal(false);
  readonly descargando = signal(false);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.catalogos.cargar().subscribe({
      next: () => this.lectivoId.set(this.catalogos.lectivos()[0]?.lectivoId ?? null),
      error: (error) => this.error.set(mensajeConsulta(error)),
    });
  }

  cambiarLectivo(valor: string): void {
    this.lectivoId.set(this.numero(valor));
    this.limpiar();
  }

  consultar(): void {
    const url = this.url();
    if (!url) {
      this.error.set('Seleccioná un lectivo.');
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
            'chequeras-curso.xlsx',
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
    const lectivoId = this.lectivoId();
    return lectivoId === null ? null : this.servicio.urlChequerasCurso(lectivoId);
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
