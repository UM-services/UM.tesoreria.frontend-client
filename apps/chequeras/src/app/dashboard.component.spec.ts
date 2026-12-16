import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { PermisosService } from '@tesoreria/shared-api';
import { DashboardComponent } from './dashboard.component';
import { construirMenu, NAV_GROUPS, permisosDeGrupo } from './navigation';

function crearDashboard(permisos: readonly string[]) {
  const set = new Set(permisos);
  TestBed.configureTestingModule({
    imports: [DashboardComponent],
    providers: [
      provideRouter([]),
      { provide: PermisosService, useValue: { hasPermiso: (clave: string) => set.has(clave) } },
    ],
  });

  const fixture = TestBed.createComponent(DashboardComponent);
  fixture.detectChanges();
  return fixture;
}

function hrefs(fixture: ReturnType<typeof crearDashboard>): string[] {
  const anchors = fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>;
  return Array.from(anchors, (a) => a.getAttribute('href')).filter(
    (href): href is string => href !== null,
  );
}

describe('DashboardComponent', () => {
  it('deriva una tarjeta por cada grupo del menú, más Personas', () => {
    const fixture = crearDashboard(NAV_GROUPS.flatMap(permisosDeGrupo));

    expect(hrefs(fixture)).toEqual([...NAV_GROUPS.map((grupo) => grupo.path), '/personas']);
  });

  it('muestra Emisión con un permiso propio de cualquiera de sus pantallas', () => {
    const fixture = crearDashboard(['chequeras.envio.consultar']);

    expect(hrefs(fixture)).toEqual(['/emision', '/personas']);
  });

  it('muestra Consultas con permisos que antes no estaban en la tarjeta', () => {
    for (const permiso of [
      'chequeras.consultas.morosidad',
      'chequeras.consultas.porCarrera',
      'chequeras.consultas.bajasCarrera',
      'chequeras.consultas.porCurso',
      'chequeras.consultas.deudoresPeriodo',
      'chequeras.consultas.detalleCuotasBorrador',
    ]) {
      const fixture = crearDashboard([permiso]);
      expect(hrefs(fixture), permiso).toEqual(['/consultas', '/personas']);
      TestBed.resetTestingModule();
    }
  });

  it('oculta una tarjeta si no hay permiso de ninguno de sus hijos', () => {
    const fixture = crearDashboard(['chequeras.pendientes.grado']);

    expect(hrefs(fixture)).toEqual(['/pendientes', '/personas']);
  });
});

describe('navegación de Chequeras', () => {
  it('el menú lateral contiene los mismos grupos e hijos que el dashboard', () => {
    const menu = construirMenu();

    expect(menu.map((item) => item.label)).toEqual([
      'Dashboard',
      ...NAV_GROUPS.map((grupo) => grupo.label),
      'Personas',
    ]);

    for (const grupo of NAV_GROUPS) {
      const item = menu.find((candidato) => candidato.label === grupo.label);
      expect(item?.path, grupo.label).toBe(grupo.path);
      expect(
        item?.children?.map((hijo) => hijo.path),
        grupo.label,
      ).toEqual(grupo.children.map((hijo) => hijo.path));
    }
  });

  it('muestra Facturación Electrónica con cualquiera de sus dos permisos', () => {
    for (const permiso of [
      'chequeras.facturacionElectronica.consultar',
      'chequeras.facturacionElectronica.recibosEmitidos',
    ]) {
      const fixture = crearDashboard([permiso]);
      expect(hrefs(fixture), permiso).toContain('/facturacion-electronica');
      TestBed.resetTestingModule();
    }
    expect(hrefs(crearDashboard([]))).not.toContain('/facturacion-electronica');
  });

  it('el grupo Facturación Electrónica declara sus tres hijos con permiso', () => {
    const grupo = NAV_GROUPS.find((item) => item.label === 'Facturación Electrónica');
    expect(grupo?.path).toBe('/facturacion-electronica');
    expect(grupo?.children).toEqual([
      expect.objectContaining({
        path: '/facturacion-electronica/gestion',
        permiso: 'chequeras.facturacionElectronica.consultar',
      }),
      expect.objectContaining({
        path: '/facturacion-electronica/automatica',
        permiso: 'chequeras.facturacionElectronica.consultar',
      }),
      expect.objectContaining({
        path: '/facturacion-electronica/recibos-emitidos',
        permiso: 'chequeras.facturacionElectronica.recibosEmitidos',
      }),
    ]);
  });

  it('los permisos de cada tarjeta cubren todos los hijos del grupo', () => {
    for (const grupo of NAV_GROUPS) {
      const permisos = permisosDeGrupo(grupo);
      for (const hijo of grupo.children) {
        if (hijo.permiso) {
          expect(permisos, `${grupo.label} → ${hijo.label}`).toContain(hijo.permiso);
        }
      }
    }
  });
});
