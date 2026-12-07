import { describe, expect, it } from 'vitest';
import {
  diasDelRango,
  diferenciaEnCentavos,
  MAXIMO_DIAS,
  pedidoDelRango,
  problemaDelRango,
  rutaAsiento,
} from './rango-consulta';

describe('rango-consulta', () => {
  // protects=los días se cuentan con los dos extremos, como el core (hasta - desde + 1); fails_when=se cuenta un día de menos y se manda un rango que el core rechaza; no_claim=no prueba el core
  it('cuenta los días con los dos extremos', () => {
    expect(diasDelRango('2025-03-01', '2025-03-01')).toBe(1);
    expect(diasDelRango('2025-03-01', '2025-03-31')).toBe(31);
    expect(diasDelRango('2024-02-28', '2024-03-01')).toBe(3);
    expect(diasDelRango('', '2025-03-01')).toBe(0);
  });

  // protects=400 días se piden y 401 no; un rango invertido no se pide; fails_when=se pide un rango que el core rechaza con 409; no_claim=el tope real lo valida el core
  it('valida el rango antes de pedir', () => {
    expect(problemaDelRango('2025-03-02', '2025-03-01')).toContain('posterior');
    const fin400 = '2026-04-04';
    expect(diasDelRango('2025-03-01', fin400)).toBe(MAXIMO_DIAS);
    expect(problemaDelRango('2025-03-01', fin400)).toBe('');
    expect(problemaDelRango('2025-03-01', '2026-04-05')).toContain('401 días');
    expect(pedidoDelRango('2025-03-01', '2026-04-05')).toBeNull();
    expect(pedidoDelRango('2025-03-01', '2025-03-31')).toEqual({
      desde: '2025-03-01T00:00:00Z',
      hasta: '2025-03-31T00:00:00Z',
    });
  });

  // protects=la diferencia se compara en centavos, 0,1 + 0,2 contra 0,3 cuadra; fails_when=se compara en coma flotante y marca descuadres falsos; no_claim=no redondea importes con más de 2 decimales
  it('compara en centavos enteros', () => {
    expect(diferenciaEnCentavos(0.1 + 0.2, 0.3)).toBe(0);
    expect(diferenciaEnCentavos(36000, 22000)).toBe(14000);
    expect(diferenciaEnCentavos(null, 57120.49)).toBe(-57120.49);
  });

  // protects=la ruta del asiento usa el día de la fecha del core sin pasar por Date; fails_when=se corre el día por zona horaria o se arma una ruta sin orden; no_claim=no prueba la navegación
  it('arma la ruta del asiento con el día y el orden', () => {
    expect(rutaAsiento('2025-03-03T00:00:00Z', 5)).toEqual([
      '/consultas/asiento',
      '2025-03-03',
      '5',
    ]);
    expect(rutaAsiento('2025-03-03T00:00:00+0000', 1)).toEqual([
      '/consultas/asiento',
      '2025-03-03',
      '1',
    ]);
    expect(rutaAsiento(null, 5)).toBeNull();
    expect(rutaAsiento('2025-03-03T00:00:00Z', null)).toBeNull();
  });
});
