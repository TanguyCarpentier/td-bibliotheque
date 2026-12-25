import { useState } from 'react'
import { Button } from '../../components/Button'
import { RegisterDialog } from './RegisterDialog'

export function RegisterButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="quiet" onClick={() => setOpen(true)}>
        Inscrire un adhérent
      </Button>
      {open && <RegisterDialog onClose={() => setOpen(false)} />}
    </>
  )
}
