import { useEffect } from 'react'
import { LIBRARY_NAME } from './config.js'
import { openingStatus } from './domain/hours.js'
import { AccountPage } from './pages/AccountPage.jsx'
import { BookDialog } from './pages/BookDialog.jsx'
import { CataloguePage } from './pages/CataloguePage.jsx'
import { HelpPage } from './pages/HelpPage.jsx'
import { LoansPage } from './pages/LoansPage.jsx'
import { LoginPage } from './pages/LoginPage.jsx'
import { MemberHome } from './pages/MemberHome.jsx'
import { StaffHome } from './pages/StaffHome.jsx'
import { StatsPage } from './pages/StatsPage.jsx'
import { UsersPage } from './pages/UsersPage.jsx'
import { navigate, useRoute } from './router.js'
import { signOut, useLibrary } from './store/store.js'
import { useTheme } from './store/theme.js'
import { AccountMenu } from './ui/AccountMenu.jsx'

const STAFF = ['librarian', 'admin']

// Le menu et les droits d'accès viennent de la même table.
const PAGES = [
  { id: 'accueil', label: 'Accueil', component: MemberHome, roles: ['member'] },
  { id: 'accueil', label: 'Accueil', component: StaffHome, roles: STAFF },
  { id: 'catalogue', label: 'Catalogue', component: CataloguePage, roles: ['member', ...STAFF] },
  { id: 'prets', label: 'Prêts', component: LoansPage, roles: STAFF },
  { id: 'statistiques', label: 'Statistiques', component: StatsPage, roles: STAFF },
  { id: 'comptes', label: 'Comptes', component: UsersPage, roles: ['admin'] },
  { id: 'aide', label: 'Infos pratiques', component: HelpPage, roles: ['member', ...STAFF] },
  { id: 'compte', label: 'Mon compte', component: AccountPage, roles: ['member', ...STAFF], secondary: true },
]

export function App() {
  const { state, user } = useLibrary()
  const { page, bookId } = useRoute()
  const [theme, toggleTheme] = useTheme()

  const pages = user ? PAGES.filter((item) => item.roles.includes(user.role)) : []
  const current = pages.find((item) => item.id === page) ?? pages[0]
  const book = bookId && state.books.find((item) => item.id === bookId && !item.archived)

  useEffect(() => {
    document.title = current ? `${current.label} – ${LIBRARY_NAME}` : LIBRARY_NAME
    // Sur téléphone, le menu défile : l'onglet courant doit rester visible.
    document.querySelector('nav [aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
    window.scrollTo(0, 0)
  }, [current?.id])

  if (!user) return <LoginPage theme={theme} onToggleTheme={toggleTheme} />

  const Page = current.component
  const status = openingStatus()

  return (
    <>
      <a className="skip-link" href="#contenu" onClick={(event) => { event.preventDefault(); document.getElementById('contenu').focus() }}>
        Aller au contenu
      </a>
      <header className="site-header">
        <div className="header-top">
          <a className="brand" href="#/accueil">{LIBRARY_NAME}</a>
          <a className={status.open ? 'status status-open' : 'status'} href="#/aide">{status.label}</a>
          <AccountMenu name={user.firstName} theme={theme} onToggleTheme={toggleTheme} onSignOut={() => { signOut(); navigate('accueil') }} />
        </div>
        <nav aria-label="Menu principal">
          {pages.filter((item) => !item.secondary).map((item) => (
            <a key={item.id} href={`#/${item.id}`} aria-current={item === current ? 'page' : undefined}>{item.label}</a>
          ))}
        </nav>
      </header>
      <main id="contenu" tabIndex={-1}>
        <Page key={user.id} user={user} />
      </main>
      {book && <BookDialog key={book.id} book={book} user={user} onClose={() => navigate(current.id)} />}
    </>
  )
}
