import { useRef } from 'react'
import { Icon } from './Icon.jsx'

// popover natif : Échap et un clic à l'extérieur le ferment sans code.
export function AccountMenu({ name, theme, onToggleTheme, onSignOut }) {
  const ref = useRef(null)
  const close = () => ref.current.hidePopover()
  return (
    <>
      <button type="button" className="account-button" popoverTarget="menu-compte">
        {name}<Icon name="down" />
      </button>
      <div ref={ref} id="menu-compte" className="account-menu" popover="auto">
        <a href="#/compte" onClick={close}>Mon compte</a>
        <button type="button" onClick={() => { onToggleTheme(); close() }}>{theme === 'dark' ? 'Thème clair' : 'Thème sombre'}</button>
        <button type="button" onClick={onSignOut}>Se déconnecter</button>
      </div>
    </>
  )
}
