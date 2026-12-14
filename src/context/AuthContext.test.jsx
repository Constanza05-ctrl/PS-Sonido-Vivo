import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AuthProvider, useAuth } from './AuthContext'
import {
  loginRequest,
  guardarSesion,
  obtenerSesionGuardada,
  limpiarSesion
} from '../services/authService'
import { actualizarUsuario } from '../services/usuarioService'

vi.mock('../services/authService', () => ({
  loginRequest: vi.fn(),
  guardarSesion: vi.fn(),
  obtenerSesionGuardada: vi.fn(),
  limpiarSesion: vi.fn()
}))

vi.mock('../services/usuarioService', () => ({
  actualizarUsuario: vi.fn()
}))

function ConsumidorAuth() {
  const {
    token,
    usuario,
    estaAutenticado,
    esAdmin,
    esVendedor,
    esCliente,
    puedeComprar,
    iniciarSesion,
    actualizarPerfil,
    cerrarSesion
  } = useAuth()

  return (
    <div>
      <span data-testid="auth">{String(estaAutenticado)}</span>
      <span data-testid="token">{token || 'sin-token'}</span>
      <span data-testid="usuario">{usuario ? usuario.nombre : 'invitado'}</span>
      <span data-testid="roles">
        {`${esAdmin}-${esVendedor}-${esCliente}-${puedeComprar}`}
      </span>
      <button
        type="button"
        onClick={() => iniciarSesion('admin@test.com', '1234')}
      >
        Login
      </button>
      <button
        type="button"
        onClick={() =>
          actualizarPerfil({ nombre: '  Constanza  ', email: 'CONSTANZA@TEST.COM ' })
        }
      >
        Actualizar
      </button>
      <button type="button" onClick={cerrarSesion}>
        Logout
      </button>
    </div>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    obtenerSesionGuardada.mockReturnValue({ token: null, usuario: null })
  })

  it('inicia desconectado con puedeComprar en true cuando no hay sesion', () => {
    render(
      <AuthProvider>
        <ConsumidorAuth />
      </AuthProvider>
    )

    expect(screen.getByTestId('auth').textContent).toBe('false')
    expect(screen.getByTestId('usuario').textContent).toBe('invitado')
    expect(screen.getByTestId('roles').textContent).toBe('false-false-false-true')
  })

  it('inicia sesion, guarda sesion y calcula banderas de rol ADMIN', async () => {
    loginRequest.mockResolvedValueOnce({
      token: 'jwt-123',
      usuario: { id: 1, nombre: 'Admin', rol: 'ADMIN' }
    })

    render(
      <AuthProvider>
        <ConsumidorAuth />
      </AuthProvider>
    )

    fireEvent.click(screen.getByText('Login'))

    await waitFor(() => {
      expect(screen.getByTestId('auth').textContent).toBe('true')
      expect(screen.getByTestId('token').textContent).toBe('jwt-123')
      expect(screen.getByTestId('roles').textContent).toBe('true-false-false-false')
    })

    expect(guardarSesion).toHaveBeenCalledWith('jwt-123', {
      id: 1,
      nombre: 'Admin',
      rol: 'ADMIN'
    })
  })

  it('actualiza el perfil via API, limpia espacios y normaliza email', async () => {
    obtenerSesionGuardada.mockReturnValue({
      token: 'jwt-abc',
      usuario: { id: 5, nombre: 'Anterior', email: 'ant@test.com', rol: 'CLIENTE' }
    })
    actualizarUsuario.mockResolvedValueOnce({
      nombre: 'Constanza Actualizada',
      email: 'constanza@test.com',
      rol: 'CLIENTE'
    })

    render(
      <AuthProvider>
        <ConsumidorAuth />
      </AuthProvider>
    )

    fireEvent.click(screen.getByText('Actualizar'))

    await waitFor(() => {
      expect(screen.getByTestId('usuario').textContent).toBe('Constanza Actualizada')
    })

    expect(actualizarUsuario).toHaveBeenCalledWith(5, {
      nombre: 'Constanza',
      email: 'constanza@test.com'
    })
    expect(guardarSesion).toHaveBeenLastCalledWith('jwt-abc', {
      id: 5,
      nombre: 'Constanza Actualizada',
      email: 'constanza@test.com',
      rol: 'CLIENTE'
    })
  })

  it('cierra sesion y limpia el estado', () => {
    obtenerSesionGuardada.mockReturnValue({
      token: 'jwt-abc',
      usuario: { id: 5, nombre: 'Constanza', rol: 'CLIENTE' }
    })

    render(
      <AuthProvider>
        <ConsumidorAuth />
      </AuthProvider>
    )

    fireEvent.click(screen.getByText('Logout'))

    expect(limpiarSesion).toHaveBeenCalled()
    expect(screen.getByTestId('auth').textContent).toBe('false')
    expect(screen.getByTestId('usuario').textContent).toBe('invitado')
  })
})