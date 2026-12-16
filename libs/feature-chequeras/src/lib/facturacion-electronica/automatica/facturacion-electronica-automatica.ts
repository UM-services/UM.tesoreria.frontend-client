import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import {
  FechaPipe,
  InputFechaComponent,
  PermisoDirective,
} from '@tesoreria/ui-layout';
import { FacturacionElectronicaService } from '../data-access/facturacion-electronica.service';
import {
  EstadoTrabajoFacturacion,
  ResultadoProcesamiento,
  ResumenFacturacionAutomatica,
  TrabajoFacturacion,
} from '../models/facturacion-electronica.models';

const PAGE_SIZE = 20;

const ESTADOS: { valor: EstadoTrabajoFacturacion; label: string }[] = [
  { valor: 'PENDIENTE', label: 'Pendiente' },
  { valor: 'EN_PROCESO', label: 'En proceso' },
  { valor: 'EMITIDA', label: 'Emitida' },
  { valor: 'ERROR_TRANSITORIO', label: 'Error transitorio' },
  { valor: 'RECHAZADA', label: 'Rechazada' },
  { valor: 'REQUIERE_REVISION', label: 'Requiere revisión' },
];

@Component({
  selector: 'app-facturacion-electronica-automatica',
  standalone: true,
  imports: [FechaPipe, InputFechaComponent, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './facturacion-electronica-automatica.html',
})
export class FacturacionElectronicaAutomaticaComponent implements OnInit {
  private readonly servicio = inject(FacturacionElectronicaService);

  readonly estados = ESTADOS;
  readonly resumen = signal<ResumenFacturacionAutomatica | null>(null);
  readonly trabajos = signal<TrabajoFacturacion[]>([]);
  readonly estadoFiltro = signal<EstadoTrabajoFacturacion | ''>('');
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);
  readonly resultado = signal<ResultadoProcesamiento | null>(null);

  readonly fechaDesde = signal(restarDias(90));
  readonly fechaHasta = signal(hoy());
  readonly limite = signal<number | null>(500);

  readonly cargando = signal(false);
  readonly procesando = signal(false);
  readonly accionando = signal<number | null>(null);
  readonly backfilleando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.cargarResumen();
    this.cargarTrabajos();
  }

  cargarResumen(): void {
    this.servicio.estadoAutomatica().subscribe({
      next: (resumen) => this.resumen.set(resumen),
      error: (error) => this.error.set(this.mensaje(error)),
    });
  }

  cargarTrabajos(): void {
    this.cargando.set(true);
    this.servicio
      .trabajosAutomatica({
        estado: this.estadoFiltro() || undefined,
        page: this.page(),
        size: PAGE_SIZE,
      })
      .subscribe({
        next: (pagina) => {
          this.trabajos.set(pagina.trabajos ?? []);
          this.page.set(pagina.page);
          this.totalPages.set(pagina.totalPages);
          this.totalElements.set(pagina.totalElements);
          this.cargando.set(false);
        },
        error: (error) => {
          this.cargando.set(false);
          this.error.set(this.mensaje(error));
        },
      });
  }

  cambiarEstado(valor: string): void {
    this.estadoFiltro.set((valor || '') as EstadoTrabajoFacturacion | '');
    this.page.set(0);
    this.cargarTrabajos();
  }

  cambiarLimite(valor: string): void {
    const numero = valor ? Number(valor) : null;
    this.limite.set(numero !== null && Number.isFinite(numero) ? numero : null);
  }

  procesarAhora(): void {
    this.error.set(null);
    this.aviso.set(null);
    this.procesando.set(true);
    this.resultado.set(null);
    this.servicio.procesarAutomatica().subscribe({
      next: (resultado) => {
        this.procesando.set(false);
        this.resultado.set(resultado);
        if (resultado.circuitOpen) {
          this.aviso.set(
            `Procesados ${resultado.procesados}: ${resultado.emitidas} emitidas, ${resultado.rechazadas} rechazadas, ${resultado.transitorias} con error transitorio, ${resultado.revision} en revisión. El circuit breaker está abierto por fallos de AFIP.`,
          );
        } else {
          this.aviso.set(
            `Procesados ${resultado.procesados}: ${resultado.emitidas} emitidas, ${resultado.rechazadas} rechazadas, ${resultado.transitorias} con error transitorio, ${resultado.revision} en revisión, ${resultado.omitidas} omitidas.`,
          );
        }
        this.cargarTodo();
      },
      error: (error) => {
        this.procesando.set(false);
        this.error.set(this.mensaje(error));
      },
    });
  }

  reintentar(trabajo: TrabajoFacturacion): void {
    this.error.set(null);
    this.aviso.set(null);
    this.accionando.set(trabajo.trabajoId);
    this.servicio.reintentarTrabajo(trabajo.trabajoId).subscribe({
      next: (actualizado) => {
        this.accionando.set(null);
        this.aviso.set(`Trabajo ${actualizado.trabajoId} marcado como ${this.etiquetaEstado(actualizado.estado)}.`);
        this.cargarTodo();
      },
      error: (error) => {
        this.accionando.set(null);
        this.error.set(this.mensaje(error));
      },
    });
  }

  reconciliar(trabajo: TrabajoFacturacion): void {
    this.error.set(null);
    this.aviso.set(null);
    this.accionando.set(trabajo.trabajoId);
    this.servicio.reconciliarTrabajo(trabajo.trabajoId).subscribe({
      next: (actualizado) => {
        this.accionando.set(null);
        if (actualizado.estado === 'REQUIERE_REVISION') {
          this.error.set(
            `Trabajo ${actualizado.trabajoId} sigue en revisión: ${
              actualizado.ultimoErrorMensaje ?? actualizado.ultimoErrorCodigo ?? 'sin datos de AFIP'
            }`,
          );
        } else {
          this.aviso.set(`Trabajo ${actualizado.trabajoId}: ${this.etiquetaEstado(actualizado.estado)}.`);
        }
        this.cargarTodo();
      },
      error: (error) => {
        this.accionando.set(null);
        this.error.set(this.mensaje(error));
      },
    });
  }

  backfill(): void {
    this.error.set(null);
    this.aviso.set(null);
    const desde = this.fechaDesde();
    const hasta = this.fechaHasta();
    if (!desde || !hasta) {
      this.error.set('Indicá fecha desde y fecha hasta para encolar pendientes históricos.');
      return;
    }
    if (hasta < desde) {
      this.error.set('La fecha hasta no puede ser anterior a la fecha desde.');
      return;
    }
    this.backfilleando.set(true);
    this.servicio
      .backfillAutomatica({
        fechaDesde: desde,
        fechaHasta: hasta,
        limite: this.limite() ?? null,
      })
      .subscribe({
        next: (respuesta) => {
          this.backfilleando.set(false);
          this.aviso.set(`Se encolaron ${respuesta.encolados} pago(s) pendiente(s).`);
          this.page.set(0);
          this.cargarTodo();
        },
        error: (error) => {
          this.backfilleando.set(false);
          this.error.set(this.mensaje(error));
        },
      });
  }

  paginaAnterior(): void {
    if (this.page() <= 0) {
      return;
    }
    this.page.set(this.page() - 1);
    this.cargarTrabajos();
  }

  paginaSiguiente(): void {
    if (this.page() + 1 >= this.totalPages()) {
      return;
    }
    this.page.set(this.page() + 1);
    this.cargarTrabajos();
  }

  etiquetaEstado(estado: EstadoTrabajoFacturacion): string {
    return ESTADOS.find((item) => item.valor === estado)?.label ?? estado;
  }

  mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const detalle = error.error;
      if (typeof detalle === 'string' && detalle.trim()) {
        return detalle;
      }
      if (detalle && typeof detalle === 'object' && 'message' in detalle) {
        const message = (detalle as { message?: unknown }).message;
        if (typeof message === 'string' && message.trim()) {
          return message;
        }
      }
    }
    return 'No se pudo completar la operación.';
  }
}

function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}

function restarDias(dias: number): string {
  const fecha = new Date();
  fecha.setUTCDate(fecha.getUTCDate() - dias);
  return fecha.toISOString().slice(0, 10);
}
