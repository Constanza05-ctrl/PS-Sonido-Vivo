import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCarrito } from '../context/CarritoContext'
import { useAuth } from '../context/AuthContext'
import { useProductos } from '../context/ProductoContext'
import { crearPedido, crearPreferenciaMercadoPago } from '../services/pedidoService'
import PublicTemplate from '../components/templates/PublicTemplate'

const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0
})

function Checkout() {
  const { items, totalCompra, vaciarCarrito } = useCarrito()
  const { usuario } = useAuth()
  const { recargarProductos } = useProductos()

  const partesNombre = (usuario?.nombre || '').trim().split(' ')
  const [nombre, setNombre] = useState(partesNombre[0] || '')
  const [apellido, setApellido] = useState(partesNombre.slice(1).join(' ') || '')
  const [correo, setCorreo] = useState(usuario?.email || '')
  const [telefono, setTelefono] = useState('')
  const [tipoEntrega, setTipoEntrega] = useState('retiro')
  const [direccion, setDireccion] = useState('')
  const [metodoPago, setMetodoPago] = useState('')
  const [compraConfirmada, setCompraConfirmada] = useState(null)
  const [errorConfirmacion, setErrorConfirmacion] = useState('')
  const [enviando, setEnviando] = useState(false)

  const subtotal = Number(totalCompra) || 0

  const costoDespacho =
    tipoEntrega === 'despacho'
      ? Math.round(subtotal * 0.10)
      : 0

  const totalFinal = subtotal + costoDespacho

  function manejarCambioEntrega(nuevoTipo) {
    setTipoEntrega(nuevoTipo)
    if (nuevoTipo === 'despacho' && metodoPago === 'Pago en efectivo en tienda') {
      setMetodoPago('')
    }
  }

  async function manejarConfirmacion(evento) {
    evento.preventDefault()
    setErrorConfirmacion('')

    if (items.length === 0) {
      setErrorConfirmacion(
        'Tu carrito está vacío. Agrega productos antes de comprar.'
      )
      return
    }

    if (!metodoPago) {
      setErrorConfirmacion('Selecciona un método de pago.')
      return
    }

    if (tipoEntrega === 'despacho' && !direccion.trim()) {
      setErrorConfirmacion('Ingresa una dirección válida para el despacho.')
      return
    }

    const payload = {
      numeroPedido: `SV-${Date.now()}`,
      frontendUrl: window.location.origin,
      cliente: {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        correo: correo.trim(),
        telefono: telefono.trim()
      },
      tipoEntrega,
      direccion: tipoEntrega === 'despacho' ? direccion.trim() : '',
      metodoPago,
      productos: items.map(item => ({
        id: item.id,
        nombre: item.nombre,
        precio: Number(item.precio),
        cantidad: Number(item.cantidad)
      }))
    }

    setEnviando(true)
    try {
      if (metodoPago === 'Mercado Pago') {
        const respuestaMP = await crearPreferenciaMercadoPago(payload)
        if (!respuestaMP?.initPoint) {
          throw new Error('Mercado Pago no devolvió la URL de pago.')
        }
        vaciarCarrito()
        window.location.href = respuestaMP.initPoint
        return
      }

      const pedidoCreado = await crearPedido(payload)
      await recargarProductos()
      vaciarCarrito()
      setCompraConfirmada(pedidoCreado)
    } catch (error) {
      if (error.status === 409) {
        setErrorConfirmacion(
          `Conflicto de inventario (409): ${error.message}. Ajusta la cantidad en tu carrito antes de continuar.`
        )
      } else {
        setErrorConfirmacion(
          error.message ||
            'No pudimos registrar tu pedido. Tu carrito se mantiene intacto. Puedes intentarlo nuevamente.'
        )
      }
    } finally {
      setEnviando(false)
    }
  }

  if (compraConfirmada) {
    const pedido = compraConfirmada
    const pagoPendiente = pedido.estadoPago === 'Pago pendiente'

    return (
      <PublicTemplate>
        <main className="container py-5">
          <div className="alert alert-success" role="status">
            <h1 className="h3">¡Compra confirmada!</h1>
            <p className="mb-1">
              Gracias por comprar en Sonido Vivo, {pedido.cliente?.nombre}.
            </p>
            <p className="mb-0">
              Tu pedido quedó persistido en el sistema y el stock fue actualizado automáticamente.
            </p>
          </div>

          <section className="card mb-4">
            <div className="card-body">
              <h2 className="h4">Resumen de tu pedido</h2>

              <p>
                <strong>Número de pedido:</strong>{' '}
                {pedido.numeroPedido}
              </p>

              <p>
                <strong>Cliente:</strong>{' '}
                {pedido.cliente?.nombre} {pedido.cliente?.apellido}
              </p>

              <p>
                <strong>Correo:</strong> {pedido.usuarioEmail || pedido.cliente?.correo}
              </p>

              <p>
                <strong>Entrega:</strong>{' '}
                {pedido.tipoEntrega === 'retiro'
                  ? 'Retiro en tienda'
                  : 'Despacho a domicilio'}
              </p>

              {pedido.tipoEntrega === 'despacho' && (
                <p>
                  <strong>Dirección:</strong> {pedido.direccion}
                </p>
              )}

              <p>
                <strong>Método de pago:</strong> {pedido.metodoPago}
              </p>

              <p>
                <strong>Estado del pago:</strong>{' '}
                <span className={`badge ${pagoPendiente ? 'bg-warning text-dark' : 'bg-success'}`}>
                  {pedido.estadoPago}
                </span>
                {pagoPendiente && (
                  <span className="text-muted small ms-2">
                    (Deberás abonar en caja al retirar tu pedido en tienda)
                  </span>
                )}
              </p>

              <h3 className="h5 mt-4">Productos comprados</h3>

              <ul className="list-group mb-3">
                {pedido.productos?.map((item, idx) => (
                  <li
                    className="list-group-item d-flex justify-content-between gap-3"
                    key={item.productoId || item.id || idx}
                  >
                    <span>
                      {item.nombre} × {item.cantidad}
                    </span>
                    <span className="text-nowrap">
                      {formatoPrecio.format(Number(item.subtotal) || 0)}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="d-flex justify-content-between mb-2">
                <span>Subtotal productos</span>
                <span>{formatoPrecio.format(Number(pedido.subtotal) || 0)}</span>
              </p>

              <p className="d-flex justify-content-between mb-2">
                <span>Costo de despacho</span>
                <span>{formatoPrecio.format(Number(pedido.costoDespacho) || 0)}</span>
              </p>

              <p className="d-flex justify-content-between fw-bold fs-5">
                <span>Total de la compra</span>
                <span>{formatoPrecio.format(Number(pedido.total) || 0)}</span>
              </p>

              <p className="mb-0">
                <strong>Estado del pedido:</strong>{' '}
                <span className="badge bg-info text-dark">{pedido.estado}</span>
              </p>
            </div>
          </section>

          <div className="d-flex flex-wrap gap-2">
            <Link
              to={`/comprobante/${pedido.numeroPedido}`}
              state={{ pedido }}
              className="btn btn-primary"
            >
              Ver / Imprimir comprobante
            </Link>
            <Link to="/perfil" className="btn btn-dark">
              Ver estado en Mi Perfil
            </Link>
            <Link to="/catalogo" className="btn btn-outline-primary">
              Volver al catálogo
            </Link>
          </div>
        </main>
      </PublicTemplate>
    )
  }

  if (items.length === 0) {
    return (
      <PublicTemplate>
        <main className="container py-5">
          <h1>Confirmar compra</h1>
          <p>Tu carrito está vacío. Agrega productos antes de continuar.</p>
          <Link to="/catalogo" className="btn btn-primary">
            Ir al catálogo
          </Link>
        </main>
      </PublicTemplate>
    )
  }

  return (
    <PublicTemplate>
      <main className="container py-5">
        <h1 className="mb-4">Confirmar compra</h1>

        <div className="row g-4">
          <section className="col-12 col-lg-7">
            <form onSubmit={manejarConfirmacion}>
              <fieldset className="border rounded p-3 mb-4">
                <legend className="float-none w-auto px-2">
                  Datos del cliente
                </legend>

                <div className="mb-3">
                  <label htmlFor="nombre" className="form-label">
                    Nombre
                  </label>
                  <input
                    id="nombre"
                    className="form-control"
                    type="text"
                    value={nombre}
                    onChange={evento => setNombre(evento.target.value)}
                    autoComplete="given-name"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="apellido" className="form-label">
                    Apellido
                  </label>
                  <input
                    id="apellido"
                    className="form-control"
                    type="text"
                    value={apellido}
                    onChange={evento => setApellido(evento.target.value)}
                    autoComplete="family-name"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="correo" className="form-label">
                    Correo electrónico
                  </label>
                  <input
                    id="correo"
                    className="form-control"
                    type="email"
                    value={correo}
                    onChange={evento => setCorreo(evento.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="telefono" className="form-label">
                    Teléfono
                  </label>
                  <input
                    id="telefono"
                    className="form-control"
                    type="tel"
                    value={telefono}
                    onChange={evento => setTelefono(evento.target.value)}
                    autoComplete="tel"
                    required
                  />
                </div>
              </fieldset>

              <fieldset className="border rounded p-3 mb-4">
                <legend className="float-none w-auto px-2">
                  Tipo de entrega
                </legend>

                <div className="form-check mb-2">
                  <input
                    id="retiro"
                    className="form-check-input"
                    type="radio"
                    name="tipoEntrega"
                    value="retiro"
                    checked={tipoEntrega === 'retiro'}
                    onChange={evento => manejarCambioEntrega(evento.target.value)}
                  />
                  <label htmlFor="retiro" className="form-check-label">
                    Retiro en tienda — Gratis
                  </label>
                </div>

                <div className="form-check mb-3">
                  <input
                    id="despacho"
                    className="form-check-input"
                    type="radio"
                    name="tipoEntrega"
                    value="despacho"
                    checked={tipoEntrega === 'despacho'}
                    onChange={evento => manejarCambioEntrega(evento.target.value)}
                  />
                  <label htmlFor="despacho" className="form-check-label">
                    Despacho a domicilio — 10 % del subtotal
                  </label>
                </div>

                {tipoEntrega === 'despacho' && (
                  <div>
                    <label htmlFor="direccion" className="form-label">
                      Dirección de despacho
                    </label>
                    <input
                      id="direccion"
                      className="form-control"
                      type="text"
                      value={direccion}
                      onChange={evento => setDireccion(evento.target.value)}
                      autoComplete="street-address"
                      required
                    />
                  </div>
                )}
              </fieldset>

              <fieldset className="border rounded p-3 mb-4">
                <legend className="float-none w-auto px-2">
                  Método de pago
                </legend>

                <div className="mb-2">
                  <label htmlFor="metodoPago" className="form-label">
                    Selecciona cómo pagarás
                  </label>

                  <select
                    id="metodoPago"
                    className="form-select"
                    value={metodoPago}
                    onChange={evento => setMetodoPago(evento.target.value)}
                    required
                  >
                    <option value="">Selecciona un método de pago</option>
                    <option value="Mercado Pago">
                      Mercado Pago (Checkout Pro · Tarjetas y Webpay)
                    </option>
                    <option value="Tarjeta de crédito/débito">
                      Tarjeta de crédito/débito (Pago directo)
                    </option>
                    <option value="Transferencia bancaria">
                      Transferencia bancaria (Pago inmediato)
                    </option>
                    {tipoEntrega === 'retiro' && (
                      <option value="Pago en efectivo en tienda">
                        Pago en efectivo en tienda (Pago pendiente al retirar)
                      </option>
                    )}
                  </select>
                </div>

                <small className="text-muted">
                  {metodoPago === 'Mercado Pago'
                    ? 'Serás redirigido a la pasarela oficial de Mercado Pago para autorizar el pago.'
                    : tipoEntrega === 'retiro'
                      ? 'Si eliges pago en efectivo, tu pedido quedará con estado "Pago pendiente" hasta cancelar en tienda.'
                      : 'Para despacho a domicilio solo se admiten pagos electrónicos previos.'}
                </small>
              </fieldset>

              {errorConfirmacion && (
                <div className="alert alert-danger" role="alert">
                  <p className="mb-2">{errorConfirmacion}</p>
                  <button
                    type="submit"
                    className="btn btn-outline-danger btn-sm"
                    disabled={enviando}
                  >
                    Reintentar registro del pedido
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-success"
                disabled={enviando}
              >
                {enviando
                  ? metodoPago === 'Mercado Pago'
                    ? 'Redirigiendo a Mercado Pago...'
                    : 'Procesando compra...'
                  : metodoPago === 'Mercado Pago'
                    ? 'Continuar a Mercado Pago'
                    : 'Confirmar compra'}
              </button>
            </form>
          </section>

          <aside className="col-12 col-lg-5">
            <div className="card">
              <div className="card-body">
                <h2 className="h4 card-title">Resumen de compra</h2>

                <ul className="list-group list-group-flush mb-3">
                  {items.map(item => (
                    <li
                      className="list-group-item px-0"
                      key={item.id}
                    >
                      <div className="d-flex justify-content-between gap-3">
                        <span>
                          {item.nombre} × {item.cantidad}
                        </span>
                        <span className="text-nowrap">
                          {formatoPrecio.format(
                            Number(item.precio) * Number(item.cantidad)
                          )}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                <p className="d-flex justify-content-between">
                  <span>Subtotal productos</span>
                  <span>{formatoPrecio.format(subtotal)}</span>
                </p>

                <p className="d-flex justify-content-between">
                  <span>Costo de despacho</span>
                  <span>{formatoPrecio.format(costoDespacho)}</span>
                </p>

                <p className="d-flex justify-content-between fw-bold fs-5">
                  <span>Total</span>
                  <span>{formatoPrecio.format(totalFinal)}</span>
                </p>

                <p className="text-secondary small">
                  El despacho corresponde al 10 % del subtotal.
                  El retiro en tienda es gratuito.
                </p>

                <Link to="/carrito" className="btn btn-outline-secondary w-100">
                  Volver al carrito
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </PublicTemplate>
  )
}

export default Checkout