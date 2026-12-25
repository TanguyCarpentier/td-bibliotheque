import { useEffect, useRef } from 'react'
import { Icon } from './Icon.jsx'

// <dialog> natif : focus piégé, Échap et lecteur d'écran gérés par le navigateur.
export function Dialog({ label, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="dialog-body">
        <button type="button" className="dialog-close" onClick={onClose} aria-label="Fermer"><Icon name="close" /></button>
        {children}
      </div>
    </dialog>
  )
}
