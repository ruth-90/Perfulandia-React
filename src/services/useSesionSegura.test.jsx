import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { LIMITE_INACTIVIDAD, MARGEN_RENOVACION, useSesionSegura } from './useSesionSegura.js'
import { guardarSesion, leerSesion, tomarAvisoSesion } from './sesion.js'
import { renovarToken } from './api.js'
import { jwtPrueba } from '../test/jwtPrueba.js'

vi.mock('./api.js', () => ({ renovarToken: vi.fn() }))

const MINUTO = 60 * 1000

describe('useSesionSegura - renovación y vencimiento del JWT', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
    sessionStorage.clear()
  })

  test('renueva el token antes de que venza si el usuario estuvo activo', async () => {
    const usuario = { id: 3, nombre: 'Camila', correo: 'camila@duoc.cl', rol: 'CLIENTE', token: jwtPrueba({ minutos: 10 }) }
    guardarSesion(usuario)
    const nuevo = jwtPrueba({ minutos: 60 })
    renovarToken.mockResolvedValue({ ...usuario, token: nuevo })

    renderHook(() => useSesionSegura(usuario))

    // Actividad reciente del usuario y avance hasta 2 minutos antes del vencimiento.
    await act(async () => {
      vi.advanceTimersByTime(10 * MINUTO - MARGEN_RENOVACION - 1000)
      window.dispatchEvent(new Event('click'))
      vi.advanceTimersByTime(1000)
    })

    expect(renovarToken).toHaveBeenCalledTimes(1)
    expect(leerSesion()?.token).toBe(nuevo)
    expect(tomarAvisoSesion()).toBeNull()
  })

  test('cierra la sesión con aviso si el usuario estuvo inactivo', async () => {
    const usuario = { rol: 'CLIENTE', token: jwtPrueba({ minutos: 30 }) }
    guardarSesion(usuario)

    renderHook(() => useSesionSegura(usuario))

    await act(async () => {
      vi.advanceTimersByTime(30 * MINUTO - MARGEN_RENOVACION)
    })

    expect(LIMITE_INACTIVIDAD).toBeLessThan(30 * MINUTO - MARGEN_RENOVACION)
    expect(renovarToken).not.toHaveBeenCalled()
    expect(leerSesion()).toBeNull()
    expect(tomarAvisoSesion()).toBe('vencida')
  })

  test('cierra la sesión si el backend rechaza la renovación', async () => {
    const usuario = { rol: 'CLIENTE', token: jwtPrueba({ minutos: 3 }) }
    guardarSesion(usuario)
    renovarToken.mockRejectedValue({ response: { status: 401 } })

    renderHook(() => useSesionSegura(usuario))

    await act(async () => {
      vi.advanceTimersByTime(3 * MINUTO - MARGEN_RENOVACION)
    })

    expect(renovarToken).toHaveBeenCalled()
    expect(leerSesion()).toBeNull()
    expect(tomarAvisoSesion()).toBe('vencida')
  })

  test('no programa nada sin sesión', () => {
    renderHook(() => useSesionSegura(null))
    vi.advanceTimersByTime(120 * MINUTO)
    expect(renovarToken).not.toHaveBeenCalled()
  })
})
