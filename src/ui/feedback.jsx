import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { RuleError } from '../domain/errors.js'
import { run, useLibrary } from '../store/store.js'
import { Icon } from './Icon.jsx'

const FeedbackContext = createContext(null)

// Donne act(règle, paramètres, message) : exécute, puis annonce la réussite ou la raison du refus.
export function FeedbackProvider({ children }) {
  const [notice, setNotice] = useState(null)
  const userId = useLibrary().user?.id

  // Un message ne doit pas suivre la personne suivante sur le même poste.
  useEffect(() => setNotice(null), [userId])

  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(null), notice.error ? 8000 : 5000)
    return () => clearTimeout(timer)
  }, [notice])

  const notify = useCallback((text) => setNotice({ text }), [])

  const act = useCallback((action, params, message) => {
    try {
      run(action, params)
      setNotice({ text: message })
      return true
    } catch (error) {
      if (!(error instanceof RuleError)) throw error
      setNotice({ text: error.message, error: true })
      return false
    }
  }, [])

  return (
    <FeedbackContext value={{ act, notify, notice, dismiss: () => setNotice(null) }}>
      {children}
      <Notice />
    </FeedbackContext>
  )
}

export const useAct = () => useContext(FeedbackContext).act
// Pour les formulaires, qui affichent eux-mêmes leurs erreurs.
export const useNotify = () => useContext(FeedbackContext).notify

// popover="manual" place le message au-dessus des fenêtres modales.
function Notice() {
  const { notice, dismiss } = useContext(FeedbackContext)
  return (
    <div
      className="notice-region"
      role="status"
      popover="manual"
      ref={(node) => {
        if (!node) return
        if (node.matches(':popover-open')) node.hidePopover()
        if (notice) node.showPopover()
      }}
    >
      {notice && (
        <div className={notice.error ? 'notice notice-error' : 'notice'}>
          <span>{notice.text}</span>
          <button type="button" onClick={dismiss} aria-label="Masquer le message"><Icon name="close" /></button>
        </div>
      )}
    </div>
  )
}
