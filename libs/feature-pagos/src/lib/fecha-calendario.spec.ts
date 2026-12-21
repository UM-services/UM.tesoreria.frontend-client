import { describe, expect, it } from 'vitest';
import { fechaCalendario } from './fecha-calendario';

describe('fechaCalendario', () => {
  it('quita la zona para que umFecha no corra el día', () => {
    expect(fechaCalendario('2026-11-26T00:00:00Z')).toBe('2026-11-26T00:00:00');
    expect(fechaCalendario('2026-11-26T00:00:00-03:00')).toBe('2026-11-26T00:00:00');
    expect(fechaCalendario('2026-11-26')).toBe('2026-11-26');
  });

  it('devuelve null sin valor', () => {
    expect(fechaCalendario(null)).toBeNull();
    expect(fechaCalendario(undefined)).toBeNull();
    expect(fechaCalendario('')).toBeNull();
  });
});
