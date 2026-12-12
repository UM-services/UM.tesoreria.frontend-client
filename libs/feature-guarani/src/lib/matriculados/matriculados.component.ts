import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import {
  ArancelAlumnoCalculo,
  ArancelLoteRequest,
  Lectivo,
  Matriculado,
  MatriculadosRequest,
  MatriculadosResponse,
  PropuestaResponsableAcademica,
  PropuestaTipo,
  ResponsableAcademica,
  UbicacionGuarani,
  GuaraniUbicacion,
} from './matriculados.models';
import { MatriculadosService } from './matriculados.service';
import { AuthService, PermisosService } from '@tesoreria/shared-api';

@Component({
  selector: 'app-matriculados',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="text-um-ink">
      <div class="um-page-header">
        <div>
          <p class="um-eyebrow">Guaraní / Matrícula</p>
          <h1 class="um-page-title">Alumnos matriculados</h1>
          <p class="um-page-desc">
            Elegí facultad, sede y ciclo lectivo. Por cada alumno se muestra el estado, la carrera y las
            materias que cursa con su período.
          </p>
        </div>
      </div>

      @if (errorMessage) {
        <div class="um-alert um-alert-error mt-7" role="alert">{{ errorMessage }}</div>
      }

      <section class="um-section" aria-labelledby="filtros-matriculados">
        <h2 id="filtros-matriculados" class="mb-5 text-lg font-bold">Filtros</h2>

        <div class="grid grid-cols-1 items-end gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label for="facultadSelect" class="um-label">Facultad</label>
            <select
              id="facultadSelect"
              class="um-input"
              [(ngModel)]="responsableAcademicaId"
              (ngModelChange)="onFacultadChange()"
              [disabled]="isLoadingCatalogos"
            >
              <option [ngValue]="null" disabled>-- Seleccione --</option>
              @for (facultad of facultades; track facultad.responsableAcademica) {
                <option [ngValue]="facultad.responsableAcademica">{{ facultad.nombre }}</option>
              }
            </select>
          </div>

          <div>
            <label for="sedeSelect" class="um-label">Sede</label>
            <select
              id="sedeSelect"
              class="um-input"
              [(ngModel)]="ubicacionId"
              (ngModelChange)="onSedeChange()"
              [disabled]="isLoadingCatalogos"
            >
              <option [ngValue]="null" disabled>-- Seleccione --</option>
              @for (sede of sedes; track sede.ubicacion) {
                <option [ngValue]="sede.ubicacion">{{ sede.nombre }}</option>
              }
            </select>
          </div>

          <div>
            <label for="cicloSelect" class="um-label">Ciclo lectivo</label>
            <select
              id="cicloSelect"
              class="um-input"
              [(ngModel)]="anioAcademico"
              (ngModelChange)="onCicloChange()"
              [disabled]="isLoadingCatalogos"
            >
              <option [ngValue]="null" disabled>-- Seleccione --</option>
              @for (lectivo of lectivos; track lectivo.anioAcademico) {
                <option [ngValue]="lectivo.anioAcademico">{{ lectivo.nombre }}</option>
              }
            </select>
          </div>

          <div>
            <label for="tipoSelect" class="um-label">Tipo de propuesta</label>
            <select
              id="tipoSelect"
              class="um-input"
              [(ngModel)]="propuestaTipo"
              (ngModelChange)="onTipoChange()"
              [disabled]="isLoadingCatalogos"
            >
              <option [ngValue]="null">Todas</option>
              @for (tipo of tipos; track tipo.propuestaTipo) {
                <option [ngValue]="tipo.propuestaTipo">{{ tipo.descripcion }}</option>
              }
            </select>
          </div>

          <div>
            <label for="carreraSelect" class="um-label">Carrera</label>
            <select
              id="carreraSelect"
              class="um-input"
              [(ngModel)]="propuesta"
              (ngModelChange)="onCarreraChange()"
              [disabled]="!responsableAcademicaId || carrerasFiltradas.length === 0"
            >
              <option [ngValue]="null">Todas</option>
              @for (carrera of carrerasFiltradas; track carrera.propuesta) {
                <option [ngValue]="carrera.propuesta">{{ carrera.propuestaRel?.nombre }}</option>
              }
            </select>
          </div>
        </div>

        <div class="mt-5 flex flex-wrap items-center gap-4">
          <label class="flex items-center gap-2 text-sm text-um-text">
            <input type="checkbox" [(ngModel)]="incluirPasivos" (ngModelChange)="onIncluirPasivosChange()" />
            Incluir alumnos pasivos
          </label>
          <button type="button" class="um-btn-primary" (click)="buscar()" [disabled]="!puedeBuscar()">
            {{ isLoading ? 'Buscando...' : 'Buscar' }}
          </button>
          @if (!propuestaTipo && !propuesta) {
            <span class="text-sm text-um-muted">
              Elegí un tipo de propuesta o una carrera para evitar mezclar alumnos.
            </span>
          }
        </div>
      </section>

      @if (isLoading) {
        <p class="flex items-center gap-2 text-sm text-um-muted" role="status">
          <svg class="h-4 w-4 animate-spin text-um-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Buscando alumnos...
        </p>
      }

      @if (resultado && !isLoading) {
        <section class="um-section" aria-labelledby="resultado-matriculados">
          <div class="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="resultado-matriculados" class="text-lg font-bold">
              Resultado
              <span class="font-normal text-um-muted">
                {{ resultado.responsableAcademicaNombre }} / {{ resultado.ubicacionNombre }} /
                {{ resultado.anioAcademico }}
              </span>
            </h2>
            <div class="flex gap-3 text-sm">
              <span><strong>{{ resultado.total }}</strong> alumnos</span>
              <span><strong>{{ resultado.conMaterias }}</strong> con materias</span>
              <span><strong>{{ resultado.sinMaterias }}</strong> sin materias</span>
            </div>
          </div>

          @if (resultado.alumnos.length === 0) {
            <p class="um-alert">No hay alumnos matriculados para los filtros elegidos.</p>
          } @else {
            <div class="overflow-x-auto">
              <table class="um-table">
                <thead>
                  <tr>
                    <th scope="col">Documento</th>
                    <th scope="col">Apellido y nombre</th>
                    <th scope="col">Carrera</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Plan</th>
                    <th scope="col">Sede</th>
                    <th scope="col">Fecha de inscripción (alumno)</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Arancel Sugerido</th>
                    <th scope="col" class="text-right">Materias</th>
                  </tr>
                </thead>
                <tbody>
                  @for (alumno of resultado.alumnos; track alumno.alumno) {
                    <tr class="cursor-pointer" (click)="toggle(alumno)" [attr.aria-expanded]="isExpanded(alumno)">
                      <td class="whitespace-nowrap">{{ alumno.documento || '—' }}</td>
                      <td class="font-medium text-um-ink">{{ alumno.apellido }}, {{ alumno.nombres }}</td>
                      <td>{{ alumno.propuestaNombre }}</td>
                      <td>{{ alumno.propuestaTipoNombre || '—' }}</td>
                      <td class="whitespace-nowrap">{{ alumno.planNombre }} {{ alumno.planVersionNombre }}</td>
                      <td>{{ alumno.sede || '—' }}</td>
                      <td>{{ alumno.fechaInscripcion ? (alumno.fechaInscripcion | date:'dd/MM/yyyy') : '—' }}</td>
                      <td>
                        <span class="um-badge" [ngClass]="estadoClase(alumno.estado)">
                          {{ estadoLabel(alumno.estado) }}
                        </span>
                      </td>
                      <td class="whitespace-nowrap">{{ arancelSugerido(alumno) }}</td>
                      <td class="whitespace-nowrap text-right">
                        {{ alumno.cantidadMaterias }}
                        <span class="ml-1 text-um-muted">{{ isExpanded(alumno) ? '▴' : '▾' }}</span>
                      </td>
                    </tr>
                    @if (isExpanded(alumno)) {
                      <tr>
                        <td colspan="10" class="bg-um-surface">
                          @if (alumno.materias.length === 0) {
                            <p class="text-sm text-um-muted">Sin materias inscriptas.</p>
                          } @else {
                            <table class="um-table">
                              <thead>
                                <tr>
                                  <th scope="col">Materia</th>
                                  <th scope="col">Comisión</th>
                                  <th scope="col">Período</th>
                                  <th scope="col">Fecha de inscripción (materia)</th>
                                  <th scope="col">Año de la carrera</th>
                                  <th scope="col">Estado</th>
                                </tr>
                              </thead>
                              <tbody>
                                @for (materia of alumno.materias; track materia.codigo + '-' + materia.periodoLectivo) {
                                  <tr>
                                    <td class="font-medium">{{ materia.materia }}</td>
                                    <td>{{ materia.comision || '—' }}</td>
                                    <td>{{ periodoLabel(materia) }}</td>
                                    <td>{{ materia.fechaInscripcion ? (materia.fechaInscripcion | date:'dd/MM/yyyy') : '—' }}</td>
                                    <td>{{ materia.anioPlan ?? '—' }}</td>
                                    <td>{{ materia.estado || '—' }}</td>
                                  </tr>
                                }
                              </tbody>
                            </table>
                          }
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    </div>
  `,
})
export class MatriculadosComponent implements OnInit {
  private readonly service = inject(MatriculadosService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly auth = inject(AuthService);
  private readonly permisos = inject(PermisosService);

  facultades: ResponsableAcademica[] = [];
  sedes: UbicacionGuarani[] = [];
  tipos: PropuestaTipo[] = [];
  lectivos: Lectivo[] = [];
  carreras: PropuestaResponsableAcademica[] = [];
  carrerasFiltradas: PropuestaResponsableAcademica[] = [];

  responsableAcademicaId: number | null = null;
  ubicacionId: number | null = null;
  anioAcademico: number | null = null;
  propuestaTipo: number | null = null;
  propuesta: number | null = null;
  incluirPasivos = false;

  resultado: MatriculadosResponse | null = null;
  arancelPorAlumno = new Map<number, ArancelAlumnoCalculo>();
  isLoading = false;
  isLoadingCatalogos = false;
  errorMessage = '';

  private readonly expanded = new Set<number>();

  ngOnInit(): void {
    this.cargarCatalogos();
  }

  cargarCatalogos(): void {
    this.isLoadingCatalogos = true;
    forkJoin({
      facultades: this.service.getFacultades(),
      sedes: this.service.getSedes(),
      tipos: this.service.getPropuestaTipos(),
      lectivos: this.service.getLectivos(),
      asociaciones: this.service.getGuaraniUbicaciones(),
    }).subscribe({
      next: ({ facultades, sedes, tipos, lectivos, asociaciones }) => {
        const facultadesTipo = (facultades ?? []).filter(
          (facultad) => facultad.responsableAcademicaTipo === 1,
        );
        this.aplicarAlcance(facultadesTipo, sedes ?? [], asociaciones ?? []);
        this.tipos = tipos ?? [];
        this.lectivos = lectivos ?? [];
        this.anioAcademico = this.lectivos[0]?.anioAcademico ?? null;
        this.isLoadingCatalogos = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoadingCatalogos = false;
        this.errorMessage = 'No se pudieron cargar los catálogos.';
        this.cdr.detectChanges();
      },
    });
  }

  /**
   * Sin `guarani.alcance.global`, el usuario sólo puede operar con su facultad
   * y su sede. La sede de Guaraní se resuelve por la asociación de core
   * (`guaraniUbicacion`), porque su id no coincide con `geograficaId`.
   */
  private aplicarAlcance(
    facultades: ResponsableAcademica[],
    sedes: UbicacionGuarani[],
    asociaciones: GuaraniUbicacion[],
  ): void {
    if (this.permisos.hasPermiso('guarani.alcance.global')) {
      this.facultades = facultades;
      this.sedes = sedes;
      return;
    }

    const user = this.auth.currentUserSignal();
    const responsableAcademica = user?.guaraniResponsableAcademica ?? null;
    this.facultades = responsableAcademica == null
      ? []
      : facultades.filter((facultad) => facultad.responsableAcademica === responsableAcademica);

    const geograficaId = user?.geograficaId ?? null;
    const ubicacionesPermitidas = new Set(
      asociaciones
        .filter((asociacion) => asociacion.geograficaId === geograficaId)
        .map((asociacion) => asociacion.ubicacion),
    );
    this.sedes = sedes.filter((sede) => ubicacionesPermitidas.has(sede.ubicacion));

    if (this.facultades.length === 1) {
      this.responsableAcademicaId = this.facultades[0].responsableAcademica;
      this.cargarCarreras();
    }
    if (this.sedes.length === 1) {
      this.ubicacionId = this.sedes[0].ubicacion;
    }
    if (this.facultades.length === 0 || this.sedes.length === 0) {
      this.errorMessage = 'Tu usuario no tiene facultad o sede asignada para consultar matrículas.';
    }
  }

  onFacultadChange(): void {
    this.propuesta = null;
    this.limpiarResultado();
    this.cargarCarreras();
  }

  onSedeChange(): void {
    this.limpiarResultado();
  }

  onCicloChange(): void {
    this.limpiarResultado();
  }

  onTipoChange(): void {
    this.limpiarResultado();
    this.filtrarCarreras();
  }

  onCarreraChange(): void {
    this.limpiarResultado();
  }

  onIncluirPasivosChange(): void {
    this.limpiarResultado();
  }

  limpiarResultado(): void {
    this.resultado = null;
    this.arancelPorAlumno.clear();
    this.expanded.clear();
    this.errorMessage = '';
    this.cdr.detectChanges();
  }

  cargarCarreras(): void {
    if (!this.responsableAcademicaId) {
      this.carreras = [];
      this.carrerasFiltradas = [];
      this.cdr.detectChanges();
      return;
    }
    this.service.getCarreras(this.responsableAcademicaId).subscribe({
      next: (carreras) => {
        this.carreras = carreras ?? [];
        this.filtrarCarreras();
        this.cdr.detectChanges();
      },
      error: () => {
        this.carreras = [];
        this.carrerasFiltradas = [];
        this.errorMessage = 'No se pudieron cargar las carreras de la facultad.';
        this.cdr.detectChanges();
      },
    });
  }

  filtrarCarreras(): void {
    this.carrerasFiltradas = this.carreras.filter(
      (carrera) => !this.propuestaTipo || carrera.propuestaRel?.propuestaTipo === this.propuestaTipo,
    );
    if (this.propuesta && !this.carrerasFiltradas.some((carrera) => carrera.propuesta === this.propuesta)) {
      this.propuesta = null;
    }
  }

  puedeBuscar(): boolean {
    return Boolean(
      this.responsableAcademicaId &&
        this.ubicacionId &&
        this.anioAcademico &&
        (this.propuestaTipo || this.propuesta) &&
        !this.isLoading,
    );
  }

  buscar(): void {
    if (!this.puedeBuscar()) {
      this.errorMessage = 'Elegí facultad, sede, ciclo lectivo y al menos un tipo o carrera.';
      return;
    }
    this.errorMessage = '';
    this.isLoading = true;
    this.resultado = null;
    this.arancelPorAlumno.clear();
    this.expanded.clear();
    const request: MatriculadosRequest = {
      responsableAcademicaId: this.responsableAcademicaId,
      ubicacionId: this.ubicacionId,
      anioAcademico: this.anioAcademico,
      propuestaTipo: this.propuestaTipo,
      propuesta: this.propuesta,
      incluirPasivos: this.incluirPasivos,
    };
    this.service.search(request).subscribe({
      next: (resultado) => {
        this.resultado = resultado;
        this.isLoading = false;
        this.cdr.detectChanges();
        this.cargarArancelSugerido(resultado);
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'No se pudieron obtener los alumnos matriculados.';
        this.cdr.detectChanges();
      },
    });
  }

  private cargarArancelSugerido(resultado: MatriculadosResponse): void {
    const alumnos = (resultado?.alumnos ?? []).filter((alumno) => alumno.documento);
    if (alumnos.length === 0 || !this.anioAcademico || !this.responsableAcademicaId) {
      return;
    }
    const request: ArancelLoteRequest = {
      anioAcademico: this.anioAcademico,
      responsableAcademicaId: this.responsableAcademicaId,
      ubicacionId: this.ubicacionId,
      alumnos: alumnos.map((alumno) => ({
        alumno: alumno.alumno,
        persona: alumno.persona,
        documento: alumno.documento,
        planVersion: alumno.planVersion,
      })),
    };
    this.service.calcularArancelLote(request).subscribe({
      next: (calculos) => {
        if (this.resultado !== resultado) {
          return;
        }
        this.arancelPorAlumno = new Map(
          (calculos ?? []).map((calculo) => [calculo.alumno, calculo]),
        );
        this.cdr.detectChanges();
      },
      error: () => {
        this.arancelPorAlumno = new Map();
        this.cdr.detectChanges();
      },
    });
  }

  arancelSugerido(alumno: Matriculado): string {
    const calculo = this.arancelPorAlumno.get(alumno.alumno);
    if (!calculo) {
      return '—';
    }
    const semestre1 = this.tipoArancelLabel(calculo.semestre1?.tipo);
    const semestre2 = this.tipoArancelLabel(calculo.semestre2?.tipo);
    if (semestre1 === 'S/D' && semestre2 === 'S/D') {
      return '—';
    }
    if (semestre1 === semestre2) {
      return semestre1;
    }
    return `S1 ${semestre1} / S2 ${semestre2}`;
  }

  private tipoArancelLabel(tipo?: string): string {
    switch (tipo) {
      case 'COMPLETO':
        return 'Completo';
      case 'PARCIAL':
        return 'Parcial';
      case 'SIN_DATOS':
        return 'S/D';
      default:
        return 'S/D';
    }
  }

  toggle(alumno: Matriculado): void {
    if (this.expanded.has(alumno.alumno)) {
      this.expanded.delete(alumno.alumno);
    } else {
      this.expanded.add(alumno.alumno);
    }
    this.cdr.detectChanges();
  }

  isExpanded(alumno: Matriculado): boolean {
    return this.expanded.has(alumno.alumno);
  }

  estadoLabel(estado?: string): string {
    switch (estado) {
      case 'MATRICULADO':
        return 'Matriculado';
      case 'MATRICULADO_SIN_MATERIAS':
        return 'Matriculado sin materias';
      case 'ASPIRANTE':
        return 'Aspirante';
      case 'PASIVO':
        return 'Pasivo';
      case 'RECHAZADO':
        return 'Rechazado';
      default:
        return estado ?? '—';
    }
  }

  estadoClase(estado?: string): string {
    switch (estado) {
      case 'MATRICULADO':
        return 'bg-green-100 text-green-800';
      case 'MATRICULADO_SIN_MATERIAS':
        return 'bg-amber-100 text-amber-800';
      case 'ASPIRANTE':
        return 'bg-blue-100 text-blue-800';
      case 'PASIVO':
        return 'bg-gray-100 text-gray-700';
      case 'RECHAZADO':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  }

  periodoLabel(materia: { periodoNombre?: string; periodo?: string }): string {
    return materia.periodoNombre || materia.periodo || '—';
  }
}
