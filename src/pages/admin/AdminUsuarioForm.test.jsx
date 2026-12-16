import { describe, test, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router'

import { jwtPrueba } from '../../test/jwtPrueba.js'
import AdminUsuarioForm from './AdminUsuarioForm.jsx'
import {
  actualizarUsuarioApi,
  crearUsuarioApi,
  obtenerUsuarioApi
} from '../../services/usuariosApi.js'

// SIMULAR LA API DEL MANTENEDOR (/api/v1/admin/usuarios)
vi.mock('../../services/usuariosApi.js', async importOriginal => {
  const original = await importOriginal()
  return {
    ...original,
    obtenerUsuarioApi: vi.fn(),
    crearUsuarioApi: vi.fn(),
    actualizarUsuarioApi: vi.fn()
  }
})

// ==========================================
// DATOS DE PRUEBA
// ==========================================

const usuarioBase = {
  rut: '1000005K',
  nombre: 'Maria',
  apellidos: 'Perez',
  fechaNacimiento: '1998-01-15',
  correo: 'maria@gmail.com',
  region: 'Región Metropolitana',
  comuna: 'Santiago',
  direccion: 'Principal 123',
  password: 'Clave2026',
  confirmarPassword: 'Clave2026'
}

const clienteGuardado = {
  id: 7,
  rut: '1000005-K',
  nombre: 'Maria',
  apellidos: 'Perez',
  correo: 'maria@gmail.com',
  telefono: null,
  direccion: 'Principal 123',
  region: 'Región Metropolitana',
  comuna: 'Santiago',
  rol: 'CLIENTE',
  activo: true,
  fechaNacimiento: '1998-01-15'
}

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

function ListadoSimulado() {
  const location = useLocation()
  return <p>Listado de usuarios: {location.state?.mensaje}</p>
}

function mostrar(ruta = '/admin/usuario-form') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin/usuario-form" element={<AdminUsuarioForm />} />
        <Route path="/admin/usuarios" element={<ListadoSimulado />} />
      </Routes>
    </MemoryRouter>
  )
}

function cambiar(campo, valor) {
  fireEvent.change(screen.getByLabelText(campo), { target: { value: valor } })
}

function completarFormulario(cambios = {}) {
  const datos = { ...usuarioBase, ...cambios }
  cambiar('RUT', datos.rut)
  cambiar('Nombre', datos.nombre)
  cambiar('Apellidos', datos.apellidos)
  cambiar('Fecha de nacimiento', datos.fechaNacimiento)
  cambiar('Correo electrónico', datos.correo)
  cambiar('Región', datos.region)
  cambiar('Comuna', datos.comuna)
  cambiar('Dirección', datos.direccion)
  cambiar(/^Contraseña$|^Nueva contraseña/, datos.password)
  cambiar('Confirmar contraseña', datos.confirmarPassword)
}

function enviar() {
  fireEvent.submit(screen.getByRole('button', { name: /crear usuario|guardar cambios/i }).closest('form'))
}

function fechaHaceAnios(anios, diasExtra = 0) {
  const fecha = new Date()
  fecha.setFullYear(fecha.getFullYear() - anios)
  fecha.setDate(fecha.getDate() + diasExtra)
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`
}

describe('AdminUsuarioForm - Perfulandia (API del backend)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.setItem('perfulandiaSesion', JSON.stringify({ rol: 'ADMINISTRADOR', correo: 'adminprueba@perfulandia.cl', token: jwtPrueba() }))
    crearUsuarioApi.mockResolvedValue({ ...clienteGuardado })
    actualizarUsuarioApi.mockResolvedValue({ ...clienteGuardado })
    obtenerUsuarioApi.mockResolvedValue({ ...clienteGuardado })
  })

  test('muestra los campos del formulario de creación', () => {
    mostrar()
    expect(screen.getByRole('heading', { name: 'Crear usuario' })).toBeInTheDocument()
    ;['RUT', 'Nombre', 'Apellidos', 'Fecha de nacimiento', 'Correo electrónico', 'Región', 'Comuna', 'Dirección', 'Confirmar contraseña']
      .forEach(campo => expect(screen.getByLabelText(campo)).toBeInTheDocument())
    expect(screen.getByLabelText(/^Contraseña$/)).toBeRequired()
    expect(screen.getByLabelText('Tipo de usuario')).toHaveValue('CLIENTE')
    ;['Cliente', 'Vendedor', 'Administrador'].forEach(tipo => expect(screen.getByRole('option', { name: tipo })).toBeInTheDocument())
  })

  test('crea un cliente en el backend con los datos normalizados', async () => {
    mostrar()
    completarFormulario({ rut: '1.000.005-k', nombre: '  Maria  ', correo: ' MARIA@GMAIL.COM ' })
    enviar()

    await screen.findByText(/Listado de usuarios: Usuario creado correctamente/)
    expect(crearUsuarioApi).toHaveBeenCalledWith({
      rut: '1000005K',
      rol: 'CLIENTE',
      nombre: 'Maria',
      apellidos: 'Perez',
      correo: 'maria@gmail.com',
      fechaNacimiento: '1998-01-15',
      telefono: null,
      region: 'Región Metropolitana',
      comuna: 'Santiago',
      direccion: 'Principal 123',
      password: 'Clave2026'
    })
  })

  test('rechaza un formulario vacío sin llamar a la API', () => {
    mostrar()
    enviar()
    expect(screen.getByRole('alert')).toHaveTextContent('Revisa los campos marcados')
    expect(screen.getByText('Debes ingresar el RUT.')).toBeInTheDocument()
    expect(screen.getByText('Debes ingresar una contraseña.')).toBeInTheDocument()
    expect(crearUsuarioApi).not.toHaveBeenCalled()
  })

  test.each([
    ['RUT con dígito verificador incorrecto', { rut: '10000051' }, /dígito verificador/],
    ['RUT con letras', { rut: 'ABC123' }, /dígito verificador/],
    ['nombre de más de 50 caracteres', { nombre: 'a'.repeat(51) }, 'El nombre no puede superar los 50 caracteres.'],
    ['apellidos de más de 100 caracteres', { apellidos: 'b'.repeat(101) }, 'Los apellidos no pueden superar los 100 caracteres.'],
    ['menor de edad', { fechaNacimiento: fechaHaceAnios(18, 1) }, 'El usuario debe tener 18 años o más.'],
    ['correo con formato incorrecto', { correo: 'maria.gmail.com' }, 'Ingresa un correo válido.'],
    ['dominio de correo no permitido', { correo: 'maria@hotmail.com' }, 'Solo se permiten correos @duoc.cl, @profesor.duoc.cl o @gmail.com.'],
    ['contraseña corta', { password: 'corta', confirmarPassword: 'corta' }, 'La contraseña debe tener entre 8 y 72 caracteres.'],
    ['contraseña de más de 72 bytes', { password: 'ñ'.repeat(40), confirmarPassword: 'ñ'.repeat(40) }, 'La contraseña no puede superar los 72 bytes.'],
    ['contraseñas distintas', { confirmarPassword: 'Otra2026x' }, 'Las contraseñas no coinciden.']
  ])('valida %s igual que el backend', (_, cambios, mensaje) => {
    const { container } = mostrar()
    completarFormulario(cambios)
    enviar()
    const erroresDeCampo = [...container.querySelectorAll('.invalid-feedback')].map(e => e.textContent)
    expect(erroresDeCampo.some(texto => (mensaje instanceof RegExp ? mensaje.test(texto) : texto === mensaje))).toBe(true)
    expect(crearUsuarioApi).not.toHaveBeenCalled()
  })

  test('acepta correos del dominio @profesor.duoc.cl', async () => {
    mostrar()
    completarFormulario({ correo: 'docente@profesor.duoc.cl' })
    enviar()
    await screen.findByText(/Listado de usuarios/)
    expect(crearUsuarioApi).toHaveBeenCalledWith(expect.objectContaining({ correo: 'docente@profesor.duoc.cl' }))
  })

  test('permite registrar a una persona de 18 años cumplidos', async () => {
    mostrar()
    completarFormulario({ fechaNacimiento: fechaHaceAnios(18) })
    enviar()
    await screen.findByText(/Listado de usuarios/)
    expect(crearUsuarioApi).toHaveBeenCalled()
  })

  test('actualiza las comunas cuando cambia la región', () => {
    mostrar()
    cambiar('Región', 'Valparaíso')
    expect(screen.getByRole('option', { name: 'Viña del Mar' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Providencia' })).not.toBeInTheDocument()
  })

  test('muestra junto al campo el RUT duplicado que informa el backend (409)', async () => {
    crearUsuarioApi.mockRejectedValue({ response: { status: 409, data: { mensaje: 'El RUT ya está registrado.' } } })
    mostrar()
    completarFormulario()
    enviar()
    expect(await screen.findAllByText('El RUT ya está registrado.')).toHaveLength(2)
    expect(screen.getByLabelText('RUT')).toHaveClass('is-invalid')
  })

  test('muestra los errores de validación por campo que devuelve el backend (400)', async () => {
    crearUsuarioApi.mockRejectedValue({
      response: { status: 400, data: { mensaje: 'Existen errores de validación.', errores: { nombre: 'El nombre es obligatorio.' } } }
    })
    mostrar()
    completarFormulario()
    enviar()
    expect(await screen.findByText('Existen errores de validación.')).toBeInTheDocument()
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument()
  })

  test('abre un cliente existente en modo edición con sus datos del backend', async () => {
    mostrar('/admin/usuario-form?id=7')
    expect(await screen.findByRole('heading', { name: 'Editar usuario' })).toBeInTheDocument()
    expect(await screen.findByDisplayValue('Maria')).toBeInTheDocument()
    expect(obtenerUsuarioApi).toHaveBeenCalledWith('7')
    expect(screen.getByLabelText('RUT')).toHaveValue('1000005K')
    expect(screen.getByLabelText(/Nueva contraseña/)).not.toBeRequired()
  })

  test('al editar sin contraseña conserva la actual (no envía password)', async () => {
    mostrar('/admin/usuario-form?id=7')
    await screen.findByDisplayValue('Maria')
    cambiar('Nombre', 'Maria José')
    enviar()
    await screen.findByText(/Usuario actualizado correctamente/)
    const [id, cuerpo] = actualizarUsuarioApi.mock.calls[0]
    expect(id).toBe('7')
    expect(cuerpo.nombre).toBe('Maria José')
    expect(cuerpo).not.toHaveProperty('password')
  })

  test.each(['VENDEDOR', 'ADMINISTRADOR'])('crea una cuenta con el rol %s', async rol => {
    mostrar()
    completarFormulario()
    cambiar('Tipo de usuario', rol)
    enviar()
    await screen.findByText(/Usuario creado correctamente/)
    expect(crearUsuarioApi).toHaveBeenCalledWith(expect.objectContaining({ rol }))
  })

  test('edita al vendedor conservando su correo interno', async () => {
    obtenerUsuarioApi.mockResolvedValue({ ...clienteGuardado, rol: 'VENDEDOR', correo: 'vendedorprueba@perfulandia.cl' })
    mostrar('/admin/usuario-form?id=2')
    await screen.findByDisplayValue('Maria')
    expect(screen.getByLabelText('Tipo de usuario')).toHaveValue('VENDEDOR')
    enviar()
    await screen.findByText(/Usuario actualizado correctamente/)
    expect(actualizarUsuarioApi.mock.calls[0][1]).toMatchObject({ rol: 'VENDEDOR', correo: 'vendedorprueba@perfulandia.cl' })
  })

  test('bloquea la edición de la propia cuenta', async () => {
    obtenerUsuarioApi.mockResolvedValue({ ...clienteGuardado, rol: 'ADMINISTRADOR', correo: 'adminprueba@perfulandia.cl' })
    mostrar('/admin/usuario-form?id=1')
    expect(await screen.findByText('No puedes modificar tu propia cuenta desde el mantenedor.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled()
  })

  test('informa cuando el usuario a editar no existe', async () => {
    obtenerUsuarioApi.mockRejectedValue({ response: { status: 404 } })
    mostrar('/admin/usuario-form?id=99')
    expect(await screen.findByText('No se encontró el usuario.')).toBeInTheDocument()
  })

  test('limpia el error de un campo al corregirlo', () => {
    mostrar()
    enviar()
    expect(screen.getByLabelText('Nombre')).toHaveClass('is-invalid')
    cambiar('Nombre', 'Maria')
    expect(screen.getByLabelText('Nombre')).not.toHaveClass('is-invalid')
  })

  test('permite cancelar sin guardar información', async () => {
    mostrar()
    completarFormulario()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.getByText(/Listado de usuarios/)).toBeInTheDocument())
    expect(crearUsuarioApi).not.toHaveBeenCalled()
  })
})
