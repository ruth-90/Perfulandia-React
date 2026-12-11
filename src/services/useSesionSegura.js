import { useEffect } from 'react'
import { renovarToken } from './api.js'
import { guardarSesion, vencimientoToken } from './sesion.js'

// Renovar el token 2 minutos antes de que venza.
export const MARGEN_RENOVACION = 2 * 60 * 1000

// Si el usuario no ha interactuado en 15 minutos, la sesión no se renueva.
export const LIMITE_INACTIVIDAD = 15 * 60 * 1000

const eventosActividad = ['click', 'keydown', 'scroll', 'touchstart']

// CONTROLA LA VIGENCIA DEL JWT MIENTRAS LA PESTAÑA ESTÁ ABIERTA
// 1. Poco antes del vencimiento, si hubo actividad reciente, pide un token
//    nuevo a POST /auth/renovar (el backend vuelve a validar la cuenta).
// 2. Si no hubo actividad o la renovación falla, cierra la sesión con aviso.
// 3. Al llegar la hora de vencimiento sin renovar, cierra la sesión.
export function useSesionSegura(usuario) {
  useEffect(() => {
    const vence = usuario?.token ? vencimientoToken(usuario.token) : null
    if (!vence) return undefined

    let ultimaActividad = Date.now()
    const registrarActividad = () => { ultimaActividad = Date.now() }
    eventosActividad.forEach(evento =>
      window.addEventListener(evento, registrarActividad, { passive: true })
    )

    const temporizadorRenovacion = setTimeout(async () => {
      if (Date.now() - ultimaActividad > LIMITE_INACTIVIDAD) {
        guardarSesion(null, 'vencida')
        return
      }
      try {
        const nueva = await renovarToken()
        guardarSesion({
          ...usuario,
          token: nueva.token,
          rol: nueva.rol,
          nombre: nueva.nombre,
          correo: nueva.correo
        })
      } catch {
        guardarSesion(null, 'vencida')
      }
    }, Math.max(vence - Date.now() - MARGEN_RENOVACION, 0))

    const temporizadorCierre = setTimeout(
      () => guardarSesion(null, 'vencida'),
      Math.max(vence - Date.now(), 0)
    )

    return () => {
      clearTimeout(temporizadorRenovacion)
      clearTimeout(temporizadorCierre)
      eventosActividad.forEach(evento =>
        window.removeEventListener(evento, registrarActividad)
      )
    }
  }, [usuario])
}
