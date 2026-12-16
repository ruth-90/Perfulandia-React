import { productosApi as api } from './api.js'

// MANTENEDOR DE USUARIOS: /api/v1/admin/usuarios (solo ADMINISTRADOR)
// El JWT se adjunta automáticamente en el interceptor de api.js.

export async function listarUsuariosApi() {
  return (await api.get('/admin/usuarios')).data
}

export async function obtenerUsuarioApi(id) {
  return (await api.get(`/admin/usuarios/${Number(id)}`)).data
}

export async function crearUsuarioApi(datos) {
  return (await api.post('/admin/usuarios', datos)).data
}

export async function actualizarUsuarioApi(id, datos) {
  return (await api.put(`/admin/usuarios/${Number(id)}`, datos)).data
}

export async function eliminarUsuarioApi(id) {
  await api.delete(`/admin/usuarios/${Number(id)}`)
}

// CONVERTIR UNA RESPUESTA DE ERROR DEL BACKEND EN MENSAJES PARA EL FORMULARIO
// 400 de validación: { mensaje, errores: { campo: texto } }
// 400/409 de negocio: { mensaje }
export function leerErrorUsuario(error) {
  const estado = error.response?.status
  const datos = error.response?.data ?? {}
  const errores = { ...(datos.errores ?? {}) }

  if (estado === 409 && typeof datos.mensaje === 'string') {
    if (/rut/i.test(datos.mensaje)) errores.rut = datos.mensaje
    if (/correo/i.test(datos.mensaje)) errores.correo = datos.mensaje
  }
  if (estado === 400 && /rut/i.test(datos.mensaje ?? '')) errores.rut = datos.mensaje
  if (estado === 400 && /18 años/i.test(datos.mensaje ?? '')) errores.fechaNacimiento = datos.mensaje
  if (estado === 400 && /correos? @/i.test(datos.mensaje ?? '')) errores.correo = datos.mensaje

  const mensajes = {
    403: 'No puedes modificar tu propia cuenta desde el mantenedor.',
    404: 'El usuario ya no existe.'
  }
  const mensaje = mensajes[estado] ||
    (typeof datos.mensaje === 'string' ? datos.mensaje : 'No se pudo guardar el usuario. Intenta nuevamente.')

  return { mensaje, errores }
}
