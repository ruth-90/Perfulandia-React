import { describe, expect, test } from 'vitest'
import {
  LIMITES_USUARIO,
  dominioPermitido,
  edad,
  errorPassword,
  fechaValida,
  limpiarRut,
  rutValido
} from './validacionesUsuario.js'

describe('validacionesUsuario - mismas reglas que usuario-service', () => {
  test.each([
    ['1000005K', true],
    ['1.000.005-k', true],
    ['11111111-1', true],
    ['17925392-5', true],
    ['10000051', false],
    ['0-0', false],
    ['12345-5', false],
    ['123456789K', false],
    ['ABC', false],
    ['', false]
  ])('rutValido(%s) = %s (módulo 11, como UsuarioService.validarRut)', (rut, esperado) => {
    expect(rutValido(rut)).toBe(esperado)
  })

  test('limpia puntos y guion del RUT', () => {
    expect(limpiarRut(' 12.345.678-k ')).toBe('12345678K')
  })

  test('aplica los largos del DTO del backend', () => {
    expect(LIMITES_USUARIO).toMatchObject({ nombre: 50, apellidos: 100, correo: 100, telefono: 20, direccion: 255, passwordMin: 8, passwordMax: 72 })
  })

  test('valida la contraseña en caracteres y en bytes', () => {
    expect(errorPassword('Clave2026')).toBe('')
    expect(errorPassword('corta')).toMatch(/entre 8 y 72/)
    expect(errorPassword('ñ'.repeat(40))).toMatch(/72 bytes/)
  })

  test('acepta solo los dominios del mantenedor', () => {
    expect(dominioPermitido('a@duoc.cl')).toBe(true)
    expect(dominioPermitido('a@profesor.duoc.cl')).toBe(true)
    expect(dominioPermitido(' A@GMAIL.COM ')).toBe(true)
    expect(dominioPermitido('a@hotmail.com')).toBe(false)
    expect(dominioPermitido('a@duoc.cl.com')).toBe(false)
  })

  test('calcula la edad y valida fechas reales', () => {
    expect(edad('2000-06-15', new Date(2026, 5, 14))).toBe(25)
    expect(edad('2000-06-15', new Date(2026, 5, 15))).toBe(26)
    expect(fechaValida('2001-02-30')).toBe(false)
    expect(fechaValida('2001-02-28')).toBe(true)
  })
})
