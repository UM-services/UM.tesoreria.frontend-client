import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AplicarPoliticaModalComponent, PoliticaManualDetalle } from './aplicar-politica-modal';

const detalle: PoliticaManualDetalle = {
  clave: '2.1.1',
  periodo: '6/2026',
  importe3: '175.615,00',
  vencimiento3: '2026-11-27',
  nuevoVencimiento3: '2026-12-14',
};

describe('AplicarPoliticaModalComponent', () => {
  let fixture: ComponentFixture<AplicarPoliticaModalComponent>;
  let component: AplicarPoliticaModalComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AplicarPoliticaModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AplicarPoliticaModalComponent);
    component = fixture.componentInstance;
  });

  it('no renderiza nada si está cerrado', () => {
    fixture.componentRef.setInput('abierto', false);
    fixture.componentRef.setInput('detalle', detalle);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('muestra el detalle de la cuota manual', () => {
    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('detalle', detalle);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();
    expect(texto).toContain('Cuota manual');
    expect(texto).toContain('2.1.1');
    expect(texto).toContain('6/2026');
    expect(texto).toContain('175.615,00');
    expect(texto).toContain('2026-11-27');
    expect(texto).toContain('2026-12-14');
    expect(texto).toContain('sanea');
    expect(texto).toContain('referencia');
  });

  it('emite confirmado al presionar Aplicar P.A.', () => {
    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('detalle', detalle);
    fixture.detectChanges();

    let confirmado = 0;
    component.confirmado.subscribe(() => (confirmado += 1));

    const boton = fixture.nativeElement.querySelector(
      '[data-testid="confirmar-politica"]',
    ) as HTMLButtonElement;
    boton.click();

    expect(confirmado).toBe(1);
  });

  it('emite cancelado al presionar Cancelar', () => {
    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('detalle', detalle);
    fixture.detectChanges();

    let cancelado = 0;
    component.cancelado.subscribe(() => (cancelado += 1));

    const botones = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    );
    botones.find((boton) => boton.textContent?.trim() === 'Cancelar')?.click();

    expect(cancelado).toBe(1);
  });
});
