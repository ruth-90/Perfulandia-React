import { describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import RutaProtegida from './RutaProtegida.jsx'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import ProductoCatalogoCard from './ProductoCatalogoCard.jsx'

const producto = { id: 1, nombre: 'ASAD de Lattafa', categoria: 'Hombre', precio: 39990, stock: 11, imagen: '/img/Perfume1.webp', descripcion: 'Intensa' }

function rutaAdmin(usuario) {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin" element={<RutaProtegida usuario={usuario} roles={['ADMINISTRADOR']}><h1>Panel</h1></RutaProtegida>} />
        <Route path="/login" element={<h1>Inicio de sesión</h1>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('Restricciones de acceso según el rol (igual que SecurityConfig del backend)', () => {
  test('sin sesión, una ruta protegida envía al inicio de sesión', () => {
    rutaAdmin(null)
    expect(screen.getByRole('heading', { name: 'Inicio de sesión' })).toBeInTheDocument()
  })

  test.each(['CLIENTE', 'VENDEDOR'])('el rol %s ve "Acceso denegado" en el panel de administración', rol => {
    rutaAdmin({ rol })
    expect(screen.getByRole('heading', { name: 'Acceso denegado' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Panel' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir a mi inicio' })).toHaveAttribute('href', rol === 'VENDEDOR' ? '/pedidos' : '/productos')
  })

  test('el administrador accede al panel', () => {
    rutaAdmin({ rol: 'ADMINISTRADOR' })
    expect(screen.getByRole('heading', { name: 'Panel' })).toBeInTheDocument()
  })

  test('el vendedor no ve el carrito en el menú', () => {
    render(<MemoryRouter><Navbar usuarioActivo={{ nombre: 'Vendedor de Prueba', rol: 'VENDEDOR' }} puedeComprar={false} /></MemoryRouter>)
    expect(screen.queryByLabelText('Carrito de compras')).not.toBeInTheDocument()
  })

  test('el vendedor solo ve Productos y Pedidos en el menú y en el pie de página', () => {
    render(<MemoryRouter><Navbar usuarioActivo={{ nombre: 'Vendedor de Prueba', rol: 'VENDEDOR' }} puedeComprar={false} /><Footer rol="VENDEDOR" /></MemoryRouter>)
    ;['Inicio', 'Nosotros', 'Blog', 'Contacto'].forEach(seccion =>
      expect(screen.queryByRole('link', { name: seccion })).not.toBeInTheDocument()
    )
    expect(screen.getAllByRole('link', { name: 'Productos' })).toHaveLength(2)
    expect(screen.getAllByRole('link', { name: 'Pedidos' }).length).toBeGreaterThanOrEqual(2)
    expect(screen.getByRole('link', { name: 'Logo Perfulandia' })).toHaveAttribute('href', '/pedidos')
  })

  test('el cliente sí ve el carrito en el menú', () => {
    render(<MemoryRouter><Navbar usuarioActivo={{ nombre: 'Camila', rol: 'CLIENTE' }} cantidadCarrito={2} /></MemoryRouter>)
    expect(screen.getByLabelText('Carrito de compras')).toHaveTextContent('2')
  })

  test('el vendedor consulta el stock en el catálogo, sin botón de compra', () => {
    const onAgregar = vi.fn()
    render(<MemoryRouter><ProductoCatalogoCard producto={producto} onAgregar={onAgregar} puedeComprar={false} /></MemoryRouter>)
    expect(screen.queryByRole('button', { name: /añadir al carrito/i })).not.toBeInTheDocument()
    expect(screen.getByText('Stock disponible: 11 unidades')).toBeInTheDocument()
  })
})
