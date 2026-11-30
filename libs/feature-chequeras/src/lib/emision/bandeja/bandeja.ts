import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { FechaPipe } from '@tesoreria/ui-layout';
import { EnvioService } from '../envio/data-access/envio.service';
import {
  EnvioFacultadOpcion,
  EnvioLectivoOpcion,
  EnvioSedeOpcion,
} from '../envio/models/envio.models';
import { BandejaEnvioService } from './data-access/bandeja.service';
import {
  BandejaEnvioEstado,
  BandejaEnvioItem,
  BandejaEnvioResumen,
  ESTADOS_BANDEJA,
  etiquetaEstado,
  etiquetaMotivo,
  etiquetaOrigen,
} from './models/bandeja.models';

const TAMANIO_PAGINA = 25;

/**
 * Bandeja de control de envíos de chequeras.
 *
 * Arriba, el resumen por facultad y sede (total, enviadas, pendientes, sin correo, fallidas y
 * omitidas); al elegir un alcance, el detalle paginado por chequera con el estado, el motivo, la
 * fecha y el origen del envío. La sede se acota en el core según el usuario.
 */
@Component({
  selector: 'app-bandeja-envio',
  standalone: true,
  imports: [RouterModule, FechaPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bandeja.html',
})
export class BandejaEnvioComponent implements OnInit {
  private readonly bandeja = inject(BandejaEnvioService);
  private readonly envio = inject(EnvioService);

  readonly lectivos = signal<EnvioLectivoOpcion[]>([]);
  readonly sedes = signal<EnvioSedeOpcion[]>([]);
  readonly facultades = signal<EnvioFacultadOpcion[]>([]);
  readonly estados = ESTADOS_BANDEJA;

  readonly lectivoId = signal<number | null>(null);
  readonly facultadId = signal<number | null>(null);
  readonly geograficaId = signal<number | null>(null);
  readonly estado = signal<BandejaEnvioEstado | ''>('');
  readonly texto = signal('');
  readonly textoAplicado = signal('');

  readonly resumen = signal<BandejaEnvioResumen[]>([]);
  readonly items = signal<BandejaEnvioItem[]>([]);
  readonly page = signal(0);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);

  readonly cargandoResumen = signal(false);
  readonly cargandoDetalle = signal(false);
  readonly error = signal<string | null>(null);

  readonly detalleVisible = computed(
    () => this.facultadId() !== null && this.geograficaId() !== null,
  );
  readonly nombreFacultad = computed(() => this.nombreFacultadDe(this.facultadId()));
  readonly nombreSede = computed(() => this.nombreSedeDe(this.geograficaId()));
  readonly puedeAnterior = computed(() => this.page() > 0 && !this.cargandoDetalle());
  readonly puedeSiguiente = computed(
    () => this.page() + 1 < this.totalPages() && !this.cargandoDetalle(),
  );
  readonly totales = computed(() =>
    this.resumen().reduce(
      (acumulado, fila) => ({
        total: acumulado.total + fila.total,
        enviadas: acumulado.enviadas + fila.enviadas,
        pendientes: acumulado.pendientes + fila.pendientes,
        sinCorreo: acumulado.sinCorreo + fila.sinCorreo,
        fallidas: acumulado.fallidas + fila.fallidas,
        omitidas: acumulado.omitidas + fila.omitidas,
      }),
      { total: 0, enviadas: 0, pendientes: 0, sinCorreo: 0, fallidas: 0, omitidas: 0 },
    ),
  );

  ngOnInit(): void {
    this.envio.lectivos().subscribe({
      next: (lectivos) => {
        this.lectivos.set(lectivos);
        if (lectivos.length > 0) {
          this.cambiarLectivo(lectivos[0].lectivoId);
        }
      },
      error: (err) => this.error.set(this.mensaje(err, 'No se pudieron cargar los lectivos.')),
    });
    this.envio.sedes().subscribe({
      next: (sedes) => this.sedes.set(sedes),
      error: () => this.sedes.set([]),
    });
    this.envio.facultades().subscribe({
      next: (facultades) => this.facultades.set(facultades),
      error: () => this.facultades.set([]),
    });
  }

  cambiarLectivo(valor: string | number | null): void {
    const lectivoId = valor === null || valor === '' ? null : Number(valor);
    this.lectivoId.set(lectivoId);
    this.facultadId.set(null);
    this.geograficaId.set(null);
    this.estado.set('');
    this.texto.set('');
    this.textoAplicado.set('');
    this.items.set([]);
    this.page.set(0);
    this.totalElements.set(0);
    this.totalPages.set(0);
    this.error.set(null);
    if (lectivoId === null) {
      this.resumen.set([]);
      return;
    }
    this.cargarResumen();
  }

  cambiarFacultad(valor: string | number | null): void {
    this.facultadId.set(valor === null || valor === '' ? null : Number(valor));
    this.page.set(0);
    this.cargarResumen();
    this.recargarDetalle();
  }

  cambiarSede(valor: string | number | null): void {
    this.geograficaId.set(valor === null || valor === '' ? null : Number(valor));
    this.page.set(0);
    this.cargarResumen();
    this.recargarDetalle();
  }

  cambiarEstado(valor: string): void {
    this.estado.set((valor as BandejaEnvioEstado) || '');
    this.page.set(0);
    this.cargarDetalle();
  }

  buscarTexto(): void {
    this.textoAplicado.set(this.texto().trim());
    this.page.set(0);
    this.cargarDetalle();
  }

  limpiarTexto(): void {
    this.texto.set('');
    this.textoAplicado.set('');
    this.page.set(0);
    this.cargarDetalle();
  }

  verDetalle(fila: BandejaEnvioResumen): void {
    this.facultadId.set(fila.facultadId);
    this.geograficaId.set(fila.geograficaId);
    this.estado.set('');
    this.texto.set('');
    this.textoAplicado.set('');
    this.page.set(0);
    this.cargarDetalle();
  }

  cerrarDetalle(): void {
    this.facultadId.set(null);
    this.geograficaId.set(null);
    this.items.set([]);
    this.page.set(0);
    this.totalElements.set(0);
    this.totalPages.set(0);
  }

  paginaAnterior(): void {
    if (!this.puedeAnterior()) {
      return;
    }
    this.page.set(this.page() - 1);
    this.cargarDetalle();
  }

  paginaSiguiente(): void {
    if (!this.puedeSiguiente()) {
      return;
    }
    this.page.set(this.page() + 1);
    this.cargarDetalle();
  }

  actualizar(): void {
    this.cargarResumen();
    this.recargarDetalle();
  }

  estadoTexto = etiquetaEstado;
  motivoTexto = etiquetaMotivo;
  origenTexto = etiquetaOrigen;

  nombreFacultadDe(facultadId: number | null): string {
    if (facultadId === null) {
      return '';
    }
    return this.facultades().find((facultad) => facultad.facultadId === facultadId)?.nombre ?? `Facultad ${facultadId}`;
  }

  nombreSedeDe(geograficaId: number | null): string {
    if (geograficaId === null) {
      return '';
    }
    return this.sedes().find((sede) => sede.geograficaId === geograficaId)?.nombre ?? `Sede ${geograficaId}`;
  }

  private recargarDetalle(): void {
    if (this.detalleVisible()) {
      this.cargarDetalle();
    }
  }

  private cargarResumen(): void {
    const lectivoId = this.lectivoId();
    if (lectivoId === null) {
      this.resumen.set([]);
      return;
    }
    this.cargandoResumen.set(true);
    this.error.set(null);
    this.bandeja
      .resumen({
        lectivoId,
        facultadId: this.facultadId(),
        geograficaId: this.geograficaId(),
      })
      .subscribe({
        next: (resumen) => {
          this.resumen.set(resumen);
          this.cargandoResumen.set(false);
        },
        error: (err) => {
          this.cargandoResumen.set(false);
          this.error.set(this.mensaje(err, 'No se pudo cargar el resumen de envíos.'));
        },
      });
  }

  private cargarDetalle(): void {
    const lectivoId = this.lectivoId();
    const facultadId = this.facultadId();
    const geograficaId = this.geograficaId();
    if (lectivoId === null || facultadId === null || geograficaId === null) {
      return;
    }
    this.cargandoDetalle.set(true);
    this.error.set(null);
    const estado = this.estado();
    this.bandeja
      .items({
        lectivoId,
        facultadId,
        geograficaId,
        estado: estado === '' ? null : estado,
        texto: this.textoAplicado() === '' ? null : this.textoAplicado(),
        page: this.page(),
        size: TAMANIO_PAGINA,
      })
      .subscribe({
        next: (pagina) => {
          this.items.set(pagina.items);
          this.totalElements.set(pagina.totalElements);
          this.totalPages.set(pagina.totalPages);
          this.cargandoDetalle.set(false);
        },
        error: (err) => {
          this.cargandoDetalle.set(false);
          this.error.set(this.mensaje(err, 'No se pudo cargar el detalle de envíos.'));
        },
      });
  }

  private mensaje(error: unknown, porDefecto: string): string {
    const detalle = (error as { error?: { mensaje?: string; message?: string } })?.error;
    return detalle?.mensaje ?? detalle?.message ?? porDefecto;
  }
}
