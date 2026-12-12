import { Route } from '@angular/router';
import { authGuard, permisoGuard, usuarioInternoGuard } from '@tesoreria/shared-api';
import { DatosPersonalesComponent } from './datos-personales/datos-personales.component';
import { guaraniSedePrincipalGuard } from './guarani-sede-principal.guard';
import { GuaraniBeneficiosComponent } from './guarani-beneficios/guarani-beneficios';
import { GuaraniUbicacionesComponent } from './guarani-ubicaciones/guarani-ubicaciones';
import { MatriculadosComponent } from './matriculados/matriculados.component';
import { PendientesPreGuaraniComponent } from './pendientes-pre-guarani/pendientes-pre-guarani';

/**
 * Rutas del módulo Guaraní. La app host las monta con `loadChildren`, de modo
 * que todo el feature carga lazy y el shell del app queda sin vistas propias.
 *
 * Todas las rutas exigen permiso (`guarani.*`). Las opciones administrativas
 * conservan además el filtro de sede principal; matriculados queda disponible
 * para operadores de sede/facultad, con alcance validado en el backend.
 */
export const GUARANI_ROUTES: Route[] = [
  {
    path: '',
    redirectTo: 'pendientes-pre-guarani',
    pathMatch: 'full',
  },
  {
    path: 'pendientes-pre-guarani',
    component: PendientesPreGuaraniComponent,
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('guarani.pendientes.consultar')],
  },
  {
    path: 'guarani-ubicaciones',
    component: GuaraniUbicacionesComponent,
    canActivate: [
      authGuard,
      usuarioInternoGuard,
      permisoGuard('guarani.ubicaciones.administrar'),
      guaraniSedePrincipalGuard,
    ],
  },
  {
    path: 'guarani-beneficios',
    component: GuaraniBeneficiosComponent,
    canActivate: [
      authGuard,
      usuarioInternoGuard,
      permisoGuard('guarani.beneficios.consultar'),
      guaraniSedePrincipalGuard,
    ],
  },
  {
    path: 'matriculados',
    component: MatriculadosComponent,
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('guarani.matriculados.consultar')],
  },
  {
    path: 'datos-personales',
    component: DatosPersonalesComponent,
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('guarani.datos_personales.consultar')],
  },
];
