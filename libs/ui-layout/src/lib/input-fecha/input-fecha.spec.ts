import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';
import { InputFechaComponent } from './input-fecha';

function eventoInput(valor: string): Event {
  const input = {
    value: valor,
    selectionStart: valor.length,
    setSelectionRange: () => undefined,
  };
  return { target: input } as unknown as Event;
}

describe('InputFechaComponent', () => {
  let component: InputFechaComponent;
  let control: FormControl;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [InputFechaComponent] });
    component = TestBed.createComponent(InputFechaComponent).componentInstance;
    control = new FormControl('');

    component.registerOnChange((valor) => control.setValue(valor, { emitEvent: false }));
    component.registerOnValidatorChange(() => control.updateValueAndValidity({ emitEvent: false }));
    control.setValidators(() => component.validate());
  });

  it('muestra dd/mm/aaaa a partir de un valor ISO', () => {
    component.writeValue('2026-10-26');

    expect(component.texto).toBe('26/10/2026');
    expect(component.valorIso).toBe('2026-10-26');
  });

  it('formatea mientras se escribe y emite ISO al formulario', () => {
    component.alEscribir(eventoInput('31122026'));

    expect(component.texto).toBe('31/12/2026');
    expect(control.value).toBe('2026-12-31');
    expect(control.valid).toBe(true);
  });

  it('acepta dígitos sin barras', () => {
    component.alEscribir(eventoInput('01022027'));

    expect(component.texto).toBe('01/02/2027');
    expect(control.value).toBe('2027-02-01');
  });

  it('marca la fecha inexistente como inválida y no emite valor', () => {
    component.alEscribir(eventoInput('31022026'));

    expect(component.texto).toBe('31/02/2026');
    expect(control.value).toBe('');
    expect(control.hasError('fechaInvalida')).toBe(true);
  });

  it('vacío no es error de formato (lo decide required)', () => {
    component.alEscribir(eventoInput(''));

    expect(component.texto).toBe('');
    expect(component.validate()).toBeNull();
  });

  it('toma el valor elegido en el calendario nativo', () => {
    component.alElegirEnCalendario({ target: { value: '2026-12-31' } } as unknown as Event);

    expect(component.texto).toBe('31/12/2026');
    expect(control.value).toBe('2026-12-31');
  });

  it('renderiza el texto formateado en el input (no el elemento)', () => {
    const fixture = TestBed.createComponent(InputFechaComponent);
    fixture.componentInstance.writeValue('2026-10-26');
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
    expect(input.value).toBe('26/10/2026');
  });

  it('soporta el binding directo [valor] / (valorChange)', () => {
    const emitidos: string[] = [];
    component.valorChange.subscribe((valor) => emitidos.push(valor));

    component.valor = '2026-10-26';
    expect(component.texto).toBe('26/10/2026');

    component.alEscribir(eventoInput('01022027'));
    expect(emitidos).toEqual(['2027-02-01']);
  });

  it('propaga el estado deshabilitado', () => {
    component.disabled = true;
    expect(component.deshabilitado).toBe(true);

    component.setDisabledState(false);
    expect(component.disabled).toBe(false);
  });

  it('el guard no bloquea un cambio real de valor en el binding directo', () => {
    component.valor = '2026-10-26';
    component.valor = '2026-10-27';
    expect(component.texto).toBe('27/10/2026');

    component.valor = '';
    expect(component.texto).toBe('');
  });
});

@Component({
  imports: [InputFechaComponent],
  template: `<ui-input-fecha inputId="f" [valor]="fecha()" (valorChange)="fecha.set($event)" />`,
})
class HostComponent {
  readonly fecha = signal('2017-12-01');
}

describe('InputFechaComponent con [valor] / (valorChange) sobre una fecha cargada', () => {
  function crearHost() {
    const fixture = TestBed.configureTestingModule({ imports: [HostComponent] }).createComponent(
      HostComponent,
    );
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('#f') as HTMLInputElement;

    const escribir = (valor: string, cursor = valor.length) => {
      input.value = valor;
      input.setSelectionRange(cursor, cursor);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };
    return { fixture, input, escribir, host: fixture.componentInstance };
  }

  it('tipear encima de la fecha cargada reemplaza el texto sin perder el primer dígito', () => {
    const { input, escribir, host } = crearHost();
    expect(input.value).toBe('01/12/2017');

    let primero = true;
    for (const digito of '01032026') {
      escribir(primero ? digito : input.value + digito);
      primero = false;
    }

    expect(input.value).toBe('01/03/2026');
    expect(host.fecha()).toBe('2026-03-01');
  });

  it('Backspace en el medio de una fecha válida deja el texto parcial y no lo vacía', () => {
    const { input, escribir, host } = crearHost();

    escribir('01/2/2017', 4);

    expect(input.value).not.toBe('');
    expect(input.value.startsWith('01/2')).toBe(true);
    expect(host.fecha()).toBe('');
  });

  it('el reset del padre de una fecha válida a vacío limpia el texto', () => {
    const { fixture, input, host } = crearHost();

    host.fecha.set('');
    fixture.detectChanges();

    expect(input.value).toBe('');
  });

  it('un cambio real del padre actualiza el texto', () => {
    const { fixture, input, host } = crearHost();

    host.fecha.set('2026-03-01');
    fixture.detectChanges();

    expect(input.value).toBe('01/03/2026');
  });
});
