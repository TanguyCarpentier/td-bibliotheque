import { useRef } from 'react'
import { Icon } from '../../components/Icon'
import type { Theme } from '../../store/useTheme'

interface AccountMenuProps {
  name: string
  theme: Theme
  onToggleTheme: () => void
  onSignOut: () => void
}

// popover natif : Échap et un clic à l'extérieur le ferment sans code.
export function AccountMenu({ name, theme, onToggleTheme, onSignOut }: AccountMenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  const close = () => ref.current?.hidePopover()
  return (
    <>
      <button type="button" className="account-button" popoverTarget="menu-compte">
        {name}
        <Icon name="down" />
      </button>
      <div ref={ref} id="menu-compte" className="account-menu" popover="auto">
        {/* biome-ignore lint/a11y/useValidAnchor: vrai lien, onClick ne fait que refermer le menu. */}
        <a href="#/compte" onClick={close}>
          Mon compte
        </a>
        <button
          type="button"
          onClick={() => {
            onToggleTheme()
            close()
          }}
        >
          {theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
        </button>
        <button type="button" onClick={onSignOut}>
          Se déconnecter
        </button>
      </div>
    </>
  )
}
