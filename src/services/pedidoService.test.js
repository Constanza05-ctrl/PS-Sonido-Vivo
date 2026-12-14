import { describe, it, expect, vi, beforeEach } from 'vitest'
import { api } from './api'
import { ENDPOINTS } from '../config/apiConfig'
import {
  crearPedido,
  crearPreferenciaMercadoPago,
  confirmarPagoMercadoPago,
  obtenerPedidos,
  obtenerMisPedidos,
  obtenerTodosLosPedidos,
  obtenerPedidoPorNumero,
  actualizarPedidoApi,
  actualizarEstadoPedido
} from './pedidoService'

vi.mock('./api', () => ({
  api: {
    post: vi.fn(),
    get: vi.fn(),
    patch: vi.fn()
  }
}))

describe('pedidoService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('crea un pedido y retorna respuesta.data', async () => {
    const payload = { items: [{ id: 1, cantidad: 2 }] }
    const mockRespuesta = { data: { id: 10, numeroPedido: 'PED-001' } }
    api.post.mockResolvedValueOnce(mockRespuesta)

    const resultado = await crearPedido(payload)

    expect(api.post).toHaveBeenCalledWith(ENDPOINTS.PEDIDOS, payload)
    expect(resultado).toEqual(mockRespuesta.data)
  })

  it('lanza error con mensaje del backend y status cuando falla crearPedido', async () => {
    const errorApi = {
      response: {
        status: 409,
        data: { mensaje: 'Stock insuficiente' }
      }
    }
    api.post.mockRejectedValueOnce(errorApi)

    await expect(crearPedido({})).rejects.toMatchObject({
      message: 'Stock insuficiente',
      status: 409
    })
  })

  it('usa mensaje por defecto cuando falla crearPreferenciaMercadoPago sin detalle', async () => {
    api.post.mockRejectedValueOnce({ message: '' })

    await expect(crearPreferenciaMercadoPago({})).rejects.toMatchObject({
      message: 'No se pudo iniciar el pago con Mercado Pago',
      status: undefined
    })
  })

  it('confirma pago de Mercado Pago correctamente', async () => {
    const confirmacion = { paymentId: 'MP-123' }
    api.post.mockResolvedValueOnce({ data: { estado: 'APROBADO' } })

    const res = await confirmarPagoMercadoPago(confirmacion)

    expect(api.post).toHaveBeenCalledWith(ENDPOINTS.PAGOS_CONFIRMAR, confirmacion)
    expect(res).toEqual({ estado: 'APROBADO' })
  })

  it('retorna arreglo vacio en obtenerPedidos si respuesta.data no es arreglo', async () => {
    api.get.mockResolvedValueOnce({ data: null })

    const lista = await obtenerPedidos()

    expect(api.get).toHaveBeenCalledWith(ENDPOINTS.PEDIDOS)
    expect(lista).toEqual([])
  })

  it('obtenerMisPedidos y obtenerTodosLosPedidos consultan ENDPOINTS.PEDIDOS', async () => {
    const pedidosMock = [{ id: 1 }, { id: 2 }]
    api.get.mockResolvedValueOnce({ data: pedidosMock })
    api.get.mockResolvedValueOnce({ data: pedidosMock })

    const mis = await obtenerMisPedidos()
    const todos = await obtenerTodosLosPedidos()

    expect(mis).toEqual(pedidosMock)
    expect(todos).toEqual(pedidosMock)
    expect(api.get).toHaveBeenCalledTimes(2)
  })

  it('codifica numeroPedido en obtenerPedidoPorNumero', async () => {
    api.get.mockResolvedValueOnce({ data: { numeroPedido: 'PED/2026#1' } })

    const res = await obtenerPedidoPorNumero('PED/2026#1')

    expect(api.get).toHaveBeenCalledWith(`${ENDPOINTS.PEDIDOS}/PED%2F2026%231`)
    expect(res).toEqual({ numeroPedido: 'PED/2026#1' })
  })

  it('actualiza pedido via PATCH y alias actualizarEstadoPedido', async () => {
    const cambios = { estado: 'ENVIADO' }
    api.patch.mockResolvedValueOnce({ data: { numeroPedido: 'PED-9', estado: 'ENVIADO' } })
    api.patch.mockResolvedValueOnce({ data: { numeroPedido: 'PED-9', estado: 'ENTREGADO' } })

    const r1 = await actualizarPedidoApi('PED-9', cambios)
    const r2 = await actualizarEstadoPedido('PED-9', { estado: 'ENTREGADO' })

    expect(api.patch).toHaveBeenNthCalledWith(1, `${ENDPOINTS.PEDIDOS}/PED-9`, cambios)
    expect(r1.estado).toBe('ENVIADO')
    expect(r2.estado).toBe('ENTREGADO')
  })

  it('propaga error.response.data.error si no viene mensaje', async () => {
    api.get.mockRejectedValueOnce({
      response: { status: 403, data: { error: 'Acceso denegado' } }
    })

    await expect(obtenerPedidoPorNumero('PED-1')).rejects.toMatchObject({
      message: 'Acceso denegado',
      status: 403
    })
  })
})