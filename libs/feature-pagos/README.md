# feature-pagos

Vistas del módulo **Pagos**: cuentas a pagar y comprobantes de proveedor.

## Pantallas

| Ruta | Pantalla | Legacy |
|---|---|---|
| `/facturas` | Facturas de compras: alta, consulta por clave, artículos y reimpresión | `frmProvCompras` |
| `/costos` | Asignación de costos: asignar, distribuir, depurar, recalcular y eliminar asignaciones | `frmAsigCostos` |
| `/ordenes-pago` | Órdenes de pago de proveedor: facturas, valores, correos y asiento | `frmProvPagos` |
| `/ordenes-pago-directas` | Órdenes de pago directas: beneficiario, gastos y valores | `frmPagoLibre` |
| `/valores` | Valores de una OP: alta, asiento propuesto, anulación y eliminación | `frmProvValor` |
| `/comprobantes` | Consulta, anulación y reimpresión de facturas y órdenes de pago | `frmProveedorAnul` |
| `/anulaciones` | Anulación de comprobantes y de órdenes de pago | `frmEliminarOrdenPago` |

`apps/pagos` es el host principal; `apps/sede` monta facturas, costos, órdenes de pago y
anulaciones con las mismas rutas y permisos.

## Contratos

- Facturas: `GET|POST /pagos/factura`, `GET /pagos/factura/comprobante/{proveedorId}/{comprobanteId}/{prefijo}/{numero}`.
- Valores: `POST /pagos/ordenPago/{id}/valores` y `POST .../valores/preview` (validan valor duplicado y total de la OP).
- Reimpresión: `GET /api/tesoreria/report/contable/comprobante/{id}/pdf` (factura u OP).
- Los endpoints legacy de `/compra` y `/costo` siguen disponibles para el VB6.

## Permisos

`pagos.factura.*`, `pagos.costos.asignar`, `pagos.orden_pago.*`, `pagos.valores.editar|anular|eliminar`,
`pagos.comprobantes.consultar|anular|anular_op` y `pagos.traza.*`, declarados en el
`permisos.yaml` del core. El bundle se carga fail-closed.

## Cheques

El circuito de cheques quedó **fuera de alcance**: no se ofrece ese tipo de valor en las
altas ni existe la pantalla de impresión de cheques. Los valores históricos se siguen
consultando y la reimpresión de una OP vieja los muestra.

Pruebas: `npx nx test feature-pagos`.
