import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { forkJoin, of, switchMap } from 'rxjs';
import { mensajeDeError } from '@tesoreria/shared-api';
import {
  BuscadorPersonaComponent,
  FechaPipe,
  InputFechaComponent,
  PermisoDirective,
  PersonaBusqueda,
  PersonaExactaComponent,
} from '@tesoreria/ui-layout';
import {
  Comprobante,
  Contrato,
  ContratoFactura,
  ContratoPeriodo,
  Facultad,
  PersonaBeneficiario,
  Sede,
} from '../models/contratados.models';
import { CatalogosService } from '../data-access/catalogos.service';
import { ContratoService } from '../data-access/contrato.service';
import { FacturaService } from '../data-access/factura.service';

const NUMERO = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function hoy(): string {
  return new Date().toLocaleDateString('en-CA');
}

interface FilaPeriodo {
  periodo: ContratoPeriodo;
  seleccionado: boolean;
}

/**
 * Carga de facturas de contratos (legacy `frmContFactura`): períodos del contrato con su
 * importe y selección, alta de la factura por el total seleccionado, anulación/eliminación y
 * delegación de beneficiario.
 */
@Component({
  selector: 'app-facturas',
  standalone: true,
  imports: [
    BuscadorPersonaComponent,
    PersonaExactaComponent,
    InputFechaComponent,
    FechaPipe,
    DecimalPipe,
    PermisoDirective,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './facturas.html',
})
export class FacturasComponent {
  private readonly catalogos = inject(CatalogosService);
  private readonly contratoService = inject(ContratoService);
  private readonly facturaService = inject(FacturaService);

  readonly persona = signal<PersonaBusqueda | null>(null);
  readonly textoPersona = signal('');
  readonly contratos = signal<Contrato[]>([]);
  readonly contrato = signal<Contrato | null>(null);
  readonly periodos = signal<FilaPeriodo[]>([]);
  readonly facturas = signal<ContratoFactura[]>([]);
  readonly comprobantes = signal<Comprobante[]>([]);
  readonly facultades = signal<Facultad[]>([]);
  readonly sedes = signal<Sede[]>([]);

  readonly comprobanteId = signal<number | null>(null);
  readonly prefijo = signal<number | null>(0);
  readonly numero = signal<number | null>(null);
  readonly fecha = signal(hoy());
  readonly importe = signal<number | null>(null);

  readonly beneficiario = signal<PersonaBeneficiario | null>(null);
  readonly benefDocumento = signal<number | null>(null);
  readonly benefApellidoNombre = signal('');
  readonly benefCuit = signal('');
  readonly benefCbu = signal('');

  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);
  readonly trabajando = signal(false);

  readonly periodoSeleccionado = computed(() =>
    this.periodos().filter((fila) => fila.seleccionado),
  );
  readonly totalSeleccionado = computed(() =>
    this.periodoSeleccionado().reduce((suma, fila) => suma + (fila.periodo.importe ?? 0), 0),
  );

  constructor() {
    this.catalogos.comprobantesFactura().subscribe({
      next: (comprobantes) => {
        this.comprobantes.set(comprobantes);
        if (comprobantes.length > 0) {
          this.comprobanteId.set(comprobantes[0].comprobanteId);
        }
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
    this.catalogos.facultades().subscribe({
      next: (facultades) => this.facultades.set(facultades),
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
    this.catalogos.sedes().subscribe({
      next: (sedes) => this.sedes.set(sedes),
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  formato(valor: number | null | undefined): string {
    return NUMERO.format(valor ?? 0);
  }

  nombreFacultad(facultadId: number): string {
    return this.facultades().find((facultad) => facultad.facultadId === facultadId)?.nombre ?? '';
  }

  nombreSede(geograficaId: number): string {
    return this.sedes().find((sede) => sede.geograficaId === geograficaId)?.nombre ?? '';
  }

  /** Estado del contrato derivado de sus fechas; es sólo presentación. */
  estadoContrato(contrato: Contrato): 'Vigente' | 'Finalizado' | 'Próximo' {
    const dia = hoy();
    const desde = contrato.desde.slice(0, 10);
    const hasta = contrato.hasta.slice(0, 10);
    if (hasta < dia) {
      return 'Finalizado';
    }
    if (desde > dia) {
      return 'Próximo';
    }
    return 'Vigente';
  }

  claseEstadoContrato(contrato: Contrato): string {
    switch (this.estadoContrato(contrato)) {
      case 'Vigente':
        return 'bg-green-100 text-green-800';
      case 'Próximo':
        return 'bg-amber-100 text-amber-800';
      default:
        return 'bg-um-canvas text-um-muted';
    }
  }

  elegirPersona(persona: PersonaBusqueda): void {
    this.persona.set(persona);
    this.textoPersona.set(`${persona.apellido}, ${persona.nombre}`);
    this.contrato.set(null);
    this.periodos.set([]);
    this.facturas.set([]);
    this.cargarBeneficiario(persona.uniqueId);
    this.contratoService.porPersona(persona.personaId, persona.documentoId).subscribe({
      next: (contratos) => {
        this.contratos.set(contratos);
        if (contratos.length > 0) {
          this.seleccionar(contratos[0]);
        }
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  seleccionar(contrato: Contrato): void {
    const anterior = this.contrato();
    if (anterior && anterior.contratoId !== contrato.contratoId) {
      this.contratoService.resetMarcaTemporal(anterior.contratoId).subscribe();
    }
    this.contrato.set(contrato);
    this.error.set(null);
    this.importe.set(null);
    this.numero.set(null);
    this.prefijo.set(0);
    this.periodos.set([]);
    this.facturas.set([]);
    this.contratoService.periodos(contrato.contratoId).subscribe({
      next: (periodos) =>
        this.periodos.set(periodos.map((periodo) => ({ periodo, seleccionado: false }))),
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
    this.facturaService.porContrato(contrato.contratoId).subscribe({
      next: (facturas) => this.facturas.set(facturas),
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  periodoLibre(fila: FilaPeriodo): boolean {
    return fila.periodo.contratoFacturaId === null && fila.periodo.contratoChequeId === null;
  }

  alternar(fila: FilaPeriodo): void {
    if (!this.periodoLibre(fila)) {
      return;
    }
    this.periodos.update((filas) =>
      filas.map((actual) =>
        actual.periodo.contratoPeriodoId === fila.periodo.contratoPeriodoId
          ? { ...actual, seleccionado: !actual.seleccionado }
          : actual,
      ),
    );
    this.importe.set(this.totalSeleccionado());
  }

  editarImporte(fila: FilaPeriodo, evento: Event): void {
    const valor = Number((evento.target as HTMLInputElement).value);
    if (!Number.isFinite(valor) || valor <= 0 || valor === fila.periodo.importe) {
      return;
    }
    if (!confirm(`¿Modificar el importe del período a ${this.formato(valor)}?`)) {
      (evento.target as HTMLInputElement).value = String(fila.periodo.importe);
      return;
    }
    const actualizado: ContratoPeriodo = { ...fila.periodo, importe: valor };
    this.contratoService.actualizarPeriodo(actualizado).subscribe({
      next: (periodo) => {
        this.periodos.update((filas) =>
          filas.map((actual) =>
            actual.periodo.contratoPeriodoId === periodo.contratoPeriodoId
              ? { ...actual, periodo }
              : actual,
          ),
        );
        this.aviso.set('Importe del período actualizado.');
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  agregar(): void {
    const contrato = this.contrato();
    const comprobanteId = this.comprobanteId();
    const numero = this.numero();
    const importe = this.importe() ?? this.totalSeleccionado();
    if (!contrato || comprobanteId === null || !numero || !importe) {
      this.error.set('Completá comprobante, número e importe.');
      return;
    }
    const seleccionados = this.periodoSeleccionado();
    if (seleccionados.length === 0) {
      this.error.set('Seleccioná al menos un período.');
      return;
    }
    this.trabajando.set(true);
    this.error.set(null);
    forkJoin(
      seleccionados.map((fila) =>
        this.contratoService.actualizarPeriodo({ ...fila.periodo, marcaTemporal: 1 }),
      ),
    )
      .pipe(
        switchMap(() =>
          this.facturaService.agregar({
            contratoId: contrato.contratoId,
            comprobanteId,
            prefijo: this.prefijo() ?? 0,
            numerocomprobante: numero,
            fecha: `${this.fecha()}T00:00:00Z`,
            importe,
            pendiente: 1,
          }),
        ),
      )
      .subscribe({
        next: () => {
          this.trabajando.set(false);
          this.aviso.set('Factura agregada.');
          this.limpiarFormulario();
          this.recargar();
        },
        error: (error: unknown) => {
          this.trabajando.set(false);
          this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
        },
      });
  }

  anular(factura: ContratoFactura): void {
    if (factura.pendiente === 1) {
      this.error.set('Sólo se pueden anular facturas ya acreditadas.');
      return;
    }
    if (!confirm('¿Anular la factura? Vuelve a quedar pendiente.')) {
      return;
    }
    this.facturaService.anular(factura).subscribe({
      next: () => {
        this.aviso.set('Factura anulada.');
        this.recargar();
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  eliminar(factura: ContratoFactura): void {
    if (factura.pendiente === 0) {
      this.error.set('Anulá la factura antes de eliminarla.');
      return;
    }
    if (!confirm('¿Eliminar la factura? Se desvinculan los períodos.')) {
      return;
    }
    this.facturaService.eliminar(factura.contratofacturaId).subscribe({
      next: () => {
        this.aviso.set('Factura eliminada.');
        this.recargar();
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  delegar(): void {
    const persona = this.persona();
    if (!persona) {
      return;
    }
    const existente = this.beneficiario();
    const beneficiario: PersonaBeneficiario = {
      personaBeneficiarioId: existente?.personaBeneficiarioId ?? 0,
      personaUniqueId: persona.uniqueId,
      documento: this.benefDocumento() ?? 0,
      apellidoNombre: this.benefApellidoNombre(),
      cuit: this.benefCuit(),
      cbu: this.benefCbu(),
    };
    this.facturaService.guardarBeneficiario(beneficiario).subscribe({
      next: (guardado) => {
        this.beneficiario.set(guardado);
        this.aviso.set('Beneficiario delegado.');
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  eliminarDelegacion(): void {
    const persona = this.persona();
    if (!persona) {
      return;
    }
    this.facturaService.eliminarBeneficiario(persona.uniqueId).subscribe({
      next: () => {
        this.beneficiario.set(null);
        this.benefDocumento.set(null);
        this.benefApellidoNombre.set('');
        this.benefCuit.set('');
        this.benefCbu.set('');
        this.aviso.set('Delegación eliminada.');
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  private cargarBeneficiario(personaUniqueId: number): void {
    this.facturaService.beneficiario(personaUniqueId).subscribe({
      next: (beneficiario) => {
        this.beneficiario.set(beneficiario);
        this.benefDocumento.set(beneficiario.documento);
        this.benefApellidoNombre.set(beneficiario.apellidoNombre);
        this.benefCuit.set(beneficiario.cuit);
        this.benefCbu.set(beneficiario.cbu);
      },
      error: () => {
        this.beneficiario.set(null);
        this.benefDocumento.set(null);
        this.benefApellidoNombre.set('');
        this.benefCuit.set('');
        this.benefCbu.set('');
      },
    });
  }

  private recargar(): void {
    const contrato = this.contrato();
    if (!contrato) {
      return;
    }
    this.seleccionar(contrato);
  }

  private limpiarFormulario(): void {
    this.importe.set(null);
    this.numero.set(null);
    this.prefijo.set(0);
    this.fecha.set(hoy());
    this.contratoService
      .resetMarcaTemporal(this.contrato()?.contratoId ?? 0)
      .subscribe({ error: () => of(null) });
  }
}
