import { Navigate } from 'react-router'
import AccesoDenegado from '../pages/AccesoDenegado.jsx'

// PROTEGE UNA RUTA SEGÚN LA SESIÓN Y EL ROL
// - Sin sesión: envía al inicio de sesión.
// - Con sesión pero sin el rol requerido: muestra "Acceso denegado".
// El backend vuelve a comprobar el rol en cada solicitud (401/403).
export default function RutaProtegida({ usuario, roles, children }) {
  if (!usuario) {
    return <Navigate to="/login" replace />
  }

  if (roles && !roles.includes(usuario.rol)) {
    return <AccesoDenegado rol={usuario.rol} />
  }

  return children
}
