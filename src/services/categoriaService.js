import { obtenerProductos } from './productoService'

export async function obtenerCategorias() {
  const productos = await obtenerProductos()

  const categorias = productos
    .map((producto) => producto.categoria?.trim())
    .filter(Boolean)

  return [...new Set(categorias)].sort((a, b) =>
    a.localeCompare(b, 'es')
  )
}
