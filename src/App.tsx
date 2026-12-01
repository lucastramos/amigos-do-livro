import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { Layout } from './components/Layout'
import { RequireAdmin, RequireAuth } from './components/Guards'
import { Empty, Spinner } from './components/ui'
import { STORE } from './config'
import Home from './pages/Home'

// páginas carregadas sob demanda: a primeira visita baixa só o necessário para a página inicial
const pages = {
  Catalog: () => import('./pages/Catalog'),
  BookDetail: () => import('./pages/BookDetail'),
  Cart: () => import('./pages/Cart'),
  Checkout: () => import('./pages/Checkout'),
  Login: () => import('./pages/Login'),
  Account: () => import('./pages/Account'),
  Contact: () => import('./pages/Contact'),
  Orders: () => import('./pages/Orders'),
  Schools: () => import('./pages/Schools'),
}
const Catalog = lazy(pages.Catalog)
const BookDetail = lazy(pages.BookDetail)
const Cart = lazy(pages.Cart)
const Checkout = lazy(pages.Checkout)
const Login = lazy(pages.Login)
const Account = lazy(pages.Account)
const Contact = lazy(pages.Contact)
const OrdersList = lazy(() => pages.Orders().then(m => ({ default: m.OrdersList })))
const OrderDetail = lazy(() => pages.Orders().then(m => ({ default: m.OrderDetail })))
const SchoolsList = lazy(() => pages.Schools().then(m => ({ default: m.SchoolsList })))
const SchoolPage = lazy(() => pages.Schools().then(m => ({ default: m.SchoolPage })))

// depois que a página inicial abre, baixa o resto em segundo plano para a navegação ficar instantânea
function usePrefetchPages() {
  useEffect(() => {
    const run = () => Object.values(pages).forEach(load => load().catch(() => {}))
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number }
    if (w.requestIdleCallback) w.requestIdleCallback(run); else setTimeout(run, 2000)
  }, [])
}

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
  usePrefetchPages()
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
              <Route path="*" element={<Empty page title="Página não encontrada"><Link to="/" className="text-forest underline">Voltar ao início</Link></Empty>} />
            </Route>
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
