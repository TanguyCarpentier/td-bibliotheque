import type { ComponentProps } from 'react'
import { Icon, type IconName } from './Icon'

// Les seuls boutons de l'application. Une nouvelle apparence s'ajoute ici, pas dans une page.
const VARIANTS = {
  primary: 'button',
  quiet: 'button button-quiet',
  danger: 'button button-danger',
  link: 'link-button',
}

const classes = (...names: (string | undefined)[]) => names.filter(Boolean).join(' ')

interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS
}

export function Button({ variant = 'primary', type = 'button', className, ...props }: ButtonProps) {
  return <button type={type} className={classes(VARIANTS[variant], className)} {...props} />
}

interface ButtonLinkProps extends ComponentProps<'a'> {
  href: string
}

/** Un lien vers une autre page, avec l'apparence du bouton principal. */
export function ButtonLink({ className, children, ...props }: ButtonLinkProps) {
  return (
    <a className={classes(VARIANTS.primary, className)} {...props}>
      {children}
    </a>
  )
}

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  icon: IconName
  /** Nom lu par les lecteurs d'écran. */
  label: string
}

export function IconButton({ icon, label, className, ...props }: IconButtonProps) {
  return (
    <button type="button" className={classes('icon-button', className)} aria-label={label} {...props}>
      <Icon name={icon} />
    </button>
  )
}
