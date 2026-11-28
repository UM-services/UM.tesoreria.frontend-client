import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';
import { EntregaService } from '../data-access/entrega.service';
import {
  SIN_CUOTAS_ADEUDADAS,
  mensajeImpresionBorrador,
  sinCuotasAdeudadas,
} from '../data-access/impresion-borrador';
import { EmisionService } from '../data-access/emision.service';
import {
  BorradorListadoItem,
  FacultadSedeBorradorResumen,
  LectivoOpcion,
} from '../models/emision.models';

const TAMANO_PAGINA = 20;

/**
 * Borradores abiertos de cualquier usuario, filtrados por lectivo, unidad académica y sede.
 *
 * <p>El listado es liviano (sin cuotas) y paginado: la generación masiva puede dejar cientos o
 * miles de borradores. El creador se muestra para trazabilidad; cualquier usuario con permiso puede
 * retomarlos.</p>
 */
@Component({
  selector: 'app-borradores-pendientes',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Chequeras / Emisión</p>
        <h1 class="um-page-title">Borradores abiertos</h1>
        <p class="um-page-desc">
          Todos los borradores abiertos de la unidad académica y sede. Se descartan solos a los 30
          días.
        </p>
      </header>

      <div class="um-card mt-6">
        <div class="grid gap-4 md:grid-cols-2">
          <div>
            <label class="um-label" for="borradoresLectivo">Lectivo</label>
            <select
              id="borradoresLectivo"
              class="um-input mt-1"
              [value]="lectivoId() ?? ''"
              (change)="cambiarLectivo($any($event.target).value)"
            >
              @for (lectivo of lectivos(); track lectivo.lectivoId) {
                <option [value]="lectivo.lectivoId">{{ lectivo.nombre }}</option>
              }
            </select>
          </div>
          <div>
            <label class="um-label" for="borradoresDestino">Unidad académica y sede</label>
            <select
              id="borradoresDestino"
              class="um-input mt-1"
              [value]="destinoClave() ?? ''"
              [disabled]="destinos().length === 0"
              (change)="cambiarDestino($any($event.target).value)"
            >
              <option value="">Elegí una unidad y sede</option>
              @for (destino of destinos(); track clave(destino)) {
                <option [value]="clave(destino)">
                  {{ destino.facultad ?? 'Facultad ' + destino.facultadId }} —
                  {{ destino.geografica ?? 'Sin sede' }} ({{ destino.cantidad }})
                </option>
              }
            </select>
          </div>
        </div>
      </div>

      @if (error(); as error) {
        <div class="um-alert um-alert-error mt-4">{{ error }}</div>
      }
      @if (aviso(); as aviso) {
        <div class="um-alert um-alert-success mt-4">{{ aviso }}</div>
      }

      @if (cargando()) {
        <div class="um-card mt-6">
          <p class="text-sm text-um-muted">Cargando…</p>
        </div>
      } @else if (!destinoClave()) {
        <div class="um-card mt-6">
          <p class="text-sm text-um-muted">
            Elegí un lectivo y una unidad académica con sede para ver sus borradores abiertos.
          </p>
        </div>
      } @else if (items().length === 0) {
        <div class="um-card mt-6">
          <p class="text-sm text-um-muted">No hay borradores abiertos para la selección.</p>
        </div>
      } @else {
        <div class="um-card mt-6">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h2 class="text-lg font-semibold text-um-ink">
              {{ destinoSeleccionado()?.facultad ?? 'Unidad académica' }}
            </h2>
            <p class="text-sm text-um-muted">
              {{ destinoSeleccionado()?.geografica ?? 'Sin sede' }} · {{ total() }}
              {{ total() === 1 ? 'borrador' : 'borradores' }}
            </p>
          </div>

          <div class="mt-4 overflow-x-auto">
            <table class="um-table" aria-label="Borradores abiertos">
              <thead>
                <tr>
                  <th scope="col">Persona</th>
                  <th scope="col">Tipo de chequera</th>
                  <th scope="col">Lectivo</th>
                  <th scope="col">Chequera</th>
                  <th scope="col">Alternativa</th>
                  <th scope="col" class="text-right">Total</th>
                  <th scope="col">Creado por</th>
                  <th scope="col">Actualizado</th>
                  <th scope="col"></th>
                </tr>
              </thead>
              <tbody>
                @for (borrador of items(); track borrador.borradorId) {
                  <tr>
                    <td>
                      <span class="block text-um-ink">{{ alumno(borrador) }}</span>
                      <span class="block font-mono text-xs text-um-muted">
                        {{ documento(borrador) }}
                      </span>
                    </td>
                    <td>{{ borrador.tipoChequeraNombre ?? '—' }}</td>
                    <td>{{ borrador.lectivoNombre ?? '—' }}</td>
                    <td class="font-mono">
                      {{ borrador.facultadId }}/{{ borrador.tipoChequeraId }}/{{
                        borrador.chequeraSerieId ?? 'nueva'
                      }}
                    </td>
                    <td>{{ borrador.alternativaId ?? '—' }}</td>
                    <td class="text-right">{{ formato(borrador.totalBorrador) }}</td>
                    <td>{{ borrador.usuarioNombre ?? borrador.usuarioId ?? '—' }}</td>
                    <td>{{ fecha(borrador.updatedAt) }}</td>
                    <td class="flex flex-wrap gap-2">
                      <a class="um-link-btn" [routerLink]="['/emision/individual', borrador.borradorId]">
                        Abrir
                      </a>
                      <button
                        type="button"
                        class="um-link-btn"
                        [disabled]="imprimiendo() === borrador.borradorId"
                        (click)="imprimir(borrador)"
                      >
                        Imprimir borrador
                      </button>
                      <button type="button" class="um-link-btn" (click)="descartar(borrador)">
                        Descartar
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (totalPaginas() > 1) {
            <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p class="text-sm text-um-muted">
                Página {{ page() + 1 }} de {{ totalPaginas() }}
              </p>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="um-btn-secondary"
                  [disabled]="page() === 0"
                  (click)="irAPagina(page() - 1)"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  class="um-btn-secondary"
                  [disabled]="page() + 1 >= totalPaginas()"
                  (click)="irAPagina(page() + 1)"
                >
                  Siguiente
                </button>
              </div>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class BorradoresPendientesComponent implements OnInit {
  private readonly emision = inject(EmisionService);
  private readonly entrega = inject(EntregaService);

  readonly lectivos = signal<LectivoOpcion[]>([]);
  readonly resumen = signal<FacultadSedeBorradorResumen[]>([]);
  readonly lectivoId = signal<number | null>(null);
  readonly destinoClave = signal<string | null>(null);

  readonly items = signal<BorradorListadoItem[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);
  readonly imprimiendo = signal<number | null>(null);

  readonly destinos = computed<FacultadSedeBorradorResumen[]>(() =>
    [...this.resumen()].sort(
      (a, b) =>
        (a.facultad ?? '').localeCompare(b.facultad ?? '') ||
        (a.geografica ?? '').localeCompare(b.geografica ?? ''),
    ),
  );
  readonly destinoSeleccionado = computed<FacultadSedeBorradorResumen | null>(() => {
    const clave = this.destinoClave();
    return this.destinos().find((destino) => this.clave(destino) === clave) ?? null;
  });
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / TAMANO_PAGINA)));

  ngOnInit(): void {
    this.cargarLectivos();
  }

  cambiarLectivo(valor: string): void {
    const lectivoId = Number(valor);
    if (!Number.isFinite(lectivoId) || lectivoId <= 0) {
      return;
    }
    this.lectivoId.set(lectivoId);
    this.destinoClave.set(null);
    this.items.set([]);
    this.total.set(0);
    this.page.set(0);
    this.aviso.set(null);
    this.cargarResumen();
  }

  cambiarDestino(clave: string): void {
    if (!clave) {
      this.destinoClave.set(null);
      this.items.set([]);
      this.total.set(0);
      return;
    }
    this.destinoClave.set(clave);
    this.aviso.set(null);
    this.cargarPagina(0);
  }

  irAPagina(page: number): void {
    if (page < 0 || page >= this.totalPaginas()) {
      return;
    }
    this.cargarPagina(page);
  }

  imprimir(borrador: BorradorListadoItem): void {
    this.imprimiendo.set(borrador.borradorId);
    this.entrega.descargarBorrador(borrador.borradorId).subscribe({
      next: (respuesta) => {
        this.imprimiendo.set(null);
        if (sinCuotasAdeudadas(respuesta)) {
          this.aviso.set(SIN_CUOTAS_ADEUDADAS);
          return;
        }
        descargarBlob(
          respuesta.body!,
          `borrador-chequera-${borrador.borradorId}.pdf`,
          respuesta.headers.get('Content-Disposition'),
        );
      },
      error: (error) => {
        this.error.set(mensajeImpresionBorrador(error, mensaje(error)));
        this.imprimiendo.set(null);
      },
    });
  }

  descartar(borrador: BorradorListadoItem): void {
    if (!globalThis.confirm(`¿Descartar el borrador ${borrador.borradorId}?`)) {
      return;
    }
    this.emision.descartar(borrador.borradorId).subscribe({
      next: () => {
        this.aviso.set(`Borrador ${borrador.borradorId} descartado.`);
        this.cargarPagina(this.page());
        this.cargarResumen();
      },
      error: (error) => this.error.set(mensaje(error)),
    });
  }

  alumno(borrador: BorradorListadoItem): string {
    const apellido = borrador.personaApellido?.trim() ?? '';
    const nombre = borrador.personaNombre?.trim() ?? '';
    if (!apellido && !nombre) {
      return `Persona ${borrador.personaId}`;
    }
    return `${apellido}, ${nombre}`.replace(/^,\s*/, '');
  }

  documento(borrador: BorradorListadoItem): string {
    return `${borrador.personaId}.${borrador.documentoId}`;
  }

  fecha(valor: string | null): string {
    return valor ? valor.slice(0, 16).replace('T', ' ') : '—';
  }

  formato(valor: number | null | undefined): string {
    return new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
      Number(valor ?? 0),
    );
  }

  clave(destino: FacultadSedeBorradorResumen): string {
    return `${destino.facultadId}-${destino.geograficaId}`;
  }

  private cargarLectivos(): void {
    this.cargando.set(true);
    this.emision.lectivos().subscribe({
      next: (lectivos) => {
        this.lectivos.set(lectivos);
        if (lectivos.length === 0) {
          this.cargando.set(false);
          return;
        }
        this.lectivoId.set(lectivos[0].lectivoId);
        this.cargarResumen();
      },
      error: (error) => {
        this.cargando.set(false);
        this.error.set(mensaje(error));
      },
    });
  }

  private cargarResumen(): void {
    const lectivoId = this.lectivoId();
    if (!lectivoId) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.emision.resumenBorradores(lectivoId).subscribe({
      next: (resumen) => {
        this.resumen.set(resumen);
        this.cargando.set(false);
        const primero = this.destinos()[0];
        if (primero) {
          this.destinoClave.set(this.clave(primero));
          this.cargarPagina(0);
        }
      },
      error: (error) => {
        this.cargando.set(false);
        this.error.set(mensaje(error));
      },
    });
  }

  private cargarPagina(page: number): void {
    const lectivoId = this.lectivoId();
    const destino = this.destinoSeleccionado();
    if (!lectivoId || !destino) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.emision
      .listarBorradores({
        lectivoId,
        facultadId: destino.facultadId,
        geograficaId: destino.geograficaId,
        page,
        size: TAMANO_PAGINA,
      })
      .subscribe({
        next: (respuesta) => {
          this.items.set(respuesta.items);
          this.total.set(respuesta.total);
          this.page.set(respuesta.page);
          this.cargando.set(false);
        },
        error: (error) => {
          this.cargando.set(false);
          this.error.set(mensaje(error));
        },
      });
  }
}

function mensaje(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const cuerpo = error.error;
    if (cuerpo && typeof cuerpo === 'object') {
      const objeto = cuerpo as { mensaje?: string; message?: string };
      if (objeto.mensaje) {
        return objeto.mensaje;
      }
      if (objeto.message) {
        return objeto.message;
      }
    }
    if (typeof cuerpo === 'string' && cuerpo.trim().length > 0) {
      return cuerpo;
    }
    return error.message;
  }
  return 'Ocurrió un error inesperado';
}
