import { type FormEvent, useState } from 'react'
import { ruleMessage } from '../domain/errors'

/**
 * Logique commune aux formulaires : lit les champs, lance l'action, garde le message de refus à afficher.
 * `Name` liste les champs attendus. Un champ absent du formulaire vaut undefined.
 */
export function useRuleForm<Name extends string>(
  action: (values: Record<Name, string>, form: HTMLFormElement) => unknown,
) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form)) as Record<Name, string>
    setBusy(true)
    try {
      setError(await ruleMessage(() => action(values, form)))
    } finally {
      setBusy(false)
    }
  }

  return { error, setError, busy, onSubmit }
}
