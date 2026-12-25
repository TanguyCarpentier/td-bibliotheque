import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Button, IconButton } from './Button'

interface DialogProps {
  label: string
  onClose: () => void
  children: ReactNode
  /** À désactiver quand la fenêtre montre une information qu'on ne reverra pas. */
  closeOnOutsideClick?: boolean
  /** Pour un formulaire : ignore les clics à côté et demande confirmation si une saisie serait perdue. */
  guardInput?: boolean
}

// La barre de défilement fait partie de <dialog> : seule la position distingue un clic à l'extérieur.
function isOutside(event: MouseEvent<HTMLDialogElement>) {
  const box = event.currentTarget.getBoundingClientRect()
  return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
}

// <dialog> natif : focus piégé et lecteur d'écran gérés par le navigateur.
export function Dialog({ label, onClose, children, closeOnOutsideClick = true, guardInput = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const typed = useRef(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const requestClose = () => {
    if (guardInput && typed.current) setConfirming(true)
    else onClose()
  }

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onInput={() => {
        typed.current = true
      }}
      onKeyDown={(event) => {
        // Traité ici et pas dans onCancel : Chrome ferme d'office la fenêtre au deuxième Échap de suite.
        if (event.key !== 'Escape') return
        event.preventDefault()
        if (confirming) setConfirming(false)
        else requestClose()
      }}
      onCancel={(event) => {
        // Autres demandes de fermeture, comme le geste retour d'Android. Un <input type="file"> émet aussi « cancel ».
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        requestClose()
      }}
      onMouseDown={(event) => {
        if (!guardInput && closeOnOutsideClick && event.target === event.currentTarget && isOutside(event)) onClose()
      }}
    >
      <div className="dialog-body">
        <IconButton icon="close" label="Fermer" className="dialog-close" onClick={requestClose} />
        {confirming && <DiscardConfirm onKeep={() => setConfirming(false)} onDiscard={onClose} />}
        {children}
      </div>
    </dialog>
  )
}

function DiscardConfirm({ onKeep, onDiscard }: { onKeep: () => void; onDiscard: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement
    ref.current?.querySelector('button')?.focus()
    // Le curseur revient dans le champ en cours de saisie.
    return () => {
      if (before instanceof HTMLElement) before.focus()
    }
  }, [])
  return (
    <div className="confirm discard" role="alert" ref={ref}>
      <p>Fermer sans enregistrer ? Votre saisie sera perdue.</p>
      <div className="actions">
        <Button onClick={onKeep}>Continuer la saisie</Button>
        <Button variant="danger" onClick={onDiscard}>
          Fermer sans enregistrer
        </Button>
      </div>
    </div>
  )
}
