import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { mensajeDeError } from '@tesoreria/shared-api';
import { FechaPipe, PermisoDirective } from '@tesoreria/ui-layout';
import {
  ContratoFactura,
  Facultad,
  PersonaResumen,
  Sede,
} from '../models/contratados.models';
import { CatalogosService } from '../data-access/catalogos.service';
import { ContratoService } from '../data-access/contrato.service';
import { FacturaService } from '../data-access/factura.service';
import { PersonaService } from '../data-access/persona.service';
import { reportBase } from '../data-access/api.tokens';

const NUMERO = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

interface FilaPendiente {
  factura: ContratoFactura;
  persona: PersonaResumen | null;
  desde: string;
  hasta: string;
}

/**
 * Facturas pendientes por facultad y sede (legacy `frmContFacPend`). El listado con todos los
 * datos sale del reporte; la grilla resuelve contrato y persona para ubicar cada factura.
 */
@Component({
  selector: 'app-pendientes',
  standalone: true,
  imports: [PermisoDirective, FechaPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Contratados / Facturación</p>
        <h1 class="um-page-title">Facturas pendientes</h1>
        <p class="um-page-desc">
          Facturas de contratos pendientes de acreditación, por facultad y sede.
        </p>
      </header>

      <div class="um-card mt-6">
        <div class="grid gap-4 md:grid-cols-3">
          <div>
            <label class="um-label" for="pendientesFacultad">Unidad académica</label>
            <select
              id="pendientesFacultad"
              class="um-input mt-1"
              [value]="facultadId() ?? ''"
              (change)="facultadId.set(+$any($event.target).value)"
            >
              @for (facultad of facultades(); track facultad.facultadId) {
                <option [value]="facultad.facultadId">{{ facultad.nombre }}</option>
              }
            </select>
          </div>
          <div>
            <label class="um-label" for="pendientesSede">Sede</label>
            <select
              id="pendientesSede"
              class="um-input mt-1"
              [value]="geograficaId() ?? ''"
              (change)="geograficaId.set(+$any($event.target).value)"
            >
              @for (sede of sedes(); track sede.geograficaId) {
                <option [value]="sede.geograficaId">{{ sede.nombre }}</option>
              }
            </select>
          </div>
          <div class="flex items-end">
            <button type="button" class="um-btn-primary" (click)="buscar()">Buscar</button>
          </div>
        </div>
      </div>

      @if (error(); as error) {
        <div class="um-alert um-alert-error mt-4">{{ error }}</div>
      }

      @if (filas().length > 0) {
        <div class="um-card mt-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-semibold text-um-ink">
                Pendientes ({{ filas().length }})
              </h2>
              <p class="mt-1 text-sm text-um-muted">
                Total {{ formato(total()) }}
              </p>
            </div>
            <button
              *uiPermiso="'contratados.factura.consultar'"
              type="button"
              class="um-btn-secondary"
              (click)="imprimir()"
            >
              Imprimir listado
            </button>
          </div>
          <div class="mt-4 overflow-x-auto">
            <table class="um-table" aria-label="Facturas pendientes">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Apellido, Nombre</th>
                  <th>Desde</th>
                  <th>Hasta</th>
                  <th>Comprobante</th>
                  <th>Fecha</th>
                  <th class="text-right">Importe</th>
                </tr>
              </thead>
              <tbody>
                @for (fila of filas(); track fila.factura.contratofacturaId) {
                  <tr>
                    <td>{{ $index + 1 }}</td>
                    <td>
                      {{ fila.persona?.apellido }}, {{ fila.persona?.nombre }}
                    </td>
                    <td>{{ fila.desde | umFecha }}</td>
                    <td>{{ fila.hasta | umFecha }}</td>
                    <td>
                      {{ fila.factura.prefijo }}-{{ fila.factura.numerocomprobante }}
                    </td>
                    <td>{{ fila.factura.fecha | umFecha }}</td>
                    <td class="text-right">{{ formato(fila.factura.importe) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      } @else if (buscado()) {
        <div class="um-card mt-6">
          <p class="text-sm text-um-muted">No hay facturas pendientes para esa facultad y sede.</p>
        </div>
      }
    </section>
  `,
})
export class PendientesComponent {
  private readonly catalogos = inject(CatalogosService);
  private readonly facturaService = inject(FacturaService);
  private readonly contratoService = inject(ContratoService);
  private readonly personaService = inject(PersonaService);
  private readonly reportBase = reportBase();

  readonly facultades = signal<Facultad[]>([]);
  readonly sedes = signal<Sede[]>([]);
  readonly facultadId = signal<number | null>(null);
  readonly geograficaId = signal<number | null>(null);
  readonly filas = signal<FilaPendiente[]>([]);
  readonly buscado = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    this.catalogos.facultades().subscribe((facultades) => {
      this.facultades.set(facultades);
      if (facultades.length > 0) {
        this.facultadId.set(facultades[0].facultadId);
      }
    });
    this.catalogos.sedes().subscribe((sedes) => {
      this.sedes.set(sedes);
      if (sedes.length > 0) {
        this.geograficaId.set(sedes[0].geograficaId);
      }
    });
  }

  formato(valor: number | null | undefined): string {
    return NUMERO.format(valor ?? 0);
  }

  total(): number {
    return this.filas().reduce((suma, fila) => suma + (fila.factura.importe ?? 0), 0);
  }

  buscar(): void {
    const facultadId = this.facultadId();
    const geograficaId = this.geograficaId();
    if (facultadId === null || geograficaId === null) {
      return;
    }
    this.error.set(null);
    this.buscado.set(true);
    this.facturaService
      .pendientes(facultadId, geograficaId)
      .pipe(
        switchMap((facturas) => {
          const ids = [...new Set(facturas.map((factura) => factura.contratoId))];
          if (ids.length === 0) {
            return of({ facturas, contratos: [], personas: new Map<string, PersonaResumen>() });
          }
          return forkJoin(ids.map((id) => this.contratoService.porId(id))).pipe(
            switchMap((contratos) => {
              const claves = [
                ...new Set(contratos.map((contrato) => `${contrato.personaId}|${contrato.documentoId}`)),
              ];
              if (claves.length === 0) {
                return of({ facturas, contratos, personas: new Map<string, PersonaResumen>() });
              }
              return forkJoin(
                claves.map((clave) => {
                  const [personaId, documentoId] = clave.split('|');
                  return this.personaService
                    .porUnique(personaId, Number(documentoId))
                    .pipe(map((persona) => ({ clave, persona })));
                }),
              ).pipe(
                map((personas) => ({
                  facturas,
                  contratos,
                  personas: new Map(personas.map((item) => [item.clave, item.persona])),
                })),
              );
            }),
          );
        }),
      )
      .subscribe({
        next: ({ facturas, contratos, personas }) => {
          const porId = new Map(contratos.map((contrato) => [contrato.contratoId, contrato]));
          this.filas.set(
            facturas.map((factura) => {
              const contrato = porId.get(factura.contratoId);
              const persona = contrato
                ? (personas.get(`${contrato.personaId}|${contrato.documentoId}`) ?? null)
                : null;
              return {
                factura,
                persona,
                desde: contrato?.desde ?? '',
                hasta: contrato?.hasta ?? '',
              };
            }),
          );
        },
        error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
      });
  }

  imprimir(): void {
    const facultadId = this.facultadId();
    const geograficaId = this.geograficaId();
    if (facultadId === null || geograficaId === null) {
      return;
    }
    window.open(
      `${this.reportBase}/contratados/facturas/pendientes/${facultadId}/${geograficaId}`,
      '_blank',
    );
  }
}
