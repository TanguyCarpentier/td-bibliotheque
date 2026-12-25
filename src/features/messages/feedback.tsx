import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { IconButton } from '../../components/Button'
import { RuleError } from '../../domain/errors'
import type { Rule } from '../../domain/types'
import { run, useLibrary } from '../../store/store'

interface Message {
  text: string
  error?: boolean
}

interface Feedback {
  /** Applique une règle, puis annonce la réussite ou la raison du refus. Vrai si elle a réussi. */
  act: <Params>(rule: Rule<Params>, params: Params, success: string) => boolean
  /** Pour les formulaires, qui affichent eux-mêmes leurs erreurs. */
  notify: (text: string) => void
}

const FeedbackContext = createContext<Feedback | null>(null)

function useFeedback() {
  const feedback = useContext(FeedbackContext)
  if (!feedback) throw new Error('FeedbackProvider manquant')
  return feedback
}

export const useAct = () => useFeedback().act
export const useNotify = () => useFeedback().notify

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<Message | null>(null)
  const userId = useLibrary().user?.id
  const [shownTo, setShownTo] = useState(userId)

  // Un message ne doit pas suivre la personne suivante sur le même poste.
  if (shownTo !== userId) {
    setShownTo(userId)
    setMessage(null)
  }

  const dismiss = useCallback(() => setMessage(null), [])

  const feedback = useMemo<Feedback>(
    () => ({
      notify: (text) => setMessage({ text }),
      act: (rule, params, success) => {
        try {
          run(rule, params)
          setMessage({ text: success })
          return true
        } catch (error) {
          if (!(error instanceof RuleError)) throw error
          setMessage({ text: error.message, error: true })
          return false
        }
      },
    }),
    [],
  )

  return (
    <FeedbackContext value={feedback}>
      {children}
      <Notice message={message} onDismiss={dismiss} />
    </FeedbackContext>
  )
}

function Notice({ message, onDismiss }: { message: Message | null; onDismiss: () => void }) {
  const region = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!message) return undefined
    const node = region.current
    // Rouvert à chaque message, pour passer au-dessus d'une fenêtre modale ouverte entre-temps.
    node?.showPopover()
    const timer = setTimeout(onDismiss, message.error ? 8000 : 5000)
    return () => {
      clearTimeout(timer)
      node?.hidePopover()
    }
  }, [message, onDismiss])

  return (
    <div className="notice-region" role="status" popover="manual" ref={region}>
      {message && (
        <div className={message.error ? 'notice notice-error' : 'notice'}>
          <span>{message.text}</span>
          <IconButton icon="close" label="Masquer le message" onClick={onDismiss} />
        </div>
      )}
    </div>
  )
}
