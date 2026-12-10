import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PermisosService } from '@tesoreria/shared-api';
import {
  BuscadorPersonaComponent,
  FechaPipe,
  PersonaBusqueda,
  PersonaExactaComponent,
} from '@tesoreria/ui-layout';
import { Subscription, switchMap, timer } from 'rxjs';
import { EnvioService } from '../envio/data-access/envio.service';
import { EnvioLectivoOpcion } from '../envio/models/envio.models';
import { AuditoriaEnvioService } from './data-access/auditoria.service';
import {
  AuditoriaEnvio,
  AuditoriaEnvioFiltro,
  AuditoriaEvento,
  AvisoChequera,
  esEstadoConProblema,
  esEstadoTerminalSolicitud,
  estadoVisible,
  etiquetaEstado,
  etiquetaEvento,
  etiquetaBeca,
  etiquetaOrigen,
  etiquetaSubtipo,
  nombreFacultad,
  nombreLectivo,
  nombreTipoChequera,
  numeroChequera,
} from './models/auditoria.models';

/** Intervalo y tope del polling que sigue el estado de un reenvío. */
const POLL_MS = 5_000;
const POLL_MAX_MS = 120_000;
/** Tiempo que queda visible el aviso de éxito antes de ocultarse solo. */
const AVISO_OK_MS = 6_000;

/**
 * Auditoría de envíos de las chequeras de un documento.
 *
 * Muestra, por chequera, la línea de tiempo de envíos (ledger y jobs), las confirmaciones del
 * sender agrupadas por día y la copia de lo impreso. El reenvío es una acción explícita, sólo
 * visible para quien tiene `chequeras.envio.ejecutar`, y su resultado se sigue por polling
 * hasta que la solicitud llega a un estado terminal.
 */
@Component({
  selector: 'app-auditoria-envio',
  standalone: true,
  imports: [DecimalPipe, FechaPipe, PersonaExactaComponent, BuscadorPersonaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auditoria.html',
})
export class AuditoriaEnvioComponent implements OnInit {
  private readonly service = inject(AuditoriaEnvioService);
  private readonly envio = inject(EnvioService);
  private readonly permisos = inject(PermisosService);
  private readonly destroyRef = inject(DestroyRef);

  readonly lectivos = signal<EnvioLectivoOpcion[]>([]);
  readonly lectivoId = signal<number | null>(null);
  readonly documento = signal('');
  readonly documentoAplicado = signal('');
  readonly texto = signal('');
  readonly personaSeleccionada = signal<PersonaBusqueda | null>(null);

  readonly resultados = signal<AuditoriaEnvio[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly reenviando = signal<ReadonlySet<number>>(new Set<number>());
  readonly mensajes = signal<Record<number, AvisoChequera>>({});
  readonly detalle = signal<AuditoriaEvento | null>(null);
  readonly detalleChequera = signal('');

  readonly puedeReenviar = this.permisos.hasPermisoSignal('chequeras.envio.ejecutar');
  readonly hayResultados = computed(() => this.resultados().length > 0);

  /**
   * Tipo de documento de la persona elegida. Sólo aplica si el documento en pantalla sigue
   * siendo el de esa persona; si el usuario lo edita a mano, el backend usa el default.
   */
  readonly documentoId = computed(() => {
    const persona = this.personaSeleccionada();
    return persona && persona.personaId === this.documento() ? persona.documentoId : null;
  });

  private readonly filtroActual = computed<AuditoriaEnvioFiltro>(() => ({
    personaId: this.documentoAplicado(),
    documentoId: this.documentoId() ?? undefined,
    lectivoId: this.lectivoId() ?? undefined,
  }));

  private polling?: Subscription;
  private readonly pendientes = new Map<number, number>();
  private readonly avisosTimers = new Map<number, ReturnType<typeof setTimeout>>();
  private solicitud = 0;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.detenerPolling();
      this.limpiarAvisos();
    });
  }

  ngOnInit(): void {
    this.envio.lectivos().subscribe({
      next: (lectivos) => this.lectivos.set(lectivos),
      error: () => this.lectivos.set([]),
    });
  }

  cambiarDocumento(valor: string): void {
    this.documento.set(valor);
    this.error.set(null);
    this.detenerPolling();
    this.limpiarAvisos();
  }

  cambiarLectivo(valor: string): void {
    this.lectivoId.set(valor === '' ? null : Number(valor));
    this.detenerPolling();
    this.limpiarAvisos();
  }

  /** Los dos caminos (documento exacto y buscador) convergen acá. */
  elegirPersona(persona: PersonaBusqueda): void {
    this.texto.set([persona.apellido, persona.nombre].filter(Boolean).join(', '));
    this.personaSeleccionada.set(persona);
    this.documento.set(persona.personaId);
    this.error.set(null);
    this.buscar();
  }

  buscar(): void {
    const documento = this.documento().trim();
    if (!documento) {
      this.error.set('Ingrese un documento.');
      return;
    }
    if (!/^\d+$/.test(documento)) {
      this.error.set('El documento debe contener sólo números.');
      return;
    }
    this.documento.set(documento);
    this.error.set(null);
    this.detenerPolling();
    this.limpiarAvisos();
    this.documentoAplicado.set(documento);
    this.consultar();
  }

  reenviar(envio: AuditoriaEnvio): void {
    if (!this.puedeReenviar()) {
      return;
    }
    const destino = envio.destinatarios.length
      ? envio.destinatarios.join(', ')
      : 'los correos registrados en el domicilio';
    if (!window.confirm(`¿Reenviar la chequera ${numeroChequera(envio)} a ${destino}?`)) {
      return;
    }
    this.marcarReenvio(envio.chequeraId, true);
    this.mostrarAviso(envio.chequeraId, 'Reenvío en proceso…', 'warn');
    this.service.reenviar(envio.chequeraId).subscribe({
      next: () => {
        this.pendientes.set(envio.chequeraId, Date.now());
        this.iniciarPolling();
      },
      error: (err) => {
        this.marcarReenvio(envio.chequeraId, false);
        this.mostrarAviso(envio.chequeraId, this.mensaje(err), 'error');
      },
    });
  }

  verDetalle(envio: AuditoriaEnvio, evento: AuditoriaEvento): void {
    this.detalleChequera.set(numeroChequera(envio));
    this.detalle.set(evento);
  }

  cerrarDetalle(): void {
    this.detalle.set(null);
    this.detalleChequera.set('');
  }

  numero(envio: AuditoriaEnvio): string {
    return numeroChequera(envio);
  }

  facultad(envio: AuditoriaEnvio): string {
    return nombreFacultad(envio);
  }

  tipoChequera(envio: AuditoriaEnvio): string {
    return nombreTipoChequera(envio);
  }

  lectivo(envio: AuditoriaEnvio): string {
    return nombreLectivo(envio);
  }

  estado(envio: AuditoriaEnvio): string {
    return estadoVisible(envio);
  }

  etiquetaDeEstado(estado: string | null): string {
    return etiquetaEstado(estado);
  }

  etiquetaDeEvento(evento: AuditoriaEvento): string {
    return etiquetaSubtipo(evento.subtipo) ?? etiquetaEvento(evento.tipo);
  }

  etiquetaDeOrigen(origen: string | null): string {
    return etiquetaOrigen(origen);
  }

  etiquetaDeBeca(evento: AuditoriaEvento): string | null {
    return etiquetaBeca(evento);
  }

  claseEstado(estado: string | null): string {
    if (estado === 'ENVIADA') {
      return 'bg-emerald-100 text-emerald-800';
    }
    if (esEstadoConProblema(estado)) {
      return 'bg-rose-100 text-rose-800';
    }
    if (estado === 'EN_PROCESO') {
      return 'bg-sky-100 text-sky-800';
    }
    if (estado === 'PENDIENTE') {
      return 'bg-amber-100 text-amber-800';
    }
    return 'bg-slate-100 text-slate-700';
  }

  claseAviso(aviso: AvisoChequera): string {
    switch (aviso.tipo) {
      case 'ok':
        return 'um-alert um-alert-success';
      case 'warn':
        return 'um-alert um-alert-warn';
      case 'error':
        return 'um-alert um-alert-error';
    }
  }

  private consultar(): void {
    const secuencia = ++this.solicitud;
    this.cargando.set(true);
    this.service.consultar(this.filtroActual()).subscribe({
      next: (datos) => {
        if (secuencia !== this.solicitud) {
          return;
        }
        this.resultados.set(datos);
        this.cargando.set(false);
      },
      error: (err) => {
        if (secuencia !== this.solicitud) {
          return;
        }
        this.resultados.set([]);
        this.cargando.set(false);
        this.error.set(this.mensaje(err));
      },
    });
  }

  private iniciarPolling(): void {
    if (this.polling) {
      return;
    }
    this.polling = timer(0, POLL_MS)
      .pipe(
        switchMap(() => this.service.consultar(this.filtroActual())),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (datos) => {
          this.resultados.set(datos);
          this.evaluarPendientes(datos);
        },
        error: () => this.finalizarPollingConError(),
      });
  }

  private evaluarPendientes(datos: AuditoriaEnvio[]): void {
    const ahora = Date.now();
    for (const [chequeraId, inicio] of [...this.pendientes]) {
      const envio = datos.find((item) => item.chequeraId === chequeraId);
      const estado = envio?.solicitudEstado ?? null;
      if (envio && esEstadoTerminalSolicitud(estado)) {
        this.pendientes.delete(chequeraId);
        this.marcarReenvio(chequeraId, false);
        this.mostrarResultadoReenvio(chequeraId, estado, envio);
      } else if (ahora - inicio >= POLL_MAX_MS) {
        this.pendientes.delete(chequeraId);
        this.marcarReenvio(chequeraId, false);
        this.mostrarAviso(
          chequeraId,
          'El reenvío sigue en proceso. Volvé a consultar en unos minutos.',
          'warn',
        );
      }
    }
    if (this.pendientes.size === 0) {
      this.detenerPolling();
    }
  }

  private mostrarResultadoReenvio(
    chequeraId: number,
    estado: string | null,
    envio: AuditoriaEnvio,
  ): void {
    if (estado === 'ENVIADO') {
      this.mostrarAviso(chequeraId, 'Reenvío completado.', 'ok', AVISO_OK_MS);
      return;
    }
    if (estado === 'FALLIDO') {
      const ultimo = envio.eventos.find((evento) => evento.tipo === 'ENVIO' && evento.mensaje);
      this.mostrarAviso(
        chequeraId,
        ultimo?.mensaje ? `Reenvío fallido: ${ultimo.mensaje}` : 'Reenvío fallido.',
        'error',
      );
      return;
    }
    this.mostrarAviso(chequeraId, `Reenvío omitido: ${this.motivoOmision(estado)}.`, 'warn');
  }

  private motivoOmision(estado: string | null): string {
    switch (estado) {
      case 'SIN_CORREOS':
        return 'sin correos registrados';
      case 'SIN_CUOTAS':
        return 'sin cuotas';
      case 'RETENIDA':
        return 'retenida por deuda';
      default:
        return 'sin envío';
    }
  }

  private finalizarPollingConError(): void {
    const ids = [...this.pendientes.keys()];
    this.detenerPolling();
    for (const chequeraId of ids) {
      this.mostrarAviso(
        chequeraId,
        'No se pudo consultar el estado del reenvío. Volvé a buscar.',
        'error',
      );
    }
  }

  private detenerPolling(): void {
    this.polling?.unsubscribe();
    this.polling = undefined;
    for (const chequeraId of this.pendientes.keys()) {
      this.marcarReenvio(chequeraId, false);
    }
    this.pendientes.clear();
  }

  private marcarReenvio(chequeraId: number, valor: boolean): void {
    this.reenviando.update((actuales) => {
      const copia = new Set(actuales);
      if (valor) {
        copia.add(chequeraId);
      } else {
        copia.delete(chequeraId);
      }
      return copia;
    });
  }

  private mostrarAviso(
    chequeraId: number,
    texto: string,
    tipo: AvisoChequera['tipo'],
    autoOcultarMs?: number,
  ): void {
    this.limpiarTimerAviso(chequeraId);
    this.mensajes.update((mensajes) => ({ ...mensajes, [chequeraId]: { texto, tipo } }));
    if (autoOcultarMs) {
      const timerId = setTimeout(() => {
        this.mensajes.update((mensajes) => {
          const copia = { ...mensajes };
          delete copia[chequeraId];
          return copia;
        });
        this.avisosTimers.delete(chequeraId);
      }, autoOcultarMs);
      this.avisosTimers.set(chequeraId, timerId);
    }
  }

  private limpiarTimerAviso(chequeraId: number): void {
    const timerId = this.avisosTimers.get(chequeraId);
    if (timerId) {
      clearTimeout(timerId);
      this.avisosTimers.delete(chequeraId);
    }
  }

  private limpiarAvisos(): void {
    this.avisosTimers.forEach((timerId) => clearTimeout(timerId));
    this.avisosTimers.clear();
    this.mensajes.set({});
  }

  private mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const cuerpo = error.error as { codigo?: string; message?: string } | null;
      return (
        cuerpo?.message ??
        cuerpo?.codigo ??
        `No se pudo completar la operación (HTTP ${error.status}).`
      );
    }
    return 'No se pudo completar la operación.';
  }
}
