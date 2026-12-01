import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { forkJoin, of, switchMap } from 'rxjs';
import { mensajeDeError } from '@tesoreria/shared-api';
import {
  BuscadorPersonaComponent,
  PermisoDirective,
  PersonaBusqueda,
} from '@tesoreria/ui-layout';
import { ContratoExcluido, ContratoFactura } from '../models/contratados.models';
import { FacturaService } from '../data-access/factura.service';
import { reportBase } from '../data-access/api.tokens';

const NUMERO = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Cargar excluidos (legacy `frmExcluidos`): marca las facturas pendientes de una persona como
 * excluidas (la generación Santander no la paga) y permite quitarlas.
 */
@Component({
  selector: 'app-excluidos',
  standalone: true,
  imports: [BuscadorPersonaComponent, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Contratados / Facturación</p>
        <h1 class="um-page-title">Cargar excluidos</h1>
        <p class="um-page-desc">
          Personas con facturas pendientes que no deben acreditarse en el próximo envío.
        </p>
      </header>

      <div class="um-card mt-6">
        <div class="grid gap-4 md:grid-cols-2">
          <div>
            <ui-buscador-persona
              label="Persona"
              inputId="excluidosPersona"
              placeholder="Buscar por apellido o nombre…"
              [(texto)]="textoPersona"
              (seleccionada)="elegirPersona($event)"
            />
          </div>
          <div class="flex items-end gap-3">
            <button
              *uiPermiso="'contratados.excluidos.editar'"
              type="button"
              class="um-btn-primary"
              [disabled]="!persona() || trabajando()"
              (click)="agregar()"
            >
              Agregar a excluidos
            </button>
            <button
              *uiPermiso="'contratados.factura.consultar'"
              type="button"
              class="um-btn-secondary"
              (click)="imprimir()"
            >
              Imprimir
            </button>
          </div>
        </div>
      </div>

      @if (error(); as error) {
        <div class="um-alert um-alert-error mt-4">{{ error }}</div>
      }
      @if (aviso(); as aviso) {
        <div class="um-alert um-alert-success mt-4">{{ aviso }}</div>
      }

      <div class="um-card mt-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-semibold text-um-ink">Personas excluidas ({{ filas().length }})</h2>
            <p class="mt-1 text-sm text-um-muted">Total pendiente excluido {{ formato(total()) }}</p>
          </div>
          <button type="button" class="um-btn-secondary" (click)="cargar()">Actualizar</button>
        </div>

        @if (filas().length === 0) {
          <p class="mt-3 text-sm text-um-muted">No hay personas excluidas.</p>
        } @else {
          <div class="mt-4 overflow-x-auto">
            <table class="um-table" aria-label="Personas excluidas">
              <thead>
                <tr>
                  <th>Legajo</th>
                  <th>Apellido, Nombre</th>
                  <th class="text-right">Total pendiente</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (fila of filas(); track fila.personakey) {
                  <tr>
                    <td>{{ fila.personaId }} / {{ fila.documentoId }}</td>
                    <td>{{ fila.apellidonombre }}</td>
                    <td class="text-right">{{ formato(fila.total) }}</td>
                    <td>
                      <button
                        *uiPermiso="'contratados.excluidos.editar'"
                        type="button"
                        class="um-link-btn"
                        [disabled]="trabajando()"
                        (click)="quitar(fila)"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </section>
  `,
})
export class ExcluidosComponent {
  private readonly facturaService = inject(FacturaService);
  private readonly reportBase = reportBase();

  readonly persona = signal<PersonaBusqueda | null>(null);
  readonly textoPersona = signal('');
  readonly filas = signal<ContratoExcluido[]>([]);
  readonly trabajando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);
  readonly total = computed(() => this.filas().reduce((suma, fila) => suma + (fila.total ?? 0), 0));

  constructor() {
    this.cargar();
  }

  formato(valor: number | null | undefined): string {
    return NUMERO.format(valor ?? 0);
  }

  elegirPersona(persona: PersonaBusqueda): void {
    this.persona.set(persona);
    this.textoPersona.set(`${persona.apellido}, ${persona.nombre}`);
  }

  cargar(): void {
    this.error.set(null);
    this.facturaService.excluidos().subscribe({
      next: (filas) => this.filas.set(filas),
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  agregar(): void {
    const persona = this.persona();
    if (!persona) {
      return;
    }
    this.trabajando.set(true);
    this.error.set(null);
    this.facturaService
      .pendientesPersona(persona.personaId, persona.documentoId)
      .pipe(switchMap((facturas) => this.actualizarExclusion(facturas, 1)))
      .subscribe({
        next: () => {
          this.trabajando.set(false);
          this.aviso.set('Persona agregada a excluidos.');
          this.cargar();
        },
        error: (error: unknown) => {
          this.trabajando.set(false);
          this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
        },
      });
  }

  quitar(fila: ContratoExcluido): void {
    this.trabajando.set(true);
    this.error.set(null);
    this.facturaService
      .excluidasPersona(fila.personaId, fila.documentoId)
      .pipe(switchMap((facturas) => this.actualizarExclusion(facturas, 0)))
      .subscribe({
        next: () => {
          this.trabajando.set(false);
          this.aviso.set('Persona quitada de excluidos.');
          this.cargar();
        },
        error: (error: unknown) => {
          this.trabajando.set(false);
          this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
        },
      });
  }

  imprimir(): void {
    window.open(`${this.reportBase}/contratados/excluidos`, '_blank');
  }

  private actualizarExclusion(facturas: ContratoFactura[], excluido: number) {
    if (facturas.length === 0) {
      return of([] as ContratoFactura[]);
    }
    return forkJoin(
      facturas.map((factura) => this.facturaService.actualizar({ ...factura, excluido })),
    );
  }
}
