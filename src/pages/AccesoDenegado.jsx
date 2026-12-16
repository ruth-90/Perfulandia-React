import { Link } from 'react-router'

const inicioPorRol = { ADMINISTRADOR: '/admin', VENDEDOR: '/pedidos', CLIENTE: '/productos' }
const nombreRol = { ADMINISTRADOR: 'administrador', VENDEDOR: 'vendedor', CLIENTE: 'cliente' }

// PANTALLA PARA UN USUARIO CON SESIÓN QUE NO TIENE PERMISO
export default function AccesoDenegado({ rol }) {
  return (
    <section className="container py-5 text-center" aria-labelledby="tituloAccesoDenegado">
      <i className="bi bi-shield-lock display-4 text-secondary" aria-hidden="true"></i>
      <h1 id="tituloAccesoDenegado" className="h3 fw-bold mt-3">Acceso denegado</h1>
      <p className="text-secondary mb-4">
        Tu cuenta de {nombreRol[rol] || 'usuario'} no tiene permiso para usar esta sección.
      </p>
      <Link to={inicioPorRol[rol] || '/'} className="btn btn-perfulandia">
        Ir a mi inicio
      </Link>
    </section>
  )
}
