import axios from 'axios'
import { guardarSesion, leerSesion } from './sesion.js'

const baseURL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:8080/api/v1')
const api = axios.create({ baseURL, timeout: 10000 })

const rutasPublicas = ['/auth/login', '/usuarios/registro']

// ADJUNTAR EL JWT VIGENTE A LAS SOLICITUDES PRIVADAS
api.interceptors.request.use(config => {
  const token = leerSesion()?.token
  if (token && !rutasPublicas.includes(config.url)) {
    config.headers.set('Authorization', 'Bearer ' + token)
  }
  return config
})

// SI EL BACKEND RECHAZA EL TOKEN (401), CERRAR LA SESIÓN Y AVISAR
// Ocurre cuando el token venció, fue alterado o la cuenta se desactivó.
api.interceptors.response.use(
  respuesta => respuesta,
  error => {
    const enviabaToken = Boolean(error.config?.headers?.get?.('Authorization'))
    if (error.response?.status === 401 && enviabaToken) {
      guardarSesion(null, 'vencida')
    }
    return Promise.reject(error)
  }
)

export const productosApi = api

export async function iniciarSesion(datos) {
  return (await api.post('/auth/login', datos)).data
}

// PEDIR UN TOKEN NUEVO A PARTIR DEL TOKEN VIGENTE
export async function renovarToken() {
  return (await api.post('/auth/renovar')).data
}

export async function registrarUsuario(datos) {
  return (await api.post('/usuarios/registro', datos)).data
}

export async function crearPedido(datos) {
  return (await api.post('/pedidos', datos)).data
}
