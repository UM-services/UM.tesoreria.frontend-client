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
import { PendientesService } from '../data-access/pendientes.service';
import {
  FacultadOpcion,
  LectivoOpcion,
  PendienteChequera,
  SedeOpcion,
} from '../models/pendientes.models';

@Component({
  selector: 'app-pendientes-grado',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pendientes-grado.html',
})
export class PendientesGradoComponent implements OnInit {
  private readonly servicio = inject(PendientesService);
  private readonly auth = inject(AuthService);

  readonly cursos = [0, 1, 2, 3, 4, 5, 6];
  readonly facultades = signal<FacultadOpcion[]>([]);
  readonly sedes = signal<SedeOpcion[]>([]);
  readonly lectivos = signal<LectivoOpcion[]>([]);
  readonly facultadId = signal<number | null>(null);
  private readonly sedeManual = signal<number | null>(null);
  readonly geograficaId = computed(() =>
    resolverSedeSeleccionada(this.auth.currentUserSignal(), this.sedes(), this.sedeManual()),
  );
  readonly lectivoId = signal<number | null>(null);
  readonly curso = signal(0);
  readonly pendientes = signal<PendienteChequera[]>([]);
  readonly cargando = signal(false);
  readonly buscado = signal(false);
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
  }

  cambiarSede(valor: string): void {
    if (this.sedeBloqueada()) {
      return;
    }
    this.sedeManual.set(this.numero(valor));
    this.limpiar();
  }

  cambiarLectivo(valor: string): void {
    this.lectivoId.set(this.numero(valor));
    this.limpiar();
  }

  cambiarCurso(valor: string): void {
    this.curso.set(Number(valor));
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
    this.servicio.grado(facultadId, lectivoId, geograficaId, this.curso()).subscribe({
      next: (pendientes) => {
        this.pendientes.set(pendientes);
        this.cargando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.pendientes.set([]);
        this.cargando.set(false);
      },
    });
  }

  planCarrera(pendiente: PendienteChequera): string {
    const plan = pendiente.planNombre || (pendiente.planId ? `Plan ${pendiente.planId}` : '');
    const carrera =
      pendiente.carreraNombre || (pendiente.carreraId ? `Carrera ${pendiente.carreraId}` : '');
    return [plan, carrera].filter(Boolean).join(' / ') || '—';
  }

  private limpiar(): void {
    this.pendientes.set([]);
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
      const body = error.error;
      if (typeof body === 'string' && body.trim()) {
        return body;
      }
      if (body && typeof body.message === 'string' && body.message.trim()) {
        return body.message;
      }
    }
    return 'No se pudieron cargar los pendientes.';
  }
}
