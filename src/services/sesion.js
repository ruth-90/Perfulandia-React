const claveSesion = 'perfulandiaSesion'
const claveAviso = 'perfulandiaAvisoSesion'
export const eventoSesion = 'perfulandia:sesion'

// LEER LA FECHA DE VENCIMIENTO (exp) DEL JWT, EN MILISEGUNDOS
// Aquí no se valida la firma: eso lo hace siempre el backend.
// El frontend solo usa exp para saber cuándo renovar o cerrar la sesión.
export function vencimientoToken(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64))
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

export function tokenVigente(token, ahora = Date.now()) {
  const vencimiento = vencimientoToken(token)
  return vencimiento !== null && vencimiento > ahora
}

// DEVUELVE LA SESIÓN SOLO SI EL TOKEN SIGUE VIGENTE
// Si el token venció, borra la sesión y deja un aviso para el usuario.
export function leerSesion() {
  try {
    const sesion = JSON.parse(sessionStorage.getItem(claveSesion))
    if (!sesion?.token) return null

    if (!tokenVigente(sesion.token)) {
      sessionStorage.removeItem(claveSesion)
      sessionStorage.setItem(claveAviso, 'vencida')
      return null
    }

    return sesion
  } catch {
    return null
  }
}

// GUARDAR O CERRAR LA SESIÓN
// motivo = 'vencida' cuando el token expiró o el backend lo rechazó (401).
export function guardarSesion(sesion, motivo) {
  if (sesion) {
    sessionStorage.setItem(claveSesion, JSON.stringify(sesion))
    sessionStorage.removeItem(claveAviso)
  } else {
    sessionStorage.removeItem(claveSesion)
    if (motivo) sessionStorage.setItem(claveAviso, motivo)
  }

  sessionStorage.removeItem('adminActivo')
  localStorage.removeItem('clienteActivo')
  window.dispatchEvent(new Event(eventoSesion))
}

// LEER Y BORRAR EL AVISO PENDIENTE (por ejemplo, sesión vencida)
export function tomarAvisoSesion() {
  const aviso = sessionStorage.getItem(claveAviso)
  sessionStorage.removeItem(claveAviso)
  return aviso
}
