import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuthService } from '@tesoreria/shared-api';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EmisionService } from '../data-access/emision.service';
import { EntregaService } from '../data-access/entrega.service';
import { BorradorChequera, BorradorCuota, ContextoEmision, ResultadoEmision } from '../models/emision.models';
import { EmisionIndividualComponent } from './emision-individual';

const contexto: ContextoEmision = {
  lectivoId: 38,
  persona: { personaId: 49024730, documentoId: 1, apellido: 'González', nombre: 'Manuel' },
  domicilio: {
    domicilioId: 7,
    emailPersonal: 'manuel.gonzalez@gmail.com',
    emailInstitucional: 'manuel.gonzalez@um.edu.ar',
    emailPagador: 'pagador@example.com',
    emailPersonalValido: true,
    emailInstitucionalValido: true,
  },
  deuda: null,
  permisos: {
    puedeEmitir: true,
    puedeImprimir: true,
    puedeModificar: true,
    puedeEditarImportes: false,
    puedeForzarDeuda: true,
  },
  series: [
    {
      chequeraId: 10,
      facultadId: 5,
      facultadNombre: 'Ingeniería',
      tipoChequeraId: 2,
      tipoChequeraNombre: 'Cuota',
      chequeraSerieId: 1865,
      claseChequeraId: 1,
      geograficaId: 1,
      geograficaNombre: 'Sede Central',
      arancelTipoId: 1,
      arancelTipoDescripcion: 'Arancel general',
      alternativaId: 2,
      cursoId: 3,
      becaPorcentaje: 0.5,
      becaResolucion: 'ETEC',
      becaFecha: '2026-04-01T00:00:00-03:00',
      fecha: '2026-02-01T10:00:00-03:00',
      ultimoEnvio: '2026-02-10T09:30:00-03:00',
      enviado: 1,
      retenida: 0,
      pagada: false,
      deBaja: false,
      bajaFecha: null,
      bajaObservaciones: null,
    },
    {
      chequeraId: 11,
      facultadId: 5,
      facultadNombre: 'Ingeniería',
      tipoChequeraId: 2,
      tipoChequeraNombre: 'Cuota',
      chequeraSerieId: 1866,
      claseChequeraId: 1,
      geograficaId: 1,
      geograficaNombre: 'Sede Central',
      arancelTipoId: 1,
      arancelTipoDescripcion: 'Arancel general',
      alternativaId: 2,
      cursoId: 3,
      becaPorcentaje: 0,
      becaResolucion: null,
      becaFecha: null,
      fecha: '2026-02-01T10:00:00-03:00',
      ultimoEnvio: null,
      enviado: 0,
      retenida: 0,
      pagada: false,
      deBaja: true,
      bajaFecha: '2026-03-01T00:00:00-03:00',
      bajaObservaciones: 'Baja por cambio de carrera',
    },
  ],
  avisos: [],
};

const cuotaEditable: BorradorCuota = {
  borradorCuotaId: 1,
  chequeraCuotaId: null,
  productoId: 1,
  alternativaId: 1,
  cuotaId: 1,
  mes: 3,
  anio: 2026,
  vencimiento1: '2026-03-01T00:00:00Z',
  vencimiento2: '2026-03-11T00:00:00Z',
  vencimiento3: '2026-03-26T00:00:00Z',
  importe1Original: 1000,
  importe2Original: 1100,
  importe3Original: 1200,
  importe1Borrador: 1000,
  importe2Borrador: 1100,
  importe3Borrador: 1200,
  arancelTipoId: 1,
  tramoId: null,
  descuentoPagoTermino: 0,
  pagado: 0,
  baja: 0,
  manual: 0,
  compensada: 0,
  modificado: 0,
  bloqueado: 0,
  editable: true,
  politicaAplicable: true,
  politicaRequiereConfirmacion: false,
};

const cuotaPagada: BorradorCuota = {
  ...cuotaEditable,
  borradorCuotaId: 2,
  chequeraCuotaId: 99,
  cuotaId: 2,
  pagado: 1,
  bloqueado: 1,
  editable: false,
  politicaAplicable: false,
  politicaRequiereConfirmacion: false,
};

const cuotaManual: BorradorCuota = {
  ...cuotaEditable,
  borradorCuotaId: 3,
  cuotaId: 3,
  manual: 1,
  bloqueado: 1,
  editable: false,
  politicaAplicable: true,
  politicaRequiereConfirmacion: true,
};

const borrador: BorradorChequera = {
  borradorId: 1,
  estado: 'ABIERTO',
  personaId: 49024730,
  documentoId: 1,
  facultadId: 5,
  facultadNombre: 'Ingeniería',
  lectivoId: 38,
  tipoChequeraId: 2,
  tipoChequeraNombre: 'Cuota',
  arancelTipoId: 1,
  alternativaId: 2,
  cursoId: 3,
  chequeraSerieId: null,
  fecha: null,
  hpum: 0,
  becaPorcentaje: 0,
  becaResolucion: null,
  becaFecha: null,
  becaUserId: null,
  calculaBeca: false,
  emailPersonal: null,
  emailInstitucional: null,
  emailCopia: null,
  incluyeBarras: true,
  copiaFacultad: false,
  chequeraId: null,
  chequeraSerieIdEmitida: null,
  auditoriaId: null,
  version: 0,
  createdAt: null,
  updatedAt: null,
  emitidoAt: null,
  totalBorrador: 0,
  cuotas: [],
  alternativas: [
    { alternativaId: 2, productoId: 1, titulo: 'Pago anual', cuotas: 10, descuentoPagoTermino: 0 },
  ],
  arancelTipos: [],
  avisos: [],
};

describe('EmisionIndividualComponent — catálogos del paso 1', () => {
  const facultadesDisenho = vi.fn(() => of([{ facultadId: 5, nombre: 'Ingeniería' }]));
  const tiposChequeraDisenho = vi.fn(() =>
    of([{ tipoChequeraId: 2, nombre: 'Cuota', claseChequeraId: 1, geograficaId: 1 }]),
  );
  const crear = vi.fn(() => of(borrador));
  const actualizar = vi.fn(() => of(borrador));
  const politicaPreview = vi.fn(() =>
    of({
      requiereSeleccionReferencia: false,
      puedeElegirReferencia: true,
      motivo: 'MISMO_PRODUCTO',
      referenciaActual: {
        chequeraCuotaId: null,
        key: 'diseno:5.38.2.1.1.1',
        regla: 'MISMO_PRODUCTO',
        origen: 'DISENO',
        valor: 1000,
      },
      tiposReferencia: [],
    }),
  );
  const politica = vi.fn(() => of(borrador));
  const politicaConReferencia = vi.fn(() => of(borrador));
  const contextoEmision = vi.fn(() => of(contexto));
  const enviarCorreo = vi.fn(() =>
    of({
      solicitudId: '00000000-0000-0000-0000-000000000001',
      chequeraId: 331541,
      estado: 'PENDIENTE',
      intentos: 0,
      ultimoError: null,
      enviadoAt: null,
    }),
  );
  const resultadoEmision: ResultadoEmision = {
    chequeraId: 331541,
    facultadId: 5,
    tipoChequeraId: 2,
    chequeraSerieId: 1865,
    alternativaId: 2,
    numeroNuevo: false,
    estabaPagada: false,
    borradorEstado: 'EMITIDO',
    auditoriaId: 'aud-1',
    avisos: [],
  };
  const emitir = vi.fn(() => of(resultadoEmision));
  let fixture: ComponentFixture<EmisionIndividualComponent>;
  let component: EmisionIndividualComponent;

  beforeEach(async () => {
    facultadesDisenho.mockClear();
    tiposChequeraDisenho.mockClear();
    crear.mockClear();
    actualizar.mockClear();
    politicaPreview.mockClear();
    politica.mockClear();
    politicaConReferencia.mockClear();
    contextoEmision.mockClear();
    enviarCorreo.mockClear();
    emitir.mockClear();

    await TestBed.configureTestingModule({
      imports: [EmisionIndividualComponent],
      providers: [
        { provide: EmisionService, useValue: {
          lectivos: () =>
            of([
              { lectivoId: 38, nombre: '2026' },
              { lectivoId: 37, nombre: '2025' },
            ]),
          facultadesDisenho,
          tiposChequeraDisenho,
          contexto: contextoEmision,
          crear,
          actualizar,
          politicaPreview,
          politica,
          politicaConReferencia,
          emitir,
        } },
        { provide: EntregaService, useValue: { enviarCorreo } },
        {
          provide: AuthService,
          useValue: { currentUserSignal: signal({ userId: 1, geograficaId: 1, sede: 'Sede Central' }) },
        },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}) } } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(EmisionIndividualComponent, {
        set: { imports: [], schemas: [NO_ERRORS_SCHEMA] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(EmisionIndividualComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('elige el lectivo con un select alimentado por el catálogo, no con un número', () => {
    const select = fixture.nativeElement.querySelector(
      '[data-testid="lectivo"]',
    ) as HTMLSelectElement | null;

    expect(select).not.toBeNull();
    expect(select?.tagName).toBe('SELECT');
    expect(select?.options.length).toBe(3);
    expect(select?.value).toBe('38');
    expect(fixture.nativeElement.querySelectorAll('input[type="number"]').length).toBe(0);
  });

  it('carga facultad y tipo de chequera desde las vistas de diseño de la sede', () => {
    component.elegirPersona({
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 1,
      apellido: 'González',
      nombre: 'Manuel',
    });
    fixture.detectChanges();

    const facultad = fixture.nativeElement.querySelector(
      '[data-testid="facultad-nueva"]',
    ) as HTMLSelectElement;
    expect(facultadesDisenho).toHaveBeenCalledWith(38, 1);
    expect(facultad.options.length).toBe(2);
    expect(facultad.textContent).toContain('Ingeniería');

    const tipo = fixture.nativeElement.querySelector(
      '[data-testid="tipo-chequera-nueva"]',
    ) as HTMLSelectElement;
    expect(tiposChequeraDisenho).toHaveBeenCalledWith(5, 38, 1);
    expect(tipo.options.length).toBe(2);
    expect(tipo.textContent).toContain('Cuota');
  });

  it('retoma una chequera preseleccionando su tipo de arancel y su beca', () => {
    component.lectivoId.set(38);
    component.elegirPersona({
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 1,
      apellido: 'González',
      nombre: 'Manuel',
    });
    crear.mockReturnValueOnce(
      of({
        ...borrador,
        becaPorcentaje: 0.5,
        becaResolucion: 'ETEC',
        becaFecha: '2026-04-01T00:00:00-03:00',
      }),
    );

    component.usarSerie(contexto.series[0]);

    expect(component.arancelTipoId()).toBe(1);
    expect(component.becaPorcentaje()).toBe(50);
    expect(component.becaResolucion()).toBe('ETEC');
    expect(component.becaFecha()).toBe('2026-04-01');
    expect(crear).toHaveBeenCalledWith(
      expect.objectContaining({
        arancelTipoId: 1,
        chequeraSerieId: 1865,
        becaPorcentaje: 0.5,
      }),
    );
  });

  it('no arrastra la beca al cambiar de persona o de lectivo', () => {
    const persona = {
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 1,
      apellido: 'González',
      nombre: 'Manuel',
    };
    component.lectivoId.set(38);
    component.elegirPersona(persona);
    crear.mockReturnValueOnce(of({ ...borrador, becaPorcentaje: 0.5, becaResolucion: 'ETEC' }));
    component.usarSerie(contexto.series[0]);
    expect(component.becaPorcentaje()).toBe(50);

    component.elegirPersona({
      uniqueId: 2,
      personaId: '49024731',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Ana',
    });
    expect(component.becaPorcentaje()).toBe(0);
    expect(component.becaResolucion()).toBe('');
    expect(component.calculaBeca()).toBe(false);

    crear.mockReturnValueOnce(of({ ...borrador, becaPorcentaje: 0.5, becaResolucion: 'ETEC' }));
    component.usarSerie(contexto.series[0]);
    expect(component.becaPorcentaje()).toBe(50);

    component.cambiarLectivo('37');
    expect(component.becaPorcentaje()).toBe(0);
  });

  it('reiniciar deja la beca en cero', () => {
    component.lectivoId.set(38);
    component.elegirPersona({
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 1,
      apellido: 'González',
      nombre: 'Manuel',
    });
    crear.mockReturnValueOnce(of({ ...borrador, becaPorcentaje: 0.5 }));
    component.usarSerie(contexto.series[0]);
    expect(component.becaPorcentaje()).toBe(50);

    component.reiniciar();

    expect(component.becaPorcentaje()).toBe(0);
    expect(component.calculaBeca()).toBe(false);
  });

  it('crea una chequera nueva sin heredar la beca de la serie anterior', () => {
    component.lectivoId.set(38);
    component.elegirPersona({
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 1,
      apellido: 'González',
      nombre: 'Manuel',
    });
    crear.mockReturnValueOnce(of({ ...borrador, becaPorcentaje: 0.5, becaResolucion: 'ETEC' }));
    component.usarSerie(contexto.series[0]);
    expect(component.becaPorcentaje()).toBe(50);

    component.facultadNueva.set(5);
    component.tipoNueva.set(2);
    crear.mockClear();
    component.crearNueva();

    expect(crear).toHaveBeenCalledWith(
      expect.objectContaining({
        chequeraSerieId: null,
        becaPorcentaje: 0,
        calculaBeca: false,
      }),
    );
  });

  it('un borrador viejo no pisa los mails actuales del domicilio', () => {
    component.lectivoId.set(38);
    component.elegirPersona({
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 1,
      apellido: 'González',
      nombre: 'Manuel',
    });
    crear.mockReturnValueOnce(
      of({
        ...borrador,
        emailPersonal: 'viejo@example.com',
        emailInstitucional: 'viejo-inst@example.com',
      }),
    );

    component.usarSerie(contexto.series[0]);

    expect(component.emailPersonal()).toBe('manuel.gonzalez@gmail.com');
    expect(component.emailInstitucional()).toBe('manuel.gonzalez@um.edu.ar');
  });

  it('muestra el curso resuelto como dato, sin pedirlo por input', () => {
    component.paso.set(2);
    component.borrador.set(borrador);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="curso-resuelto"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('input[type="number"][data-testid="curso"]')).toBeNull();
  });

  it('destaca el paso actual del wizard', () => {
    const activo = fixture.nativeElement.querySelector('[aria-current="step"]');
    expect(activo?.textContent).toContain('Persona y chequera');
    expect(fixture.nativeElement.querySelectorAll('[aria-current="step"]').length).toBe(1);
    expect(
      fixture.nativeElement.querySelector('[data-testid="paso-actual"]')?.textContent,
    ).toContain('Paso 1 de 4');

    component.paso.set(3);
    fixture.detectChanges();

    const nuevo = fixture.nativeElement.querySelector('[aria-current="step"]');
    expect(nuevo?.textContent).toContain('Confirmación');
    expect(
      fixture.nativeElement.querySelector('[data-testid="paso-actual"]')?.textContent,
    ).toContain('Paso 3 de 4');
  });

  it('muestra el mail institucional del domicilio en el paso 1', () => {
    component.elegirPersona({
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 1,
      apellido: 'González',
      nombre: 'Manuel',
    });
    fixture.detectChanges();

    const institucional = fixture.nativeElement.querySelector(
      '[data-testid="mail-institucional"]',
    ) as HTMLElement | null;
    expect(institucional).not.toBeNull();
    expect(institucional?.textContent).toContain('manuel.gonzalez@um.edu.ar');
    expect(fixture.nativeElement.textContent).toContain('Mail institucional');
  });

  it('en la confirmación muestra los nombres de facultad, tipo de chequera y alternativa', () => {
    component.paso.set(3);
    component.borrador.set(borrador);
    component.alternativaId.set(2);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Ingeniería');
    expect(texto).toContain('Cuota');
    expect(texto).toContain('Pago anual');
    expect(texto).not.toContain('facultad 5');
    expect(texto).not.toContain('tipo 2');
  });

  it('muestra y suma sólo las cuotas de la alternativa elegida', () => {
    const cuotaVisa: BorradorCuota = {
      ...cuotaEditable,
      borradorCuotaId: 4,
      alternativaId: 2,
      importe1Borrador: 1500,
      importe2Borrador: 1500,
      importe3Borrador: 1500,
    };
    component.paso.set(2);
    component.alternativaId.set(2);
    component.borrador.set({ ...borrador, alternativaId: 2, cuotas: [cuotaEditable, cuotaVisa] });
    fixture.detectChanges();

    expect(component.total()).toBe(1500);
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('1.500,00');
    expect(fixture.nativeElement.textContent).not.toContain('1.000,00');
  });

  it('exige confirmar la alternativa antes de emitir y la envía confirmada', () => {
    component.paso.set(3);
    component.borrador.set(borrador);
    component.alternativaId.set(2);
    component.alternativaRevisada.set(false);
    fixture.detectChanges();

    const emitirChequera = () =>
      Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
        .find((boton) => boton.textContent?.trim() === 'Emitir chequera');

    expect(emitirChequera()?.disabled).toBe(true);
    component.emitir();
    expect(emitir).not.toHaveBeenCalled();
    expect(component.error()).toContain('Revise y confirme');

    component.alternativaRevisada.set(true);
    fixture.detectChanges();
    expect(emitirChequera()?.disabled).toBe(false);

    component.emitir();
    expect(emitir).toHaveBeenCalledWith(1, expect.objectContaining({ alternativaConfirmada: true }));
  });

  it('en la confirmación cae al código si el backend no envía los nombres', () => {
    component.paso.set(3);
    component.borrador.set({ ...borrador, facultadNombre: null, tipoChequeraNombre: null });
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('facultad 5');
    expect(texto).toContain('tipo 2');
  });

  it('en el paso 2 muestra facultad y tipo de chequera por nombre', () => {
    component.paso.set(2);
    component.borrador.set(borrador);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Ingeniería');
    expect(texto).toContain('Cuota');
    expect(texto).not.toContain('facultad 5');
    expect(texto).not.toContain('tipo 2');
  });

  it('no ofrece editar una cuota pagada o de baja', () => {
    component.paso.set(2);
    component.alternativaId.set(1);
    component.borrador.set({ ...borrador, cuotas: [cuotaEditable, cuotaPagada] });
    fixture.detectChanges();

    const noEditable = fixture.nativeElement.querySelector(
      '[data-testid="cuota-1-1-2-no-editable"]',
    );
    expect(noEditable).not.toBeNull();
    expect(noEditable?.textContent).toContain('No modificable');
    expect(fixture.nativeElement.querySelector('[data-testid="cuota-1-1-1-no-editable"]')).toBeNull();

    const botones = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).filter((boton) => boton.textContent?.trim() === 'Editar');
    expect(botones.length).toBe(1);
  });

  it('ignora la selección de una cuota no editable', () => {
    component.paso.set(2);
    component.borrador.set({ ...borrador, cuotas: [cuotaEditable, cuotaPagada] });
    fixture.detectChanges();

    component.seleccionarCuota(cuotaPagada);

    expect(component.cuotaSeleccionada()).toBeNull();
    expect(component.error()).toContain('no se puede modificar');
  });

  it('ofrece aplicar P.A. en una cuota manual no editable', () => {
    component.paso.set(2);
    component.alternativaId.set(1);
    component.borrador.set({ ...borrador, cuotas: [cuotaEditable, cuotaManual] });
    fixture.detectChanges();

    const accion = fixture.nativeElement.querySelector(
      '[data-testid="cuota-1-1-3-aplicar-politica"]',
    );
    expect(accion).not.toBeNull();
    expect(accion?.textContent).toContain('Aplicar P.A.');
    expect(fixture.nativeElement.querySelector('[data-testid="cuota-1-1-3-no-editable"]')).toBeNull();
  });

  it('con permiso muestra Editar y Aplicar P.A. en una cuota bloqueada', () => {
    component.paso.set(2);
    component.alternativaId.set(1);
    component.contexto.set({
      ...contexto,
      permisos: { ...contexto.permisos, puedeEditarImportes: true },
    });
    component.borrador.set({ ...borrador, cuotas: [cuotaManual] });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="cuota-1-1-3-aplicar-politica"]'),
    ).not.toBeNull();
    const editar = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).filter((boton) => boton.textContent?.trim() === 'Editar');
    expect(editar.length).toBe(1);
    expect(fixture.nativeElement.querySelector('[data-testid="cuota-1-1-3-no-editable"]')).toBeNull();
  });

  it('con permiso permite seleccionar una cuota bloqueada', () => {
    component.contexto.set({
      ...contexto,
      permisos: { ...contexto.permisos, puedeEditarImportes: true },
    });
    component.borrador.set({ ...borrador, cuotas: [cuotaManual] });

    component.seleccionarCuota(cuotaManual);

    expect(component.cuotaSeleccionada()).toBe(cuotaManual);
  });

  it('pide confirmación antes de guardar una cuota bloqueada con permiso', () => {
    component.contexto.set({
      ...contexto,
      permisos: { ...contexto.permisos, puedeEditarImportes: true },
    });
    component.borrador.set({ ...borrador, cuotas: [cuotaManual] });
    component.seleccionarCuota(cuotaManual);
    component.editImporte1.set(1500);

    component.aplicarCambiosCuota();

    expect(component.edicionPendiente()).toBe(cuotaManual);
    expect(actualizar).not.toHaveBeenCalled();

    component.confirmarEdicion();

    expect(component.edicionPendiente()).toBeNull();
    expect(actualizar).toHaveBeenCalledTimes(1);
  });

  it('no pide confirmación para una cuota editable', () => {
    component.borrador.set({ ...borrador, cuotas: [cuotaEditable] });
    component.seleccionarCuota(cuotaEditable);
    component.editImporte1.set(1500);

    component.aplicarCambiosCuota();

    expect(component.edicionPendiente()).toBeNull();
    expect(actualizar).toHaveBeenCalledTimes(1);
  });

  it('no ofrece aplicar P.A. en una cuota pagada', () => {
    component.paso.set(2);
    component.alternativaId.set(1);
    component.borrador.set({ ...borrador, cuotas: [cuotaPagada] });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="cuota-1-1-2-aplicar-politica"]'),
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="cuota-1-1-2-no-editable"]'),
    ).not.toBeNull();
  });

  it('abre el modal de confirmación al aplicar P.A. sobre una cuota manual', () => {
    component.borrador.set({ ...borrador, cuotas: [cuotaManual] });

    component.aplicarPolitica(cuotaManual);

    expect(component.politicaPendiente()).toBe(cuotaManual);
    expect(politica).not.toHaveBeenCalled();
  });

  it('no aplica P.A. si se cancela la confirmación', () => {
    component.borrador.set({ ...borrador, cuotas: [cuotaManual] });
    component.aplicarPolitica(cuotaManual);

    component.cancelarPolitica();

    expect(component.politicaPendiente()).toBeNull();
    expect(politica).not.toHaveBeenCalled();
  });

  it('aplica P.A. al confirmar una cuota manual', () => {
    component.borrador.set({ ...borrador, cuotas: [cuotaManual] });
    component.aplicarPolitica(cuotaManual);

    component.confirmarPolitica();

    expect(component.politicaPendiente()).toBeNull();
    expect(politica).toHaveBeenCalledWith(1, 1, 1, 3);
  });

  it('aplica P.A. sin confirmación en una cuota no manual', () => {
    component.borrador.set({ ...borrador, cuotas: [cuotaEditable] });

    component.aplicarPolitica(cuotaEditable);

    expect(component.politicaPendiente()).toBeNull();
    expect(politica).toHaveBeenCalledWith(1, 1, 1, 1);
  });

  it('arma el detalle del modal con importe y vencimientos', () => {
    component.borrador.set({ ...borrador, cuotas: [cuotaManual] });
    component.aplicarPolitica(cuotaManual);

    expect(component.politicaDetalle()).toEqual(
      expect.objectContaining({
        clave: '1.1.3',
        periodo: '3/2026',
        importe3: '1.200,00',
        vencimiento3: '2026-03-26',
      }),
    );
    expect(component.politicaDetalle()?.nuevoVencimiento3).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('abre la modal de referencia si no hay referencia y hay permiso', () => {
    politicaPreview.mockReturnValueOnce(
      of({
        requiereSeleccionReferencia: true,
        puedeElegirReferencia: true,
        motivo: 'SIN_REFERENCIA',
        referenciaActual: {
          chequeraCuotaId: null,
          key: null,
          regla: 'SIN_REFERENCIA',
          origen: 'SIN_REFERENCIA',
          valor: 0,
        },
        tiposReferencia: [
          {
            tipoChequeraId: 519,
            nombre: 'Tipo 519',
            sede: 'Mendoza',
            alternativaId: 1,
            valor: 211500,
            disponible: true,
          },
        ],
      }),
    );
    component.borrador.set({ ...borrador, cuotas: [cuotaEditable] });

    component.aplicarPolitica(cuotaEditable);

    expect(component.referenciaPendiente()).toBe(cuotaEditable);
    expect(component.referenciaPreview()?.tiposReferencia.length).toBe(1);
    expect(politica).not.toHaveBeenCalled();
    expect(politicaConReferencia).not.toHaveBeenCalled();
  });

  it('aplica P.A. con el tipo de referencia elegido', () => {
    politicaPreview.mockReturnValueOnce(
      of({
        requiereSeleccionReferencia: true,
        puedeElegirReferencia: true,
        motivo: 'SIN_REFERENCIA',
        referenciaActual: {
          chequeraCuotaId: null,
          key: null,
          regla: 'SIN_REFERENCIA',
          origen: 'SIN_REFERENCIA',
          valor: 0,
        },
        tiposReferencia: [
          {
            tipoChequeraId: 519,
            nombre: 'Tipo 519',
            sede: 'Mendoza',
            alternativaId: 1,
            valor: 211500,
            disponible: true,
          },
        ],
      }),
    );
    component.borrador.set({ ...borrador, cuotas: [cuotaEditable] });
    component.aplicarPolitica(cuotaEditable);

    component.confirmarReferencia(519);

    expect(component.referenciaPendiente()).toBeNull();
    expect(politicaConReferencia).toHaveBeenCalledWith(1, 1, 1, 1, 519);
    expect(politica).not.toHaveBeenCalled();
  });

  it('no abre la modal de referencia si el usuario no tiene permiso', () => {
    politicaPreview.mockReturnValueOnce(
      of({
        requiereSeleccionReferencia: true,
        puedeElegirReferencia: false,
        motivo: 'SIN_REFERENCIA',
        referenciaActual: {
          chequeraCuotaId: null,
          key: null,
          regla: 'SIN_REFERENCIA',
          origen: 'SIN_REFERENCIA',
          valor: 0,
        },
        tiposReferencia: [],
      }),
    );
    component.borrador.set({ ...borrador, cuotas: [cuotaEditable] });

    component.aplicarPolitica(cuotaEditable);

    expect(component.referenciaPendiente()).toBeNull();
    expect(component.error()).toContain('permiso');
    expect(politica).not.toHaveBeenCalled();
  });

  it('no aplica P.A. si se cancela la referencia manual', () => {
    politicaPreview.mockReturnValueOnce(
      of({
        requiereSeleccionReferencia: true,
        puedeElegirReferencia: true,
        motivo: 'SIN_REFERENCIA',
        referenciaActual: {
          chequeraCuotaId: null,
          key: null,
          regla: 'SIN_REFERENCIA',
          origen: 'SIN_REFERENCIA',
          valor: 0,
        },
        tiposReferencia: [
          {
            tipoChequeraId: 519,
            nombre: 'Tipo 519',
            sede: 'Mendoza',
            alternativaId: 1,
            valor: 211500,
            disponible: true,
          },
        ],
      }),
    );
    component.borrador.set({ ...borrador, cuotas: [cuotaEditable] });
    component.aplicarPolitica(cuotaEditable);

    component.cancelarReferencia();

    expect(component.referenciaPendiente()).toBeNull();
    expect(politica).not.toHaveBeenCalled();
    expect(politicaConReferencia).not.toHaveBeenCalled();
  });

  it('arranca con el código de barras destildado', () => {
    expect(component.incluyeBarras()).toBe(false);

    component.paso.set(2);
    component.borrador.set({ ...borrador, incluyeBarras: false });
    fixture.detectChanges();

    const checkbox = fixture.nativeElement.querySelector(
      '[data-testid="incluye-barras"]',
    ) as HTMLInputElement | null;
    expect(checkbox).not.toBeNull();
    expect(checkbox?.checked).toBe(false);
  });

  it('avisa al salir sólo con un borrador abierto a medio completar', () => {
    expect(component.hayCambiosSinGuardar()).toBe(false);

    component.paso.set(2);
    component.borrador.set(borrador);
    expect(component.hayCambiosSinGuardar()).toBe(true);

    component.paso.set(4);
    expect(component.hayCambiosSinGuardar()).toBe(false);

    component.paso.set(3);
    component.borrador.set({ ...borrador, estado: 'EMITIDO' });
    expect(component.hayCambiosSinGuardar()).toBe(false);
  });

  it('muestra la última emisión y bloquea las chequeras dadas de baja', () => {
    component.elegirPersona({
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 1,
      apellido: 'González',
      nombre: 'Manuel',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Última emisión');
    expect(fixture.nativeElement.querySelector('[data-testid="serie-10-accion"]')).not.toBeNull();

    const estadoBaja = fixture.nativeElement.querySelector('[data-testid="serie-11-estado"]');
    expect(estadoBaja?.textContent).toContain('Baja');
    expect(fixture.nativeElement.textContent).toContain('Baja por cambio de carrera');
    expect(fixture.nativeElement.querySelector('[data-testid="serie-11-accion"]')).toBeNull();
  });

  it('ofrece el campo de documento junto al buscador', () => {
    expect(fixture.nativeElement.querySelector('ui-persona-exacta')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('ui-buscador-persona')).not.toBeNull();
  });

  it('al elegir la persona por documento la carga igual que el buscador', () => {
    component.lectivoId.set(38);

    component.elegirPersona({
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 1,
      apellido: 'González',
      nombre: 'Manuel',
    });

    expect(component.texto()).toBe('González, Manuel');
    expect(component.persona()?.personaId).toBe('49024730');
    expect(contextoEmision).toHaveBeenCalledWith(49024730, 1, 38);
  });

  describe('envío del correo', () => {
    const resultado: ResultadoEmision = {
      chequeraId: 331541,
      facultadId: 15,
      tipoChequeraId: 400,
      chequeraSerieId: 1567,
      alternativaId: 1,
      numeroNuevo: true,
      estabaPagada: false,
      borradorEstado: 'EMITIDA',
      auditoriaId: 'aud-1',
      avisos: [],
    };

    it('manda el primer envío sin preguntar', () => {
      const confirmar = vi.spyOn(window, 'confirm');
      component.resultado.set(resultado);

      component.enviarCorreo();

      expect(confirmar).not.toHaveBeenCalled();
      expect(enviarCorreo).toHaveBeenCalledTimes(1);
      expect(enviarCorreo.mock.calls[0][0]).toEqual(resultado);
      confirmar.mockRestore();
    });

    it('pide confirmación antes de reenviar y no manda si se cancela', () => {
      const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
      component.resultado.set(resultado);
      component.emailEnviado.set('Solicitud de envío en proceso.');

      component.enviarCorreo();

      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(enviarCorreo).not.toHaveBeenCalled();
      confirmar.mockRestore();
    });

    it('reenvía cuando el operador confirma', () => {
      const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
      component.resultado.set(resultado);
      component.emailEnviado.set('Solicitud de envío en proceso.');

      component.enviarCorreo();

      expect(enviarCorreo).toHaveBeenCalledTimes(1);
      confirmar.mockRestore();
    });
  });
});
