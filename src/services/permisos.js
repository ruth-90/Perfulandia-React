// SECCIONES VISIBLES SEGÚN EL ROL
// Requisito del caso: el vendedor visualiza la lista y el detalle de productos
// y de órdenes; ningún otro acceso aparece en su vista.

const tienda = [
  { ruta: '/', texto: 'Inicio' },
  { ruta: '/productos', texto: 'Productos' },
  { ruta: '/nosotros', texto: 'Nosotros' },
  { ruta: '/blogs', texto: 'Blog' },
  { ruta: '/contacto', texto: 'Contacto' }
]

const vendedor = [
  { ruta: '/productos', texto: 'Productos' },
  { ruta: '/pedidos', texto: 'Pedidos' }
]

export function esVendedor(rol) {
  return rol === 'VENDEDOR'
}

export function seccionesMenu(rol) {
  return esVendedor(rol) ? vendedor : tienda
}
