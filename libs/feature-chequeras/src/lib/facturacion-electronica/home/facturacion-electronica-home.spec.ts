import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PermisosService } from '@tesoreria/shared-api';
import { describe, expect, it } from 'vitest';
import { FacturacionElectronicaHomeComponent } from './facturacion-electronica-home';

function crear(permisos: readonly string[]) {
  TestBed.resetTestingModule();
  const set = new Set(permisos);
  TestBed.configureTestingModule({
    imports: [FacturacionElectronicaHomeComponent],
    providers: [
      provideRouter([]),
      { provide: PermisosService, useValue: { hasPermiso: (clave: string) => set.has(clave) } },
    ],
  });
  const fixture = TestBed.createComponent(FacturacionElectronicaHomeComponent);
  fixture.detectChanges();
  return fixture;
}

function hrefs(fixture: ReturnType<typeof crear>): string[] {
  const anchors = fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>;
  return Array.from(anchors)
    .map((a) => a.getAttribute('href'))
    .filter((href): href is string => href !== null);
}

describe('FacturacionElectronicaHomeComponent', () => {
  it('muestra las tres tarjetas con sus permisos', () => {
    const fixture = crear([
      'chequeras.facturacionElectronica.consultar',
      'chequeras.facturacionElectronica.recibosEmitidos',
    ]);
    expect(hrefs(fixture)).toEqual([
      '/facturacion-electronica/gestion',
      '/facturacion-electronica/automatica',
      '/facturacion-electronica/recibos-emitidos',
    ]);
  });

  it('filtra cada tarjeta por su permiso', () => {
    expect(hrefs(crear(['chequeras.facturacionElectronica.consultar']))).toEqual([
      '/facturacion-electronica/gestion',
      '/facturacion-electronica/automatica',
    ]);
    expect(hrefs(crear(['chequeras.facturacionElectronica.recibosEmitidos']))).toEqual([
      '/facturacion-electronica/recibos-emitidos',
    ]);
    expect(hrefs(crear([]))).toEqual([]);
  });
});
