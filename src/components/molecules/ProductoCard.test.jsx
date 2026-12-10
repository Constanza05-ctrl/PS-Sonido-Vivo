import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ProductoCard from './ProductoCard'
import { CarritoProvider } from '../../context/CarritoContext'
import { useAuth } from '../../context/AuthContext'

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn()
}))

describe('ProductoCard', () => {
  const producto = {
    id: 1,
    nombre: 'Guitarra eléctrica',
    descripcion: 'Guitarra eléctrica para músicos.',
    precio: 249990,
    categoria: 'Instrumentos',
    stock: 10
  }

  beforeEach(() => {
    useAuth.mockReturnValue({
      token: null,
      usuario: null,
      estaAutenticado: false,
      esAdmin: false,
      esVendedor: false,
      esCliente: false,
      puedeComprar: true,
      iniciarSesion: async () => {},
      actualizarPerfil: async () => null,
      cerrarSesion: () => {}
    })
  })

  function renderProductoCard() {
    return render(
      <MemoryRouter>
        <CarritoProvider>
          <ProductoCard producto={producto} />
        </CarritoProvider>
      </MemoryRouter>
    )
  }

  it('muestra la información del producto', () => {
    renderProductoCard()

    expect(screen.getByText('Guitarra eléctrica')).toBeInTheDocument()
    expect(
      screen.getByText('Guitarra eléctrica para músicos.')
    ).toBeInTheDocument()
    expect(screen.getByText('Instrumentos')).toBeInTheDocument()

    expect(
      screen.getByText((contenido, elemento) =>
        elemento.tagName === 'P' &&
        elemento.textContent.replace(/\s+/g, ' ').trim() ===
          'Stock disponible: 10'
      )
    ).toBeInTheDocument()
  })

  it('muestra el precio del producto', () => {
    renderProductoCard()

    expect(screen.getByText('$249.990')).toBeInTheDocument()
  })

  it('oculta el botón de compra para VENDEDOR manteniendo visible el stock una sola vez', () => {
    useAuth.mockReturnValue({
      token: 'fake-token',
      usuario: { id: 2, nombre: 'Felipe', rol: 'VENDEDOR' },
      estaAutenticado: true,
      esAdmin: false,
      esVendedor: true,
      esCliente: false,
      puedeComprar: false,
      iniciarSesion: async () => {},
      actualizarPerfil: async () => null,
      cerrarSesion: () => {}
    })

    renderProductoCard()

    expect(screen.queryByText('Agregar al carrito')).not.toBeInTheDocument()
    expect(screen.getByText('Stock disponible: 10')).toBeInTheDocument()
  })
})