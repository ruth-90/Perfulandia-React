import { afterEach, expect, test, vi } from 'vitest'
import { crearPedido, iniciarSesion, productosApi, registrarUsuario, renovarToken } from './api.js'
import { guardarSesion, leerSesion, tomarAvisoSesion } from './sesion.js'
import { jwtPrueba } from '../test/jwtPrueba.js'

const adapterOriginal = productosApi.defaults.adapter

afterEach(() => {
  productosApi.defaults.adapter = adapterOriginal
  guardarSesion(null)
  tomarAvisoSesion()
})

test('usa el Gateway y adjunta el Bearer a los pedidos', async () => {
  const adapter = vi.fn(async config => ({ data: {}, status: 200, config }))
  productosApi.defaults.adapter = adapter
  const token = jwtPrueba()
  guardarSesion({ rol: 'CLIENTE', token })

  await iniciarSesion({ correo: 'cliente@example.test', password: 'una-contraseña' })
  await registrarUsuario({ correo: 'cliente@example.test' })
  await crearPedido({ items: [{ productoId: 1, cantidad: 2 }] })

  const [login, registro, pedido] = adapter.mock.calls.map(([config]) => config)
  expect(login.baseURL).toBe(import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1')
  expect(login.url).toBe('/auth/login')
  expect(login.headers.get('Authorization')).toBeUndefined()
  expect(registro.url).toBe('/usuarios/registro')
  expect(registro.headers.get('Authorization')).toBeUndefined()
  expect(pedido.url).toBe('/pedidos')
  expect(pedido.headers.get('Authorization')).toBe('Bearer ' + token)
  expect(JSON.parse(pedido.data)).toEqual({ items: [{ productoId: 1, cantidad: 2 }] })
})

test('no envía un token vencido', async () => {
  const adapter = vi.fn(async config => ({ data: {}, status: 200, config }))
  productosApi.defaults.adapter = adapter
  guardarSesion({ rol: 'CLIENTE', token: jwtPrueba({ minutos: -1 }) })

  await crearPedido({ items: [] })

  expect(adapter.mock.calls[0][0].headers.get('Authorization')).toBeUndefined()
  expect(leerSesion()).toBeNull()
  expect(tomarAvisoSesion()).toBe('vencida')
})

test('cierra la sesión con aviso cuando el backend rechaza el token (401)', async () => {
  productosApi.defaults.adapter = vi.fn(async config =>
    Promise.reject(Object.assign(new Error('401'), { config, response: { status: 401, data: {} } }))
  )
  guardarSesion({ rol: 'CLIENTE', token: jwtPrueba() })

  await expect(crearPedido({ items: [] })).rejects.toThrow()

  expect(leerSesion()).toBeNull()
  expect(tomarAvisoSesion()).toBe('vencida')
})

test('un 401 del login (credenciales incorrectas) no deja aviso de sesión vencida', async () => {
  productosApi.defaults.adapter = vi.fn(async config =>
    Promise.reject(Object.assign(new Error('401'), { config, response: { status: 401, data: {} } }))
  )

  await expect(iniciarSesion({ correo: 'x@gmail.com', password: 'incorrecta' })).rejects.toThrow()

  expect(tomarAvisoSesion()).toBeNull()
})

test('renueva el token con POST /auth/renovar usando el token vigente', async () => {
  const adapter = vi.fn(async config => ({ data: { token: 'nuevo' }, status: 200, config }))
  productosApi.defaults.adapter = adapter
  const token = jwtPrueba()
  guardarSesion({ rol: 'CLIENTE', token })

  expect(await renovarToken()).toEqual({ token: 'nuevo' })

  const [config] = adapter.mock.calls[0]
  expect(config.method).toBe('post')
  expect(config.url).toBe('/auth/renovar')
  expect(config.headers.get('Authorization')).toBe('Bearer ' + token)
})
