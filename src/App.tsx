import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { Layout } from './components/Layout'
import { RequireAdmin, RequireAuth } from './components/Guards'
import { Empty, Spinner } from './components/ui'
import { STORE } from './config'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import BookDetail from './pages/BookDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Login from './pages/Login'
import Account from './pages/Account'
import Contact from './pages/Contact'
import { OrderDetail, OrdersList } from './pages/Orders'
import { SchoolPage, SchoolsList } from './pages/Schools'

// painel carregado sob demanda (clientes não baixam esse código)
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'))
const AdminBooks = lazy(() => import('./pages/admin/AdminBooks'))
const BookForm = lazy(() => import('./pages/admin/BookForm'))
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'))
const AdminSchools = lazy(() => import('./pages/admin/AdminSchools'))
const SchoolForm = lazy(() => import('./pages/admin/SchoolForm'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  useEffect(() => { document.title = STORE.name }, [])
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <ScrollToTop />
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="catalogo" element={<Catalog />} />
              <Route path="livro/:id" element={<BookDetail />} />
              <Route path="escolas" element={<SchoolsList />} />
              <Route path="escolas/:slug" element={<SchoolPage />} />
              <Route path="carrinho" element={<Cart />} />
              <Route path="contato" element={<Contact />} />
              <Route path="entrar" element={<Login />} />
              <Route path="checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
              <Route path="conta" element={<RequireAuth><Account /></RequireAuth>} />
              <Route path="pedidos" element={<RequireAuth><OrdersList /></RequireAuth>} />
              <Route path="pedidos/:id" element={<RequireAuth><OrderDetail /></RequireAuth>} />
              <Route path="admin" element={<RequireAdmin><Suspense fallback={<Spinner />}><AdminLayout /></Suspense></RequireAdmin>}>
                <Route index element={<Dashboard />} />
                <Route path="pedidos" element={<AdminOrders />} />
                <Route path="livros" element={<AdminBooks />} />
                <Route path="livros/novo" element={<BookForm />} />
                <Route path="livros/:id" element={<BookForm />} />
                <Route path="categorias" element={<AdminCategories />} />
                <Route path="escolas" element={<AdminSchools />} />
                <Route path="escolas/novo" element={<SchoolForm />} />
                <Route path="escolas/:id" element={<SchoolForm />} />
              </Route>
              <Route path="*" element={<Empty title="Página não encontrada"><Link to="/" className="text-forest underline">Voltar ao início</Link></Empty>} />
            </Route>
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
