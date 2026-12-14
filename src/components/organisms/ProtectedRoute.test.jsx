import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import { useAuth } from '../../context/AuthContext'

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn()
}))

function renderConRutas(ui, rutaInicial = '/privado') {
  return render(
    <MemoryRouter initialEntries={[rutaInicial]}>
      <Routes>
        <Route path="/privado" element={ui} />
        <Route path="/login" element={<div>Pagina de Login</div>} />
        <Route path="/acceso-denegado" element={<div>Pagina Acceso Denegado</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('redirige a /login cuando el usuario no esta autenticado', () => {
    useAuth.mockReturnValue({
      estaAutenticado: false,
      usuario: null
    })

    renderConRutas(
      <ProtectedRoute>
        <div>Contenido Protegido</div>
      </ProtectedRoute>
    )

    expect(screen.getByText('Pagina de Login')).toBeTruthy()
    expect(screen.queryByText('Contenido Protegido')).toBeNull()
  })

  it('redirige a /acceso-denegado cuando el rol no esta permitido', () => {
    useAuth.mockReturnValue({
      estaAutenticado: true,
      usuario: { id: 1, rol: 'CLIENTE' }
    })

    renderConRutas(
      <ProtectedRoute rolesPermitidos={['ADMIN']}>
        <div>Panel Admin</div>
      </ProtectedRoute>
    )

    expect(screen.getByText('Pagina Acceso Denegado')).toBeTruthy()
    expect(screen.queryByText('Panel Admin')).toBeNull()
  })

  it('renderiza children cuando esta autenticado y no se exigen roles especificos', () => {
    useAuth.mockReturnValue({
      estaAutenticado: true,
      usuario: { id: 2, rol: 'CLIENTE' }
    })

    renderConRutas(
      <ProtectedRoute>
        <div>Mi Perfil</div>
      </ProtectedRoute>
    )

    expect(screen.getByText('Mi Perfil')).toBeTruthy()
  })

  it('renderiza children cuando el rol del usuario coincide con rolesPermitidos', () => {
    useAuth.mockReturnValue({
      estaAutenticado: true,
      usuario: { id: 3, rol: 'VENDEDOR' }
    })

    renderConRutas(
      <ProtectedRoute rolesPermitidos={['ADMIN', 'VENDEDOR']}>
        <div>Gestion de Productos</div>
      </ProtectedRoute>
    )

    expect(screen.getByText('Gestion de Productos')).toBeTruthy()
  })
})