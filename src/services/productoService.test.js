import { describe, it, expect, vi, beforeEach } from 'vitest'
import { api } from './api'
import {
  obtenerProductos,
  agregarProducto,
  actualizarProducto,
  eliminarProducto
} from './productoService'

vi.mock('./api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}))

describe('Servicio de productos (Axios)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('obtiene la lista de productos desde /productos', async () => {
    const mockProductos = [
      { id: 1, nombre: 'Guitarra Stratocaster', precio: 699990 },
      { id: 2, nombre: 'Bajo Jazz Bass', precio: 549990 }
    ]
    api.get.mockResolvedValueOnce({ data: mockProductos })

    const resultado = await obtenerProductos()

    expect(api.get).toHaveBeenCalledWith('/productos', { signal: undefined })
    expect(resultado).toEqual(mockProductos)
  })

  it('reenvía el AbortSignal al obtener productos', async () => {
    const controller = new AbortController()
    api.get.mockResolvedValueOnce({ data: [] })

    await obtenerProductos(controller.signal)

    expect(api.get).toHaveBeenCalledWith('/productos', {
      signal: controller.signal
    })
  })

  it('agrega un producto mediante POST /productos', async () => {
    const nuevoProducto = {
      nombre: 'Guitarra Acústica',
      categoria: 'Guitarras',
      marca: 'Yamaha',
      modelo: 'F310',
      stock: 5,
      precio: 149990
    }
    const creado = { id: 10, ...nuevoProducto }
    api.post.mockResolvedValueOnce({ data: creado })

    const resultado = await agregarProducto(nuevoProducto)

    expect(api.post).toHaveBeenCalledWith('/productos', nuevoProducto)
    expect(resultado).toEqual(creado)
  })

  it('actualiza un producto mediante PUT /productos/:id', async () => {
    const cambios = { precio: 159990, stock: 4 }
    const actualizado = { id: 10, nombre: 'Guitarra Acústica', ...cambios }
    api.put.mockResolvedValueOnce({ data: actualizado })

    const resultado = await actualizarProducto(10, cambios)

    expect(api.put).toHaveBeenCalledWith('/productos/10', cambios)
    expect(resultado).toEqual(actualizado)
  })

  it('elimina un producto mediante DELETE /productos/:id', async () => {
    api.delete.mockResolvedValueOnce({ data: {} })

    await expect(eliminarProducto(10)).resolves.toBeUndefined()
    expect(api.delete).toHaveBeenCalledWith('/productos/10')
  })

  it('propaga el error cuando falla la petición de Axios', async () => {
    api.get.mockRejectedValueOnce(new Error('Error de red'))

    await expect(obtenerProductos()).rejects.toThrow('Error de red')
  })
})