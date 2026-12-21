import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { EjerciciosService, mensajeDeError, PermisosService } from '@tesoreria/shared-api';
import {
  BuscadorProveedorComponent,
  FechaPipe,
  InputFechaComponent,
  ProveedorSearchResponse,
} from '@tesoreria/ui-layout';
import { fechaCalendario } from '../fecha-calendario';
import {
  ComprobantesImpresionService,
  mensajeDeErrorBlob,
} from '../data-access/comprobantes-impresion.service';
import {
  OrdenesPagoConsultaService,
  OrdenPagoFiltro,
  OrdenPagoResumen,
} from './ordenes-pago-consulta.service';

export const MAX_BENEFICIARIO = 128;
export const MAX_CONCEPTO = 300;

interface Edicion {
  orden: OrdenPagoResumen;
  nombreBeneficiario: string;
  concepto: string;
}

/**
 * Consultas > Órdenes de pago (legacy `frmListadoOrdenesPago`, "Todas"): OP del ejercicio con
 * al menos un valor, vigentes y anuladas, por número descendente. Desde cada fila se imprime,
 * se abre la traza contable o la anulación y se edita el beneficiario y el concepto.
 */
@Component({
  selector: 'app-ordenes-pago-consulta',
  standalone: true,
  imports: [DecimalPipe, FechaPipe, BuscadorProveedorComponent, InputFechaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ordenes-pago-consulta.html',
})
export class OrdenesPagoConsultaComponent {
  private readonly api = inject(OrdenesPagoConsultaService);
  private readonly impresion = inject(ComprobantesImpresionService);
  private readonly permisos = inject(PermisosService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private busqueda: Subscription | null = null;

  readonly maxBeneficiario = MAX_BENEFICIARIO;
  readonly maxConcepto = MAX_CONCEPTO;

  readonly ejercicios = signal<{ ejercicioId: number; nombre: string }[]>([]);
  readonly ejercicioId = signal<number | null>(null);
  readonly proveedor = signal<ProveedorSearchResponse | null>(null);
  readonly desde = signal('');
  readonly hasta = signal('');
  readonly numeroValor = signal('');
  readonly texto = signal('');

  readonly ordenes = signal<OrdenPagoResumen[]>([]);
  readonly buscado = signal(false);
  readonly cargando = signal(false);
  readonly imprimiendo = signal<number | null>(null);
  readonly edicion = signal<Edicion | null>(null);
  readonly guardando = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly puedeEditar = this.permisos.hasPermisoSignal('pagos.orden_pago.editar');
  readonly puedeAnular = this.permisos.hasPermisoSignal('pagos.orden_pago.anular');
  readonly puedeVerTraza = this.permisos.hasPermisoSignal('pagos.traza.consultar');

  readonly totalVigentes = computed(() =>
    this.ordenes()
      .filter((orden) => !orden.anulada)
      .reduce((total, orden) => total + (orden.importe ?? 0), 0),
  );
  readonly cantidadAnuladas = computed(
    () => this.ordenes().filter((orden) => orden.anulada).length,
  );
  readonly sinProveedor = computed(() => this.proveedor() === null);
  readonly columnas = computed(() => (this.sinProveedor() ? 7 : 6));

  constructor() {
    inject(EjerciciosService)
      .listado()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ejercicios) => {
        const ordenados = [...(ejercicios ?? [])]
          .sort((a, b) => b.ejercicioId - a.ejercicioId)
          .map((e) => ({
            ejercicioId: e.ejercicioId,
            nombre: e.nombre?.trim() || `Ejercicio ${e.ejercicioId}`,
          }));
        this.ejercicios.set(ordenados);
        if (this.ejercicioId() === null && ordenados.length) {
          this.ejercicioId.set(this.ejercicioActual(ordenados));
          this.buscar();
        }
      });
  }

  setEjercicio(valor: string): void {
    this.ejercicioId.set(valor === '' ? null : Number(valor));
    this.buscar();
  }

  setDesde(valor: string): void {
    this.desde.set(valor ?? '');
  }

  setHasta(valor: string): void {
    this.hasta.set(valor ?? '');
  }

  setNumeroValor(valor: string): void {
    this.numeroValor.set(valor.replace(/\D/g, ''));
  }

  setTexto(valor: string): void {
    this.texto.set(valor);
  }

  onProveedorSelected(proveedor: ProveedorSearchResponse): void {
    this.proveedor.set(proveedor);
    this.buscar();
  }

  todosLosProveedores(): void {
    this.proveedor.set(null);
    this.buscar();
  }

  buscar(): void {
    const ejercicioId = this.ejercicioId();
    this.errorMessage.set('');
    this.successMessage.set('');
    if (ejercicioId === null) {
      this.showError('Elegí un ejercicio.');
      return;
    }
    if (this.desde() && this.hasta() && this.desde() > this.hasta()) {
      this.showError('La fecha desde no puede ser posterior a la fecha hasta.');
      return;
    }
    const filtro: OrdenPagoFiltro = {
      ejercicioId,
      proveedorId: this.proveedor()?.proveedorId ?? null,
      desde: this.desde() || null,
      hasta: this.hasta() || null,
      numeroValor: this.numeroValor() ? Number(this.numeroValor()) : null,
      texto: this.texto().trim() || null,
    };
    this.busqueda?.unsubscribe();
    this.cargando.set(true);
    this.busqueda = this.api
      .buscar(filtro)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ordenes) => {
          this.cargando.set(false);
          this.buscado.set(true);
          this.ordenes.set(ordenes);
        },
        error: (err: HttpErrorResponse) => {
          this.cargando.set(false);
          this.buscado.set(true);
          this.ordenes.set([]);
          this.showError(mensajeDeError(err, 'No se pudieron cargar las órdenes de pago.'));
        },
      });
  }

  limpiarFiltros(): void {
    this.proveedor.set(null);
    this.desde.set('');
    this.hasta.set('');
    this.numeroValor.set('');
    this.texto.set('');
    this.buscar();
  }

  emision(orden: OrdenPagoResumen): string | null {
    return fechaCalendario(orden.fechaComprobante);
  }

  numero(orden: OrdenPagoResumen): string {
    return `${String(orden.prefijo ?? 0).padStart(4, '0')}-${String(orden.numeroComprobante ?? 0).padStart(8, '0')}`;
  }

  imprimir(orden: OrdenPagoResumen): void {
    if (this.imprimiendo() !== null) {
      return;
    }
    // La pestaña se abre en el clic: si se abriera al llegar el PDF, el navegador la bloquearía.
    const pestana = window.open('', '_blank');
    if (!pestana) {
      this.showError(
        'El navegador bloqueó la pestaña del PDF. Permití las ventanas emergentes para este sitio.',
      );
      return;
    }
    this.imprimiendo.set(orden.proveedorMovimientoId);
    this.errorMessage.set('');
    this.impresion
      .imprimirComprobante(orden.proveedorMovimientoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pdf) => {
          const url = URL.createObjectURL(pdf);
          pestana.location.href = url;
          setTimeout(() => URL.revokeObjectURL(url), 60_000);
          this.imprimiendo.set(null);
        },
        error: async (err: HttpErrorResponse) => {
          pestana.close();
          this.showError(
            await mensajeDeErrorBlob(err, 'No se pudo generar el PDF de la orden de pago.'),
          );
          this.imprimiendo.set(null);
        },
      });
  }

  verTraza(orden: OrdenPagoResumen): void {
    void this.router.navigate(['/traza-contable'], {
      queryParams: { id: orden.proveedorMovimientoId },
    });
  }

  anular(orden: OrdenPagoResumen): void {
    void this.router.navigate(['/anulaciones'], {
      queryParams: { id: orden.proveedorMovimientoId },
    });
  }

  abrirEdicion(orden: OrdenPagoResumen): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.edicion.set({
      orden,
      nombreBeneficiario: orden.nombreBeneficiario ?? '',
      concepto: orden.concepto ?? '',
    });
    setTimeout(() => {
      const campo = document.getElementById('op-edicion-beneficiario');
      campo?.scrollIntoView({ block: 'center' });
      campo?.focus();
    });
  }

  setEdicionBeneficiario(valor: string): void {
    const edicion = this.edicion();
    if (edicion) {
      this.edicion.set({ ...edicion, nombreBeneficiario: valor });
    }
  }

  setEdicionConcepto(valor: string): void {
    const edicion = this.edicion();
    if (edicion) {
      this.edicion.set({ ...edicion, concepto: valor });
    }
  }

  cerrarEdicion(): void {
    if (!this.guardando()) {
      this.edicion.set(null);
    }
  }

  edicionValida(): boolean {
    const edicion = this.edicion();
    if (!edicion) {
      return false;
    }
    const beneficiario = edicion.nombreBeneficiario.trim();
    const concepto = edicion.concepto.trim();
    return (
      beneficiario.length > 0 &&
      beneficiario.length <= MAX_BENEFICIARIO &&
      concepto.length > 0 &&
      concepto.length <= MAX_CONCEPTO
    );
  }

  guardarEdicion(): void {
    const edicion = this.edicion();
    if (!edicion || !this.edicionValida() || this.guardando()) {
      return;
    }
    this.guardando.set(true);
    this.errorMessage.set('');
    this.api
      .actualizarDatos(edicion.orden.proveedorMovimientoId, {
        nombreBeneficiario: edicion.nombreBeneficiario.trim(),
        concepto: edicion.concepto.trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (actualizada) => {
          this.guardando.set(false);
          this.edicion.set(null);
          this.ordenes.update((ordenes) =>
            ordenes.map((orden) =>
              orden.proveedorMovimientoId === actualizada.proveedorMovimientoId
                ? actualizada
                : orden,
            ),
          );
          this.successMessage.set(`Orden de pago ${this.numero(actualizada)} actualizada.`);
        },
        error: (err: HttpErrorResponse) => {
          this.guardando.set(false);
          this.showError(mensajeDeError(err, 'No se pudo guardar la orden de pago.'));
        },
      });
  }

  private ejercicioActual(ejercicios: { ejercicioId: number }[]): number {
    const anio = new Date().getFullYear();
    return ejercicios.find((e) => e.ejercicioId === anio)?.ejercicioId ?? ejercicios[0].ejercicioId;
  }

  private showError(mensaje: string): void {
    this.errorMessage.set(mensaje);
    this.successMessage.set('');
  }
}
