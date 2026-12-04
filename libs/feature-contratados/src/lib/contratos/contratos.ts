import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { mensajeDeError } from '@tesoreria/shared-api';
import {
  BuscadorPersonaComponent,
  FechaPipe,
  InputFechaComponent,
  PermisoDirective,
  PersonaBusqueda,
} from '@tesoreria/ui-layout';
import { CargoTipo, Contrato, ContratoEditable, CursoAsignado } from '../models/contratados.models';
import { CatalogosService } from '../data-access/catalogos.service';
import { ContratoService } from '../data-access/contrato.service';
import { CursoService } from '../data-access/curso.service';
import { reportBase } from '../data-access/api.tokens';

const NUMERO = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Cantidad de meses inclusivos entre dos fechas ISO; 0 si el rango es inválido. */
export function mesesInclusivos(desde: string, hasta: string): number {
  if (!desde || !hasta) {
    return 0;
  }
  const inicio = new Date(`${desde}T00:00:00`);
  const fin = new Date(`${hasta}T00:00:00`);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime()) || inicio > fin) {
    return 0;
  }
  return (fin.getFullYear() - inicio.getFullYear()) * 12 + (fin.getMonth() - inicio.getMonth()) + 1;
}

function hoy(): string {
  return new Date().toLocaleDateString('en-CA');
}

/**
 * Contratos de una persona (legacy `frmContrato`): lista de contratos, alta/edición/baja y
 * cursos asignados. Los valores en letras y los períodos los calcula el core.
 */
@Component({
  selector: 'app-contratos',
  standalone: true,
  imports: [
    FormsModule,
    BuscadorPersonaComponent,
    InputFechaComponent,
    FechaPipe,
    PermisoDirective,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './contratos.html',
})
export class ContratosComponent implements OnInit {
  private readonly catalogos = inject(CatalogosService);
  private readonly contratoService = inject(ContratoService);
  private readonly cursoService = inject(CursoService);
  private readonly reportBase = reportBase();

  readonly persona = signal<PersonaBusqueda | null>(null);
  readonly textoPersona = signal('');

  readonly facultades = signal<{ facultadId: number; nombre: string }[]>([]);
  readonly sedes = signal<{ geograficaId: number; nombre: string }[]>([]);
  readonly cargos = signal<CargoTipo[]>([]);

  readonly contratos = signal<Contrato[]>([]);
  readonly seleccionado = signal<Contrato | null>(null);
  readonly asignados = signal<CursoAsignado[]>([]);

  // Formulario del contrato
  readonly desde = signal(hoy());
  readonly hasta = signal(hoy());
  readonly facultadId = signal<number | null>(null);
  readonly geograficaId = signal<number | null>(null);
  readonly montoFijo = signal<number | null>(null);
  readonly cargo = signal('');
  readonly ajuste = signal(false);

  // Cursos
  readonly facultadCursoId = signal<number | null>(null);
  readonly geograficaCursoId = signal<number | null>(null);
  readonly filtroCurso = signal('');
  readonly cursos = signal<{ cursoId: number; nombre: string }[]>([]);
  readonly cursoId = signal<number | null>(null);
  readonly cargoTipoId = signal<number | null>(null);
  readonly horas = signal<number | null>(null);

  readonly meses = computed(() => mesesInclusivos(this.desde(), this.hasta()));
  readonly totalContratos = computed(() => this.contratos().length);
  readonly tituloContrato = computed(() => {
    const contrato = this.seleccionado();
    return contrato ? `Contrato #${contrato.contratoId}` : 'Nuevo contrato';
  });

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);
  /** Error propio de los catálogos de cursos/cargos: no bloquea el resto de la pantalla. */
  readonly catalogosError = signal<string | null>(null);

  ngOnInit(): void {
    this.catalogos.facultades().subscribe({
      next: (facultades) => {
        this.facultades.set(facultades);
        if (facultades.length > 0 && this.facultadId() === null) {
          this.facultadId.set(facultades[0].facultadId);
          this.facultadCursoId.set(facultades[0].facultadId);
        }
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
    this.catalogos.sedes().subscribe({
      next: (sedes) => {
        this.sedes.set(sedes);
        if (sedes.length > 0 && this.geograficaId() === null) {
          this.geograficaId.set(sedes[0].geograficaId);
          this.geograficaCursoId.set(sedes[0].geograficaId);
        }
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
    this.cursoService.cargos().subscribe({
      next: (cargos) => {
        this.cargos.set(cargos);
        if (cargos.length > 0 && this.cargoTipoId() === null) {
          this.cargoTipoId.set(cargos[0].cargoTipoId);
        }
        this.limpiarErrorCatalogos();
      },
      error: (error: unknown) =>
        this.catalogosError.set(
          mensajeDeError(
            error,
            'No se pudieron cargar los catálogos de cursos. Reintentá en unos minutos.',
          ),
        ),
    });
  }

  nombreFacultad(facultadId: number): string {
    return this.facultades().find((facultad) => facultad.facultadId === facultadId)?.nombre ?? '';
  }

  nombreSede(geograficaId: number): string {
    return this.sedes().find((sede) => sede.geograficaId === geograficaId)?.nombre ?? '';
  }

  formatoMonto(valor: number | null | undefined): string {
    return NUMERO.format(valor ?? 0);
  }

  elegirPersona(persona: PersonaBusqueda): void {
    this.persona.set(persona);
    this.textoPersona.set(`${persona.apellido}, ${persona.nombre}`);
    this.nuevo();
    this.cargarContratos();
  }

  cargarContratos(): void {
    const persona = this.persona();
    if (!persona) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.contratoService.porPersona(persona.personaId, persona.documentoId).subscribe({
      next: (contratos) => {
        this.contratos.set(contratos);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
      },
    });
  }

  nuevo(): void {
    this.seleccionado.set(null);
    this.asignados.set([]);
    this.desde.set(hoy());
    this.hasta.set(hoy());
    this.montoFijo.set(null);
    this.cargo.set('');
    this.ajuste.set(false);
    this.aviso.set(null);
    this.error.set(null);
  }

  seleccionar(contrato: Contrato): void {
    this.seleccionado.set(contrato);
    this.desde.set(contrato.desde.slice(0, 10));
    this.hasta.set(contrato.hasta.slice(0, 10));
    this.facultadId.set(contrato.facultadId);
    this.geograficaId.set(contrato.geograficaId);
    this.montoFijo.set(contrato.montoFijo);
    this.cargo.set(contrato.cargo ?? '');
    this.ajuste.set(contrato.ajuste === 1);
    if (this.facultadId() !== null) {
      this.facultadCursoId.set(this.facultadId());
    }
    if (this.geograficaId() !== null) {
      this.geograficaCursoId.set(this.geograficaId());
    }
    this.cargarAsignados();
  }

  cargarAsignados(): void {
    const persona = this.persona();
    const contrato = this.seleccionado();
    if (!persona || !contrato) {
      this.asignados.set([]);
      return;
    }
    this.cursoService
      .asignados(
        contrato.contratoId,
        Number(contrato.hasta.slice(0, 4)),
        Number(contrato.hasta.slice(5, 7)),
        persona.personaId,
        persona.documentoId,
      )
      .subscribe({
        next: (asignados) => this.asignados.set(asignados),
        error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
      });
  }

  buscarCursos(): void {
    const facultadId = this.facultadCursoId();
    const geograficaId = this.geograficaCursoId();
    if (facultadId === null || geograficaId === null) {
      return;
    }
    this.cursoService.cursos(facultadId, geograficaId, this.filtroCurso()).subscribe({
      next: (cursos) => {
        this.cursos.set(cursos);
        this.cursoId.set(cursos.length > 0 ? cursos[0].cursoId : null);
        this.limpiarErrorCatalogos();
      },
      error: (error: unknown) =>
        this.catalogosError.set(
          mensajeDeError(
            error,
            'No se pudieron cargar los catálogos de cursos. Reintentá en unos minutos.',
          ),
        ),
    });
  }

  private limpiarErrorCatalogos(): void {
    if (this.cargos().length > 0 && this.cursos().length > 0) {
      this.catalogosError.set(null);
    }
  }

  agregarCurso(): void {
    const contrato = this.seleccionado();
    const cursoId = this.cursoId();
    const cargoTipoId = this.cargoTipoId();
    const horas = this.horas();
    if (!contrato || cursoId === null || cargoTipoId === null || !horas) {
      this.error.set('Elegí curso, cargo y horas semanales antes de agregar.');
      return;
    }
    this.error.set(null);
    this.cursoService.agregar(cursoId, contrato.contratoId, cargoTipoId, horas).subscribe({
      next: () => {
        this.aviso.set('Curso asignado.');
        this.cargarAsignados();
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  quitarCurso(asignado: CursoAsignado): void {
    const nombre = asignado.curso?.nombre ?? '';
    if (!confirm(`¿Eliminar el curso «${nombre}» del contrato en todos los períodos?`)) {
      return;
    }
    this.cursoService.eliminar(asignado.cursoCargoContratadoId).subscribe({
      next: () => {
        this.aviso.set('Curso eliminado.');
        this.cargarAsignados();
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  guardar(): void {
    const persona = this.persona();
    const facultadId = this.facultadId();
    const geograficaId = this.geograficaId();
    const montoFijo = this.montoFijo();
    if (!persona) {
      this.error.set('Elegí una persona.');
      return;
    }
    if (facultadId === null || geograficaId === null) {
      this.error.set('Elegí facultad y sede.');
      return;
    }
    if (this.meses() <= 0) {
      this.error.set('Las fechas del contrato son incoherentes.');
      return;
    }
    if (!montoFijo || montoFijo <= 0) {
      this.error.set('El monto fijo debe ser mayor a cero.');
      return;
    }

    const actual = this.seleccionado();
    const payload: ContratoEditable = {
      contratoId: actual?.contratoId,
      personaId: persona.personaId,
      documentoId: persona.documentoId,
      desde: `${this.desde()}T00:00:00Z`,
      hasta: `${this.hasta()}T00:00:00Z`,
      facultadId,
      geograficaId,
      planId: null,
      materiaId: null,
      cargoMateriaId: null,
      primerVencimiento: null,
      cargo: this.cargo(),
      montoFijo,
      canonMensual: montoFijo,
      canonMensualSinAjuste: montoFijo,
      canonMensualLetras: '',
      canonTotal: 0,
      canonTotalLetras: '',
      meses: this.meses(),
      mesesLetras: '',
      ajuste: this.ajuste() ? 1 : 0,
    };

    this.guardando.set(true);
    this.error.set(null);
    this.contratoService.guardar(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.aviso.set('Contrato guardado y períodos actualizados.');
        this.cargarContratos();
        if (actual) {
          this.contratoService.porId(actual.contratoId).subscribe({
            next: (contrato) => this.seleccionar(contrato),
          });
        }
      },
      error: (error: unknown) => {
        this.guardando.set(false);
        this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
      },
    });
  }

  eliminar(): void {
    const contrato = this.seleccionado();
    if (!contrato || !confirm('¿Eliminar el contrato y sus períodos pendientes?')) {
      return;
    }
    this.contratoService.eliminar(contrato.contratoId).subscribe({
      next: () => {
        this.aviso.set('Contrato eliminado.');
        this.nuevo();
        this.cargarContratos();
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error, 'No se pudo completar la operación.')),
    });
  }

  imprimir(): void {
    const contrato = this.seleccionado();
    if (!contrato) {
      return;
    }
    const url = `${this.reportBase}/contratados/contrato/${contrato.contratoId}/${this.ajuste() ? 1 : 0}`;
    window.open(url, '_blank');
  }

  trackContrato(_indice: number, contrato: Contrato): number {
    return contrato.contratoId;
  }

  trackAsignado(_indice: number, asignado: CursoAsignado): number {
    return asignado.cursoCargoContratadoId;
  }
}
