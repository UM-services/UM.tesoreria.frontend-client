import { inject } from '@angular/core';
import { API_URL, HABERES_API_URL } from '@tesoreria/shared-api';

/** Base del core de tesorería: el `API_URL` de la app (`.../core/auth`) sin el sufijo `/auth`. */
export function coreBase(): string {
  return (inject(API_URL, { optional: true }) ?? '/api/tesoreria/core/auth').replace(/\/auth\/?$/, '');
}

export function haberesBase(): string {
  return inject(HABERES_API_URL).replace(/\/+$/, '');
}

/** Base del servicio de reportes: el core sin `/core` + `/report`. */
export function reportBase(): string {
  return `${coreBase().replace(/\/core$/, '')}/report`;
}
