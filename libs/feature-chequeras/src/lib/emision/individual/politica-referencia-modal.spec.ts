import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  PoliticaReferenciaDetalle,
  PoliticaReferenciaModalComponent,
  PoliticaReferenciaOpcion,
} from './politica-referencia-modal';

const detalle: PoliticaReferenciaDetalle = {
  clave: '3.1.6',
  periodo: '8/2026',
  importe3: '423.500,00',
  vencimiento3: '2026-12-18',
  nuevoVencimiento3: '2026-12-21',
  manual: false,
};

const tipos: PoliticaReferenciaOpcion[] = [
  { tipoChequeraId: 519, nombre: 'Tipo 519', sede: 'Mendoza', valor: '211.500,00', disponible: true },
  { tipoChequeraId: 520, nombre: 'Tipo 520', sede: 'Mendoza', valor: '0,00', disponible: false },
  { tipoChequeraId: 521, nombre: 'Tipo 521', sede: 'Mendoza', valor: '198.000,00', disponible: true },
];

describe('PoliticaReferenciaModalComponent', () => {
  let fixture: ComponentFixture<PoliticaReferenciaModalComponent>;
  let component: PoliticaReferenciaModalComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoliticaReferenciaModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PoliticaReferenciaModalComponent);
    component = fixture.componentInstance;
  });

  it('no renderiza nada si está cerrado', () => {
    fixture.componentRef.setInput('abierto', false);
    fixture.componentRef.setInput('detalle', detalle);
    fixture.componentRef.setInput('tipos', tipos);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('muestra la cuota y los tipos candidatos', () => {
    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('detalle', detalle);
    fixture.componentRef.setInput('tipos', tipos);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();
    expect(texto).toContain('3.1.6');
    expect(texto).toContain('8/2026');
    expect(texto).toContain('Tipo 519');
    expect(texto).toContain('211.500,00');
    expect(texto).toContain('Sin diseño para esta cuota');
  });

  it('preselecciona el primer tipo disponible y emite el elegido', () => {
    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('detalle', detalle);
    fixture.componentRef.setInput('tipos', tipos);
    fixture.detectChanges();

    expect(component.seleccionado).toBe(519);

    let elegido: number | null = null;
    component.confirmado.subscribe((tipo) => (elegido = tipo));

    const boton = fixture.nativeElement.querySelector(
      '[data-testid="confirmar-referencia"]',
    ) as HTMLButtonElement;
    boton.click();

    expect(elegido).toBe(519);
  });

  it('permite cambiar a otro tipo disponible', () => {
    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('detalle', detalle);
    fixture.componentRef.setInput('tipos', tipos);
    fixture.detectChanges();

    const radios = Array.from(
      fixture.nativeElement.querySelectorAll('input[type="radio"]') as NodeListOf<HTMLInputElement>,
    );
    radios[2].click();
    fixture.detectChanges();

    let elegido: number | null = null;
    component.confirmado.subscribe((tipo) => (elegido = tipo));
    component.confirmar();

    expect(elegido).toBe(521);
  });

  it('no permite seleccionar un tipo sin diseño', () => {
    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('detalle', detalle);
    fixture.componentRef.setInput('tipos', tipos);
    fixture.detectChanges();

    const radios = Array.from(
      fixture.nativeElement.querySelectorAll('input[type="radio"]') as NodeListOf<HTMLInputElement>,
    );
    expect(radios[1].disabled).toBe(true);
  });

  it('emite cancelado al presionar Cancelar', () => {
    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('detalle', detalle);
    fixture.componentRef.setInput('tipos', tipos);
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
