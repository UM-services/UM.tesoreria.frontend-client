import { HttpErrorResponse } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { fecha as formatearFecha } from '@tesoreria/shared-api';
import {
  BuscadorPersonaComponent,
  FechaPipe,
  PersonaBusqueda,
  PersonaExactaComponent,
  PermisoDirective,
} from '@tesoreria/ui-layout';
import { forkJoin } from 'rxjs';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';
import { FacturacionElectronicaService } from '../data-access/facturacion-electronica.service';
import {
  CONDICIONES_IVA,
  ChequeraSerieConBaja,
  ChequeraSerieFacturacion,
  DelegacionFacturacionElectronica,
  DomicilioFacturacion,
  DocumentoOpcion,
  EstadoEnvioFacturacion,
  LectivoOpcion,
  PagoFacturacionElectronica,
  PersonaBusqueda as PersonaFacturacion,
  ReciboFacturacionElectronica,
  ResumenEnvioFacturacion,
} from '../models/facturacion-electronica.models';

@Component({
  selector: 'app-facturacion-electronica',
  standalone: true,
  imports: [
    RouterModule,
    BuscadorPersonaComponent,
    PersonaExactaComponent,
    PermisoDirective,
    DecimalPipe,
    FechaPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './facturacion-electronica.html',
})
export class FacturacionElectronicaComponent {
  private readonly servicio = inject(FacturacionElectronicaService);

  readonly condicionesIva = CONDICIONES_IVA;

  readonly texto = signal('');
  readonly persona = signal<PersonaFacturacion | null>(null);
  readonly documentos = signal<DocumentoOpcion[]>([]);
  readonly lectivos = signal<LectivoOpcion[]>([]);
  readonly lectivoId = signal<number | null>(null);
  readonly mailPersonal = signal('');
  readonly mailInstitucional = signal('');

  readonly numero = signal('');
  readonly idMercadoPago = signal('');
  readonly series = signal<ChequeraSerieConBaja[]>([]);
  readonly seleccionada = signal<ChequeraSerieFacturacion | null>(null);

  readonly delegacion = signal<DelegacionFacturacionElectronica | null>(null);
  readonly cuit = signal('');
  readonly razonSocial = signal('');
  readonly domicilio = signal('');
  readonly email = signal('');
  readonly condicionIva = signal('');
  readonly emailInvalido = signal(false);

  readonly recibos = signal<ReciboFacturacionElectronica[]>([]);
  readonly pagos = signal<PagoFacturacionElectronica[]>([]);
  readonly resumenEnvio = signal<ResumenEnvioFacturacion | null>(null);
  readonly reciboSeleccionado = signal<ReciboFacturacionElectronica | null>(null);

  readonly cargando = signal(false);
  readonly procesando = signal(false);
  readonly enviando = signal(false);
  readonly cargandoPdf = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  readonly documentoNombre = computed(() => {
    const persona = this.persona();
    if (!persona) {
      return '';
    }
    return (
      this.documentos().find((documento) => documento.documentoId === persona.documentoId)?.nombre ??
      String(persona.documentoId)
    );
  });

  constructor() {
    this.servicio.lectivos().subscribe({
      next: (lectivos) => {
        this.lectivos.set(lectivos);
        if (this.lectivoId() === null && lectivos.length > 0) {
          this.lectivoId.set(lectivos[0].lectivoId);
        }
      },
      error: () => {
        // El combo queda vacío; la búsqueda por número/MP fija el lectivo de la serie.
      },
    });
    this.servicio.documentos().subscribe({
      next: (documentos) => this.documentos.set(documentos),
      error: () => {
        // Si falla el catálogo, se muestra el documentoId.
      },
    });
    this.cargarResumenEnvio();
  }

  elegirPersona(persona: PersonaBusqueda): void {
    this.persona.set(persona);
    this.limpiarChequerasYDetalle();
    this.error.set(null);
    this.aviso.set(null);
    this.cargarDomicilio(persona);
    if (this.lectivoId() !== null) {
      this.cargarChequeras();
    }
  }

  cambiarLectivo(valor: string): void {
    const lectivoId = valor ? Number(valor) : null;
    this.lectivoId.set(lectivoId);
    this.error.set(null);
    this.aviso.set(null);
    this.limpiarChequerasYDetalle();
    if (this.persona() && lectivoId !== null) {
      this.cargarChequeras();
    }
  }

  cambiarNumero(valor: string): void {
    this.numero.set(valor);
  }

  buscarPorNumero(): void {
    const partes = this.numero()
      .trim()
      .split('/')
      .map((parte) => parte.trim());
    if (partes.length !== 3 || partes.some((parte) => !/^\d+$/.test(parte))) {
      return;
    }
    const [facultadId, tipoChequeraId, chequeraSerieId] = partes.map((parte) => Number(parte));
    this.error.set(null);
    this.aviso.set(null);
    this.cargando.set(true);
    this.servicio.seriePorNumero(facultadId, tipoChequeraId, chequeraSerieId).subscribe({
      next: (serie) => this.cargarSerieBuscada(serie),
      error: (error) => {
        this.cargando.set(false);
        if (error instanceof HttpErrorResponse && error.status === 400) {
          this.error.set('ERROR: Chequera NO Existe');
          this.numero.set('');
          return;
        }
        this.error.set(this.mensaje(error));
      },
    });
  }

  buscarPorMercadoPago(): void {
    const id = this.idMercadoPago().trim();
    if (!id) {
      return;
    }
    this.error.set(null);
    this.aviso.set(null);
    this.cargando.set(true);
    this.servicio.pagoPorMercadoPago(id).subscribe({
      next: (pago) => {
        if (!pago) {
          this.cargando.set(false);
          this.limpiarChequerasYDetalle();
          return;
        }
        this.servicio
          .seriePorNumero(pago.facultadId, pago.tipoChequeraId, pago.chequeraSerieId)
          .subscribe({
            next: (serie) => {
              this.numero.set(
                `${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}`,
              );
              this.cargarSerieBuscada(serie);
            },
            error: (error) => {
              this.cargando.set(false);
              if (error instanceof HttpErrorResponse && error.status === 400) {
                this.error.set('ERROR: Chequera NO Existe');
                this.numero.set('');
                return;
              }
              this.error.set(this.mensaje(error));
            },
          });
      },
      error: (error) => {
        this.cargando.set(false);
        this.error.set(this.mensaje(error));
      },
    });
  }

  seleccionarChequera(serie: ChequeraSerieFacturacion): void {
    this.seleccionada.set(serie);
    this.delegacion.set(null);
    this.limpiarCamposDelegacion();
    this.recibos.set([]);
    this.pagos.set([]);
    this.reciboSeleccionado.set(null);
    this.error.set(null);
    this.aviso.set(null);
    this.cargando.set(true);
    this.servicio.detalle(serie).subscribe({
      next: (detalle) => {
        this.aplicarDelegacion(detalle.delegacion);
        this.recibos.set(detalle.recibos ?? []);
        this.pagos.set(detalle.pagos ?? []);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.error.set(this.mensaje(error));
      },
    });
  }

  emailAlSalir(): void {
    const valor = this.email().trim();
    if (valor === '') {
      this.emailInvalido.set(false);
      return;
    }
    this.servicio.validarEmail(valor).subscribe({
      next: (valido) => this.emailInvalido.set(!valido),
      error: () => this.emailInvalido.set(true),
    });
  }

  delegar(): void {
    if (this.procesando()) {
      return;
    }
    const serie = this.seleccionada();
    if (!serie) {
      return;
    }
    if (!this.condicionIva().trim()) {
      this.error.set('ERROR: Falta Condición IVA');
      return;
    }
    const email = this.email().trim();
    if (email !== '') {
      this.procesando.set(true);
      this.servicio.validarEmail(email).subscribe({
        next: (valido) => {
          if (!valido) {
            this.error.set('ERROR: e-mail NO Válido');
            this.procesando.set(false);
            return;
          }
          this.enviarDelegacion(serie, email);
        },
        error: () => {
          this.error.set('ERROR: e-mail NO Válido');
          this.procesando.set(false);
        },
      });
      return;
    }
    this.enviarDelegacion(serie, email);
  }

  eliminarDelegacion(): void {
    if (this.procesando()) {
      return;
    }
    const serie = this.seleccionada();
    if (!serie) {
      return;
    }
    if (!this.delegacion()?.chequeraFacturacionElectronicaId) {
      this.error.set('ERROR: SIN Datos');
      return;
    }
    if (!globalThis.confirm('¿Eliminar los datos fiscales de facturación electrónica?')) {
      return;
    }
    this.procesando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio.eliminarDelegacion(serie).subscribe({
      next: () => {
        this.delegacion.set(null);
        this.limpiarCamposDelegacion();
        this.aviso.set('Eliminado . . .');
        this.procesando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.procesando.set(false);
      },
    });
  }

  seleccionarRecibo(recibo: ReciboFacturacionElectronica): void {
    this.reciboSeleccionado.set(recibo);
  }

  tieneFactura(chequeraPagoId: number): boolean {
    return this.recibos().some((recibo) => recibo.chequeraPagoId === chequeraPagoId);
  }

  /**
   * Las fechas de recibos, pagos y vencimientos son días calendario guardados a medianoche
   * UTC. Se formatean desde el texto ISO sin pasar por `Date`, para no correrlas a las
   * 21:00 del día anterior en la zona horaria del navegador.
   */
  fecha(valor: string | null | undefined): string {
    return formatearFecha(valor);
  }

  estadoEnvioEtiqueta(estado: EstadoEnvioFacturacion | null | undefined): string {
    switch (estado) {
      case 'PENDIENTE':
        return 'Pendiente';
      case 'ENVIANDO':
        return 'Enviando';
      case 'ENVIADA':
        return 'Enviada';
      case 'ERROR_TRANSITORIO':
        return 'Error transitorio';
      case 'ERROR_DEFINITIVO':
        return 'Error definitivo';
      default:
        return '—';
    }
  }

  esErrorEnvio(estado: EstadoEnvioFacturacion | null | undefined): boolean {
    return estado === 'ERROR_TRANSITORIO' || estado === 'ERROR_DEFINITIVO';
  }

  puedeEnviarSeleccionado(): boolean {
    const recibo = this.reciboSeleccionado();
    return !!recibo && recibo.estadoEnvio !== 'ENVIANDO' && !this.enviando();
  }

  textoEnviar(): string {
    if (this.enviando()) {
      return 'Enviando…';
    }
    const estado = this.reciboSeleccionado()?.estadoEnvio;
    return estado === 'ENVIADA' || this.esErrorEnvio(estado) ? 'Reenviar' : 'Enviar';
  }

  cargarResumenEnvio(): void {
    this.servicio.resumenEnvios().subscribe({
      next: (resumen) => this.resumenEnvio.set(resumen),
      error: () => this.resumenEnvio.set(null),
    });
  }

  enviarSeleccionado(): void {
    const recibo = this.reciboSeleccionado();
    const serie = this.seleccionada();
    if (!recibo || !serie || this.enviando() || recibo.estadoEnvio === 'ENVIANDO') {
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio.enviarRecibo(recibo.facturacionElectronicaId).subscribe({
      next: (respuesta) => {
        this.aviso.set(respuesta.mensaje);
        this.enviando.set(false);
        this.recargarRecibosYPagos(serie);
        this.cargarResumenEnvio();
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.enviando.set(false);
      },
    });
  }

  verSeleccionado(): void {
    const recibo = this.reciboSeleccionado();
    if (!recibo || this.cargandoPdf()) {
      return;
    }
    this.cargandoPdf.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio.pdfRecibo(recibo.facturacionElectronicaId).subscribe({
      next: (respuesta) => {
        if (respuesta.body) {
          descargarBlob(
            respuesta.body,
            `recibo-${recibo.facturacionElectronicaId}.pdf`,
            respuesta.headers.get('Content-Disposition'),
          );
        } else {
          this.aviso.set('El recibo no tiene un PDF disponible.');
        }
        this.cargandoPdf.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.cargandoPdf.set(false);
      },
    });
  }

  private cargarSerieBuscada(serie: ChequeraSerieFacturacion): void {
    this.servicio.personaPorDocumento(String(serie.personaId)).subscribe({
      next: (persona) => {
        this.texto.set(`${persona.apellido}, ${persona.nombre}`);
        this.persona.set(persona);
        this.limpiarChequerasYDetalle();
        this.error.set(null);
        this.aviso.set(null);
        this.cargarDomicilio(persona);
        this.lectivoId.set(serie.lectivoId);
        this.cargarChequeras({
          facultadId: serie.facultadId,
          tipoChequeraId: serie.tipoChequeraId,
          chequeraSerieId: serie.chequeraSerieId,
        });
      },
      error: (error) => {
        this.cargando.set(false);
        this.error.set(this.mensaje(error));
      },
    });
  }

  private cargarDomicilio(persona: PersonaFacturacion): void {
    this.mailPersonal.set('');
    this.mailInstitucional.set('');
    this.servicio.domicilio(Number(persona.personaId), persona.documentoId).subscribe({
      next: (domicilio: DomicilioFacturacion) => {
        this.mailPersonal.set(domicilio?.emailPersonal ?? '');
        this.mailInstitucional.set(domicilio?.emailInstitucional ?? '');
      },
      error: () => {
        this.mailPersonal.set('');
        this.mailInstitucional.set('');
      },
    });
  }

  private cargarChequeras(seleccionar?: {
    facultadId: number;
    tipoChequeraId: number;
    chequeraSerieId: number;
  }): void {
    const persona = this.persona();
    const lectivoId = this.lectivoId();
    if (!persona || lectivoId === null) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.servicio
      .seriesPorPersonaLectivo(persona.personaId, persona.documentoId, lectivoId)
      .subscribe({
        next: (series) => {
          if (series.length === 0) {
            this.series.set([]);
            this.cargando.set(false);
            return;
          }
          forkJoin(series.map((serie) => this.servicio.baja(serie))).subscribe({
            next: (bajas) => {
              this.series.set(series.map((serie, index) => ({ serie, baja: bajas[index] })));
              this.cargando.set(false);
              if (seleccionar) {
                const encontrada = this.series().find(
                  (item) =>
                    item.serie.facultadId === seleccionar.facultadId &&
                    item.serie.tipoChequeraId === seleccionar.tipoChequeraId &&
                    item.serie.chequeraSerieId === seleccionar.chequeraSerieId,
                );
                if (encontrada) {
                  this.seleccionarChequera(encontrada.serie);
                }
              }
            },
            error: (error) => {
              this.cargando.set(false);
              this.error.set(this.mensaje(error));
            },
          });
        },
        error: (error) => {
          this.cargando.set(false);
          this.series.set([]);
          this.error.set(this.mensaje(error));
        },
      });
  }

  private enviarDelegacion(serie: ChequeraSerieFacturacion, email: string): void {
    if (
      !globalThis.confirm(
        '¿Guardar los datos fiscales de facturación electrónica de esta chequera?',
      )
    ) {
      this.procesando.set(false);
      return;
    }
    this.procesando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio
      .guardarDelegacion(serie, {
        cuit: this.cuit(),
        razonSocial: this.razonSocial(),
        domicilio: this.domicilio(),
        email,
        condicionIva: this.condicionIva(),
      })
      .subscribe({
        next: (delegacion) => {
          this.aplicarDelegacion(delegacion);
          this.aviso.set('Datos fiscales guardados.');
          this.procesando.set(false);
        },
        error: (error) => {
          this.error.set(this.mensaje(error));
          this.procesando.set(false);
        },
      });
  }

  private recargarRecibosYPagos(serie: ChequeraSerieFacturacion): void {
    this.servicio.detalle(serie).subscribe({
      next: (detalle) => {
        const recibos = detalle.recibos ?? [];
        this.recibos.set(recibos);
        this.pagos.set(detalle.pagos ?? []);
        const seleccionadoId = this.reciboSeleccionado()?.facturacionElectronicaId;
        this.reciboSeleccionado.set(
          seleccionadoId == null
            ? null
            : (recibos.find(
                (recibo) => recibo.facturacionElectronicaId === seleccionadoId,
              ) ?? null),
        );
        this.cargarResumenEnvio();
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
      },
    });
  }

  private aplicarDelegacion(delegacion: DelegacionFacturacionElectronica | null): void {
    this.delegacion.set(delegacion);
    this.cuit.set(delegacion?.cuit ?? '');
    this.razonSocial.set(delegacion?.razonSocial ?? '');
    this.domicilio.set(delegacion?.domicilio ?? '');
    this.email.set(delegacion?.email ?? '');
    this.condicionIva.set(delegacion?.condicionIva ?? '');
    this.emailInvalido.set(false);
  }

  private limpiarCamposDelegacion(): void {
    this.cuit.set('');
    this.razonSocial.set('');
    this.domicilio.set('');
    this.email.set('');
    this.condicionIva.set('');
    this.emailInvalido.set(false);
  }

  private limpiarChequerasYDetalle(): void {
    this.series.set([]);
    this.seleccionada.set(null);
    this.delegacion.set(null);
    this.limpiarCamposDelegacion();
    this.recibos.set([]);
    this.pagos.set([]);
    this.reciboSeleccionado.set(null);
  }

  private mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'No tiene permisos para realizar esta operación.';
      }
      const detalle = error.error;
      if (typeof detalle === 'string' && detalle.trim().length > 0) {
        return detalle;
      }
      if (detalle && typeof detalle === 'object') {
        const cuerpo = detalle as { message?: unknown; detail?: unknown };
        if (typeof cuerpo.detail === 'string' && cuerpo.detail.trim()) {
          return cuerpo.detail;
        }
        if (typeof cuerpo.message === 'string' && cuerpo.message.trim()) {
          return cuerpo.message;
        }
      }
      return error.message;
    }
    return 'No se pudo completar la operación.';
  }
}
