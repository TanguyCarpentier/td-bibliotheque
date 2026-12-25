import type { ComponentProps, ReactNode } from 'react'

interface FieldProps extends ComponentProps<'input'> {
  label: string
  hint?: string
  /** Occupe toute la largeur du formulaire. */
  wide?: boolean
  /** Remplace le champ de texte : <select>, <textarea>. */
  children?: ReactNode
}

export function Field({ label, hint, wide, children, ...input }: FieldProps) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: le champ est dans le label, par défaut ou via children.
    <label className={wide ? 'field field-wide' : 'field'}>
      <span>
        {label}
        {input.required && <abbr title="obligatoire"> *</abbr>}
      </span>
      {children ?? <input {...input} />}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function FormError({ message }: { message: string }) {
  if (!message) return null
  return (
    <p className="form-error field-wide" role="alert">
      {message}
    </p>
  )
}
