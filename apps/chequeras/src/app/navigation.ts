import { ShellMenuItem } from '@tesoreria/ui-layout';

/**
 * Fuente única de navegación de la app Chequeras: el menú lateral y las tarjetas
 * del dashboard se derivan de esta configuración para que no puedan desfasarse.
 *
 * Cada grupo debe tener su landing implementada en su `path`; no se declaran
 * secciones planificadas ni placeholders.
 */
export interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly descripcion?: string;
  readonly permiso?: string;
}

export interface NavGroup {
  readonly label: string;
  readonly path: string;
  readonly descripcion: string;
  /**
   * Permisos que abren la landing del grupo pero que ningún hijo declara (por
   * ejemplo, una pantalla hija que acepta más de una clave). Se suman a los de
   * los hijos para calcular el acceso al grupo.
   */
  readonly permisosLanding?: readonly string[];
  readonly children: readonly NavItem[];
}

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: 'Cobranzas',
    path: '/cobranzas',
    descripcion:
      'Importación de rendiciones, generación de archivos, pago manual, bajas y consultas.',
    children: [
      {
        label: 'Importar archivos',
        path: '/cobranzas/importar',
        permiso: 'chequeras.cobranzas.importar',
      },
      {
        label: 'Importaciones',
        path: '/cobranzas/importaciones',
        permiso: 'chequeras.cobranzas.importar',
      },
      {
        label: 'Generar archivos',
        path: '/cobranzas/generar',
        permiso: 'chequeras.cobranzas.generar',
      },
      {
        label: 'Carga manual de pago',
        path: '/cobranzas/pago-manual',
        permiso: 'chequeras.cobranzas.pagoManual',
      },
      {
        label: 'Baja de chequera',
        path: '/cobranzas/baja',
        permiso: 'chequeras.cobranzas.baja',
      },
    ],
  },
  {
    label: 'Emisión',
    path: '/emision',
    descripcion:
      'Emisión individual, generación masiva, envío por facultad y sede y control de envíos.',
    children: [
      {
        label: 'Emisión individual',
        path: '/emision/individual',
        permiso: 'chequeras.emision.individual',
      },
      {
        label: 'Borradores abiertos',
        path: '/emision/borradores',
        permiso: 'chequeras.emision.individual',
      },
      {
        label: 'Generación masiva',
        path: '/emision/generacion',
        permiso: 'chequeras.generacion.borradores',
      },
      {
        label: 'Chequeras incompletas',
        path: '/emision/incompletas',
        permiso: 'chequeras.incompletas.consultar',
      },
      {
        label: 'Envío por facultad y sede',
        path: '/emision/envio',
        permiso: 'chequeras.envio.consultar',
      },
      {
        label: 'Control de envíos',
        path: '/emision/bandeja',
        permiso: 'chequeras.envio.consultar',
      },
      {
        label: 'Auditoría de envíos',
        path: '/emision/auditoria',
        permiso: 'chequeras.auditoria.consultar',
      },
      {
        label: 'Emitir y enviar por lote',
        path: '/emision/procesos',
        permiso: 'chequeras.proceso.consultar',
      },
    ],
  },
  {
    label: 'Facturación Electrónica',
    path: '/facturacion-electronica',
    descripcion:
      'Gestión de datos fiscales y recibos electrónicos, y descarga de recibos emitidos.',
    children: [
      {
        label: 'Gestión Facturación Electrónica',
        path: '/facturacion-electronica/gestion',
        permiso: 'chequeras.facturacionElectronica.consultar',
      },
      {
        label: 'Facturación Automática',
        path: '/facturacion-electronica/automatica',
        permiso: 'chequeras.facturacionElectronica.consultar',
      },
      {
        label: 'Detalle Recibos Emitidos',
        path: '/facturacion-electronica/recibos-emitidos',
        permiso: 'chequeras.facturacionElectronica.recibosEmitidos',
      },
    ],
  },
  {
    label: 'Chequera',
    path: '/chequera',
    descripcion: 'Eliminación, reemplazo, emisión general y estado de chequeras.',
    permisosLanding: [
      'chequeras.modificar',
      'chequeras.reemplazo.ejecutar',
      'chequeras.reemplazo.deshacer',
    ],
    children: [
      {
        label: 'Eliminación de chequera',
        path: '/chequera/eliminacion',
        permiso: 'chequeras.eliminar',
      },
      {
        label: 'Reemplazo de chequera',
        path: '/chequera/reemplazo',
        permiso: 'chequeras.reemplazo.consultar',
      },
      {
        label: 'Chequeras emitidas',
        path: '/chequera/emitidas',
        permiso: 'chequeras.consultas.emitidas',
      },
      {
        label: 'Estado de chequera',
        path: '/chequera/estado',
        permiso: 'chequeras.estado.consultar',
      },
      {
        label: 'Chequeras por persona',
        path: '/chequera/por-persona',
        permiso: 'chequeras.porPersona.consultar',
      },
      {
        label: 'Habilitación de deudor',
        path: '/chequera/habilitacion',
        permiso: 'chequeras.habilitarDeudor',
      },
      {
        label: 'Estado sin persona',
        path: '/chequera/sin-persona',
        permiso: 'chequeras.estadoSinPersona.consultar',
      },
    ],
  },
  {
    label: 'Pendientes',
    path: '/pendientes',
    descripcion: 'Alumnos de grado y preuniversitarios que todavía no tienen chequera.',
    children: [
      {
        label: 'Pendientes de Grado',
        path: '/pendientes/grado',
        permiso: 'chequeras.pendientes.grado',
      },
      {
        label: 'Pendientes Preuniversitario',
        path: '/pendientes/preuniversitario',
        permiso: 'chequeras.pendientes.preuniversitario',
      },
    ],
  },
  {
    label: 'Consultas',
    path: '/consultas',
    descripcion: 'Planillas de cuotas, registro de pagos, deudores y reportes de morosidad.',
    permisosLanding: ['chequeras.consultas.detalleCuotasBorrador'],
    children: [
      {
        label: 'Detalle de cuotas por facultad y sede',
        path: '/consultas/detalle-cuotas',
        permiso: 'chequeras.consultas.detalleCuotas',
      },
      {
        label: 'Registro de pagos',
        path: '/consultas/registro-pagos',
        permiso: 'chequeras.consultas.registroPagos',
      },
      {
        label: 'Alumnos deudores',
        path: '/consultas/deudores',
        permiso: 'chequeras.consultas.deudores',
      },
      {
        label: 'Morosidad mensual',
        path: '/consultas/morosidad-mensual',
        permiso: 'chequeras.consultas.morosidad',
      },
      {
        label: 'Morosidad global',
        path: '/consultas/morosidad-global',
        permiso: 'chequeras.consultas.morosidad',
      },
      {
        label: 'Chequeras de grado por carrera',
        path: '/consultas/grado-carrera',
        permiso: 'chequeras.consultas.porCarrera',
      },
      {
        label: 'Bajas de chequeras de grado por carrera',
        path: '/consultas/bajas-carrera',
        permiso: 'chequeras.consultas.bajasCarrera',
      },
      {
        label: 'Chequeras de grado por curso',
        path: '/consultas/grado-curso',
        permiso: 'chequeras.consultas.porCurso',
      },
      {
        label: 'Deudores por período',
        path: '/consultas/deudores-periodo',
        permiso: 'chequeras.consultas.deudoresPeriodo',
      },
    ],
  },
];

/** Secciones sin submenú que se muestran igual en el menú y en el dashboard. */
export const NAV_ITEMS_SUELTOS: readonly NavItem[] = [
  {
    label: 'Personas',
    path: '/personas',
    descripcion: 'Consulta y administración de las personas del sistema.',
  },
];

/** Permisos que habilitan la landing de un grupo: los de sus hijos más los extras. */
export function permisosDeGrupo(grupo: NavGroup): string[] {
  const permisos = new Set<string>();
  for (const hijo of grupo.children) {
    if (hijo.permiso) {
      permisos.add(hijo.permiso);
    }
  }
  for (const extra of grupo.permisosLanding ?? []) {
    permisos.add(extra);
  }
  return [...permisos];
}

/** Ítems del menú lateral (`<ui-shell>`) derivados de la misma configuración. */
export function construirMenu(): ShellMenuItem[] {
  return [
    { label: 'Dashboard', path: '/' },
    ...NAV_GROUPS.map((grupo) => ({
      label: grupo.label,
      path: grupo.path,
      children: grupo.children.map((hijo) => ({ ...hijo })),
    })),
    ...NAV_ITEMS_SUELTOS.map((item) => ({ ...item })),
  ];
}
