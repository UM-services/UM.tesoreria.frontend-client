import { describe, expect, it } from 'vitest';
import { LoginResponse } from './auth.models';
import {
  alcanceGeografico,
  esSedeBloqueada,
  esUsuarioCentral,
  resolverSedeSeleccionada,
} from './sede-usuario';

const sedes = [
  { geograficaId: 1, nombre: 'Mendoza' },
  { geograficaId: 5, nombre: 'Rio Cuarto' },
];

const usuario = (overrides: Partial<LoginResponse> = {}): LoginResponse => ({
  token: 'jwt',
  userId: 20,
  nombre: 'Martín Gigena',
  sede: 'Rio Cuarto',
  geograficaId: 5,
  administrador: 0,
  ...overrides,
});

describe('esSedeBloqueada', () => {
  it('bloquea a un operador de sede no administrador con geograficaId > 1', () => {
    expect(esSedeBloqueada(usuario())).toBe(true);
  });

  it('no bloquea a un administrador aunque tenga geograficaId > 1', () => {
    expect(esSedeBloqueada(usuario({ administrador: 1 }))).toBe(false);
  });

  it('no bloquea a un usuario central (geograficaId 1 o null)', () => {
    expect(esSedeBloqueada(usuario({ geograficaId: 1 }))).toBe(false);
    expect(esSedeBloqueada(usuario({ geograficaId: null }))).toBe(false);
    expect(esSedeBloqueada(null)).toBe(false);
  });
});

describe('resolverSedeSeleccionada', () => {
  it('para una sede bloqueada devuelve la sede asignada y nunca la primera del catálogo', () => {
    expect(resolverSedeSeleccionada(usuario(), sedes, 1)).toBe(5);
  });

  it('para una sede bloqueada devuelve null si la sede asignada no está en el catálogo', () => {
    expect(resolverSedeSeleccionada(usuario({ geograficaId: 9 }), sedes, 1)).toBeNull();
  });

  it('para un administrador respeta la selección manual válida', () => {
    expect(resolverSedeSeleccionada(usuario({ administrador: 1 }), sedes, 1)).toBe(1);
  });

  it('para un usuario habilitado usa la sede asignada si no eligió otra', () => {
    expect(resolverSedeSeleccionada(usuario({ administrador: 1 }), sedes)).toBe(5);
  });

  it('para un central sin sede asignada cae en la primera sede del catálogo', () => {
    expect(resolverSedeSeleccionada(usuario({ geograficaId: null }), sedes)).toBe(1);
  });

  it('con forzarSedeAsignada=false permite la selección manual aunque el usuario esté bloqueado', () => {
    expect(resolverSedeSeleccionada(usuario(), sedes, 1, false)).toBe(1);
  });
});

describe('alcanceGeografico', () => {
  // protects=la regla de Gestión: nula, 0 o 1 es Central; mayor a 1 es sede aunque sea administrador; fails_when=un administrador de sede cuenta como central; no_claim=no prueba la guard
  it('clasifica Central y sede como Gestión de escritorio', () => {
    expect(alcanceGeografico({ geograficaId: null as unknown as number })).toBe('central');
    expect(alcanceGeografico(usuario({ geograficaId: 0 }))).toBe('central');
    expect(alcanceGeografico(usuario({ geograficaId: 1 }))).toBe('central');
    expect(alcanceGeografico(usuario({ geograficaId: 5 }))).toBe('sede');
    expect(alcanceGeografico(usuario({ geograficaId: 5, administrador: 1 }))).toBe('sede');
    expect(esUsuarioCentral(usuario({ geograficaId: 1 }))).toBe(true);
    expect(esUsuarioCentral(usuario({ geograficaId: 5, administrador: 1 }))).toBe(false);
  });

  // protects=perfil no cargado (campo ausente) no equivale a geográfica nula; fails_when=una sesión sin el campo autoriza; no_claim=no prueba /me
  it('distingue campo ausente de geográfica nula', () => {
    const sinCampo: Partial<LoginResponse> = usuario();
    delete sinCampo.geograficaId;
    expect(alcanceGeografico(sinCampo)).toBe('desconocido');
    expect(alcanceGeografico(null)).toBe('desconocido');
    expect(alcanceGeografico({ geograficaId: '1' as unknown as number })).toBe('desconocido');
    expect(alcanceGeografico({ geograficaId: -1 })).toBe('desconocido');
    expect(alcanceGeografico({ geograficaId: 0.5 })).toBe('desconocido');
    expect(esUsuarioCentral(sinCampo)).toBe(false);
  });
});
