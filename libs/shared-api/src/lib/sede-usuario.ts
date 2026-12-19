import { LoginResponse } from './auth.models';

/**
 * Datos mínimos de una sede para resolver la selección del usuario.
 */
export interface SedeConIdentificador {
  readonly geograficaId: number;
}

type UsuarioSede = Pick<LoginResponse, 'geograficaId' | 'administrador'> | null | undefined;

/**
 * Alcance del usuario según su geográfica: `central` (nula, 0 o 1), `sede` (entero mayor a 1) o
 * `desconocido` cuando la sesión todavía no trae el dato (perfil sin cargar) o trae otro valor.
 */
export type AlcanceGeografico = 'central' | 'sede' | 'desconocido';

/**
 * Clasifica al usuario con la regla con la que Gestión de escritorio decide quién la abre: entra
 * con geográfica nula, 0 o 1 y no entra con una mayor a 1, sea o no administrador. Una sesión que
 * no trae el campo no es lo mismo que una con geográfica nula: se informa como `desconocido`.
 */
export function alcanceGeografico(
  user: Pick<LoginResponse, 'geograficaId'> | null | undefined,
): AlcanceGeografico {
  if (!user || !('geograficaId' in user)) return 'desconocido';
  const geograficaId: unknown = user.geograficaId;
  if (geograficaId === null) return 'central';
  if (geograficaId === 0 || geograficaId === 1) return 'central';
  if (typeof geograficaId === 'number' && Number.isInteger(geograficaId) && geograficaId > 1) {
    return 'sede';
  }
  return 'desconocido';
}

/** `true` sólo para usuarios de Central (geográfica explícita nula, 0 o 1). */
export function esUsuarioCentral(
  user: Pick<LoginResponse, 'geograficaId'> | null | undefined,
): boolean {
  return alcanceGeografico(user) === 'central';
}

/**
 * Un operador de sede (no administrador y con geograficaId > 1) no puede elegir otra sede.
 * Los usuarios centrales (geograficaId null o <= 1) y los administradores sí pueden.
 */
export function esSedeBloqueada(user: UsuarioSede): boolean {
  const geograficaId = user?.geograficaId;
  return geograficaId != null && geograficaId > 1 && user?.administrador !== 1;
}

/**
 * Resuelve la sede que debe quedar seleccionada en una pantalla.
 *
 * - Si la selección está bloqueada (o `forzarSedeAsignada` es true), devuelve la sede asignada
 *   al usuario siempre que exista en el catálogo; si no existe devuelve null y nunca cae a la
 *   primera sede del catálogo.
 * - Si el usuario puede cambiar la sede, respeta la selección manual válida; si no hay, usa la
 *   sede asignada cuando existe y recién como último recurso la primera del catálogo.
 */
export function resolverSedeSeleccionada(
  user: UsuarioSede,
  sedes: readonly SedeConIdentificador[],
  seleccionManual: number | null = null,
  forzarSedeAsignada: boolean = esSedeBloqueada(user),
): number | null {
  const asignada = user?.geograficaId ?? null;
  const existeAsignada = asignada != null && sedes.some((sede) => sede.geograficaId === asignada);

  if (forzarSedeAsignada) {
    return existeAsignada ? asignada : null;
  }

  if (seleccionManual != null && sedes.some((sede) => sede.geograficaId === seleccionManual)) {
    return seleccionManual;
  }

  if (existeAsignada) {
    return asignada;
  }

  return sedes[0]?.geograficaId ?? null;
}
