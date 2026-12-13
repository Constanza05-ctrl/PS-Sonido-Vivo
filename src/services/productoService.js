import { api } from './api'

export async function obtenerProductos(signal) {
  const respuesta = await api.get('/productos', { signal })
  return respuesta.data
}

export async function agregarProducto(dto) {
  const respuesta = await api.post('/productos', dto)
  return respuesta.data
}

export async function actualizarProducto(id, dto) {
  const respuesta = await api.put(`/productos/${id}`, dto)
  return respuesta.data
}

export async function actualizarStockProducto(id, stock) {
  const respuesta = await api.patch(`/productos/${id}/stock`, { stock })
  return respuesta.data
}

export async function eliminarProducto(id) {
  await api.delete(`/productos/${id}`)
}
