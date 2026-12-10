import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService, mensajeDeError } from '@tesoreria/shared-api';
import {
  BuscadorProveedorComponent,
  InputFechaComponent,
  PermisoDirective,
  ProveedorSearchResponse,
} from '@tesoreria/ui-layout';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import {
  ArticuloBusqueda,
  ComprobanteResumen,
  FacturaCompraArticuloRequest,
  FacturaCompraDetalle,
  FacturaCompraResponse,
  FacturaCompraService,
} from './factura-compra.service';
import {
  ComprobantesImpresionService,
  mensajeDeErrorBlob,
} from '../data-access/comprobantes-impresion.service';
import { HttpErrorResponse } from '@angular/common/http';

/** Mínimo de caracteres antes de consultar artículos al core. */
const MINIMO_BUSQUEDA_ARTICULO = 2;

/** Proveedor elegido en el buscador compartido (sólo lo que muestra la pantalla). */
interface ProveedorSeleccionado {
  proveedorId: number;
  razonSocial: string;
  cuit: string;
}

const NUMERO = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function hoy(): string {
  return new Date().toLocaleDateString('en-CA');
}

interface ArticuloCargado extends FacturaCompraArticuloRequest {
  articuloNombre: string;
}

/**
 * Registro de Facturas de Compras (legacy `frmProvCompras`). Valida proveedor, comprobante,
 * artículos y suma; el core aplica el signo del comprobante, numera el asiento y persiste
 * `movprov` + `movprov_detallefactura`.
 */
@Component({
  selector: 'app-factura-compra',
  standalone: true,
  imports: [BuscadorProveedorComponent, InputFechaComponent, PermisoDirective, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './factura-compra.html',
})
export class FacturaCompraComponent implements OnInit {
  private readonly api = inject(FacturaCompraService);
  private readonly impresion = inject(ComprobantesImpresionService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly comprobantes = signal<ComprobanteResumen[]>([]);
  readonly comprobanteId = signal<number | null>(null);

  readonly proveedor = signal<ProveedorSeleccionado | null>(null);

  readonly prefijo = signal<number>(0);
  readonly numeroComprobante = signal<number>(0);
  readonly fechaComprobante = signal(hoy());
  readonly fechaVencimiento = signal(hoy());
  readonly neto = signal<number | null>(null);
  readonly total = signal<number | null>(null);
  readonly concepto = signal('');

  /** Sede del operador en sesión: el movimiento de proveedor la hereda (no se escribe a mano). */
  readonly geograficaId = computed(() => this.auth.currentUserSignal()?.geograficaId ?? null);
  readonly sede = computed(() => this.auth.currentUserSignal()?.sede ?? '');

  readonly articulos = signal<ArticuloCargado[]>([]);
  readonly busquedaArticulo = new FormControl('', { nonNullable: true });
  readonly resultadosArticulo = signal<ArticuloBusqueda[]>([]);
  readonly mostrarSugerencias = signal(false);
  readonly buscandoArticulo = signal(false);
  readonly errorBusquedaArticulo = signal('');
  readonly articuloActual = signal<ArticuloBusqueda | null>(null);
  /** Id que viaja en el detalle de la factura; se fija al elegir una sugerencia. */
  readonly articuloId = computed(() => this.articuloActual()?.articuloId ?? null);
  readonly cantidad = signal<number | null>(null);
  readonly precioUnitario = signal<number | null>(null);
  readonly precioFinal = signal<number | null>(null);
  readonly conceptoArticulo = signal('');

  readonly resultado = signal<FacturaCompraResponse | null>(null);
  readonly detalle = signal<FacturaCompraDetalle | null>(null);
  readonly consultaId = signal<number | null>(null);
  readonly facturaExistente = signal(false);
  readonly indiceEdicion = signal<number | null>(null);
  readonly imprimiendo = signal(false);
  readonly guardando = signal(false);
  readonly consultando = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly sumaArticulos = computed(() =>
    this.articulos().reduce((total, articulo) => total + articulo.precioFinal, 0),
  );
  readonly totalValido = computed(() => {
    const total = this.total();
    return total !== null && total !== 0 && Math.abs(this.sumaArticulos() - total) < 0.005;
  });

  ngOnInit(): void {
    this.api
      .comprobantes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (comprobantes) => {
          const compras = comprobantes.filter((comprobante) => comprobante.tipoTransaccionId === 3);
          this.comprobantes.set(compras);
          if (compras.length > 0 && this.comprobanteId() === null) {
            this.comprobanteId.set(compras[0].comprobanteId);
          }
        },
        error: (err) =>
          this.errorMessage.set(mensajeDeError(err, 'No se pudieron cargar los comprobantes.')),
      });

    this.observarBusquedaArticulos();
  }

  setComprobante(valor: string): void {
    this.comprobanteId.set(Number(valor));
    this.facturaExistente.set(false);
  }

  onProveedorSelected(proveedor: ProveedorSearchResponse): void {
    this.proveedor.set({
      proveedorId: proveedor.proveedorId,
      razonSocial: proveedor.razonSocial,
      cuit: proveedor.cuit,
    });
    this.errorMessage.set('');
  }

  cambiarProveedor(): void {
    this.proveedor.set(null);
    this.facturaExistente.set(false);
  }

  setPrefijo(valor: string): void {
    this.prefijo.set(Number(valor) || 0);
    this.facturaExistente.set(false);
  }

  setNumero(valor: string): void {
    this.numeroComprobante.set(Number(valor) || 0);
    this.facturaExistente.set(false);
  }

  setFechaComprobante(valor: string): void {
    this.fechaComprobante.set(valor);
    this.fechaVencimiento.set(valor);
  }

  setFechaVencimiento(valor: string): void {
    this.fechaVencimiento.set(valor);
  }

  setNeto(valor: string): void {
    this.neto.set(valor === '' ? null : Number(valor));
  }

  setTotal(valor: string): void {
    this.total.set(valor === '' ? null : Number(valor));
  }

  /** Autocompletar del artículo: 2 caracteres como mínimo y 300 ms de espera entre teclas. */
  private observarBusquedaArticulos(): void {
    this.busquedaArticulo.valueChanges
      .pipe(
        tap((texto) =>
          this.mostrarSugerencias.set(texto.trim().length >= MINIMO_BUSQUEDA_ARTICULO),
        ),
        debounceTime(300),
        map((texto) => texto.trim()),
        distinctUntilChanged(),
        switchMap((texto) => {
          if (texto.length < MINIMO_BUSQUEDA_ARTICULO) {
            return of({ articulos: [] as ArticuloBusqueda[], error: '' });
          }
          this.buscandoArticulo.set(true);
          this.errorBusquedaArticulo.set('');
          return this.api.buscarArticulos(texto).pipe(
            map((articulos) => ({ articulos, error: '' })),
            catchError(() =>
              of({
                articulos: [] as ArticuloBusqueda[],
                error: 'No se pudieron buscar los artículos.',
              }),
            ),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ articulos, error }) => {
        this.buscandoArticulo.set(false);
        this.errorBusquedaArticulo.set(error);
        this.resultadosArticulo.set(articulos);
      });
  }

  ocultarSugerencias(): void {
    this.mostrarSugerencias.set(false);
  }

  /** Cierra el desplegable salvo que el foco siga dentro del buscador. */
  alSalirDelBuscador(evento: FocusEvent): void {
    const destino = evento.relatedTarget as Node | null;
    const contenedor = evento.currentTarget as HTMLElement | null;
    if (destino === null || contenedor === null || !contenedor.contains(destino)) {
      this.ocultarSugerencias();
    }
  }

  seleccionarArticulo(articulo: ArticuloBusqueda): void {
    this.articuloActual.set(articulo);
    this.busquedaArticulo.setValue('', { emitEvent: false });
    this.resultadosArticulo.set([]);
    this.ocultarSugerencias();
    this.errorBusquedaArticulo.set('');
    if (articulo.precio !== null) {
      this.precioUnitario.set(articulo.precio);
      this.recalcularFinal();
    }
    if (!this.conceptoArticulo().trim()) {
      this.conceptoArticulo.set(articulo.nombre);
    }
  }

  limpiarArticulo(): void {
    this.articuloActual.set(null);
    this.busquedaArticulo.setValue('', { emitEvent: false });
    this.resultadosArticulo.set([]);
    this.ocultarSugerencias();
    this.errorBusquedaArticulo.set('');
  }

  setCantidad(valor: string): void {
    this.cantidad.set(valor === '' ? null : Number(valor));
    this.recalcularFinal();
  }

  setPrecioUnitario(valor: string): void {
    this.precioUnitario.set(valor === '' ? null : Number(valor));
    this.recalcularFinal();
  }

  setPrecioFinal(valor: string): void {
    this.precioFinal.set(valor === '' ? null : Number(valor));
  }

  private recalcularFinal(): void {
    const cantidad = this.cantidad();
    const unitario = this.precioUnitario();
    if (cantidad !== null && unitario !== null) {
      this.precioFinal.set(Number((cantidad * unitario).toFixed(2)));
    }
  }

  agregarArticulo(): void {
    const articulo = this.articuloActual();
    const cantidad = this.cantidad();
    const unitario = this.precioUnitario();
    const final = this.precioFinal();
    if (articulo === null || cantidad === null || unitario === null || final === null) {
      this.errorMessage.set('Buscá el artículo e indicá cantidad y precio unitario.');
      return;
    }
    const fila = {
      articuloId: articulo.articuloId,
      articuloNombre: articulo.nombre,
      concepto: this.conceptoArticulo(),
      cantidad,
      precioUnitario: unitario,
      precioFinal: final,
    };
    const indice = this.indiceEdicion();
    this.articulos.update((articulos) =>
      indice === null
        ? [...articulos, fila]
        : articulos.map((actual, posicion) => (posicion === indice ? fila : actual)),
    );
    this.limpiarArticulo();
    this.cantidad.set(null);
    this.precioUnitario.set(null);
    this.precioFinal.set(null);
    this.conceptoArticulo.set('');
    this.indiceEdicion.set(null);
    this.errorMessage.set('');
  }

  editarArticulo(indice: number): void {
    const articulo = this.articulos()[indice];
    if (!articulo) {
      return;
    }
    this.articuloActual.set({
      articuloId: articulo.articuloId,
      nombre: articulo.articuloNombre,
      descripcion: null,
      precio: null,
      numeroCuenta: null,
    });
    this.cantidad.set(articulo.cantidad);
    this.precioUnitario.set(articulo.precioUnitario);
    this.precioFinal.set(articulo.precioFinal);
    this.conceptoArticulo.set(articulo.concepto);
    this.indiceEdicion.set(indice);
  }

  cancelarEdicion(): void {
    this.limpiarArticulo();
    this.cantidad.set(null);
    this.precioUnitario.set(null);
    this.precioFinal.set(null);
    this.conceptoArticulo.set('');
    this.indiceEdicion.set(null);
  }

  quitarArticulo(indice: number): void {
    this.articulos.update((articulos) => articulos.filter((_, i) => i !== indice));
  }

  registrar(): void {
    const proveedor = this.proveedor();
    const comprobanteId = this.comprobanteId();
    const total = this.total();
    if (this.facturaExistente()) {
      this.errorMessage.set('La factura ya está registrada. Cambiá el número para cargar otra.');
      return;
    }
    if (proveedor === null) {
      this.errorMessage.set('Buscá un proveedor antes de registrar la factura.');
      return;
    }
    if (comprobanteId === null) {
      this.errorMessage.set('Elegí el tipo de comprobante.');
      return;
    }
    if (total === null || total === 0) {
      this.errorMessage.set('El total de la factura no puede ser 0.');
      return;
    }
    if (this.articulos().length === 0) {
      this.errorMessage.set('Agregá al menos un artículo.');
      return;
    }
    if (!this.totalValido()) {
      this.errorMessage.set('La suma de los artículos no coincide con el total.');
      return;
    }
    this.guardando.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api
      .registrar({
        proveedorId: proveedor.proveedorId,
        comprobanteId,
        prefijo: this.prefijo(),
        numeroComprobante: this.numeroComprobante(),
        fechaComprobante: `${this.fechaComprobante()}T00:00:00Z`,
        fechaVencimiento: `${this.fechaVencimiento()}T00:00:00Z`,
        neto: this.neto() ?? total,
        total,
        concepto: this.concepto(),
        geograficaId: this.geograficaId(),
        articulos: this.articulos().map(
          ({ articuloId, concepto, cantidad, precioUnitario, precioFinal }) => ({
            articuloId,
            concepto,
            cantidad,
            precioUnitario,
            precioFinal,
          }),
        ),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resultado) => {
          this.guardando.set(false);
          this.resultado.set(resultado);
          this.successMessage.set(
            `Factura registrada. Asiento ${resultado.ordenContable} (${resultado.vinculo}).`,
          );
        },
        error: (err) => {
          this.guardando.set(false);
          this.errorMessage.set(mensajeDeError(err, 'No se pudo registrar la factura.'));
        },
      });
  }

  setConsultaId(valor: string): void {
    const numero = Number(valor);
    this.consultaId.set(valor === '' || Number.isNaN(numero) ? null : numero);
  }

  /**
   * Consulta la factura por su clave natural (proveedor + comprobante + prefijo + número),
   * igual que el formulario legacy al salir del número. Si no existe, deja el alta habilitada.
   */
  buscarPorClave(): void {
    const proveedor = this.proveedor();
    const comprobanteId = this.comprobanteId();
    const prefijo = this.prefijo();
    const numero = this.numeroComprobante();
    if (proveedor === null || comprobanteId === null || numero <= 0) {
      return;
    }
    this.api
      .consultarPorComprobante(proveedor.proveedorId, comprobanteId, prefijo, numero)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detalle) => {
          this.detalle.set(detalle);
          this.cargarDetalleEnFormulario(detalle);
          this.facturaExistente.set(true);
        },
        error: (err: HttpErrorResponse) => {
          if (err.status === 404) {
            this.detalle.set(null);
            this.facturaExistente.set(false);
          } else {
            this.errorMessage.set(mensajeDeError(err, 'No se pudo consultar la factura.'));
          }
        },
      });
  }

  consultar(): void {
    const id = this.consultaId();
    if (id === null) {
      this.errorMessage.set('Indicá el ID del movimiento de proveedor.');
      return;
    }
    this.consultando.set(true);
    this.errorMessage.set('');
    this.api
      .consultar(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detalle) => {
          this.consultando.set(false);
          this.detalle.set(detalle);
          this.cargarDetalleEnFormulario(detalle);
        },
        error: (err) => {
          this.consultando.set(false);
          this.errorMessage.set(mensajeDeError(err, 'No se pudo consultar la factura.'));
        },
      });
  }

  private cargarDetalleEnFormulario(detalle: FacturaCompraDetalle): void {
    this.facturaExistente.set(true);
    this.proveedor.set({
      proveedorId: detalle.proveedorId,
      razonSocial: detalle.nombreBeneficiario,
      cuit: '',
    });
    this.comprobanteId.set(detalle.comprobanteId);
    this.prefijo.set(detalle.prefijo);
    this.numeroComprobante.set(detalle.numeroComprobante);
    this.fechaComprobante.set(detalle.fechaComprobante.slice(0, 10));
    this.fechaVencimiento.set(detalle.fechaVencimiento.slice(0, 10));
    this.neto.set(Math.abs(detalle.neto));
    this.total.set(Math.abs(detalle.importe));
    this.concepto.set(detalle.concepto ?? '');
    this.articulos.set(
      detalle.articulos.map((articulo) => ({
        articuloId: articulo.articuloId,
        articuloNombre: articulo.articuloNombre ?? `Artículo ${articulo.articuloId}`,
        concepto: articulo.concepto,
        cantidad: articulo.cantidad,
        precioUnitario: Math.abs(articulo.precioUnitario),
        precioFinal: Math.abs(articulo.precioFinal),
      })),
    );
  }

  formatear(valor: number | null | undefined): string {
    return NUMERO.format(valor ?? 0);
  }

  /** Reimprime la factura recién registrada o la consultada. */
  imprimir(): void {
    const id = this.resultado()?.proveedorMovimientoId ?? this.detalle()?.proveedorMovimientoId;
    if (id === undefined || this.imprimiendo()) {
      return;
    }
    const pestana = window.open('', '_blank');
    if (!pestana) {
      this.errorMessage.set(
        'El navegador bloqueó la pestaña del PDF. Permití las ventanas emergentes para este sitio.',
      );
      return;
    }
    this.imprimiendo.set(true);
    this.impresion.imprimirComprobante(id).subscribe({
      next: (pdf) => {
        const url = URL.createObjectURL(pdf);
        pestana.location.href = url;
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
        this.imprimiendo.set(false);
      },
      error: async (err: HttpErrorResponse) => {
        pestana.close();
        this.imprimiendo.set(false);
        this.errorMessage.set(await mensajeDeErrorBlob(err, 'No se pudo generar el PDF de la factura.'));
      },
    });
  }
}
