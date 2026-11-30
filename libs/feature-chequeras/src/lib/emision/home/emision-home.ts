import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-emision-home',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Chequeras / Emisión</p>
        <h1 class="um-page-title">Emisión de chequeras</h1>
        <p class="um-page-desc">
          Emití una chequera individual o retomá un borrador pendiente.
        </p>
      </header>

      <div class="mt-6 grid gap-4 md:grid-cols-2">
        <a class="um-card block" routerLink="/emision/individual">
          <h2 class="text-lg font-semibold text-um-ink">Emisión individual</h2>
          <p class="mt-2 text-sm text-um-muted">
            Buscá la persona, seleccioná la chequera, ajustá cuotas y beca, y emití.
          </p>
        </a>
        <a class="um-card block" routerLink="/emision/borradores">
          <h2 class="text-lg font-semibold text-um-ink">Borradores abiertos</h2>
          <p class="mt-2 text-sm text-um-muted">
            Retomá cualquier borrador abierto de la unidad académica y sede, o descartá los que ya no
            se van a usar.
          </p>
        </a>
        <a class="um-card block" routerLink="/emision/generacion">
          <h2 class="text-lg font-semibold text-um-ink">Generación masiva</h2>
          <p class="mt-2 text-sm text-um-muted">
            Generá un borrador por cada chequera de la facultad y sede, revisalos y emitilos juntos
            antes del envío.
          </p>
        </a>
        <a class="um-card block" routerLink="/emision/incompletas">
          <h2 class="text-lg font-semibold text-um-ink">Chequeras incompletas</h2>
          <p class="mt-2 text-sm text-um-muted">
            Repará las chequeras con cuotas sin precio: primero borradores, después la emisión.
          </p>
        </a>
        <a class="um-card block" routerLink="/emision/envio">
          <h2 class="text-lg font-semibold text-um-ink">Envío por facultad y sede</h2>
          <p class="mt-2 text-sm text-um-muted">
            Capturá correos, extendé débitos y enviá las chequeras de un lectivo y una sede.
          </p>
        </a>
        <a class="um-card block" routerLink="/emision/bandeja">
          <h2 class="text-lg font-semibold text-um-ink">Control de envíos</h2>
          <p class="mt-2 text-sm text-um-muted">
            Mirá cuántas chequeras se enviaron y cuántas quedan pendientes por unidad académica y
            sede, con el motivo de las fallidas y omitidas.
          </p>
        </a>
        <a class="um-card block" routerLink="/emision/procesos">
          <h2 class="text-lg font-semibold text-um-ink">Emitir y enviar por lote</h2>
          <p class="mt-2 text-sm text-um-muted">
            Elegí varias unidades académicas y sedes: emite los borradores, extiende los débitos y
            envía las chequeras no enviadas en un solo proceso por alcance.
          </p>
        </a>
      </div>
    </section>
  `,
})
export class EmisionHomeComponent {}
