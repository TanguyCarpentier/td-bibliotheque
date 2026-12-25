import { type ChangeEvent, useState } from 'react'
import { Button } from '../../components/Button'
import { Field, FormError } from '../../components/Field'
import { useRuleForm } from '../../components/useRuleForm'
import { GENRES, MAX_COPIES } from '../../config'
import { saveBook } from '../../domain/books'
import { ruleMessage } from '../../domain/errors'
import type { Book, BookInput } from '../../domain/types'
import { run } from '../../store/store'
import { useNotify } from '../messages/feedback'
import { shrinkImage } from './image'

interface BookFormProps {
  /** Livre à modifier. Absent : on en ajoute un. */
  book?: Book
  onClose: () => void
}

export function BookForm({ book, onClose }: BookFormProps) {
  const notify = useNotify()
  const [coverData, setCoverData] = useState(book?.coverData ?? '')

  const { error, setError, busy, onSubmit } = useRuleForm<keyof BookInput>((values) => {
    run(saveBook, { id: book?.id, values: { ...values, coverData } })
    notify(book ? 'Livre modifié.' : 'Livre ajouté au catalogue.')
    onClose()
  })

  const chooseCover = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setError(await ruleMessage(async () => setCoverData(await shrinkImage(file))))
  }

  return (
    <form className="form-grid" onSubmit={onSubmit}>
      <h2 className="field-wide">{book ? 'Modifier le livre' : 'Ajouter un livre'}</h2>
      <Field wide label="Titre" name="title" defaultValue={book?.title} required />
      <Field wide label="Auteur" name="author" defaultValue={book?.author} required />
      <Field label="Genre" required>
        <select name="genre" defaultValue={book?.genre ?? ''} required>
          <option value="" disabled>
            Choisir…
          </option>
          {GENRES.map((genre) => (
            <option key={genre}>{genre}</option>
          ))}
        </select>
      </Field>
      <Field label="Année" name="year" type="number" step="1" defaultValue={book?.year ?? ''} />
      <Field
        label="Exemplaires"
        name="copies"
        type="number"
        min="1"
        max={MAX_COPIES}
        defaultValue={book?.copies ?? 1}
        required
      />
      <Field
        label="ISBN"
        name="isbn"
        inputMode="numeric"
        defaultValue={book?.isbn}
        hint="Sert à afficher la couverture"
      />
      <Field wide label="Résumé">
        <textarea name="summary" rows={3} defaultValue={book?.summary} />
      </Field>
      <Field wide label="Image de couverture" type="file" accept="image/*" onChange={chooseCover} />
      {coverData && (
        <div className="field-wide cover-preview">
          <img src={coverData} alt="Couverture choisie" />
          <Button variant="link" onClick={() => setCoverData('')}>
            Retirer l’image
          </Button>
        </div>
      )}
      <FormError message={error} />
      <div className="actions field-wide">
        <Button type="submit" disabled={busy}>
          {book ? 'Enregistrer' : 'Ajouter'}
        </Button>
        <Button variant="quiet" onClick={onClose}>
          Annuler
        </Button>
      </div>
    </form>
  )
}
