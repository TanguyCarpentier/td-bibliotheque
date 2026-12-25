import { type ComponentType, useEffect } from 'react'
import { LIBRARY_NAME } from './config'
import { openingStatus } from './domain/hours'
import type { Role, User } from './domain/types'
import { MemberHome } from './features/accueil/MemberHome'
import { StaffHome } from './features/accueil/StaffHome'
import { BookDialog } from './features/catalogue/BookDialog'
import { CataloguePage } from './features/catalogue/CataloguePage'
import { AccountMenu } from './features/comptes/AccountMenu'
import { AccountPage } from './features/comptes/AccountPage'
import { LoginPage } from './features/comptes/LoginPage'
import { UsersPage } from './features/comptes/UsersPage'
import { HelpPage } from './features/infos/HelpPage'
import { DamagedDataNotice } from './features/messages/DamagedDataNotice'
import { LoansPage } from './features/prets/LoansPage'
import { StatsPage } from './features/statistiques/StatsPage'
import { navigate, type PageId, useRoute } from './router'
import { signOut, useLibrary } from './store/store'
import { useNow } from './store/useNow'
import { useTheme } from './store/useTheme'

const STAFF: Role[] = ['librarian', 'admin']

interface Page {
  id: PageId
  label: string
  component: ComponentType<{ user: User }>
  roles: Role[]
  /** Accessible depuis le menu du compte, pas depuis le menu principal. */
  secondary?: boolean
}

// Le menu et les droits d'accès viennent de la même table.
const PAGES: Page[] = [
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
  const status = openingStatus(useNow())

  const pages: Page[] = user ? PAGES.filter((item) => item.roles.includes(user.role)) : []
  const current = pages.find((item) => item.id === page) ?? pages[0]
  const book = bookId && state.books.find((item) => item.id === bookId && !item.archived)

  const pageId = current?.id
  const title = current ? `${current.label} – ${LIBRARY_NAME}` : LIBRARY_NAME

  useEffect(() => {
    document.title = title
  }, [title])

  useEffect(() => {
    // Sur téléphone, le menu défile : l'onglet courant doit rester visible.
    document.querySelector(`nav a[href="#/${pageId}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' })
    window.scrollTo(0, 0)
  }, [pageId])

  if (!user || !current) {
    return (
      <>
        <DamagedDataNotice />
        <LoginPage openingLabel={status.label} theme={theme} onToggleTheme={toggleTheme} />
      </>
    )
  }

  const Page = current.component

  return (
    <>
      {/* biome-ignore lint/a11y/useValidAnchor: lien d'évitement, l'adresse porte déjà la page courante. */}
      <a
        className="skip-link"
        href="#contenu"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('contenu')?.focus()
        }}
      >
        Aller au contenu
      </a>
      <header className="site-header">
        <div className="header-top">
          <a className="brand" href="#/accueil">
            {LIBRARY_NAME}
          </a>
          <a className={status.open ? 'status status-open' : 'status'} href="#/aide">
            {status.label}
          </a>
          <AccountMenu
            name={user.firstName}
            theme={theme}
            onToggleTheme={toggleTheme}
            onSignOut={() => {
              signOut()
              navigate('accueil')
            }}
          />
        </div>
        <nav aria-label="Menu principal">
          {pages
            .filter((item) => !item.secondary)
            .map((item) => (
              <a key={item.id} href={`#/${item.id}`} aria-current={item === current ? 'page' : undefined}>
                {item.label}
              </a>
            ))}
        </nav>
      </header>
      <DamagedDataNotice />
      <main id="contenu" tabIndex={-1}>
        <Page key={user.id} user={user} />
      </main>
      {book && <BookDialog key={book.id} book={book} user={user} onClose={() => navigate(current.id)} />}
    </>
  )
}
