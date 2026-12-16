import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService, esSedeBloqueada, resolverSedeSeleccionada } from '@tesoreria/shared-api';
import { forkJoin, switchMap } from 'rxjs';
import { ConsultasService } from '../data-access/consultas.service';
import {
  DeudorChequera,
  FacultadOpcion,
  LectivoOpcion,
  SedeOpcion,
  TipoChequeraSedeOpcion,
} from '../models/consultas.models';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';

@Component({
  selector: 'app-deudores',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './deudores.html',
})
export class DeudoresComponent implements OnInit {
  private readonly servicio = inject(ConsultasService);
  private readonly auth = inject(AuthService);

  readonly facultades = signal<FacultadOpcion[]>([]);
  readonly sedes = signal<SedeOpcion[]>([]);
  readonly lectivos = signal<LectivoOpcion[]>([]);
  readonly tipos = signal<TipoChequeraSedeOpcion[]>([]);
  readonly facultadId = signal<number | null>(null);
  private readonly sedeManual = signal<number | null>(null);
  readonly geograficaId = computed(() =>
    resolverSedeSeleccionada(this.auth.currentUserSignal(), this.sedes(), this.sedeManual()),
  );
  readonly lectivoId = signal<number | null>(null);
  readonly tipoChequeraId = signal(0);
  readonly cuotas = signal(1);
  readonly deudores = signal<DeudorChequera[]>([]);
  readonly cargando = signal(false);
  readonly buscado = signal(false);
  readonly error = signal<string | null>(null);

  readonly total = computed(() =>
    this.deudores().reduce((acumulado, deudor) => acumulado + deudor.importeDeuda, 0),
  );

  readonly sedeBloqueada = computed(() => esSedeBloqueada(this.auth.currentUserSignal()));

  ngOnInit(): void {
    this.cargando.set(true);
    this.auth
      .whenPerfilListo()
      .pipe(
        switchMap(() =>
          forkJoin({
            facultades: this.servicio.facultades(),
            sedes: this.servicio.sedes(),
            lectivos: this.servicio.lectivos(),
          }),
        ),
      )
      .subscribe({
        next: ({ facultades, sedes, lectivos }) => {
          this.facultades.set(facultades);
          this.sedes.set(sedes);
          this.lectivos.set(lectivos);
          this.facultadId.set(facultades[0]?.facultadId ?? null);
          this.lectivoId.set(lectivos[0]?.lectivoId ?? null);
          this.cargando.set(false);
          this.cargarTipos();
        },
        error: (error) => {
          this.error.set(this.mensaje(error));
          this.cargando.set(false);
        },
      });
  }

  cambiarFacultad(valor: string): void {
    this.facultadId.set(this.numero(valor));
    this.limpiar();
    this.cargarTipos();
  }

  cambiarSede(valor: string): void {
    if (this.sedeBloqueada()) {
      return;
    }
    this.sedeManual.set(this.numero(valor));
    this.limpiar();
    this.cargarTipos();
  }

  cambiarLectivo(valor: string): void {
    this.lectivoId.set(this.numero(valor));
    this.limpiar();
    this.cargarTipos();
  }

  cambiarTipo(valor: string): void {
    this.tipoChequeraId.set(Number(valor) || 0);
    this.limpiar();
  }

  cambiarCuotas(valor: string): void {
    const numero = Number(valor);
    this.cuotas.set(Number.isFinite(numero) && numero > 0 ? numero : 1);
    this.limpiar();
  }

  buscar(): void {
    const facultadId = this.facultadId();
    const lectivoId = this.lectivoId();
    const geograficaId = this.geograficaId();
    if (facultadId === null || lectivoId === null) {
      this.error.set('Seleccioná unidad académica, lectivo y sede.');
      return;
    }
    if (geograficaId === null) {
      this.error.set(
        this.sedeBloqueada()
          ? 'La sede asignada no está disponible en el catálogo.'
          : 'Seleccioná unidad académica, lectivo y sede.',
      );
      return;
    }
    this.cargando.set(true);
    this.buscado.set(true);
    this.error.set(null);
    this.servicio
      .deudores(facultadId, lectivoId, geograficaId, this.cuotas(), this.tipoChequeraId())
      .subscribe({
        next: (deudores) => {
          this.deudores.set(deudores);
          this.cargando.set(false);
        },
        error: (error) => {
          this.error.set(this.mensaje(error));
          this.deudores.set([]);
          this.cargando.set(false);
        },
      });
  }

  tipoNombre(tipoChequeraId: number): string {
    return (
      this.tipos().find((tipo) => tipo.tipoChequeraId === tipoChequeraId)?.nombre ??
      `Tipo ${tipoChequeraId}`
    );
  }

  chequeraLabel(deudor: DeudorChequera): string {
    return `${deudor.facultadId}/${deudor.tipoChequeraId}/${deudor.chequeraSerieId}`;
  }

  exportarCsv(): void {
    const filas = [
      ['Documento', 'Apellido, Nombre', 'Chequera', 'Tipo', 'Cuotas', 'Importe'],
      ...this.deudores().map((deudor) => [
        `${deudor.personaId}.${deudor.documentoId}`,
        deudor.apellidoNombre,
        this.chequeraLabel(deudor),
        this.tipoNombre(deudor.tipoChequeraId),
        String(deudor.cuotasDeuda),
        deudor.importeDeuda.toFixed(2),
      ]),
    ];
    const csv = filas
      .map((fila) => fila.map((valor) => `"${valor.replace(/"/g, '""')}"`).join(';'))
      .join('\n');
    descargarBlob(
      new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }),
      'deudores.csv',
      null,
    );
  }

  private cargarTipos(): void {
    const facultadId = this.facultadId();
    const lectivoId = this.lectivoId();
    const geograficaId = this.geograficaId();
    if (facultadId === null || lectivoId === null || geograficaId === null) {
      this.tipos.set([]);
      this.tipoChequeraId.set(0);
      return;
    }
    this.servicio.tiposChequeraSede(lectivoId, facultadId, geograficaId).subscribe({
      next: (tipos) => {
        this.tipos.set(tipos);
        if (
          this.tipoChequeraId() !== 0 &&
          !tipos.some((tipo) => tipo.tipoChequeraId === this.tipoChequeraId())
        ) {
          this.tipoChequeraId.set(0);
        }
      },
      error: (error) => {
        this.tipos.set([]);
        this.tipoChequeraId.set(0);
        this.error.set(this.mensaje(error));
      },
    });
  }

  private limpiar(): void {
    this.deudores.set([]);
    this.buscado.set(false);
    this.error.set(null);
  }

  private numero(valor: string): number | null {
    const numero = Number(valor);
    return Number.isFinite(numero) && numero > 0 ? numero : null;
  }

  private mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'No tiene permisos para consultar esta sede.';
      }
      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error;
      }
      if (error.error && typeof error.error.message === 'string' && error.error.message.trim()) {
        return error.error.message;
      }
    }
    return 'No se pudieron cargar los deudores.';
  }
}
