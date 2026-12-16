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
  FacultadOpcion,
  LectivoOpcion,
  SedeOpcion,
  TipoChequeraSedeOpcion,
} from '../models/consultas.models';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';

@Component({
  selector: 'app-registro-pagos',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './registro-pagos.html',
})
export class RegistroPagosComponent implements OnInit {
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
  readonly tipoChequeraId = signal<number | null>(null);
  readonly cargando = signal(false);
  readonly descargando = signal(false);
  readonly error = signal<string | null>(null);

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
    this.cargarTipos();
  }

  cambiarSede(valor: string): void {
    if (this.sedeBloqueada()) {
      return;
    }
    this.sedeManual.set(this.numero(valor));
    this.cargarTipos();
  }

  cambiarLectivo(valor: string): void {
    this.lectivoId.set(this.numero(valor));
    this.cargarTipos();
  }

  cambiarTipo(valor: string): void {
    this.tipoChequeraId.set(this.numero(valor));
  }

  descargar(): void {
    const facultadId = this.facultadId();
    const tipoChequeraId = this.tipoChequeraId();
    const lectivoId = this.lectivoId();
    const geograficaId = this.geograficaId();
    if (facultadId === null || tipoChequeraId === null || lectivoId === null) {
      this.error.set('Seleccioná unidad académica, lectivo, tipo de chequera y sede.');
      return;
    }
    if (geograficaId === null) {
      this.error.set(
        this.sedeBloqueada()
          ? 'La sede asignada no está disponible en el catálogo.'
          : 'Seleccioná unidad académica, lectivo, tipo de chequera y sede.',
      );
      return;
    }
    this.descargando.set(true);
    this.error.set(null);
    this.servicio.descargarPagos(facultadId, tipoChequeraId, lectivoId, geograficaId).subscribe({
      next: (respuesta) => {
        if (respuesta.body) {
          descargarBlob(
            respuesta.body,
            `pagos-${facultadId}-${tipoChequeraId}-${lectivoId}-${geograficaId}.xlsx`,
            respuesta.headers.get('Content-Disposition'),
          );
        }
        this.descargando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.descargando.set(false);
      },
    });
  }

  private cargarTipos(): void {
    const facultadId = this.facultadId();
    const lectivoId = this.lectivoId();
    const geograficaId = this.geograficaId();
    if (facultadId === null || lectivoId === null || geograficaId === null) {
      this.tipos.set([]);
      this.tipoChequeraId.set(null);
      return;
    }
    const actual = this.tipoChequeraId();
    this.servicio.tiposChequeraSede(lectivoId, facultadId, geograficaId).subscribe({
      next: (tipos) => {
        this.tipos.set(tipos);
        const conservado = tipos.some((tipo) => tipo.tipoChequeraId === actual) ? actual : null;
        this.tipoChequeraId.set(conservado ?? tipos[0]?.tipoChequeraId ?? null);
      },
      error: (error) => {
        this.tipos.set([]);
        this.tipoChequeraId.set(null);
        this.error.set(this.mensaje(error));
      },
    });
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
    return 'No se pudo generar la planilla de pagos.';
  }
}
