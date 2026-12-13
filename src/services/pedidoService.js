import { ENDPOINTS } from '../config/apiConfig'
import { api } from './api'

function lanzarErrorPedido(error, mensajePorDefecto) {
  const mensaje =
    error.response?.data?.mensaje ||
    error.response?.data?.error ||
    error.message ||
    mensajePorDefecto

  const err = new Error(mensaje)
  err.status = error.response?.status
  throw err
}

export async function crearPedido(datosPedido) {
  try {
    const respuesta = await api.post(ENDPOINTS.PEDIDOS, datosPedido)
    return respuesta.data
  } catch (error) {
    lanzarErrorPedido(error, 'No se pudo registrar el pedido')
  }
}

export async function crearPreferenciaMercadoPago(datosPedido) {
  try {
    const respuesta = await api.post(ENDPOINTS.PAGOS_PREFERENCIA, datosPedido)
    return respuesta.data
  } catch (error) {
    lanzarErrorPedido(error, 'No se pudo iniciar el pago con Mercado Pago')
  }
}

export async function confirmarPagoMercadoPago(datosConfirmacion) {
  try {
    const respuesta = await api.post(ENDPOINTS.PAGOS_CONFIRMAR, datosConfirmacion)
    return respuesta.data
  } catch (error) {
    lanzarErrorPedido(error, 'No se pudo confirmar el pago de Mercado Pago')
  }
}

export async function obtenerPedidos() {
  try {
    const respuesta = await api.get(ENDPOINTS.PEDIDOS)
    return Array.isArray(respuesta.data) ? respuesta.data : []
  } catch (error) {
    lanzarErrorPedido(error, 'No se pudieron cargar los pedidos')
  }
}

export async function obtenerMisPedidos() {
  return obtenerPedidos()
}

export async function obtenerTodosLosPedidos() {
  return obtenerPedidos()
}

export async function obtenerPedidoPorNumero(numeroPedido) {
  try {
    const respuesta = await api.get(
      `${ENDPOINTS.PEDIDOS}/${encodeURIComponent(numeroPedido)}`
    )
    return respuesta.data
  } catch (error) {
    lanzarErrorPedido(error, 'No se pudo obtener el comprobante del pedido')
  }
}

export async function actualizarPedidoApi(numeroPedido, cambios) {
  try {
    const respuesta = await api.patch(
      `${ENDPOINTS.PEDIDOS}/${encodeURIComponent(numeroPedido)}`,
      cambios
    )
    return respuesta.data
  } catch (error) {
    lanzarErrorPedido(error, 'No se pudo actualizar el pedido')
  }
}

export async function actualizarEstadoPedido(numeroPedido, payload) {
  return actualizarPedidoApi(numeroPedido, payload)
}
