// VALIDACIONES DE USUARIO ALINEADAS CON EL BACKEND (usuario-service)
// Fuente: RegistroUsuarioRequest.java y UsuarioService.java.
// El backend vuelve a validar todo; aquí se valida antes para mostrar
// los errores junto a cada campo sin esperar la respuesta del servidor.

export const LIMITES_USUARIO = {
  nombre: 50,
  apellidos: 100,
  correo: 100,
  telefono: 20,
  direccion: 255,
  region: 100,
  comuna: 100,
  passwordMin: 8,
  passwordMax: 72
}

// QUITAR PUNTOS Y GUION: 12.345.678-5 -> 123456785
export function limpiarRut(rut) {
  return String(rut ?? '').trim().replace(/\./g, '').replace(/-/g, '').toUpperCase()
}

// MISMA REGLA QUE UsuarioService.validarRut: cuerpo de 6 a 8 dígitos,
// dígito verificador 0-9 o K calculado con módulo 11 y cuerpo distinto de 0.
export function rutValido(rut) {
  const limpio = limpiarRut(rut)
  if (!/^[0-9]{6,8}[0-9K]$/.test(limpio)) return false

  const cuerpo = limpio.slice(0, -1)
  const digito = limpio.slice(-1)
  if (Number(cuerpo) === 0) return false

  let suma = 0
  let multiplicador = 2
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * multiplicador
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1
  }
  const resto = 11 - (suma % 11)
  const esperado = resto === 11 ? '0' : resto === 10 ? 'K' : String(resto)
  return digito === esperado
}

export function correoValido(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
}

// DOMINIOS PERMITIDOS EN EL REGISTRO Y EN EL MANTENEDOR DE USUARIOS
// Mismos que RegistroUsuarioRequest y UsuarioService en el backend.
export const DOMINIOS_PERMITIDOS = ['@duoc.cl', '@profesor.duoc.cl', '@gmail.com']

export function dominioPermitido(correo) {
  const limpio = String(correo ?? '').trim().toLowerCase()
  return DOMINIOS_PERMITIDOS.some(dominio => limpio.endsWith(dominio))
}

// LA CONTRASEÑA SE CUENTA EN CARACTERES Y EN BYTES (BCrypt usa hasta 72 bytes)
export function errorPassword(password) {
  if (password.length < LIMITES_USUARIO.passwordMin || password.length > LIMITES_USUARIO.passwordMax) {
    return `La contraseña debe tener entre ${LIMITES_USUARIO.passwordMin} y ${LIMITES_USUARIO.passwordMax} caracteres.`
  }
  if (new TextEncoder().encode(password).length > LIMITES_USUARIO.passwordMax) {
    return 'La contraseña no puede superar los 72 bytes.'
  }
  return ''
}

export function edad(fechaNacimiento, hoy = new Date()) {
  const [anio, mes, dia] = fechaNacimiento.split('-').map(Number)
  let años = hoy.getFullYear() - anio
  if (hoy.getMonth() + 1 < mes || (hoy.getMonth() + 1 === mes && hoy.getDate() < dia)) años--
  return años
}

export function fechaValida(fechaNacimiento) {
  const [anio, mes, dia] = String(fechaNacimiento).split('-').map(Number)
  const fecha = new Date(anio, mes - 1, dia)
  return Boolean(anio && mes && dia) &&
    fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia
}
