import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useProductos } from '../context/ProductoContext'
import { useAuth } from '../context/AuthContext'
import CatalogoTemplate from '../components/templates/CatalogoTemplate'
import PublicTemplate from '../components/templates/PublicTemplate'

function Catalogo() {
  const { productos = [], cargando = false } = useProductos()
  const { esAdmin, esVendedor } = useAuth()
  const [busqueda, setBusqueda] = useState('')
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('')

  if (esAdmin) {
    return <Navigate to="/admin/productos" replace />
  }

  const listaProductos = Array.isArray(productos) ? productos : []

  const categorias = [
    ...new Set(
      listaProductos
        .map(producto => producto.categoria?.trim())
        .filter(Boolean)
    )
  ].sort((a, b) => a.localeCompare(b, 'es'))

  const productosFiltrados = listaProductos.filter(producto => {
    const nombre = (producto.nombre || '').toLowerCase()
    const busquedaNormalizada = busqueda.trim().toLowerCase()

    const coincideNombre = nombre.includes(busquedaNormalizada)

    const coincideCategoria =
      categoriaSeleccionada === '' ||
      producto.categoria?.trim() === categoriaSeleccionada

    return coincideNombre && coincideCategoria
  })

  return (
    <PublicTemplate>
      {esVendedor && (
        <div className="container pt-4">
          <div className="alert alert-info mb-0" role="status">
            <strong>Modo consulta de Vendedor:</strong> estás visualizando el catálogo y stock en tiempo real para asesorar clientes. Las compras están deshabilitadas para tu rol.
          </div>
        </div>
      )}

      {cargando ? (
        <div className="container py-5 text-center">
          <p className="text-muted">Cargando instrumentos...</p>
        </div>
      ) : (
        <CatalogoTemplate
          productos={productosFiltrados}
          busqueda={busqueda}
          onBusquedaChange={evento => setBusqueda(evento.target.value)}
          categorias={categorias}
          categoriaSeleccionada={categoriaSeleccionada}
          onCategoriaChange={evento =>
            setCategoriaSeleccionada(evento.target.value)
          }
        />
      )}
    </PublicTemplate>
  )
}

export default Catalogo
