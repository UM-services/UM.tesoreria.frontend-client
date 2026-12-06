import { HttpErrorResponse } from '@angular/common/http';
import { BuscadorPersonaComponent, InputFechaComponent, PersonaBusqueda } from '@tesoreria/ui-layout';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { GeneracionService } from '../data-access/generacion.service';
import {
  CanalGeneracionInfo,
  CausaInconsistencia,
  CuotaActualizarRequest,
  CuotaDetalle,
  CuotaReferencia,
  InconsistenciaGeneracion,
  InconsistenciasBloqueoResponse,
  PreviewGeneracion,
  ResultadoOperacionDebito,
  SolicitudGeneracion,
  TIPOS_PUBLICACION_SANTANDER,
  TipoPublicacionSantander,
  canalGeneracionPorSlug,
} from '../models/generacion.models';
import { descargarBlob } from '../shared/descarga-archivo';

@Component({
  selector: 'app-generar-proceso',
  standalone: true,
  imports: [RouterModule, InputFechaComponent, BuscadorPersonaComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './generar-proceso.html',
})
export class GenerarProcesoComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly servicio = inject(GeneracionService);

  readonly canal = signal<CanalGeneracionInfo | undefined>(undefined);
  readonly desde = signal(hoy());
  readonly hasta = signal(hoy());
  readonly grupo = signal<number | null>(null);
  readonly soloSantander = signal(false);
  readonly soloOtrosBancos = signal(false);
  readonly descuento = signal(0);
  readonly textoPersona = signal('');
  readonly persona = signal<PersonaBusqueda | null>(null);
  readonly tiposPublicacion = TIPOS_PUBLICACION_SANTANDER;
  readonly tipoPublicacion = signal<TipoPublicacionSantander>('ONLINE');
  readonly fechaEnvio = signal(hoy());
  readonly fechaVencimiento = signal(hoy());
  readonly preview = signal<PreviewGeneracion | null>(null);
  readonly operacion = signal<ResultadoOperacionDebito | null>(null);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  readonly inconsistencias = signal<InconsistenciaGeneracion[]>([]);
  readonly filtroInconsistencias = signal('');
  readonly bloqueantes = computed(
    () => this.inconsistencias().filter((inconsistencia) => inconsistencia.severidad === 'BLOQUEANTE').length,
  );
  readonly inconsistenciasVisibles = computed(() => {
    const filtro = this.filtroInconsistencias().trim().toLowerCase();
    const lista = this.inconsistencias();
    if (!filtro) {
      return lista;
    }
    return lista.filter((inconsistencia) => this.textoInconsistencia(inconsistencia).includes(filtro));
  });

  /** Cuotas distintas con problema de código de barras, para el recálculo masivo. */
  readonly cuotasParaRecalcular = computed(() => {
    const ids = this.inconsistencias()
      .filter((inconsistencia) => inconsistencia.causa === 'CODIGO_BARRAS' && inconsistencia.chequeraCuotaId)
      .map((inconsistencia) => inconsistencia.chequeraCuotaId as number);
    return [...new Set(ids)];
  });

  readonly cuotaEnEdicion = signal<CuotaDetalle | null>(null);
  readonly editVencimiento1 = signal('');
  readonly editVencimiento2 = signal('');
  readonly editVencimiento3 = signal('');
  readonly editImporte1 = signal(0);
  readonly editImporte2 = signal(0);
  readonly editImporte3 = signal(0);
  readonly guardandoCuota = signal(false);
  readonly errorEdicion = signal<string | null>(null);

  readonly esDebito = computed(() =>
    ['DEBITO_DIRECTO', 'DEBITO_VISA'].includes(this.canal()?.codigo ?? ''),
  );
  readonly esDirecto = computed(() => this.canal()?.codigo === 'DEBITO_DIRECTO');
  readonly esVisa = computed(() => this.canal()?.codigo === 'DEBITO_VISA');
  readonly esPmc = computed(() => this.canal()?.codigo === 'PMC');
  readonly esSantanderEfectivo = computed(() => this.canal()?.codigo === 'SANTANDER_EFECTIVO');

  ngOnInit(): void {
    this.canal.set(canalGeneracionPorSlug(this.route.snapshot.paramMap.get('canal') ?? ''));
  }

  elegirPersona(persona: PersonaBusqueda): void {
    this.persona.set(persona);
    this.preview.set(null);
    this.aviso.set(null);
  }

  quitarPersona(): void {
    this.persona.set(null);
    this.textoPersona.set('');
    this.preview.set(null);
    this.aviso.set(null);
  }

  previsualizar(): void {
    const canal = this.canal();
    if (!canal) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio.preview(canal.slug, this.solicitud()).subscribe({
      next: preview => {
        this.preview.set(preview);
        this.inconsistencias.set(preview.inconsistencias ?? []);
        this.cargando.set(false);
      },
      error: error => {
        this.inconsistencias.set([]);
        this.error.set(this.mensaje(error));
        this.cargando.set(false);
      },
    });
  }

  generar(): void {
    const canal = this.canal();
    if (!canal) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio.generar(canal.slug, this.solicitud()).subscribe({
      next: response => {
        const contenido = response.body;
        if (contenido) {
          const extension =
            canal.codigo === 'PAGAR'
              ? 'zip'
              : canal.codigo === 'PAY_PER_TIC' || canal.codigo === 'SANTANDER_EFECTIVO'
                ? 'xlsx'
                : 'txt';
          descargarBlob(
            contenido,
            `${canal.slug}.${extension}`,
            response.headers.get('Content-Disposition'),
          );
          this.aviso.set('Archivo generado y descargado.');
        }
        this.inconsistencias.set([]);
        this.cargando.set(false);
        if (this.esDebito()) {
          this.previsualizar();
        }
      },
      error: error => {
        this.inconsistencias.set(this.inconsistenciasDeError(error));
        this.error.set(this.mensaje(error));
        this.cargando.set(false);
      },
    });
  }

  anular(): void {
    const canal = this.canal();
    if (!canal || !globalThis.confirm('¿Anular el envío de los débitos no pagados de esa fecha?')) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.servicio
      .anular(canal.slug, this.fechaEnvio(), this.soloSantander(), this.soloOtrosBancos())
      .subscribe({
        next: resultado => {
          this.operacion.set(resultado);
          this.cargando.set(false);
          this.previsualizar();
        },
        error: error => {
          this.error.set(this.mensaje(error));
          this.cargando.set(false);
        },
      });
  }

  reprogramar(): void {
    if (!globalThis.confirm('¿Reprogramar el vencimiento de los débitos pendientes?')) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.servicio
      .reprogramar(
        this.desde(),
        this.hasta(),
        this.soloSantander(),
        this.soloOtrosBancos(),
        this.fechaVencimiento(),
      )
      .subscribe({
        next: resultado => {
          this.operacion.set(resultado);
          this.cargando.set(false);
          this.previsualizar();
        },
        error: error => {
          this.error.set(this.mensaje(error));
          this.cargando.set(false);
        },
      });
  }

  fecha(valor: string | null): string {
    if (!valor) {
      return '—';
    }
    const [anio, mes, dia] = valor.slice(0, 10).split('-');
    return `${dia}/${mes}/${anio}`;
  }

  importe(valor: number | null): string {
    if (valor === null || valor === undefined) {
      return '—';
    }
    return new Intl.NumberFormat('es-AR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(valor);
  }

  numero(valor: number | null): string {
    return valor === null || valor === undefined ? '—' : String(valor);
  }

  /** Navega a la consulta de estado con la persona de la cuota precargada. */
  verChequera(referencia: CuotaReferencia | null): void {
    if (!referencia || referencia.personaId === null) {
      return;
    }
    this.router.navigate(['/chequera/estado'], {
      queryParams: {
        facultadId: referencia.facultadId,
        tipoChequeraId: referencia.tipoChequeraId,
        chequeraSerieId: referencia.chequeraSerieId,
        dni: String(referencia.personaId),
        documentoId: referencia.documentoId,
      },
    });
  }

  documento(referencia: CuotaReferencia | null): string {
    if (!referencia || referencia.personaId === null) {
      return '—';
    }
    return String(referencia.personaId);
  }

  esBloqueante(inconsistencia: InconsistenciaGeneracion): boolean {
    return inconsistencia.severidad === 'BLOQUEANTE';
  }

  causaEtiqueta(causa: CausaInconsistencia | null): string {
    switch (causa) {
      case 'CODIGO_BARRAS':
        return 'Código de barras';
      case 'DATOS_CUOTA':
        return 'Datos de la cuota';
      case 'EXCLUSION':
        return 'Exclusión';
      default:
        return '—';
    }
  }

  /** El recalculo sólo tiene sentido cuando el problema es el código, no los datos. */
  puedeRecalcular(inconsistencia: InconsistenciaGeneracion): boolean {
    return inconsistencia.causa === 'CODIGO_BARRAS' && !!inconsistencia.chequeraCuotaId;
  }

  abrirEdicion(inconsistencia: InconsistenciaGeneracion): void {
    const chequeraCuotaId = inconsistencia.chequeraCuotaId;
    if (!chequeraCuotaId) {
      return;
    }
    this.errorEdicion.set(null);
    this.guardandoCuota.set(true);
    this.servicio.obtenerCuota(chequeraCuotaId).subscribe({
      next: (cuota) => {
        this.cuotaEnEdicion.set(cuota);
        this.editVencimiento1.set(this.aFechaInput(cuota.vencimiento1));
        this.editVencimiento2.set(this.aFechaInput(cuota.vencimiento2));
        this.editVencimiento3.set(this.aFechaInput(cuota.vencimiento3));
        this.editImporte1.set(cuota.importe1 ?? 0);
        this.editImporte2.set(cuota.importe2 ?? 0);
        this.editImporte3.set(cuota.importe3 ?? 0);
        this.guardandoCuota.set(false);
      },
      error: (error) => {
        this.errorEdicion.set(this.mensaje(error));
        this.guardandoCuota.set(false);
      },
    });
  }

  cancelarEdicion(): void {
    this.cuotaEnEdicion.set(null);
    this.errorEdicion.set(null);
  }

  guardarEdicion(): void {
    const cuota = this.cuotaEnEdicion();
    if (!cuota) {
      return;
    }
    const request: CuotaActualizarRequest = {
      chequeraCuotaId: cuota.chequeraCuotaId,
      chequeraId: cuota.chequeraId,
      facultadId: cuota.facultadId,
      tipoChequeraId: cuota.tipoChequeraId,
      chequeraSerieId: cuota.chequeraSerieId,
      productoId: cuota.productoId,
      alternativaId: cuota.alternativaId,
      cuotaId: cuota.cuotaId,
      mes: cuota.mes,
      anho: cuota.anho,
      arancelTipoId: cuota.arancelTipoId,
      vencimiento1: this.aOffsetDateTime(this.editVencimiento1()),
      importe1: this.editImporte1(),
      importe1Original: cuota.importe1Original,
      vencimiento2: this.aOffsetDateTime(this.editVencimiento2()),
      importe2: this.editImporte2(),
      importe2Original: cuota.importe2Original,
      vencimiento3: this.aOffsetDateTime(this.editVencimiento3()),
      importe3: this.editImporte3(),
      importe3Original: cuota.importe3Original,
      codigoBarras: cuota.codigoBarras,
      i2Of5: cuota.i2Of5,
      pagado: cuota.pagado,
      baja: cuota.baja,
      manual: cuota.manual,
      compensada: cuota.compensada,
      tramoId: cuota.tramoId,
    };
    this.guardandoCuota.set(true);
    this.errorEdicion.set(null);
    this.servicio.actualizarCuota(cuota.chequeraCuotaId, request).subscribe({
      next: () => {
        this.guardandoCuota.set(false);
        this.cuotaEnEdicion.set(null);
        this.aviso.set('Cuota actualizada y código de barras recalculado.');
        this.previsualizar();
      },
      error: (error) => {
        this.errorEdicion.set(this.mensaje(error));
        this.guardandoCuota.set(false);
      },
    });
  }

  recalcularBarras(inconsistencia: InconsistenciaGeneracion): void {
    const chequeraCuotaId = inconsistencia.chequeraCuotaId;
    if (!chequeraCuotaId) {
      return;
    }
    this.error.set(null);
    this.aviso.set(null);
    this.cargando.set(true);
    this.servicio.recalcularBarras(chequeraCuotaId).subscribe({
      next: () => {
        this.cargando.set(false);
        this.aviso.set('Código de barras recalculado.');
        this.previsualizar();
      },
      error: (error) => {
        this.cargando.set(false);
        this.error.set(this.mensaje(error));
      },
    });
  }

  /** Recalcula en lote sólo las cuotas inconsistentes por código de barras del período visible. */
  recalcularLote(): void {
    const ids = this.cuotasParaRecalcular();
    if (ids.length === 0) {
      this.aviso.set('No hay códigos de barras inconsistentes para recalcular.');
      return;
    }
    if (!globalThis.confirm(`¿Recalcular el código de barras de ${ids.length} cuota(s)?`)) {
      return;
    }
    this.error.set(null);
    this.aviso.set(null);
    this.cargando.set(true);
    this.servicio.recalcularBarrasLote(ids).subscribe({
      next: (resultado) => {
        this.cargando.set(false);
        const omitidas = resultado.omitidas.length;
        this.aviso.set(
          `Recalculadas ${resultado.recalculadas} de ${resultado.procesadas} cuota(s).` +
            (omitidas > 0 ? ` ${omitidas} omitida(s) por datos incoherentes.` : ''),
        );
        this.previsualizar();
      },
      error: (error) => {
        this.cargando.set(false);
        this.error.set(this.mensaje(error));
      },
    });
  }

  private aFechaInput(valor: string | null): string {
    return valor ? valor.slice(0, 10) : '';
  }

  private aOffsetDateTime(valor: string): string {
    if (!valor) {
      return '';
    }
    return valor.length === 10 ? `${valor}T00:00:00Z` : valor;
  }

  private textoInconsistencia(inconsistencia: InconsistenciaGeneracion): string {
    const referencia = inconsistencia.referencia;
    return [
      inconsistencia.descripcion,
      referencia?.personaNombre,
      referencia?.personaId,
      referencia?.facultadNombre,
      referencia?.tipoChequeraNombre,
      referencia?.chequeraSerieId,
      referencia?.geograficaNombre,
      referencia?.lectivoNombre,
      referencia?.productoNombre,
      referencia?.cuotaId,
    ]
      .filter((valor) => valor !== null && valor !== undefined && valor !== '')
      .join(' ')
      .toLowerCase();
  }

  private inconsistenciasDeError(error: unknown): InconsistenciaGeneracion[] {
    if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
      const cuerpo = error.error as Partial<InconsistenciasBloqueoResponse>;
      return Array.isArray(cuerpo.inconsistencias) ? cuerpo.inconsistencias : [];
    }
    return [];
  }

  private solicitud(): SolicitudGeneracion {
    const persona = this.persona();
    return {
      desde: this.desde(),
      hasta: this.hasta(),
      grupo: this.esPmc() ? this.grupo() : null,
      soloSantander: this.esDirecto() ? this.soloSantander() : false,
      soloOtrosBancos: this.esDirecto() ? this.soloOtrosBancos() : false,
      descuento: this.esVisa() ? this.descuento() : 0,
      personaId: this.esSantanderEfectivo() && persona ? Number(persona.personaId) : null,
      documentoId: this.esSantanderEfectivo() && persona ? persona.documentoId : null,
      tipoPublicacion: this.esSantanderEfectivo() ? this.tipoPublicacion() : null,
    };
  }

  private mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const detalle = error.error;
      if (typeof detalle === 'string' && detalle.trim().length > 0) {
        return detalle;
      }
      if (detalle && typeof detalle === 'object' && 'message' in detalle) {
        return String((detalle as { message: unknown }).message);
      }
      return error.message;
    }
    return 'No se pudo completar la operación.';
  }
}

function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}