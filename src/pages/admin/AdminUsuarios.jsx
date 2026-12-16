
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import AdminSidebar from '../../components/AdminSidebar.jsx'
import { eliminarUsuarioApi, listarUsuariosApi } from '../../services/usuariosApi.js'
import { leerSesion } from '../../services/sesion.js'
import { limpiarRut } from '../../services/validacionesUsuario.js'

const etiquetaRol = {
  CLIENTE: 'Cliente',
  VENDEDOR: 'Vendedor',
  ADMINISTRADOR: 'Administrador'
}

// ADMINISTRACIÓN DE USUARIOS CONECTADA A /api/v1/admin/usuarios
// Se gestionan cuentas de los tres roles. La cuenta con la que se inició sesión
// está protegida, también en el backend, para no perder el acceso al panel.
export default function AdminUsuarios() {
  const location = useLocation()

  const correoSesion = leerSesion()?.correo?.toLowerCase()

  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [mensaje, setMensaje] = useState(location.state?.mensaje ?? '')
  const [eliminando, setEliminando] = useState(null)

  // CARGAR USUARIOS DESDE EL BACKEND
  useEffect(() => {
    let activo = true
    listarUsuariosApi()
      .then(datos => { if (activo) setUsuarios(Array.isArray(datos) ? datos : []) })
      .catch(() => { if (activo) setError('No se pudieron cargar los usuarios. Verifica que el backend esté disponible.') })
      .finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [])

  // FILTRAR POR RUT (CON O SIN PUNTOS Y GUION)
  const textoBusqueda = limpiarRut(busqueda)
  const usuariosFiltrados = usuarios.filter(usuario =>
    limpiarRut(usuario.rut).includes(textoBusqueda)
  )

  // ELIMINAR UNA CUENTA EN EL BACKEND
  async function eliminarUsuario(usuario) {
    const confirmar = window.confirm(
      `¿Estás segura de eliminar al usuario ${usuario.nombre}?`
    )
    if (!confirmar) return

    setEliminando(usuario.id)
    setMensaje('')
    setError('')
    try {
      await eliminarUsuarioApi(usuario.id)
      setUsuarios(actuales => actuales.filter(u => u.id !== usuario.id))
      setMensaje(`Usuario ${usuario.nombre} eliminado correctamente.`)
    } catch (fallo) {
      const estado = fallo.response?.status
      setError(estado === 403
        ? 'No puedes eliminar tu propia cuenta.'
        : 'No se pudo eliminar el usuario.')
    } finally {
      setEliminando(null)
    }
  }

  return (
    <div className="admin-body">
      <div className="admin-layout">

        {/* MENÚ LATERAL */}
        <AdminSidebar />

        {/* CONTENIDO PRINCIPAL */}
        <main className="admin-main">

          {/* ENCABEZADO */}
          <section className="admin-top mb-4">
            <div>
              <p className="text-secondary mb-1">
                Administración
              </p>

              <h1 className="fw-bold mb-1">
                Usuarios
              </h1>

              <p className="text-secondary mb-0">
                Consulta y administra los usuarios de Perfulandia.
              </p>
            </div>

            <div className="admin-identidad">
              <div className="admin-avatar">
                <i className="bi bi-person-gear"></i>
              </div>

              <div>
                <p className="mb-0 fw-semibold">
                  Administrador
                </p>

                <small className="text-secondary">
                  Sesión administrativa
                </small>
              </div>
            </div>
          </section>

          {/* MENSAJES */}
          {mensaje && (
            <div className="alert alert-success" role="status">
              {mensaje}
            </div>
          )}

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          {/* LISTADO DE USUARIOS */}
          <section className="admin-panel p-4">

            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">

              <div>
                <h2 className="h5 fw-bold mb-1">
                  Gestión de usuarios
                </h2>

                <p className="text-secondary mb-0">
                  Usuarios registrados: {usuarios.length}
                </p>
              </div>

              {/* CREAR USUARIO */}
              <Link
                to="/admin/usuario-form"
                className="btn btn-perfulandia"
              >
                <i className="bi bi-plus-circle me-2"></i>
                Crear usuario
              </Link>
            </div>

            {/* BUSCAR USUARIO POR RUT */}
            <div className="row mb-4">
              <div className="col-md-6">

                <label htmlFor="buscarRut" className="form-label">
                  Buscar usuario por RUT
                </label>

                <div className="input-group">
                  <span className="input-group-text bg-white">
                    <i className="bi bi-search"></i>
                  </span>

                  <input
                    type="text"
                    id="buscarRut"
                    className="form-control"
                    placeholder="Ingresa el RUT con o sin puntos y guion"
                    value={busqueda}
                    onChange={(evento) => setBusqueda(evento.target.value)}
                    maxLength={12}
                  />

                  {busqueda && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setBusqueda('')}
                    >
                      Limpiar
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* TABLA RESPONSIVA */}
            <div className="table-responsive">
              <table className="table align-middle admin-table">

                <thead>
                  <tr>
                    <th>RUT</th>
                    <th>Nombre</th>
                    <th>Apellidos</th>
                    <th>Correo electrónico</th>
                    <th>Tipo de usuario</th>
                    <th className="text-center">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {cargando ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-secondary" role="status">
                        Cargando usuarios…
                      </td>
                    </tr>
                  ) : usuariosFiltrados.length === 0 ? (
                    <tr>
                      <td
                        colSpan="6"
                        className="text-center py-4 text-secondary"
                      >
                        {usuarios.length === 0
                          ? 'No hay usuarios registrados.'
                          : 'No se encontraron usuarios con ese RUT.'}
                      </td>
                    </tr>
                  ) : (
                    usuariosFiltrados.map(usuario => {
                      const esCliente = usuario.rol === 'CLIENTE'
                      const esPropia = usuario.correo.toLowerCase() === correoSesion
                      return (
                        <tr key={usuario.id}>

                          <td>{usuario.rut}</td>
                          <td>{usuario.nombre}</td>
                          <td>{usuario.apellidos || '—'}</td>
                          <td>{usuario.correo}</td>
                          <td>
                            <span className={`badge ${esCliente ? 'text-bg-light border' : 'text-bg-secondary'}`}>
                              {etiquetaRol[usuario.rol] ?? usuario.rol}
                            </span>
                          </td>

                          {/* ACCIONES: TODAS LAS CUENTAS, EXCEPTO LA PROPIA */}
                          <td className="text-center">
                            {!esPropia ? (
                              <div className="d-flex gap-2 justify-content-center">

                                {/* EDITAR USUARIO */}
                                <Link
                                  to={`/admin/usuario-form?id=${usuario.id}`}
                                  className="btn btn-sm btn-outline-perfulandia"
                                  title="Editar usuario"
                                >
                                  <i className="bi bi-pencil me-1"></i>
                                  Editar
                                </Link>

                                {/* ELIMINAR USUARIO */}
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger"
                                  title="Eliminar usuario"
                                  aria-label={`Eliminar a ${usuario.nombre}`}
                                  disabled={eliminando === usuario.id}
                                  onClick={() => eliminarUsuario(usuario)}
                                >
                                  <i className="bi bi-trash"></i>
                                </button>

                              </div>
                            ) : (
                              <small className="text-secondary" title="No puedes modificar ni eliminar la cuenta con la que iniciaste sesión">
                                <i className="bi bi-lock me-1" aria-hidden="true"></i>
                                Tu cuenta
                              </small>
                            )}
                          </td>

                        </tr>
                      )
                    })
                  )}
                </tbody>

              </table>
            </div>

          </section>

          {/* PIE DE PÁGINA */}
          <footer className="admin-footer text-center mt-4">
            <small>
              © 2026 Perfulandia - Panel Administrativo
            </small>
          </footer>

        </main>
      </div>
    </div>
  )
}
