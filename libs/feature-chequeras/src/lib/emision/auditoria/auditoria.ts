import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { PermisosService } from '@tesoreria/shared-api';
import { FechaPipe } from '@tesoreria/ui-layout';
import { EnvioService } from '../envio/data-access/envio.service';
import { EnvioLectivoOpcion } from '../envio/models/envio.models';
import { AuditoriaEnvioService } from './data-access/auditoria.service';
import {
  AuditoriaEnvio,
  AuditoriaEvento,
  esEstadoConProblema,
  etiquetaEstado,
  etiquetaEvento,
  etiquetaOrigen,
  etiquetaSubtipo,
  numeroChequera,
} from './models/auditoria.models';

/**
 * Auditoría de envíos de las chequeras de un documento.
 *
 * Muestra, por chequera, la línea de tiempo de envíos (ledger y jobs), las confirmaciones del
 * sender agrupadas por día y la copia de lo impreso. El reenvío es una acción explícita, sólo
 * visible para quien tiene `chequeras.envio.ejecutar`.
 */
@Component({
  selector: 'app-auditoria-envio',
  standalone: true,
  imports: [DecimalPipe, FechaPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auditoria.html',
})
export class AuditoriaEnvioComponent implements OnInit {
  private readonly service = inject(AuditoriaEnvioService);
  private readonly envio = inject(EnvioService);
  private readonly permisos = inject(PermisosService);

  readonly lectivos = signal<EnvioLectivoOpcion[]>([]);
  readonly lectivoId = signal<number | null>(null);
  readonly documento = signal('');
  readonly documentoAplicado = signal('');

  readonly resultados = signal<AuditoriaEnvio[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly reenviando = signal<ReadonlySet<number>>(new Set<number>());
  readonly mensajes = signal<Record<number, string>>({});
  readonly detalle = signal<AuditoriaEvento | null>(null);
  readonly detalleChequera = signal('');

  readonly puedeReenviar = this.permisos.hasPermisoSignal('chequeras.envio.ejecutar');
  readonly hayResultados = computed(() => this.resultados().length > 0);

  ngOnInit(): void {
    this.envio.lectivos().subscribe({
      next: (lectivos) => this.lectivos.set(lectivos),
      error: () => this.lectivos.set([]),
    });
  }

  actualizarDocumento(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = input.value.replace(/\D+/g, '');
    input.value = limpio;
    this.documento.set(limpio);
  }

  cambiarLectivo(valor: string): void {
    this.lectivoId.set(valor === '' ? null : Number(valor));
  }

  buscar(): void {
    const documento = this.documento().trim();
    if (!documento) {
      this.error.set('Ingrese un documento.');
      return;
    }
    this.error.set(null);
    this.cargando.set(true);
    this.documentoAplicado.set(documento);
    this.service
      .consultar({ personaId: documento, lectivoId: this.lectivoId() ?? undefined })
      .subscribe({
        next: (datos) => {
          this.resultados.set(datos);
          this.cargando.set(false);
        },
        error: (err) => {
          this.resultados.set([]);
          this.cargando.set(false);
          this.error.set(this.mensaje(err));
        },
      });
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
    this.service.reenviar(envio.chequeraId).subscribe({
      next: (respuesta) => {
        this.marcarReenvio(envio.chequeraId, false);
        this.mensajes.update((mensajes) => ({
          ...mensajes,
          [envio.chequeraId]: `Reenvío en proceso (solicitud ${respuesta.solicitudId.slice(0, 8)}…).`,
        }));
        this.buscar();
      },
      error: (err) => {
        this.marcarReenvio(envio.chequeraId, false);
        this.mensajes.update((mensajes) => ({ ...mensajes, [envio.chequeraId]: this.mensaje(err) }));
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

  etiquetaDeEstado(estado: string | null): string {
    return etiquetaEstado(estado);
  }

  etiquetaDeEvento(evento: AuditoriaEvento): string {
    return etiquetaSubtipo(evento.subtipo) ?? etiquetaEvento(evento.tipo);
  }

  etiquetaDeOrigen(origen: string | null): string {
    return etiquetaOrigen(origen);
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
    if (valor) {
      this.mensajes.update((mensajes) => ({ ...mensajes, [chequeraId]: '' }));
    }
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
