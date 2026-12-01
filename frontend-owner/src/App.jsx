import { useEffect, useState } from 'react'

import { AuthProvider, useAuth } from './context/AuthContext'

import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import NoticePage from './pages/NoticePage'
import Layout from './components/Layout'

import DashboardPage from './pages/DashboardPage'
import TheatresPage from './pages/TheatresPage'
import TheatreDetailsPage from './pages/TheatreDetailsPage'
import TheatreFormPage from './pages/TheatreFormPage'
import MoviesPage from './pages/MoviesPage'
import MovieFormPage from './pages/MovieFormPage'
import MovieDetailsPage from './pages/MovieDetailsPage'
import ShowsPage from './pages/ShowsPage'
import ShowFormPage from './pages/ShowFormPage'
import ShowDetailsPage from './pages/ShowDetailsPage'
import ProfilePage from './pages/ProfilePage'
import AddScreenPage from './pages/AddScreenPage'
import ScreensPage from './pages/ScreensPage'
import ScreenPreviewPage from './pages/ScreenPreviewPage'
import AdminOverviewPage from './pages/AdminOverviewPage'
import AdminApprovalsPage from './pages/AdminApprovalsPage'
import AdminUsersPage from './pages/AdminUsersPage'
import AdminTheatresPage from './pages/AdminTheatresPage'
import AdminMoviesPage from './pages/AdminMoviesPage'
import AdminShowsPage from './pages/AdminShowsPage'

import './styles/app.css'
import './styles/ui.css'

function parseNavFromPath(pathname, role) {
  const path = pathname.replace(/\/+$/, '') || '/'

  if (role === 'ADMIN') {
    if (path === '/admin' || path === '/admin/' || path === '/admin/overview') return { name: 'overview', theatreId: null }
    if (path === '/admin/approvals') return { name: 'approvals', theatreId: null }
    if (path === '/admin/users') return { name: 'users', theatreId: null }
    if (path === '/admin/theatres') return { name: 'theatres', theatreId: null }
    if (path === '/admin/movies') return { name: 'movies', theatreId: null }
    if (path === '/admin/shows') return { name: 'shows', theatreId: null }
    // Default admin landing
    if (path === '/' || path.startsWith('/admin')) return { name: 'overview', theatreId: null }
  }

  if (path === '/' || path === '/owner' || path === '/owner/dashboard') return { name: 'dashboard', theatreId: null }
  if (path === '/owner/theatres') return { name: 'theatres', theatreId: null }
  if (path === '/owner/screens') return { name: 'screens', theatreId: null }

  match = path.match(/^\/owner\/screens\/([^/]+)$/)
  if (match) return { name: 'screen-preview', theatreId: match[1] }
  if (path === '/owner/theatres/add') return { name: 'add-theatre', theatreId: null }
  if (path === '/owner/movies') return { name: 'movies', theatreId: null }
  if (path === '/owner/movies/add') return { name: 'add-movie', theatreId: null }
  if (path === '/owner/shows') return { name: 'shows', theatreId: null }
  if (path === '/owner/shows/add') return { name: 'add-show', theatreId: null }

  match = path.match(/^\/owner\/shows\/([^/]+)$/)
  if (match) return { name: 'show-details', theatreId: match[1] }
  if (path === '/owner/profile') return { name: 'profile', theatreId: null }

  let match = path.match(/^\/owner\/theatres\/([^/]+)\/screens\/add$/)
  if (match) return { name: 'add-screen', theatreId: match[1] }

  match = path.match(/^\/owner\/theatres\/([^/]+)\/edit$/)
  if (match) return { name: 'edit-theatre', theatreId: match[1] }

  match = path.match(/^\/owner\/theatres\/([^/]+)$/)
  if (match) return { name: 'details', theatreId: match[1] }

  match = path.match(/^\/owner\/movies\/([^/]+)\/edit$/)
  if (match) return { name: 'edit-movie', theatreId: match[1] }

  match = path.match(/^\/owner\/movies\/([^/]+)$/)
  if (match) return { name: 'movie-details', theatreId: match[1] }

  return null
}

function pathForNav(name, theatreId = null, role) {
  if (role === 'ADMIN') {
    switch (name) {
      case 'overview': return '/admin/overview'
      case 'approvals': return '/admin/approvals'
      case 'users': return '/admin/users'
      case 'theatres': return '/admin/theatres'
      case 'movies': return '/admin/movies'
      case 'shows': return '/admin/shows'
      default: return '/admin/overview'
    }
  }

  switch (name) {
    case 'dashboard': return '/owner/dashboard'
    case 'theatres': return '/owner/theatres'
    case 'screens': return '/owner/screens'
    case 'screen-preview': return `/owner/screens/${theatreId}`
    case 'add-theatre': return '/owner/theatres/add'
    case 'edit-theatre': return `/owner/theatres/${theatreId}/edit`
    case 'details': return `/owner/theatres/${theatreId}`
    case 'add-screen': return `/owner/theatres/${theatreId}/screens/add`
    case 'movies': return '/owner/movies'
    case 'add-movie': return '/owner/movies/add'
    case 'edit-movie': return `/owner/movies/${theatreId}/edit`
    case 'movie-details': return `/owner/movies/${theatreId}`
    case 'shows': return '/owner/shows'
    case 'add-show': return '/owner/shows/add'
    case 'show-details': return `/owner/shows/${theatreId}`
    case 'profile': return '/owner/profile'
    default: return '/owner/dashboard'
  }
}

function defaultNavForUser(user) {
  if (user?.role === 'ADMIN') return { name: 'overview', theatreId: null }
  return { name: 'dashboard', theatreId: null }
}

function Shell() {

  const { user, ready, logout } = useAuth()

  const [loginPage, setLoginPage] = useState('login')

  const [nav, setNav] = useState(() => parseNavFromPath(window.location.pathname, null) || { name: 'dashboard', theatreId: null })

  // One-shot success message handed from the movie form back to the Movies list.
  const [movieNotice, setMovieNotice] = useState('')

  function finishMovieForm({ saved, message } = {}) {
    setMovieNotice(saved && message ? message : '')
    setNav({ name: 'movies', theatreId: null })
  }

  function go(name, theatreId = null, options = {}) {
    const next = { name, theatreId, returnTo: options.returnTo, picker: options.picker }
    setNav(next)
    if (!user) return
    const path = pathForNav(name, theatreId, user.role)
    if (window.location.pathname !== path) {
      if (options.replace) {
        window.history.replaceState({}, '', path)
      } else {
        window.history.pushState({}, '', path)
      }
    }
  }

  useEffect(() => {
    function onPopState() {
      if (!user) return
      const parsed = parseNavFromPath(window.location.pathname, user.role)
      if (parsed) {
        setNav(parsed)
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [user])

  useEffect(() => {
    if (!ready || !user) return

    // Keep nav aligned with role and URL for deep links/refresh.
    const parsed = parseNavFromPath(window.location.pathname, user.role)
    if (parsed) {
      setNav((prev) => (prev.name === parsed.name && String(prev.theatreId ?? '') === String(parsed.theatreId ?? '') ? prev : parsed))
      return
    }

    // Unknown path for this role -> go to role default and normalize URL.
    const fallback = defaultNavForUser(user)
    setNav(fallback)
    const path = pathForNav(fallback.name, fallback.theatreId, user.role)
    if (window.location.pathname !== path) {
      window.history.replaceState({}, '', path)
    }
  }, [ready, user])

  useEffect(() => {
    if (!ready || !user) return
    const isApprovedOwner = user.role === 'THEATRE_OWNER' && user.approval_status === 'APPROVED'
    const isAdmin = user.role === 'ADMIN'
    if (!isApprovedOwner && !isAdmin) return

    const path = pathForNav(nav.name, nav.theatreId, user.role)
    if (window.location.pathname !== path) {
      window.history.replaceState({}, '', path)
    }
  }, [ready, user, nav.name, nav.theatreId])

  // Wait until authentication restoration finishes
  if (!ready) {
    return (
      <div className="auth-layout">
        <div className="card loading-screen auth-card">Checking your session...</div>
      </div>
    )
  }

  // Not signed in -> show auth screens
  if (!user) {
    return (
      <div className="auth-layout">
        {loginPage === 'signup'
          ? <SignupPage onSwitch={() => setLoginPage('login')} />
          : <LoginPage onSwitch={() => setLoginPage('signup')} />}
      </div>
    )
  }

  // Signed-in routing by role and approval status
  if (user.role === 'ADMIN') {
    const adminActive = ['overview', 'approvals', 'users', 'theatres', 'movies', 'shows'].includes(nav.name)
      ? nav.name
      : 'overview'

    return (
      <Layout
        active={adminActive}
        onNavigate={(name) => go(name)}
        onLogout={logout}
        user={user}
        breadcrumb={buildAdminBreadcrumb(adminActive)}
      >
        {adminActive === 'overview' && <AdminOverviewPage onNavigate={go} />}
        {adminActive === 'approvals' && <AdminApprovalsPage />}
        {adminActive === 'users' && <AdminUsersPage />}
        {adminActive === 'theatres' && <AdminTheatresPage />}
        {adminActive === 'movies' && <AdminMoviesPage />}
        {adminActive === 'shows' && <AdminShowsPage />}
      </Layout>
    )
  }

  if (user.role !== 'THEATRE_OWNER') {
    return (
      <div className="auth-layout">
        <NoticePage
          title="Owner Portal"
          message="Ticket Bookers use the customer app at http://localhost:5173"
        />
      </div>
    )
  }

  if (user.approval_status === 'REJECTED') {
    return (
      <div className="auth-layout">
        <NoticePage
          title="Application Rejected"
          message="Your Theatre Owner application was rejected. Please contact the administrator."
        />
      </div>
    )
  }

  if (user.approval_status === 'PENDING' || !user.approval_status) {
    return (
      <div className="auth-layout">
        <NoticePage
          title="Application Under Review"
          message="Your Theatre Owner application is awaiting Admin approval. You will be able to access your dashboard once it is approved."
        />
      </div>
    )
  }

  const activeTab = ['add-theatre', 'edit-theatre', 'details'].includes(nav.name)
    ? 'theatres'
    : nav.name === 'add-screen' || nav.name === 'screen-preview'
      ? 'screens'
      : ['add-movie', 'edit-movie', 'movie-details'].includes(nav.name)
      ? 'movies'
      : ['add-show', 'show-details'].includes(nav.name)
        ? 'shows'
        : nav.name

  const activeNav = ['dashboard', 'theatres', 'screens', 'movies', 'shows', 'profile'].includes(activeTab)
    ? activeTab
    : 'dashboard'

  return (
    <Layout
      active={activeNav}
      onNavigate={(name, id, options) => go(name, id ?? null, options)}
      onLogout={logout}
      user={user}
      breadcrumb={buildBreadcrumb(nav.name, nav.theatreId)}
    >
      {nav.name === 'dashboard' && <DashboardPage onNavigate={go} />}

      {nav.name === 'theatres' && <TheatresPage onNavigate={go} />}

      {nav.name === 'add-theatre' && (
        <TheatreFormPage
          onDone={({ saved, theatreId } = {}) => {
            setNav(saved
              ? { name: 'details', theatreId }
              : { name: 'theatres', theatreId: null })
          }}
        />
      )}

      {nav.name === 'edit-theatre' && (
        <TheatreFormPage
          theatreId={nav.theatreId}
          onDone={({ saved } = {}) => {
            setNav(saved
              ? { name: 'theatres', theatreId: null }
              : { name: 'details', theatreId: nav.theatreId })
          }}
        />
      )}

      {nav.name === 'details' && (
        <TheatreDetailsPage theatreId={nav.theatreId} onNavigate={go} />
      )}

      {nav.name === 'add-screen' && (
        <AddScreenPage
          theatreId={nav.theatreId}
          onDone={() => {
            if (nav.returnTo === 'screens') go('screens')
            else setNav({ name: 'details', theatreId: nav.theatreId })
          }}
        />
      )}

      {nav.name === 'screens' && <ScreensPage onNavigate={go} openPicker={Boolean(nav.picker)} />}
      {nav.name === 'screen-preview' && (
        <ScreenPreviewPage screenId={nav.theatreId} onNavigate={go} />
      )}
      {nav.name === 'movies' && (
        <MoviesPage onNavigate={go} notice={movieNotice} onNoticeShown={() => setMovieNotice('')} />
      )}
      {nav.name === 'add-movie' && (
        <MovieFormPage onDone={finishMovieForm} />
      )}
      {nav.name === 'edit-movie' && (
        <MovieFormPage movieId={nav.theatreId} onDone={finishMovieForm} />
      )}
      {nav.name === 'movie-details' && (
        <MovieDetailsPage movieId={nav.theatreId} onNavigate={go} />
      )}
      {nav.name === 'shows' && <ShowsPage onNavigate={go} />}
      {nav.name === 'add-show' && (
        <ShowFormPage
          onDone={() => setNav({ name: 'shows', theatreId: null })}
        />
      )}
      {nav.name === 'show-details' && (
        <ShowDetailsPage showId={nav.theatreId} onNavigate={go} />
      )}
      {nav.name === 'profile' && <ProfilePage />}
    </Layout>
  )
}

function buildBreadcrumb(name, theatreId) {

  switch (name) {
    case 'dashboard': return 'Dashboard'
    case 'theatres': return 'Dashboard › Theatres'
    case 'add-theatre': return 'Dashboard › Theatres › Add Theatre'
    case 'edit-theatre': return 'Dashboard › Theatres › Edit Theatre'
    case 'details': return `Dashboard › Theatres › Theatre #${theatreId}`
    case 'screens': return 'Dashboard › Screens'
    case 'screen-preview': return `Dashboard › Screens › Preview #${theatreId || ''}`.trim()
    case 'add-screen': return 'Dashboard › Screens › Add Screen'
    case 'movies': return 'Dashboard › Movies'
    case 'add-movie': return 'Dashboard › Movies › Add Movie'
    case 'edit-movie': return 'Dashboard › Movies › Edit Movie'
    case 'movie-details': return `Dashboard › Movies › Movie #${theatreId || ''}`.trim()
    case 'shows': return 'Dashboard › Shows'
    case 'add-show': return 'Dashboard › Shows › Schedule Show'
    case 'show-details': return `Dashboard › Shows › Show #${theatreId || ''}`.trim()
    case 'profile': return 'Dashboard › Profile'
    default: return 'Dashboard'
  }
}

function buildAdminBreadcrumb(name) {
  switch (name) {
    case 'overview': return 'Admin › Overview'
    case 'approvals': return 'Admin › Owner Approvals'
    case 'users': return 'Admin › Users'
    case 'theatres': return 'Admin › Theatres'
    case 'movies': return 'Admin › Movies'
    case 'shows': return 'Admin › Shows'
    default: return 'Admin › Overview'
  }
}

function App() {

  return (
    <AuthProvider kind="owner">
      <Shell />
    </AuthProvider>
  )
}

export default App
