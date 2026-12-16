import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import AdminSidebar from '../../components/AdminSidebar.jsx'
import {
  actualizarUsuarioApi,
  crearUsuarioApi,
  leerErrorUsuario,
  obtenerUsuarioApi
} from '../../services/usuariosApi.js'
import { leerSesion } from '../../services/sesion.js'
import {
  LIMITES_USUARIO,
  correoValido,
  dominioPermitido,
  edad,
  errorPassword,
  fechaValida,
  limpiarRut,
  rutValido
} from '../../services/validacionesUsuario.js'

// REGIONES Y COMUNAS
const regionesComunas = {
  'Región Metropolitana': ['Santiago', 'Providencia', 'Las Condes', 'Ñuñoa', 'Maipú', 'Puente Alto'],
  Valparaíso: ['Valparaíso', 'Viña del Mar', 'Quilpué', 'Villa Alemana', 'Quillota'],
  Biobío: ['Concepción', 'Talcahuano', 'Chiguayante', 'San Pedro de la Paz', 'Los Ángeles'],
  'La Araucanía': ['Temuco', 'Padre Las Casas', 'Villarrica', 'Pucón', 'Angol'],
  'Los Lagos': ['Puerto Montt', 'Puerto Varas', 'Osorno', 'Castro', 'Ancud']
}

const tiposUsuario = [
  { valor: 'CLIENTE', texto: 'Cliente' },
  { valor: 'VENDEDOR', texto: 'Vendedor' },
  { valor: 'ADMINISTRADOR', texto: 'Administrador' }
]

const datosIniciales = {
  rol: 'CLIENTE',
  rut: '',
  nombre: '',
  apellidos: '',
  fechaNacimiento: '',
  correo: '',
  telefono: '',
  region: '',
  comuna: '',
  direccion: '',
  password: '',
  confirmarPassword: ''
}

function formatearFecha(fecha) {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

// CREAR Y EDITAR USUARIOS DESDE EL PANEL (POST/PUT /api/v1/admin/usuarios)
// Las validaciones replican las del backend; el backend vuelve a validar.
export default function AdminUsuarioForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const hoy = new Date()
  const fechaMaxima = formatearFecha(new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate()))

  const idEditar = searchParams.get('id')
  const esEdicion = Boolean(idEditar)

  const [datos, setDatos] = useState({ ...datosIniciales })
  const [cargando, setCargando] = useState(esEdicion)
  const [bloqueado, setBloqueado] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [errores, setErrores] = useState({})
  const [correoOriginal, setCorreoOriginal] = useState('')

  // CARGAR EL USUARIO A EDITAR DESDE EL BACKEND
  useEffect(() => {
    if (!esEdicion) return undefined
    let activo = true
    obtenerUsuarioApi(idEditar)
      .then(usuario => {
        if (!activo) return
        if (usuario.correo?.toLowerCase() === leerSesion()?.correo?.toLowerCase()) {
          setBloqueado(true)
          setMensaje('No puedes modificar tu propia cuenta desde el mantenedor.')
          return
        }
        setCorreoOriginal(usuario.correo?.toLowerCase() ?? '')
        setDatos({
          ...datosIniciales,
          rut: limpiarRut(usuario.rut),
          rol: usuario.rol,
          nombre: usuario.nombre ?? '',
          apellidos: usuario.apellidos ?? '',
          fechaNacimiento: usuario.fechaNacimiento ?? '',
          correo: usuario.correo ?? '',
          telefono: usuario.telefono ?? '',
          region: usuario.region ?? '',
          comuna: usuario.comuna ?? '',
          direccion: usuario.direccion ?? ''
        })
      })
      .catch(() => {
        if (!activo) return
        setBloqueado(true)
        setMensaje('No se encontró el usuario.')
      })
      .finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [esEdicion, idEditar])

  // Si el usuario guardado tiene una región o comuna fuera de la lista, se muestra igual.
  const regiones = Object.keys(regionesComunas)
  if (datos.region && !regiones.includes(datos.region)) regiones.push(datos.region)
  const comunas = [...(regionesComunas[datos.region] || [])]
  if (datos.comuna && !comunas.includes(datos.comuna)) comunas.push(datos.comuna)

  function manejarCambio(evento) {
    const { name, value } = evento.target

    setDatos(anterior => ({
      ...anterior,
      [name]: value,
      ...(name === 'region' ? { comuna: '' } : {})
    }))

    // Quitar el borde rojo del campo mientras se corrige.
    setErrores(anteriores => {
      const nuevos = { ...anteriores }
      delete nuevos[name]
      if (name === 'region') delete nuevos.comuna
      return nuevos
    })

    setMensaje('')
  }

  // VALIDAR CON LAS MISMAS REGLAS DEL BACKEND
  function validar() {
    const nuevos = {}
    const obligatorios = {
      rut: 'Debes ingresar el RUT.',
      nombre: 'Debes ingresar el nombre.',
      apellidos: 'Debes ingresar los apellidos.',
      fechaNacimiento: 'Debes ingresar la fecha de nacimiento.',
      correo: 'Debes ingresar un correo electrónico.',
      region: 'Debes seleccionar una región.',
      comuna: 'Debes seleccionar una comuna.',
      direccion: 'Debes ingresar la dirección.'
    }
    Object.entries(obligatorios).forEach(([campo, texto]) => {
      if (!String(datos[campo] ?? '').trim()) nuevos[campo] = texto
    })

    const rut = limpiarRut(datos.rut)
    const correo = datos.correo.trim().toLowerCase()

    if (!nuevos.rut && !rutValido(rut)) {
      nuevos.rut = 'El RUT ingresado no es válido. Revisa el dígito verificador.'
    }
    if (!nuevos.nombre && datos.nombre.trim().length > LIMITES_USUARIO.nombre) {
      nuevos.nombre = `El nombre no puede superar los ${LIMITES_USUARIO.nombre} caracteres.`
    }
    if (!nuevos.apellidos && datos.apellidos.trim().length > LIMITES_USUARIO.apellidos) {
      nuevos.apellidos = `Los apellidos no pueden superar los ${LIMITES_USUARIO.apellidos} caracteres.`
    }
    if (!nuevos.fechaNacimiento) {
      if (!fechaValida(datos.fechaNacimiento)) {
        nuevos.fechaNacimiento = 'Ingresa una fecha de nacimiento válida.'
      } else if (edad(datos.fechaNacimiento) < 18) {
        nuevos.fechaNacimiento = 'El usuario debe tener 18 años o más.'
      }
    }
    if (!nuevos.correo && (!correoValido(correo) || correo.length > LIMITES_USUARIO.correo)) {
      nuevos.correo = 'Ingresa un correo válido.'
    } else if (!nuevos.correo && correo !== correoOriginal && !dominioPermitido(correo)) {
      nuevos.correo = 'Solo se permiten correos @duoc.cl, @profesor.duoc.cl o @gmail.com.'
    }
    if (datos.telefono.trim().length > LIMITES_USUARIO.telefono) {
      nuevos.telefono = `El teléfono no puede superar los ${LIMITES_USUARIO.telefono} caracteres.`
    }
    if (!nuevos.direccion && datos.direccion.trim().length > LIMITES_USUARIO.direccion) {
      nuevos.direccion = `La dirección no puede superar los ${LIMITES_USUARIO.direccion} caracteres.`
    }

    // Contraseña: obligatoria al crear; al editar, vacía conserva la actual.
    if (!esEdicion || datos.password) {
      const errorClave = datos.password ? errorPassword(datos.password) : 'Debes ingresar una contraseña.'
      if (errorClave) nuevos.password = errorClave
      else if (datos.password !== datos.confirmarPassword) {
        nuevos.confirmarPassword = 'Las contraseñas no coinciden.'
      }
    }

    return nuevos
  }

  async function manejarEnvio(evento) {
    evento.preventDefault()
    if (bloqueado || guardando) return

    const nuevos = validar()
    if (Object.keys(nuevos).length > 0) {
      setErrores(nuevos)
      setMensaje('Revisa los campos marcados antes de continuar.')
      return
    }

    const cuerpo = {
      rut: limpiarRut(datos.rut),
      rol: datos.rol,
      nombre: datos.nombre.trim(),
      apellidos: datos.apellidos.trim(),
      correo: datos.correo.trim().toLowerCase(),
      fechaNacimiento: datos.fechaNacimiento,
      telefono: datos.telefono.trim() || null,
      region: datos.region,
      comuna: datos.comuna,
      direccion: datos.direccion.trim(),
      ...(datos.password ? { password: datos.password } : {})
    }

    setGuardando(true)
    try {
      if (esEdicion) await actualizarUsuarioApi(idEditar, cuerpo)
      else await crearUsuarioApi(cuerpo)
      navigate('/admin/usuarios', {
        state: { mensaje: esEdicion ? 'Usuario actualizado correctamente.' : 'Usuario creado correctamente.' }
      })
    } catch (error) {
      const { mensaje: texto, errores: delServidor } = leerErrorUsuario(error)
      setErrores(delServidor)
      setMensaje(texto)
    } finally {
      setGuardando(false)
    }
  }

  // Clases Bootstrap para identificar los campos incorrectos.
  function claseCampo(nombre, tipo = 'input') {
    const claseBase = tipo === 'select' ? 'form-select' : 'form-control'
    return `${claseBase}${errores[nombre] ? ' is-invalid' : ''}`
  }

  function mensajeCampo(nombre) {
    return errores[nombre]
      ? <div className="invalid-feedback d-block">{errores[nombre]}</div>
      : null
  }

  return (
    <div className="admin-body">
      <div className="admin-layout">
        <AdminSidebar />

        <main className="admin-main">
          <section className="admin-top mb-4">
            <div>
              <p className="text-secondary mb-1">Administración</p>
              <h1 className="fw-bold mb-1">
                {esEdicion ? 'Editar usuario' : 'Crear usuario'}
              </h1>
              <p className="text-secondary mb-0">
                {esEdicion
                  ? 'Modifica los datos del usuario seleccionado.'
                  : 'Registra un nuevo usuario en Perfulandia.'}
              </p>
            </div>

            <div className="admin-identidad">
              <div className="admin-avatar">
                <i className="bi bi-person-gear"></i>
              </div>
              <div>
                <p className="mb-0 fw-semibold">Administrador</p>
                <small className="text-secondary">Sesión administrativa</small>
              </div>
            </div>
          </section>

          <section className="admin-panel p-4">
            <h2 className="h5 fw-bold mb-4">Datos del usuario</h2>

            {mensaje && (
              <div className="alert alert-danger" role="alert">
                {mensaje}
              </div>
            )}

            {cargando ? (
              <p role="status" className="text-secondary">Cargando usuario…</p>
            ) : (
            <form onSubmit={manejarEnvio} noValidate>
              <fieldset disabled={bloqueado || guardando}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="rut" className="form-label">RUT</label>
                  <input
                    type="text"
                    id="rut"
                    name="rut"
                    className={claseCampo('rut')}
                    placeholder="12345678K"
                    value={datos.rut}
                    onChange={manejarCambio}
                    maxLength={12}
                    autoComplete="off"
                    aria-invalid={Boolean(errores.rut)}
                    aria-describedby="ayudaRut"
                    required
                  />
                  {mensajeCampo('rut')}
                  <div id="ayudaRut" className="form-text">Con o sin puntos y guion; se valida el dígito verificador.</div>
                </div>

                <div className="col-md-6">
                  <label htmlFor="tipoUsuario" className="form-label">Tipo de usuario</label>
                  <select
                    id="tipoUsuario"
                    name="rol"
                    className={claseCampo('rol', 'select')}
                    value={datos.rol}
                    onChange={manejarCambio}
                    aria-describedby="ayudaTipo"
                  >
                    {tiposUsuario.map(({ valor, texto }) => (
                      <option key={valor} value={valor}>{texto}</option>
                    ))}
                  </select>
                  {mensajeCampo('rol')}
                  <div id="ayudaTipo" className="form-text">Define a qué secciones puede entrar la cuenta.</div>
                </div>

                <div className="col-md-6">
                  <label htmlFor="nombre" className="form-label">Nombre</label>
                  <input
                    type="text"
                    id="nombre"
                    name="nombre"
                    className={claseCampo('nombre')}
                    value={datos.nombre}
                    onChange={manejarCambio}
                    maxLength={LIMITES_USUARIO.nombre}
                    autoComplete="given-name"
                    aria-invalid={Boolean(errores.nombre)}
                    required
                  />
                  {mensajeCampo('nombre')}
                </div>

                <div className="col-md-6">
                  <label htmlFor="apellidos" className="form-label">Apellidos</label>
                  <input
                    type="text"
                    id="apellidos"
                    name="apellidos"
                    className={claseCampo('apellidos')}
                    value={datos.apellidos}
                    onChange={manejarCambio}
                    maxLength={LIMITES_USUARIO.apellidos}
                    autoComplete="family-name"
                    aria-invalid={Boolean(errores.apellidos)}
                    required
                  />
                  {mensajeCampo('apellidos')}
                </div>

                <div className="col-md-6">
                  <label htmlFor="fechaNacimiento" className="form-label">
                    Fecha de nacimiento
                  </label>
                  <input
                    type="date"
                    id="fechaNacimiento"
                    name="fechaNacimiento"
                    className={claseCampo('fechaNacimiento')}
                    value={datos.fechaNacimiento}
                    max={fechaMaxima}
                    onChange={manejarCambio}
                    aria-invalid={Boolean(errores.fechaNacimiento)}
                    required
                  />
                  {mensajeCampo('fechaNacimiento')}
                  <div className="form-text">El usuario debe tener 18 años o más.</div>
                </div>

                <div className="col-md-6">
                  <label htmlFor="correo" className="form-label">Correo electrónico</label>
                  <input
                    type="email"
                    id="correo"
                    name="correo"
                    className={claseCampo('correo')}
                    value={datos.correo}
                    onChange={manejarCambio}
                    maxLength={LIMITES_USUARIO.correo}
                    autoComplete="email"
                    aria-invalid={Boolean(errores.correo)}
                    required
                  />
                  {mensajeCampo('correo')}
                  <div className="form-text">Correos permitidos: @duoc.cl, @profesor.duoc.cl o @gmail.com.</div>
                </div>

                <div className="col-md-6">
                  <label htmlFor="telefono" className="form-label">Teléfono (opcional)</label>
                  <input
                    type="tel"
                    id="telefono"
                    name="telefono"
                    className={claseCampo('telefono')}
                    value={datos.telefono}
                    onChange={manejarCambio}
                    maxLength={LIMITES_USUARIO.telefono}
                    autoComplete="tel"
                    aria-invalid={Boolean(errores.telefono)}
                  />
                  {mensajeCampo('telefono')}
                </div>

                <div className="col-md-6">
                  <label htmlFor="region" className="form-label">Región</label>
                  <select
                    id="region"
                    name="region"
                    className={claseCampo('region', 'select')}
                    value={datos.region}
                    onChange={manejarCambio}
                    aria-invalid={Boolean(errores.region)}
                  >
                    <option value="">Selecciona una región</option>
                    {regiones.map(region => (
                      <option key={region} value={region}>{region}</option>
                    ))}
                  </select>
                  {mensajeCampo('region')}
                </div>

                <div className="col-md-6">
                  <label htmlFor="comuna" className="form-label">Comuna</label>
                  <select
                    id="comuna"
                    name="comuna"
                    className={claseCampo('comuna', 'select')}
                    value={datos.comuna}
                    onChange={manejarCambio}
                    disabled={!datos.region}
                    aria-invalid={Boolean(errores.comuna)}
                  >
                    <option value="">Selecciona una comuna</option>
                    {comunas.map(comuna => (
                      <option key={comuna} value={comuna}>{comuna}</option>
                    ))}
                  </select>
                  {mensajeCampo('comuna')}
                </div>

                <div className="col-md-6">
                  <label htmlFor="direccion" className="form-label">Dirección</label>
                  <input
                    type="text"
                    id="direccion"
                    name="direccion"
                    className={claseCampo('direccion')}
                    value={datos.direccion}
                    onChange={manejarCambio}
                    maxLength={LIMITES_USUARIO.direccion}
                    autoComplete="street-address"
                    aria-invalid={Boolean(errores.direccion)}
                    required
                  />
                  {mensajeCampo('direccion')}
                </div>

                <div className="col-md-6">
                  <label htmlFor="password" className="form-label">
                    {esEdicion ? 'Nueva contraseña (opcional)' : 'Contraseña'}
                  </label>
                  <input
                    type="password"
                    id="password"
                    name="password"
                    className={claseCampo('password')}
                    value={datos.password}
                    onChange={manejarCambio}
                    maxLength={LIMITES_USUARIO.passwordMax}
                    autoComplete="new-password"
                    aria-invalid={Boolean(errores.password)}
                    aria-describedby="ayudaPassword"
                    required={!esEdicion}
                  />
                  {mensajeCampo('password')}
                  <div id="ayudaPassword" className="form-text">
                    Entre 8 y 72 caracteres.{esEdicion ? ' Déjala vacía para conservar la actual.' : ''}
                  </div>
                </div>

                <div className="col-md-6">
                  <label htmlFor="confirmarPassword" className="form-label">Confirmar contraseña</label>
                  <input
                    type="password"
                    id="confirmarPassword"
                    name="confirmarPassword"
                    className={claseCampo('confirmarPassword')}
                    value={datos.confirmarPassword}
                    onChange={manejarCambio}
                    maxLength={LIMITES_USUARIO.passwordMax}
                    autoComplete="new-password"
                    aria-invalid={Boolean(errores.confirmarPassword)}
                  />
                  {mensajeCampo('confirmarPassword')}
                </div>
              </div>
              </fieldset>

              <div className="d-flex gap-2 mt-4">
                <button type="submit" className="btn btn-perfulandia" disabled={bloqueado || guardando}>
                  <i className="bi bi-check-circle me-2"></i>
                  {guardando ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Crear usuario'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate('/admin/usuarios')}
                >
                  Cancelar
                </button>
              </div>
            </form>
            )}
          </section>

          <footer className="admin-footer text-center mt-4">
            <small>© 2026 Perfulandia - Panel Administrativo</small>
          </footer>
        </main>
      </div>
    </div>
  )
}
