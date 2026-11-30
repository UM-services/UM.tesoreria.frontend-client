import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EnvioService } from '../envio/data-access/envio.service';
import { BandejaEnvioService } from './data-access/bandeja.service';
import { BandejaEnvioComponent } from './bandeja';
import { BandejaEnvioResumen } from './models/bandeja.models';

const resumen: BandejaEnvioResumen = {
  lectivoId: 37,
  facultadId: 2,
  geograficaId: 1,
  total: 10,
  enviadas: 7,
  pendientes: 2,
  sinCorreo: 1,
  fallidas: 1,
  omitidas: 0,
  ultimoEnvio: '2026-11-29T10:15:00-03:00',
  jobId: 12,
  jobEstado: 'EN_PROCESO',
};

const item = {
  chequeraId: 342038,
  numero: '2/520/446',
  facultadId: 2,
  tipoChequeraId: 520,
  chequeraSerieId: 446,
  geograficaId: 1,
  personaId: 1001,
  documentoId: 1,
  personaNombre: 'ABALLAY MURUA, Luna Martina',
  tipoChequera: 'Matrícula y Arancel',
  emailPersonal: 'aballayluna@gmail.com',
  emailInstitucional: null,
  emailPersonalValido: true,
  emailInstitucionalValido: false,
  estado: 'PENDIENTE' as const,
  motivo: null,
  fechaEnvio: null,
  origen: null,
  intentos: 0,
  ultimoError: null,
};

describe('BandejaEnvioComponent', () => {
  let fixture: ComponentFixture<BandejaEnvioComponent>;
  let bandeja: { resumen: ReturnType<typeof vi.fn>; items: ReturnType<typeof vi.fn> };
  let envio: {
    lectivos: ReturnType<typeof vi.fn>;
    sedes: ReturnType<typeof vi.fn>;
    facultades: ReturnType<typeof vi.fn>;
  };

  const crear = async () => {
    TestBed.configureTestingModule({
      imports: [BandejaEnvioComponent],
      providers: [
        provideRouter([]),
        { provide: BandejaEnvioService, useValue: bandeja },
        { provide: EnvioService, useValue: envio },
      ],
    });
    fixture = TestBed.createComponent(BandejaEnvioComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(() => {
    bandeja = {
      resumen: vi.fn(() => of([resumen])),
      items: vi.fn(() =>
        of({ items: [item], page: 0, size: 25, totalElements: 1, totalPages: 1 }),
      ),
    };
    envio = {
      lectivos: vi.fn(() => of([{ lectivoId: 37, nombre: '2026' }])),
      sedes: vi.fn(() => of([{ geograficaId: 1, nombre: 'Central' }])),
      facultades: vi.fn(() => of([{ facultadId: 2, nombre: 'Ingeniería' }])),
    };
  });

  it('carga el resumen del primer lectivo al iniciar', async () => {
    await crear();

    expect(bandeja.resumen).toHaveBeenCalledWith({
      lectivoId: 37,
      facultadId: null,
      geograficaId: null,
    });
    expect(fixture.nativeElement.textContent).toContain('Ingeniería');
    expect(fixture.nativeElement.textContent).toContain('Central');
  });

  it('al ver el detalle consulta la primera página del alcance', async () => {
    await crear();

    const componente = fixture.componentInstance;
    componente.verDetalle(resumen);
    fixture.detectChanges();

    expect(bandeja.items).toHaveBeenCalledWith({
      lectivoId: 37,
      facultadId: 2,
      geograficaId: 1,
      estado: null,
      texto: null,
      page: 0,
      size: 25,
    });
    expect(fixture.nativeElement.textContent).toContain('ABALLAY MURUA, Luna Martina');
  });

  it('filtra el detalle por estado', async () => {
    await crear();

    const componente = fixture.componentInstance;
    componente.verDetalle(resumen);
    componente.cambiarEstado('FALLIDA');
    fixture.detectChanges();

    expect(bandeja.items).toHaveBeenLastCalledWith(
      expect.objectContaining({ estado: 'FALLIDA', page: 0 }),
    );
  });

  it('no pide el detalle hasta que hay alcance seleccionado', async () => {
    await crear();

    expect(bandeja.items).not.toHaveBeenCalled();
  });
});
