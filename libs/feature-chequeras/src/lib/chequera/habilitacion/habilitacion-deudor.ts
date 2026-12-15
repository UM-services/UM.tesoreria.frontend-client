import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { BuscadorPersonaComponent, PersonaBusqueda } from '@tesoreria/ui-layout';
import { ChequeraSerie } from '../../cobranzas/models/chequera-consulta.models';
import { ChequeraSedeService } from '../data-access/chequera-sede.service';
import {
  HabilitacionDeudor,
  LectivoOpcion,
  SolicitudHabilitacionDeudor,
} from '../models/chequera-sede.models';

type Mensaje = { tipo: 'ok' | 'error'; texto: string };

/**
 * Opción «Habilitación de deudor» de las apps Sede y Chequeras.
 *
 * Replica el bloque «Habilitado a Rendir» + «Fecha Tope» de
 * {@code frmEstChequera}: se busca la persona, se elige una chequera para ver
 * su deuda real y se guarda el estado manual por persona + facultad. El core
 * escribe `tesestado` y su histórico en la base de la facultad.
 */
@Component({
  selector: 'app-habilitacion-deudor',
  standalone: true,
  imports: [RouterModule, BuscadorPersonaComponent, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './habilitacion-deudor.html',
})
export class HabilitacionDeudorComponent {
  private readonly servicio = inject(ChequeraSedeService);

  readonly texto = signal('');
  readonly persona = signal<PersonaBusqueda | null>(null);
  readonly series = signal<ChequeraSerie[]>([]);
  readonly lectivos = signal<LectivoOpcion[]>([]);
  readonly lectivoId = signal<number | null>(null);
  readonly seriesFiltradas = computed(() => {
    const lectivoId = this.lectivoId();
    return lectivoId === null
      ? this.series()
      : this.series().filter((serie) => serie.lectivoId === lectivoId);
  });
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  readonly seleccionada = signal<ChequeraSerie | null>(null);
  readonly habilitacion = signal<HabilitacionDeudor | null>(null);
  readonly cargandoHabilitacion = signal(false);
  readonly guardando = signal(false);
  readonly mensaje = signal<Mensaje | null>(null);

  readonly manual = signal(false);
  readonly fechaTope = signal('');
  readonly observaciones = signal('');

  constructor() {
    this.servicio.lectivos().subscribe({
      next: (lectivos) => this.lectivos.set(lectivos),
      error: () => {
        // El filtro es opcional: si falla, se listan todas las chequeras.
      },
    });
  }

  readonly deudaActual = computed(() => this.habilitacion()?.deudaActual ?? 0);
  readonly estado = computed(() => {
    const habilitacion = this.habilitacion();
    if (!habilitacion?.existe) {
      return 'Sin habilitación registrada';
    }
    return habilitacion.manual ? 'Habilitado' : 'Deshabilitado';
  });

  elegirPersona(persona: PersonaBusqueda): void {
    this.persona.set(persona);
    this.series.set([]);
    this.lectivoId.set(null);
    this.seleccionada.set(null);
    this.habilitacion.set(null);
    this.mensaje.set(null);
    this.error.set(null);
    this.cargando.set(true);

    this.servicio.seriesPorPersona(persona.personaId, persona.documentoId).subscribe({
      next: (series) => {
        this.series.set(series);
        this.cargando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensajeError(error, 'cargar las chequeras de la persona'));
        this.cargando.set(false);
      },
    });
  }

  seleccionar(serie: ChequeraSerie): void {
    this.seleccionada.set(serie);
    this.habilitacion.set(null);
    this.mensaje.set(null);
    this.error.set(null);
    this.cargandoHabilitacion.set(true);

    this.servicio.habilitacionDeudor(serie).subscribe({
      next: (habilitacion) => {
        this.aplicarEstado(habilitacion, true);
        this.cargandoHabilitacion.set(false);
      },
      error: (error) => {
        this.error.set(this.mensajeError(error, 'cargar la habilitación'));
        this.cargandoHabilitacion.set(false);
      },
    });
  }

  cambiarManual(evento: Event): void {
    this.manual.set((evento.target as HTMLInputElement).checked);
  }

  cambiarFecha(evento: Event): void {
    this.fechaTope.set((evento.target as HTMLInputElement).value);
  }

  cambiarObservaciones(evento: Event): void {
    this.observaciones.set((evento.target as HTMLTextAreaElement).value);
  }

  cambiarLectivo(evento: Event): void {
    const valor = (evento.target as HTMLSelectElement).value;
    const lectivoId = valor ? Number(valor) : null;
    this.lectivoId.set(lectivoId);
    const seleccionada = this.seleccionada();
    if (seleccionada && lectivoId !== null && seleccionada.lectivoId !== lectivoId) {
      this.seleccionada.set(null);
      this.habilitacion.set(null);
    }
  }

  guardar(): void {
    const serie = this.seleccionada();
    if (!serie || this.guardando()) {
      return;
    }
    if (!this.observaciones().trim()) {
      this.mensaje.set({ tipo: 'error', texto: 'Faltan OBSERVACIONES.' });
      return;
    }
    if (!this.fechaTope()) {
      this.mensaje.set({ tipo: 'error', texto: 'Fecha NO Válida.' });
      return;
    }
    const confirmado = globalThis.confirm(
      `¿Guardar la habilitación de la chequera ${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}?`,
    );
    if (!confirmado) {
      return;
    }

    const solicitud: SolicitudHabilitacionDeudor = {
      manual: this.manual(),
      fechaTope: this.fechaTope(),
      observaciones: this.observaciones().trim(),
    };

    this.guardando.set(true);
    this.mensaje.set(null);
    this.servicio.guardarHabilitacionDeudor(serie, solicitud).subscribe({
      next: (habilitacion) => {
        this.aplicarEstado(habilitacion, false);
        this.guardando.set(false);
        this.mensaje.set({ tipo: 'ok', texto: 'Habilitación guardada.' });
      },
      error: (error) => {
        this.guardando.set(false);
        this.mensaje.set({
          tipo: 'error',
          texto: this.mensajeError(error, 'guardar la habilitación'),
        });
      },
    });
  }

  facultadDe(serie: ChequeraSerie): string {
    return serie.facultad?.nombre ?? String(serie.facultadId);
  }

  tipoDe(serie: ChequeraSerie): string {
    return serie.tipoChequera?.nombre ?? String(serie.tipoChequeraId);
  }

  lectivoDe(serie: ChequeraSerie): string {
    return serie.lectivo?.nombre ?? String(serie.lectivoId);
  }

  sedeDe(serie: ChequeraSerie): string {
    return serie.geografica?.nombre ?? String(serie.geograficaId);
  }

  private aplicarEstado(habilitacion: HabilitacionDeudor, inicial: boolean): void {
    this.habilitacion.set(habilitacion);
    // Paridad con fillFacultad: al cargar, sin deuda el legacy arranca marcado.
    // Después de guardar se respeta el valor devuelto para no re-marcar una baja.
    this.manual.set(
      inicial
        ? habilitacion.manual || Number(habilitacion.deudaActual ?? 0) === 0
        : habilitacion.manual,
    );
    this.fechaTope.set(habilitacion.fechaTope ?? this.hoy());
    this.observaciones.set(habilitacion.observaciones ?? '');
  }

  private hoy(): string {
    const fecha = new Date();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }

  private mensajeError(error: unknown, accion: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'No tiene permisos para habilitar deudores.';
      }
      if (error.status === 404) {
        return 'No se encontró la chequera.';
      }
      if (error.status === 502) {
        return 'La facultad no respondió. Intentá nuevamente.';
      }
      const body = error.error;
      if (typeof body === 'string' && body.trim()) {
        return body;
      }
      if (body && typeof body.message === 'string' && body.message.trim()) {
        return body.message;
      }
      if (body && typeof body.detail === 'string' && body.detail.trim()) {
        return body.detail;
      }
    }
    return `No se pudo ${accion}.`;
  }
}
