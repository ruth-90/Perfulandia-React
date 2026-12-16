import { afterEach, describe, expect, test } from 'vitest'
import { guardarSesion, leerSesion, tokenVigente, tomarAvisoSesion, vencimientoToken } from './sesion.js'
import { jwtPrueba } from '../test/jwtPrueba.js'

describe('sesion.js - manejo del JWT en el frontend', () => {
  afterEach(() => {
    sessionStorage.clear()
  })

  test('lee la fecha de vencimiento (exp) del token en milisegundos', () => {
    const token = jwtPrueba({ minutos: 30 })
    const exp = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp
    expect(vencimientoToken(token)).toBe(exp * 1000)
  })

  test('considera no vigente un token mal formado o sin exp', () => {
    expect(vencimientoToken('no-es-un-jwt')).toBeNull()
    expect(tokenVigente('no-es-un-jwt')).toBe(false)
    expect(tokenVigente(jwtPrueba({ minutos: -5 }))).toBe(false)
    expect(tokenVigente(jwtPrueba({ minutos: 5 }))).toBe(true)
  })

  test('mantiene la sesión al recargar mientras el token esté vigente', () => {
    const sesion = { id: 3, rol: 'CLIENTE', token: jwtPrueba() }
    guardarSesion(sesion)
    expect(leerSesion()).toEqual(sesion)
    expect(JSON.parse(sessionStorage.getItem('perfulandiaSesion'))).toEqual(sesion)
  })

  test('descarta una sesión vencida y deja el aviso "vencida"', () => {
    sessionStorage.setItem('perfulandiaSesion', JSON.stringify({ rol: 'CLIENTE', token: jwtPrueba({ minutos: -1 }) }))
    expect(leerSesion()).toBeNull()
    expect(sessionStorage.getItem('perfulandiaSesion')).toBeNull()
    expect(tomarAvisoSesion()).toBe('vencida')
    expect(tomarAvisoSesion()).toBeNull()
  })

  test('el cierre de sesión voluntario no deja aviso', () => {
    guardarSesion({ rol: 'CLIENTE', token: jwtPrueba() })
    guardarSesion(null)
    expect(leerSesion()).toBeNull()
    expect(tomarAvisoSesion()).toBeNull()
  })

  test('un nuevo inicio de sesión borra el aviso pendiente', () => {
    guardarSesion(null, 'vencida')
    guardarSesion({ rol: 'CLIENTE', token: jwtPrueba() })
    expect(tomarAvisoSesion()).toBeNull()
  })
})
