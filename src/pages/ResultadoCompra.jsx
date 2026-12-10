import { useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import PublicTemplate from '../components/templates/PublicTemplate'
import { useProductos } from '../context/ProductoContext'
import {
  obtenerPedidoPorNumero,
  confirmarPagoMercadoPago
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
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return fechaIso
  }
}

function obtenerClaseEstadoPedido(estado) {
  if (estado === 'Entregado') return 'bg-success'
  if (estado === 'Despachado') return 'bg-primary'
  if (estado === 'Listo') return 'bg-warning text-dark'
  return 'bg-info text-dark'
}

function ResultadoCompra() {
  const { numeroPedido } = useParams()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { recargarProductos } = useProductos()

  const [pedido, setPedido] = useState(location.state?.pedido || null)
  const [cargando, setCargando] = useState(true)
  const [verificandoMP, setVerificandoMP] = useState(false)
  const [error, setError] = useState('')
  const [avisoMercadoPago, setAvisoMercadoPago] = useState(null)

  const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id')
  const mpStatusQuery = searchParams.get('status') || searchParams.get('collection_status')

  async function verificarConMercadoPago(idOperacion = paymentId, estadoUrl = mpStatusQuery) {
    setVerificandoMP(true)
    try {
      const resMP = await confirmarPagoMercadoPago({
        numeroPedido,
        paymentId: idOperacion,
        status: estadoUrl
      })
      setPedido(resMP.pedido)
      await recargarProductos()

      const opId = resMP.paymentId || idOperacion || 'OK'
      if (resMP.pedido?.estadoPago === 'Pago realizado') {
        setAvisoMercadoPago({
          tipo: 'success',
          texto: `Pago aprobado y verificado con Mercado Pago (Operación #${opId}).`
        })
      } else if (resMP.mpStatus === 'pending' || resMP.mpStatus === 'in_process') {
        setAvisoMercadoPago({
          tipo: 'warning',
          texto: 'Tu pago sigue en revisión por Mercado Pago. El pedido permanecerá como "Pago pendiente" hasta confirmarse.'
        })
      } else if (resMP.mpStatus) {
        setAvisoMercadoPago({
          tipo: 'danger',
          texto: 'El pago en Mercado Pago no fue aprobado. El pedido quedó con estado "Pago pendiente".'
        })
      }
    } finally {
      setVerificandoMP(false)
    }
  }

  useEffect(() => {
    let activo = true

    async function cargarComprobante() {
      setCargando(true)
      setError('')
      try {
        if (paymentId || mpStatusQuery) {
          await verificarConMercadoPago(paymentId, mpStatusQuery)
        } else {
          const data = await obtenerPedidoPorNumero(numeroPedido)
          if (!activo) return
          setPedido(data)

          if (data?.metodoPago === 'Mercado Pago' && data?.estadoPago === 'Pago pendiente') {
            await verificarConMercadoPago(null, null)
          }
        }
      } catch (err) {
        if (activo) {
          setPedido(null)
          setError(
            err.status === 403
              ? 'Acceso denegado (403): este comprobante pertenece a otro usuario.'
              : err.message || 'No se pudo cargar el comprobante solicitado.'
          )
        }
      } finally {
        if (activo) setCargando(false)
      }
    }

    if (numeroPedido) {
      cargarComprobante()
    }

    return () => {
      activo = false
    }
  }, [numeroPedido, paymentId, mpStatusQuery])

  return (
    <PublicTemplate>
      <main className="container py-5">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
          <div>
            <h1 className="h2 fw-bold mb-1">Comprobante de Compra</h1>
            <p className="text-muted mb-0">
              Sonido Vivo · Instrumentos, Audio Pro y Accesorios
            </p>
          </div>

          <div className="d-flex flex-wrap gap-2">
            {pedido?.metodoPago === 'Mercado Pago' && pedido?.estadoPago === 'Pago pendiente' && (
              <button
                type="button"
                className="btn btn-warning btn-sm"
                disabled={verificandoMP}
                onClick={() => verificarConMercadoPago()}
              >
                {verificandoMP ? 'Verificando en Mercado Pago...' : 'Verificar pago en Mercado Pago'}
              </button>
            )}

            {pedido && (
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                onClick={() => window.print()}
              >
                Imprimir comprobante
              </button>
            )}
          </div>
        </div>

        {avisoMercadoPago && (
          <div className={`alert alert-${avisoMercadoPago.tipo}`} role="status">
            {avisoMercadoPago.texto}
          </div>
        )}

        {cargando && !pedido && (
          <div className="alert alert-info" role="status">
            Cargando comprobante desde el servidor...
          </div>
        )}

        {error && (
          <div className="alert alert-danger" role="alert">
            <p className="mb-2 fw-semibold">{error}</p>
            <Link to="/perfil" className="btn btn-sm btn-outline-danger">
              Volver a Mi Perfil
            </Link>
          </div>
        )}

        {pedido && (
          <>
            <section className="card shadow-sm border-0 mb-4">
              <div className="card-header bg-dark text-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
                <div>
                  <span className="small text-uppercase text-white-50 d-block">
                    N° de Comprobante / Orden
                  </span>
                  <strong className="fs-5">{pedido.numeroPedido}</strong>
                </div>
                <div className="text-md-end">
                  <span className="small text-white-50 d-block">Fecha de emisión</span>
                  <span>{formatearFecha(pedido.fecha)}</span>
                </div>
              </div>

              <div className="card-body p-4">
                <div className="row g-4 mb-4">
                  <div className="col-12 col-md-6">
                    <h2 className="h6 text-uppercase text-muted fw-bold">
                      Datos del Cliente
                    </h2>
                    <p className="mb-1">
                      <strong>Nombre:</strong> {pedido.cliente?.nombre} {pedido.cliente?.apellido}
                    </p>
                    <p className="mb-1">
                      <strong>Correo:</strong> {pedido.usuarioEmail || pedido.cliente?.correo}
                    </p>
                    {pedido.cliente?.telefono && (
                      <p className="mb-0">
                        <strong>Teléfono:</strong> {pedido.cliente.telefono}
                      </p>
                    )}
                  </div>

                  <div className="col-12 col-md-6">
                    <h2 className="h6 text-uppercase text-muted fw-bold">
                      Entrega y Seguimiento
                    </h2>
                    <p className="mb-1">
                      <strong>Modalidad:</strong>{' '}
                      {pedido.tipoEntrega === 'despacho'
                        ? 'Despacho a domicilio'
                        : 'Retiro en tienda (Viña del Mar)'}
                    </p>
                    {pedido.tipoEntrega === 'despacho' && (
                      <p className="mb-1">
                        <strong>Dirección:</strong> {pedido.direccion}
                      </p>
                    )}
                    {pedido.codigoSeguimiento && (
                      <p className="mb-1">
                        <strong>Código de seguimiento:</strong>{' '}
                        <span className="badge bg-secondary font-monospace">
                          {pedido.codigoSeguimiento}
                        </span>
                      </p>
                    )}
                    <p className="mb-0">
                      <strong>Estado del pedido:</strong>{' '}
                      <span className={`badge ${obtenerClaseEstadoPedido(pedido.estado)}`}>
                        {pedido.estado}
                      </span>
                    </p>
                  </div>
                </div>

                <h2 className="h6 text-uppercase text-muted fw-bold mb-3">
                  Detalle de Productos
                </h2>

                <div className="table-responsive mb-4">
                  <table className="table table-bordered align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Producto</th>
                        <th className="text-end">Precio Unit.</th>
                        <th className="text-center">Cantidad</th>
                        <th className="text-end">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pedido.productos?.map((item, idx) => (
                        <tr key={item.productoId || item.id || idx}>
                          <td>{item.nombre}</td>
                          <td className="text-end">
                            {formatoPrecio.format(Number(item.precio) || 0)}
                          </td>
                          <td className="text-center">{item.cantidad}</td>
                          <td className="text-end fw-semibold">
                            {formatoPrecio.format(Number(item.subtotal) || 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="row justify-content-end">
                  <div className="col-12 col-md-6 col-lg-5">
                    <div className="bg-light rounded p-3">
                      <p className="d-flex justify-content-between mb-2">
                        <span>Subtotal productos</span>
                        <span>{formatoPrecio.format(Number(pedido.subtotal) || 0)}</span>
                      </p>
                      <p className="d-flex justify-content-between mb-2">
                        <span>Costo de despacho</span>
                        <span>{formatoPrecio.format(Number(pedido.costoDespacho) || 0)}</span>
                      </p>
                      <hr className="my-2" />
                      <p className="d-flex justify-content-between fw-bold fs-5 mb-2">
                        <span>Total</span>
                        <span className="text-success">
                          {formatoPrecio.format(Number(pedido.total) || 0)}
                        </span>
                      </p>
                      <p className="d-flex justify-content-between align-items-center small mb-0">
                        <span>{pedido.metodoPago}</span>
                        <span
                          className={`badge ${
                            pedido.estadoPago === 'Pago pendiente'
                              ? 'bg-warning text-dark'
                              : 'bg-success'
                          }`}
                        >
                          {pedido.estadoPago}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <div className="d-flex flex-wrap gap-2">
              <Link to="/perfil" className="btn btn-dark">
                Volver a Mi Perfil
              </Link>
              <Link to="/catalogo" className="btn btn-outline-primary">
                Seguir comprando
              </Link>
            </div>
          </>
        )}
      </main>
    </PublicTemplate>
  )
}

export default ResultadoCompra