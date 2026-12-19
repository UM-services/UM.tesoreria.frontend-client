import { Location } from '@angular/common';
import {
  Component,
  OnDestroy,
  ChangeDetectionStrategy,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import {
  AccesoDenegadoDetalle,
  AccesoDenegadoService,
  AuthService,
  MENSAJE_PERFIL_SIN_VERIFICAR,
} from '@tesoreria/shared-api';
import { SolicitarAccesoModalComponent } from '../solicitar-acceso/solicitar-acceso';

/**
 * Tras recargar la página el aviso en memoria se pierde: el motivo «perfil» y la ruta a reintentar
 * vienen en la URL. Sólo se aceptan rutas internas de la app.
 */
function detalleDesdeUrl(params: ParamMap): AccesoDenegadoDetalle | null {
  if (params.get('motivo') !== 'perfil') return null;
  const volver = params.get('volver');
  return {
    tipo: 'perfil',
    mensaje: MENSAJE_PERFIL_SIN_VERIFICAR,
    reintentarUrl: volver && /^\/(?![/\\])/.test(volver) ? volver : '/',
    timestamp: 0,
  };
}

/**
 * Pantalla pública mostrada por las guards de acceso (`administradorGuard`,
 * `usuarioInternoGuard`, `permisoGuard`) cuando la sesión no tiene habilitado el
 * módulo o la acción. Se registra en cada app en la ruta `sin-acceso`, antes del
 * wildcard, para evitar bucles con `/login`.
 *
 * Nunca cierra la sesión por sí sola: ofrece volver, ir al inicio o pedir el
 * acceso. El logout queda como acción secundaria y explícita.
 */
@Component({
  selector: 'ui-no-acceso',
  standalone: true,
  imports: [SolicitarAccesoModalComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="mx-auto max-w-md py-14">
      <div class="um-card text-center">
        <p class="um-eyebrow">{{ esPerfil ? 'Perfil sin verificar' : 'Acceso restringido' }}</p>
        <h1 class="mt-2 text-2xl font-bold tracking-tight text-um-ink">
          {{ titulo }}
        </h1>
        <p class="mt-3 text-sm text-um-muted">{{ mensaje }}</p>

        @if (detalle?.clave) {
          <p class="mt-3 font-mono text-xs text-um-muted">Permiso requerido: {{ detalle.clave }}</p>
        }

        <div class="mt-6 flex flex-wrap justify-center gap-2">
          @if (esPerfil) {
            <button
              type="button"
              class="um-btn-primary"
              [disabled]="reintentando()"
              (click)="reintentar()"
            >
              {{ reintentando() ? 'Verificando…' : 'Reintentar' }}
            </button>
          }
          <button type="button" class="um-btn-secondary" (click)="volver()">Volver</button>
          <button type="button" class="um-btn-secondary" (click)="irAlInicio()">
            Ir al inicio
          </button>
          @if (!esPerfil && puedeSolicitar()) {
            <button type="button" class="um-btn-primary" (click)="abrirSolicitud()">
              Solicitar acceso
            </button>
          }
        </div>

        <button
          type="button"
          class="mt-6 text-xs font-medium text-um-muted underline underline-offset-4 hover:text-um-ink"
          (click)="cerrarSesion()"
        >
          Cerrar sesión
        </button>
      </div>
    </div>

    <ui-solicitar-acceso
      [isOpen]="solicitudAbierta"
      [clave]="detalle?.clave"
      [modulo]="contextoModulo"
      (closed)="solicitudAbierta = false"
    />
  `,
})
export class NoAccesoComponent implements OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly accesoDenegado = inject(AccesoDenegadoService);
  private readonly route = inject(ActivatedRoute);

  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  /**
   * Motivo vigente: el que informó la última guard o, tras recargar la página, el de la URL. Es
   * reactivo porque el Router reutiliza esta pantalla si otra guard vuelve a `sin-acceso`.
   */
  private readonly detalleActual = computed(
    () => this.accesoDenegado.detalle() ?? detalleDesdeUrl(this.queryParams()),
  );
  solicitudAbierta = false;

  get detalle(): AccesoDenegadoDetalle | null {
    return this.detalleActual();
  }
  readonly reintentando = signal(false);

  /** El perfil no se pudo verificar: no es una falta de permiso, así que no se pide acceso. */
  get esPerfil(): boolean {
    return this.detalle?.tipo === 'perfil';
  }

  get titulo(): string {
    if (this.esPerfil) return 'No pudimos verificar tu perfil';
    return this.detalle?.tipo === 'permiso'
      ? 'No tenés permiso para esta pantalla'
      : 'Este módulo no está habilitado para su usuario';
  }

  get mensaje(): string {
    return (
      this.detalle?.mensaje ??
      'Si considera que se trata de un error, solicite la habilitación del módulo en la mesa de ayuda.'
    );
  }

  get contextoModulo(): string {
    return this.detalle?.modulo ?? 'Acceso a módulo';
  }

  ngOnDestroy(): void {
    // El aviso ya se mostró en esta pantalla: se limpia para que no reaparezca
    // al volver a otra ruta.
    this.accesoDenegado.limpiar();
  }

  puedeSolicitar(): boolean {
    return this.authService.currentUserSignal()?.userId != null;
  }

  /** Vuelve a la pantalla pedida: su guard consulta el perfil otra vez. */
  reintentar(): void {
    if (this.reintentando()) return;
    this.reintentando.set(true);
    const destino = this.detalle?.reintentarUrl ?? '/';
    void this.router.navigateByUrl(destino).finally(() => this.reintentando.set(false));
  }

  abrirSolicitud(): void {
    this.solicitudAbierta = true;
  }

  volver(): void {
    if (typeof history !== 'undefined' && history.length > 1) {
      this.location.back();
      return;
    }
    void this.router.navigate(['/']);
  }

  irAlInicio(): void {
    void this.router.navigate(['/']);
  }

  cerrarSesion(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
