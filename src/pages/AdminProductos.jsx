import { useState } from 'react'
import { useProductos } from '../context/ProductoContext'
import { useAuth } from '../context/AuthContext'
import PublicTemplate from '../components/templates/PublicTemplate'
import { obtenerPrecioFinal } from '../utils/precioProducto'

const formularioInicial = {
  nombre: '',
  categoria: '',
  marca: '',
  modelo: '',
  stock: '',
  precio: '',
  descripcion: '',
  enOferta: false,
  descuento: '10'
}

const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0
})

const LIMITE_STOCK_CRITICO = 5

function AdminProductos() {
  const {
    productos,
    crearProducto,
    editarProducto,
    cambiarStockProducto,
    borrarProducto
  } = useProductos()

  const { esAdmin, esVendedor } = useAuth()

  const [formulario, setFormulario] = useState(formularioInicial)
  const [productoEnEdicion, setProductoEnEdicion] = useState(null)
  const [mensaje, setMensaje] = useState('')
  const [errores, setErrores] = useState({})
  const [filtroStock, setFiltroStock] = useState('todos')
  const [stockEditado, setStockEditado] = useState({})
  const [guardandoStock, setGuardandoStock] = useState({})
  const [errorStock, setErrorStock] = useState({})
  const [productoAEliminar, setProductoAEliminar] = useState(null)
  const [eliminando, setEliminando] = useState(false)

  const categorias = [
    ...new Set(
      productos
        .map(producto => producto.categoria?.trim())
        .filter(Boolean)
    )
  ].sort((a, b) => a.localeCompare(b, 'es'))

  const productosAgotados = productos.filter(
    producto => Number(producto.stock) === 0
  ).length

  const productosStockBajo = productos.filter(
    producto =>
      Number(producto.stock) > 0 &&
      Number(producto.stock) <= LIMITE_STOCK_CRITICO
  ).length

  const productosStockNormal = productos.filter(
    producto => Number(producto.stock) > LIMITE_STOCK_CRITICO
  ).length

  const productosEnOferta = productos.filter(
    producto =>
      producto.enOferta === true &&
      Number(producto.descuento) >= 5 &&
      Number(producto.descuento) <= 90
  ).length

  const productosFiltrados = productos.filter(producto => {
    const stock = Number(producto.stock)

    if (filtroStock === 'critico') {
      return stock <= LIMITE_STOCK_CRITICO
    }

    if (filtroStock === 'agotados') {
      return stock === 0
    }

    if (filtroStock === 'bajo') {
      return stock > 0 && stock <= LIMITE_STOCK_CRITICO
    }

    return true
  })

  function manejarCambio(evento) {
    const { name, value } = evento.target

    setFormulario(previo => ({
      ...previo,
      [name]: value
    }))

    setErrores(previos => ({
      ...previos,
      [name]: ''
    }))
  }

  function manejarCambioOferta(evento) {
    const activada = evento.target.checked

    setFormulario(previo => ({
      ...previo,
      enOferta: activada,
      descuento: activada
        ? (
            previo.descuento && Number(previo.descuento) >= 5
              ? previo.descuento
              : '10'
          )
        : '0'
    }))

    setErrores(previos => ({
      ...previos,
      descuento: ''
    }))
  }

  function limpiarFormulario() {
    setFormulario({ ...formularioInicial })
    setProductoEnEdicion(null)
    setErrores({})
  }

  async function manejarEnvio(evento) {
    evento.preventDefault()
    setMensaje('')
    setErrores({})

    const datosProducto = {
      nombre: formulario.nombre.trim(),
      categoria: formulario.categoria.trim(),
      marca: formulario.marca.trim(),
      modelo: formulario.modelo.trim(),
      stock: Number(formulario.stock),
      precio: Number(formulario.precio),
      descripcion: formulario.descripcion.trim(),
      enOferta: formulario.enOferta,
      descuento: formulario.enOferta
        ? Number(formulario.descuento)
        : 0
    }

    const nuevosErrores = {}

    if (!datosProducto.nombre) nuevosErrores.nombre = 'Ingresa un nombre.'
    if (!datosProducto.categoria) nuevosErrores.categoria = 'Selecciona una categoría.'
    if (!datosProducto.marca) nuevosErrores.marca = 'Ingresa una marca.'
    if (!datosProducto.modelo) nuevosErrores.modelo = 'Ingresa un modelo.'
    if (!datosProducto.descripcion) nuevosErrores.descripcion = 'Ingresa una descripción.'

    if (
      formulario.stock === '' ||
      !Number.isInteger(datosProducto.stock) ||
      datosProducto.stock < 0
    ) {
      nuevosErrores.stock = 'Ingresa un stock entero mayor o igual a cero.'
    }

    if (
      formulario.precio === '' ||
      !Number.isFinite(datosProducto.precio) ||
      datosProducto.precio <= 0
    ) {
      nuevosErrores.precio = 'Ingresa un precio válido mayor a cero.'
    }

    if (
      formulario.enOferta &&
      (
        !Number.isInteger(datosProducto.descuento) ||
        datosProducto.descuento < 5 ||
        datosProducto.descuento > 90 ||
        datosProducto.descuento % 5 !== 0
      )
    ) {
      nuevosErrores.descuento = 'El descuento debe estar entre 5% y 90%.'
    }

    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      setMensaje('Revisa los campos indicados antes de guardar.')
      return
    }

    try {
      if (productoEnEdicion) {
        await editarProducto(productoEnEdicion.id, datosProducto)
        setMensaje('Producto actualizado correctamente.')
      } else {
        await crearProducto(datosProducto)
        setMensaje('Producto agregado correctamente.')
      }

      limpiarFormulario()
    } catch (error) {
      const erroresApi = error.response?.data?.errores

      if (erroresApi && typeof erroresApi === 'object') {
        setErrores(erroresApi)
        setMensaje('Revisa los campos indicados antes de guardar.')
      } else {
        setMensaje(
          error.response?.data?.mensaje ||
          'No se pudo guardar el producto. Inténtalo nuevamente.'
        )
      }
    }
  }

  function prepararEdicion(producto) {
    setProductoEnEdicion(producto)

    setFormulario({
      nombre: producto.nombre,
      categoria: producto.categoria,
      marca: producto.marca,
      modelo: producto.modelo,
      stock: String(producto.stock),
      precio: String(producto.precio),
      descripcion: producto.descripcion,
      enOferta: producto.enOferta === true,
      descuento: String(
        producto.enOferta && Number(producto.descuento) >= 5
          ? producto.descuento
          : 10
      )
    })

    setErrores({})
    setMensaje('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function manejarEliminacion() {
    if (!productoAEliminar || eliminando) return

    setEliminando(true)

    try {
      await borrarProducto(productoAEliminar.id)

      if (productoEnEdicion?.id === productoAEliminar.id) {
        limpiarFormulario()
      }

      setMensaje('Producto eliminado correctamente.')
      setProductoAEliminar(null)
    } catch (error) {
      setMensaje(
        error.response?.data?.mensaje ||
        'No se pudo eliminar el producto. Inténtalo nuevamente.'
      )
    } finally {
      setEliminando(false)
    }
  }

  function manejarCambioStock(id, valor) {
    setStockEditado(previo => ({
      ...previo,
      [id]: valor
    }))

    setErrorStock(previo => ({
      ...previo,
      [id]: ''
    }))
  }

  async function guardarStock(producto) {
    const valor = stockEditado[producto.id]

    if (
      valor === undefined ||
      valor === '' ||
      !Number.isInteger(Number(valor)) ||
      Number(valor) < 0
    ) {
      setErrorStock(previo => ({
        ...previo,
        [producto.id]: 'Ingresa un número entero válido.'
      }))
      return
    }

    const nuevoStock = Number(valor)

    if (nuevoStock === Number(producto.stock)) {
      setErrorStock(previo => ({
        ...previo,
        [producto.id]: 'El stock no ha cambiado.'
      }))
      return
    }

    setGuardandoStock(previo => ({
      ...previo,
      [producto.id]: true
    }))

    setErrorStock(previo => ({
      ...previo,
      [producto.id]: ''
    }))

    try {
      await cambiarStockProducto(producto.id, nuevoStock)

      setStockEditado(previo => {
        const actualizado = { ...previo }
        delete actualizado[producto.id]
        return actualizado
      })

      setMensaje(`Stock de "${producto.nombre}" actualizado correctamente.`)
    } catch (error) {
      setErrorStock(previo => ({
        ...previo,
        [producto.id]:
          error.response?.data?.mensaje ||
          'No se pudo actualizar el stock.'
      }))
    } finally {
      setGuardandoStock(previo => ({
        ...previo,
        [producto.id]: false
      }))
    }
  }

  const precioVistaPrevia = obtenerPrecioFinal({
    precio: formulario.precio,
    enOferta: formulario.enOferta,
    descuento: formulario.descuento
  })

  return (
    <PublicTemplate>
      <main className="container py-5">
        <h1 className="mb-4">Administración de productos</h1>

        <p className="text-muted">
          {esAdmin
            ? 'Gestiona los productos, ofertas y existencias del inventario.'
            : 'Consulta el inventario y actualiza las existencias de los productos.'}
        </p>

        {mensaje && (
          <div
            className={`alert ${
              Object.keys(errores).length > 0
                ? 'alert-danger'
                : 'alert-info'
            }`}
            role="status"
          >
            {mensaje}
          </div>
        )}

        {esAdmin && (
          <section className="card shadow-sm mb-5">
            <div className="card-body">
              <h2 className="h4 mb-4">
                {productoEnEdicion
                  ? 'Editar producto'
                  : 'Agregar producto'}
              </h2>

              <form onSubmit={manejarEnvio}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label htmlFor="nombre" className="form-label">
                      Nombre
                    </label>

                    <input
                      id="nombre"
                      name="nombre"
                      className={`form-control ${errores.nombre ? 'is-invalid' : ''}`}
                      value={formulario.nombre}
                      onChange={manejarCambio}
                      required
                    />

                    {errores.nombre && (
                      <div className="invalid-feedback">{errores.nombre}</div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="categoria" className="form-label">
                      Categoría
                    </label>

                    <select
                      id="categoria"
                      name="categoria"
                      className={`form-select ${errores.categoria ? 'is-invalid' : ''}`}
                      value={formulario.categoria}
                      onChange={manejarCambio}
                      required
                    >
                      <option value="">Selecciona una categoría</option>

                      {categorias.map(categoria => (
                        <option key={categoria} value={categoria}>
                          {categoria}
                        </option>
                      ))}
                    </select>

                    {errores.categoria && (
                      <div className="invalid-feedback">{errores.categoria}</div>
                    )}
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="marca" className="form-label">
                      Marca
                    </label>

                    <input
                      id="marca"
                      name="marca"
                      className={`form-control ${errores.marca ? 'is-invalid' : ''}`}
                      value={formulario.marca}
                      onChange={manejarCambio}
                      required
                    />

                    {errores.marca && (
                      <div className="invalid-feedback">{errores.marca}</div>
                    )}
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="modelo" className="form-label">
                      Modelo
                    </label>

                    <input
                      id="modelo"
                      name="modelo"
                      className={`form-control ${errores.modelo ? 'is-invalid' : ''}`}
                      value={formulario.modelo}
                      onChange={manejarCambio}
                      required
                    />

                    {errores.modelo && (
                      <div className="invalid-feedback">{errores.modelo}</div>
                    )}
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="stock" className="form-label">
                      Stock
                    </label>

                    <input
                      id="stock"
                      name="stock"
                      type="number"
                      min="0"
                      step="1"
                      className={`form-control ${errores.stock ? 'is-invalid' : ''}`}
                      value={formulario.stock}
                      onChange={manejarCambio}
                      required
                    />

                    {errores.stock && (
                      <div className="invalid-feedback">{errores.stock}</div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="precio" className="form-label">
                      Precio original (CLP)
                    </label>

                    <input
                      id="precio"
                      name="precio"
                      type="number"
                      min="1"
                      step="1"
                      className={`form-control ${errores.precio ? 'is-invalid' : ''}`}
                      value={formulario.precio}
                      onChange={manejarCambio}
                      required
                    />

                    {errores.precio && (
                      <div className="invalid-feedback">{errores.precio}</div>
                    )}
                  </div>

                  <div className="col-12">
                    <div className="form-check form-switch">
                      <input
                        id="enOferta"
                        name="enOferta"
                        type="checkbox"
                        className="form-check-input"
                        checked={formulario.enOferta}
                        onChange={manejarCambioOferta}
                      />

                      <label htmlFor="enOferta" className="form-check-label">
                        Activar oferta para este producto
                      </label>
                    </div>
                  </div>

                  {formulario.enOferta && (
                    <div className="col-md-6">
                      <label htmlFor="descuento" className="form-label">
                        Porcentaje de descuento
                      </label>

                      <select
                        id="descuento"
                        name="descuento"
                        className={`form-select ${errores.descuento ? 'is-invalid' : ''}`}
                        value={formulario.descuento}
                        onChange={manejarCambio}
                        required
                      >
                        {Array.from(
                          { length: 18 },
                          (_, indice) => (indice + 1) * 5
                        ).map(valor => (
                          <option key={valor} value={String(valor)}>
                            {valor} %
                          </option>
                        ))}
                      </select>

                      {errores.descuento && (
                        <div className="invalid-feedback">{errores.descuento}</div>
                      )}

                      {Number(formulario.precio) > 0 && (
                        <div className="alert alert-success mt-3 mb-0">
                          <span className="d-block small">
                            Precio original: {formatoPrecio.format(Number(formulario.precio))}
                          </span>

                          <span className="d-block fw-bold">
                            Precio con descuento: {formatoPrecio.format(precioVistaPrevia)}
                          </span>

                          <span className="small">
                            Ahorras{' '}
                            {formatoPrecio.format(
                              Number(formulario.precio) - precioVistaPrevia
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="col-12">
                    <label htmlFor="descripcion" className="form-label">
                      Descripción
                    </label>

                    <textarea
                      id="descripcion"
                      name="descripcion"
                      className={`form-control ${errores.descripcion ? 'is-invalid' : ''}`}
                      rows="3"
                      value={formulario.descripcion}
                      onChange={manejarCambio}
                      required
                    />

                    {errores.descripcion && (
                      <div className="invalid-feedback">{errores.descripcion}</div>
                    )}
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2 mt-4">
                  <button type="submit" className="btn btn-primary">
                    {productoEnEdicion ? 'Guardar cambios' : 'Agregar producto'}
                  </button>

                  {productoEnEdicion && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={limpiarFormulario}
                    >
                      Cancelar edición
                    </button>
                  )}
                </div>
              </form>
            </div>
          </section>
        )}

        <section>
          <h2 className="h4 mb-3">
            Inventario ({productos.length})
          </h2>

          <div className="row g-3 mb-4">
            <div className="col-12 col-md-3">
              <div className="card border-danger h-100">
                <div className="card-body">
                  <h3 className="h6 text-danger">Productos agotados</h3>
                  <p className="display-6 mb-0">{productosAgotados}</p>
                  <small className="text-muted">Stock igual a 0</small>
                </div>
              </div>
            </div>

            <div className="col-12 col-md-3">
              <div className="card border-warning h-100">
                <div className="card-body">
                  <h3 className="h6 text-warning-emphasis">Stock bajo</h3>
                  <p className="display-6 mb-0">{productosStockBajo}</p>
                  <small className="text-muted">Entre 1 y 5 unidades</small>
                </div>
              </div>
            </div>

            <div className="col-12 col-md-3">
              <div className="card border-success h-100">
                <div className="card-body">
                  <h3 className="h6 text-success">Stock normal</h3>
                  <p className="display-6 mb-0">{productosStockNormal}</p>
                  <small className="text-muted">Más de 5 unidades</small>
                </div>
              </div>
            </div>

            {esAdmin && (
              <div className="col-12 col-md-3">
                <div className="card border-danger h-100">
                  <div className="card-body">
                    <h3 className="h6 text-danger">Productos en oferta</h3>
                    <p className="display-6 mb-0">{productosEnOferta}</p>
                    <small className="text-muted">Con descuento activo</small>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="card shadow-sm mb-3">
            <div className="card-body">
              <label htmlFor="filtroStock" className="form-label fw-semibold">
                Filtrar inventario por stock
              </label>

              <select
                id="filtroStock"
                className="form-select"
                value={filtroStock}
                onChange={evento => setFiltroStock(evento.target.value)}
              >
                <option value="todos">Todos los productos</option>
                <option value="critico">Stock crítico (5 o menos)</option>
                <option value="agotados">Productos agotados</option>
                <option value="bajo">Stock bajo (1 a 5)</option>
              </select>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-striped table-hover align-middle">
              <thead className="table-dark">
                <tr>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {productosFiltrados.map(producto => {
                  const precioOriginal = Number(producto.precio) || 0
                  const precioFinal = obtenerPrecioFinal(producto)
                  const tieneDescuento =
                    producto.enOferta === true &&
                    precioFinal < precioOriginal

                  const stockActual = stockEditado[producto.id] ?? String(producto.stock)

                  return (
                    <tr key={producto.id}>
                      <td>
                        <strong>{producto.nombre}</strong>

                        <div className="text-muted small">
                          {producto.marca} · {producto.modelo}
                        </div>

                        {tieneDescuento && (
                          <span className="badge text-bg-danger mt-1">
                            Oferta {producto.descuento}%
                          </span>
                        )}
                      </td>

                      <td>{producto.categoria}</td>

                      <td>
                        {tieneDescuento && (
                          <div className="small text-muted text-decoration-line-through">
                            {formatoPrecio.format(precioOriginal)}
                          </div>
                        )}

                        <strong className={tieneDescuento ? 'text-danger' : ''}>
                          {formatoPrecio.format(precioFinal)}
                        </strong>
                      </td>

                      <td>
                        <span
                          className={
                            Number(producto.stock) === 0
                              ? 'badge text-bg-danger'
                              : Number(producto.stock) <= LIMITE_STOCK_CRITICO
                                ? 'badge text-bg-warning'
                                : 'badge text-bg-success'
                          }
                        >
                          {producto.stock}
                        </span>

                        {esVendedor && (
                          <div className="mt-2" style={{ minWidth: '130px' }}>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              className={`form-control form-control-sm ${
                                errorStock[producto.id] ? 'is-invalid' : ''
                              }`}
                              aria-label={`Nuevo stock de ${producto.nombre}`}
                              value={stockActual}
                              onChange={evento =>
                                manejarCambioStock(producto.id, evento.target.value)
                              }
                            />

                            {errorStock[producto.id] && (
                              <div className="invalid-feedback">
                                {errorStock[producto.id]}
                              </div>
                            )}

                            <button
                              type="button"
                              className="btn btn-sm btn-outline-success mt-2 w-100"
                              disabled={Boolean(guardandoStock[producto.id])}
                              onClick={() => guardarStock(producto)}
                            >
                              {guardandoStock[producto.id]
                                ? 'Guardando...'
                                : 'Actualizar stock'}
                            </button>
                          </div>
                        )}
                      </td>

                      <td>
                        {esAdmin && (
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => prepararEdicion(producto)}
                            >
                              Editar
                            </button>

                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => setProductoAEliminar(producto)}
                            >
                              Eliminar
                            </button>
                          </div>
                        )}

                        {esVendedor && (
                          <span className="text-muted small">
                            Solo gestión de stock
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}

                {productosFiltrados.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-4">
                      No hay productos que coincidan con este filtro.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {productoAEliminar && (
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tituloModalEliminar"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content shadow">
                <div className="modal-header">
                  <h2 className="modal-title fs-5" id="tituloModalEliminar">
                    Confirmar eliminación
                  </h2>

                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Cerrar"
                    disabled={eliminando}
                    onClick={() => setProductoAEliminar(null)}
                  />
                </div>

                <div className="modal-body">
                  <p className="mb-2">
                    ¿Estás seguro de que deseas eliminar este producto?
                  </p>

                  <p className="fw-bold mb-0">
                    {productoAEliminar.nombre}
                  </p>

                  <p className="text-muted small mt-3 mb-0">
                    Esta acción no se puede deshacer.
                  </p>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={eliminando}
                    onClick={() => setProductoAEliminar(null)}
                  >
                    Cancelar
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={eliminando}
                    onClick={manejarEliminacion}
                  >
                    {eliminando ? 'Eliminando...' : 'Sí, eliminar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </PublicTemplate>
  )
}

export default AdminProductos
