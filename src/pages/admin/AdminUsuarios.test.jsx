import { describe, test, expect, beforeEach, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import AdminUsuarios from './AdminUsuarios.jsx'
import { jwtPrueba } from '../../test/jwtPrueba.js'
import { eliminarUsuarioApi, listarUsuariosApi } from '../../services/usuariosApi.js'

// SIMULAR LA API DEL MANTENEDOR (/api/v1/admin/usuarios)
vi.mock('../../services/usuariosApi.js', () => ({
  listarUsuariosApi: vi.fn(),
  eliminarUsuarioApi: vi.fn()
}))

const usuarios = [
  { id: 1, rut: '11111111-1', nombre: 'Administrador de Prueba', apellidos: null, correo: 'adminprueba@perfulandia.cl', rol: 'ADMINISTRADOR' },
  { id: 2, rut: '22222222-2', nombre: 'Vendedor de Prueba', apellidos: null, correo: 'vendedorprueba@perfulandia.cl', rol: 'VENDEDOR' },
  { id: 3, rut: '1000005-K', nombre: 'Maria', apellidos: 'Perez', correo: 'maria@gmail.com', rol: 'CLIENTE' },
  { id: 4, rut: '2000008-K', nombre: 'Pedro', apellidos: 'Lopez', correo: 'pedro@gmail.com', rol: 'CLIENTE' }
]
const mostrar = () => render(<MemoryRouter><AdminUsuarios /></MemoryRouter>)

describe('AdminUsuarios (API del backend)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.setItem('perfulandiaSesion', JSON.stringify({ rol: 'ADMINISTRADOR', correo: 'adminprueba@perfulandia.cl', token: jwtPrueba() }))
    listarUsuariosApi.mockResolvedValue(usuarios.map(u => ({ ...u })))
    eliminarUsuarioApi.mockResolvedValue()
  })
  afterEach(() => vi.restoreAllMocks())

  test('carga las cuentas desde el backend y no usa localStorage', async () => {
    localStorage.setItem('usuarios', JSON.stringify([{ rut: '9', nombre: 'Local' }]))
    mostrar()
    expect(screen.getByText('Cargando usuarios…')).toBeInTheDocument()
    expect(await screen.findByText('Maria')).toBeInTheDocument()
    expect(screen.getByText('Usuarios registrados: 4')).toBeInTheDocument()
    expect(screen.queryByText('Local')).not.toBeInTheDocument()
    expect(listarUsuariosApi).toHaveBeenCalledTimes(1)
  })

  test('gestiona todas las cuentas, excepto la propia', async () => {
    mostrar()
    await screen.findByText('Maria')
    expect(screen.getAllByRole('link', { name: /editar/i })).toHaveLength(3)
    expect(screen.getAllByRole('button', { name: /eliminar a/i })).toHaveLength(3)
    expect(screen.getByText('Tu cuenta')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Eliminar a Administrador de Prueba' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /editar/i })[0]).toHaveAttribute('href', '/admin/usuario-form?id=2')
  })

  test('busca por RUT con o sin puntos y guion', async () => {
    const user = userEvent.setup()
    mostrar()
    await screen.findByText('Maria')
    await user.type(screen.getByLabelText('Buscar usuario por RUT'), '1.000.005-K')
    expect(screen.getByText('Maria')).toBeInTheDocument()
    expect(screen.queryByText('Pedro')).not.toBeInTheDocument()
  })

  test('elimina un cliente en el backend al confirmar', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    mostrar()
    await screen.findByText('Maria')
    await user.click(screen.getByRole('button', { name: 'Eliminar a Maria' }))
    expect(eliminarUsuarioApi).toHaveBeenCalledWith(3)
    expect(await screen.findByText('Usuario Maria eliminado correctamente.')).toBeInTheDocument()
    expect(screen.queryByText('Maria')).not.toBeInTheDocument()
  })

  test('no elimina un usuario si cancela la confirmación', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    mostrar()
    await screen.findByText('Maria')
    await user.click(screen.getByRole('button', { name: 'Eliminar a Maria' }))
    expect(eliminarUsuarioApi).not.toHaveBeenCalled()
    expect(screen.getByText('Maria')).toBeInTheDocument()
  })

  test('muestra un error si el backend no permite eliminar (403)', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    eliminarUsuarioApi.mockRejectedValue({ response: { status: 403 } })
    mostrar()
    await screen.findByText('Maria')
    await user.click(screen.getByRole('button', { name: 'Eliminar a Maria' }))
    expect(await screen.findByText('No puedes eliminar tu propia cuenta.')).toBeInTheDocument()
    expect(screen.getByText('Maria')).toBeInTheDocument()
  })

  test('informa si no se pudo cargar el listado', async () => {
    listarUsuariosApi.mockRejectedValue(new Error('Network Error'))
    mostrar()
    expect(await screen.findByText(/No se pudieron cargar los usuarios/)).toBeInTheDocument()
  })
})
