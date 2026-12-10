import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PublicTemplate from '../components/templates/PublicTemplate'
import { useAuth } from '../context/AuthContext'
import {
  obtenerPedidos,
  actualizarPedidoApi
} from '../services/pedidoService'

const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0
})

function formatearFecha(fechaIso) {
  if (!fechaIso) return '—'
  try {
    return new Date(fechaIso).toLocaleDateString('es-CL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return fechaIso
  }
}

function resolverEstadoPago(pedido) {
  if (pedido.estadoPago) return pedido.estadoPago
  if (pedido.metodoPago?.toLowerCase().includes('efectivo')) {
    return 'Pago pendiente'
  }
  return 'Pago realizado'
}

function AdminPedidos() {
  const { esAdmin } = useAuth()

  const [pedidos, setPedidos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [busquedaOrden, setBusquedaOrden] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [codigosTracking, setCodigosTracking] = useState({})

  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')

  async function recargarPedidos() {
    setCargando(true)
    setError('')
    try {
      const lista = await obtenerPedidos()
      setPedidos(lista)
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las órdenes.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    recargarPedidos()
  }, [])

  async function confirmarPagoEnTienda(numeroPedido) {
    setError('')
    try {
      await actualizarPedidoApi(numeroPedido, { estadoPago: 'Pago realizado' })
      setMensaje(`Pago confirmado en caja para la orden ${numeroPedido}.`)
      await recargarPedidos()
    } catch (err) {
      setError(err.message || 'No se pudo confirmar el pago.')
    }
  }

  async function cambiarEstadoPedido(numeroPedido, nuevoEstado, conTracking = false) {
    setError('')
    try {
      const payload = { estado: nuevoEstado }
      if (conTracking) {
        const codigo = (codigosTracking[numeroPedido] || '').trim()
        if (!codigo) {
          setError(`Ingresa un código de seguimiento antes de despachar la orden ${numeroPedido}.`)
          return
        }
        payload.codigoSeguimiento = codigo
      }

      await actualizarPedidoApi(numeroPedido, payload)
      setMensaje(
        conTracking
          ? `Orden ${numeroPedido} marcada como "Despachado" (Tracking: ${payload.codigoSeguimiento}).`
          : `Orden ${numeroPedido} actualizada a "${nuevoEstado}".`
      )
      await recargarPedidos()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el estado del pedido.')
    }
  }

  function limpiarFiltros() {
    setBusquedaOrden('')
    setFiltroEstado('')
  }

  const totalPendientesPago = pedidos.filter(
    p => resolverEstadoPago(p) === 'Pago pendiente'
  ).length
  const totalEnPreparacion = pedidos.filter(
    p => p.estado === 'En preparación'
  ).length
  const totalDespachados = pedidos.filter(
    p => p.estado === 'Despachado'
  ).length
  const totalEntregados = pedidos.filter(
    p => p.estado === 'Entregado'
  ).length

  const pedidosFiltrados = pedidos.filter(pedido => {
    const termino = busquedaOrden.trim().toLowerCase()
    const coincideBusqueda =
      termino === '' ||
      String(pedido.numeroPedido || '').toLowerCase().includes(termino) ||
      String(pedido.usuarioEmail || '').toLowerCase().includes(termino) ||
      String(pedido.cliente?.nombre || '').toLowerCase().includes(termino)

    const coincideEstado =
      filtroEstado === '' || pedido.estado === filtroEstado

    return coincideBusqueda && coincideEstado
  })

  // Cálculo del reporte de ventas por período
  const pedidosPeriodo = pedidos.filter(pedido => {
    if (!pedido.fecha) return true
    const fechaPedido = new Date(pedido.fecha)
    if (fechaDesde) {
      const inicio = new Date(`${fechaDesde}T00:00:00`)
      if (fechaPedido < inicio) return false
    }
    if (fechaHasta) {
      const fin = new Date(`${fechaHasta}T23:59:59`)
      if (fechaPedido > fin) return false
    }
    return true
  })

  const montoTotalPeriodo = pedidosPeriodo.reduce(
    (acc, p) => acc + (Number(p.total) || 0),
    0
  )
  const montoPagadoPeriodo = pedidosPeriodo
    .filter(p => resolverEstadoPago(p) === 'Pago realizado')
    .reduce((acc, p) => acc + (Number(p.total) || 0), 0)
  const ticketPromedio =
    pedidosPeriodo.length > 0
      ? Math.round(montoTotalPeriodo / pedidosPeriodo.length)
      : 0

  return (
    <PublicTemplate>
      <main className="container py-5">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
          <h1 className="mb-0">Gestión de Pedidos y Despachos</h1>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={recargarPedidos}
            disabled={cargando}
          >
            {cargando ? 'Actualizando...' : 'Refrescar órdenes'}
          </button>
        </div>

        {mensaje && (
          <div className="alert alert-success" role="status">
            {mensaje}
          </div>
        )}

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="row g-3 mb-4">
          <div className="col-6 col-md-3">
            <div className="card border-warning h-100">
              <div className="card-body">
                <h2 className="h6 text-warning-emphasis">Pendientes de pago</h2>
                <p className="display-6 mb-0">{totalPendientesPago}</p>
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="card border-info h-100">
              <div className="card-body">
                <h2 className="h6 text-info-emphasis">En preparación</h2>
                <p className="display-6 mb-0">{totalEnPreparacion}</p>
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="card border-primary h-100">
              <div className="card-body">
                <h2 className="h6 text-primary">Despachados</h2>
                <p className="display-6 mb-0">{totalDespachados}</p>
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="card border-success h-100">
              <div className="card-body">
                <h2 className="h6 text-success">Entregados</h2>
                <p className="display-6 mb-0">{totalEntregados}</p>
              </div>
            </div>
          </div>
        </div>

        {esAdmin && (
          <section className="card shadow-sm border-0 bg-light mb-4">
            <div className="card-body">
              <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
                <div>
                  <h2 className="h5 fw-bold mb-1">Reporte de Ventas por Período</h2>
                  <p className="text-muted small mb-0">
                    Métricas calculadas en tiempo real desde los pedidos registrados en base de datos.
                  </p>
                </div>

                <div className="d-flex flex-wrap gap-2 align-items-end">
                  <div>
                    <label htmlFor="reporte-desde" className="form-label small fw-bold mb-1">
                      Desde
                    </label>
                    <input
                      id="reporte-desde"
                      type="date"
                      className="form-control form-control-sm"
                      value={fechaDesde}
                      onChange={e => setFechaDesde(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="reporte-hasta" className="form-label small fw-bold mb-1">
                      Hasta
                    </label>
                    <input
                      id="reporte-hasta"
                      type="date"
                      className="form-control form-control-sm"
                      value={fechaHasta}
                      onChange={e => setFechaHasta(e.target.value)}
                    />
                  </div>
                  {(fechaDesde || fechaHasta) && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={() => {
                        setFechaDesde('')
                        setFechaHasta('')
                      }}
                    >
                      Limpiar fechas
                    </button>
                  )}
                </div>
              </div>

              <div className="row g-3">
                <div className="col-12 col-sm-6 col-lg-3">
                  <div className="bg-white rounded p-3 border h-100">
                    <span className="small text-muted d-block">Ventas totales período</span>
                    <strong className="fs-5 text-dark">
                      {formatoPrecio.format(montoTotalPeriodo)}
                    </strong>
                  </div>
                </div>
                <div className="col-12 col-sm-6 col-lg-3">
                  <div className="bg-white rounded p-3 border h-100">
                    <span className="small text-muted d-block">Ingresos cobrados</span>
                    <strong className="fs-5 text-success">
                      {formatoPrecio.format(montoPagadoPeriodo)}
                    </strong>
                  </div>
                </div>
                <div className="col-12 col-sm-6 col-lg-3">
                  <div className="bg-white rounded p-3 border h-100">
                    <span className="small text-muted d-block">Órdenes del período</span>
                    <strong className="fs-5 text-primary">{pedidosPeriodo.length}</strong>
                  </div>
                </div>
                <div className="col-12 col-sm-6 col-lg-3">
                  <div className="bg-white rounded p-3 border h-100">
                    <span className="small text-muted d-block">Ticket promedio</span>
                    <strong className="fs-5 text-dark">
                      {formatoPrecio.format(ticketPromedio)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="card shadow-sm mb-4">
          <div className="card-body">
            <div className="row g-2 align-items-center">
              <div className="col-12 col-md-6">
                <label htmlFor="buscar-orden-admin" className="form-label small fw-bold mb-1">
                  Buscar pedido por N° Orden o cliente
                </label>
                <input
                  id="buscar-orden-admin"
                  type="text"
                  className="form-control"
                  placeholder="Ej: SV-17... o cliente@sonidovivo.cl"
                  value={busquedaOrden}
                  onChange={e => setBusquedaOrden(e.target.value)}
                />
              </div>

              <div className="col-8 col-md-4">
                <label htmlFor="filtrar-estado-admin" className="form-label small fw-bold mb-1">
                  Filtrar por estado
                </label>
                <select
                  id="filtrar-estado-admin"
                  className="form-select"
                  value={filtroEstado}
                  onChange={e => setFiltroEstado(e.target.value)}
                >
                  <option value="">Todos los estados ({pedidos.length})</option>
                  <option value="En preparación">En preparación ({totalEnPreparacion})</option>
                  <option value="Listo">Listo</option>
                  <option value="Despachado">Despachado ({totalDespachados})</option>
                  <option value="Entregado">Entregado ({totalEntregados})</option>
                </select>
              </div>

              <div className="col-4 col-md-2 d-flex align-items-end">
                <button
                  type="button"
                  className="btn btn-outline-secondary w-100 mt-md-4"
                  onClick={limpiarFiltros}
                  disabled={!busquedaOrden && !filtroEstado}
                >
                  Limpiar
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="table-responsive">
          <table className="table table-striped table-hover align-middle">
            <thead className="table-dark">
              <tr>
                <th>N° Orden</th>
                <th>Cliente</th>
                <th>Detalle y Entrega</th>
                <th>Total</th>
                <th>Estado Pago</th>
                <th>Estado Pedido</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pedidosFiltrados.map(pedido => {
                const estadoPago = resolverEstadoPago(pedido)
                const pagoPendiente = estadoPago === 'Pago pendiente'
                const esDespacho = pedido.tipoEntrega === 'despacho'

                return (
                  <tr key={pedido.numeroPedido}>
                    <td>
                      <strong>{pedido.numeroPedido}</strong>
                      <div className="small text-muted">{formatearFecha(pedido.fecha)}</div>
                      <Link
                        to={`/comprobante/${pedido.numeroPedido}`}
                        state={{ pedido }}
                        className="small text-decoration-none"
                      >
                        Ver comprobante
                      </Link>
                    </td>
                    <td>
                      <div>{pedido.cliente?.nombre} {pedido.cliente?.apellido}</div>
                      <div className="small text-muted">{pedido.usuarioEmail || pedido.cliente?.correo}</div>
                    </td>
                    <td className="small">
                      <ul className="mb-1 ps-3">
                        {pedido.productos?.map((item, idx) => (
                          <li key={idx}>
                            {item.nombre} × {item.cantidad}
                          </li>
                        ))}
                      </ul>
                      <div className="text-muted">
                        {esDespacho
                          ? `Despacho: ${pedido.direccion}`
                          : 'Retiro en tienda'}
                      </div>
                      {pedido.codigoSeguimiento && (
                        <span className="badge bg-secondary font-monospace mt-1">
                          Tracking: {pedido.codigoSeguimiento}
                        </span>
                      )}
                    </td>
                    <td className="fw-bold">
                      {formatoPrecio.format(Number(pedido.total) || 0)}
                      <div className="small fw-normal text-muted">{pedido.metodoPago}</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          pagoPendiente ? 'bg-warning text-dark' : 'bg-success'
                        }`}
                      >
                        {estadoPago}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          pedido.estado === 'Entregado'
                            ? 'bg-success'
                            : pedido.estado === 'Despachado'
                              ? 'bg-primary'
                              : pedido.estado === 'Listo'
                                ? 'bg-warning text-dark'
                                : 'bg-info text-dark'
                        }`}
                      >
                        {pedido.estado}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex flex-column gap-1">
                        {pagoPendiente && (
                          <button
                            type="button"
                            className="btn btn-sm btn-warning"
                            onClick={() => confirmarPagoEnTienda(pedido.numeroPedido)}
                          >
                            Confirmar pago en caja
                          </button>
                        )}

                        {pedido.estado === 'En preparación' && !esDespacho && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => cambiarEstadoPedido(pedido.numeroPedido, 'Listo')}
                          >
                            Marcar listo para retiro
                          </button>
                        )}

                        {pedido.estado === 'En preparación' && esDespacho && (
                          <div className="d-flex flex-column gap-1">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Cód. seguimiento (ej: STX-1029)"
                              value={codigosTracking[pedido.numeroPedido] || ''}
                              onChange={e =>
                                setCodigosTracking(prev => ({
                                  ...prev,
                                  [pedido.numeroPedido]: e.target.value
                                }))
                              }
                            />
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() =>
                                cambiarEstadoPedido(pedido.numeroPedido, 'Despachado', true)
                              }
                            >
                              Despachar pedido
                            </button>
                          </div>
                        )}

                        {(pedido.estado === 'Listo' || pedido.estado === 'Despachado') && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success"
                            onClick={() => cambiarEstadoPedido(pedido.numeroPedido, 'Entregado')}
                          >
                            Marcar como Entregado
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}

              {!cargando && pedidosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center py-4">
                    {pedidos.length === 0
                      ? 'No existen pedidos registrados todavía.'
                      : 'No se encontraron pedidos que coincidan con la búsqueda.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </PublicTemplate>
  )
}

export default AdminPedidos