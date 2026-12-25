import { useState } from 'react'
import { GENRES, MAX_COPIES } from '../config.js'
import { saveBook } from '../domain/books.js'
import { ruleMessage } from '../domain/errors.js'
import { run } from '../store/store.js'
import { useNotify } from '../ui/feedback.jsx'
import { Field, formValues } from '../ui/Field.jsx'
import { shrinkImage } from '../ui/image.js'

export function BookForm({ book, onDone, onCancel }) {
  const notify = useNotify()
  const [coverData, setCoverData] = useState(book?.coverData ?? '')
  const [error, setError] = useState('')

  const chooseCover = async (event) => {
    const file = event.target.files[0]
    if (!file) return
    setError(await ruleMessage(async () => setCoverData(await shrinkImage(file))))
  }

  const submit = async (event) => {
    event.preventDefault()
    const { image, ...values } = formValues(event.currentTarget)
    const refusal = await ruleMessage(() => run(saveBook, { id: book?.id, values: { ...values, coverData } }))
    setError(refusal)
    if (refusal) return
    notify(book ? 'Livre modifié.' : 'Livre ajouté au catalogue.')
    onDone()
  }

  return (
    <form className="form-grid" onSubmit={submit}>
      <h2 className="field-wide">{book ? 'Modifier le livre' : 'Ajouter un livre'}</h2>
      <Field wide label="Titre" name="title" defaultValue={book?.title} required />
      <Field wide label="Auteur" name="author" defaultValue={book?.author} required />
      <Field label="Genre">
        <select name="genre" defaultValue={book?.genre ?? ''} required>
          <option value="" disabled>Choisir…</option>
          {GENRES.map((genre) => <option key={genre}>{genre}</option>)}
        </select>
      </Field>
      <Field label="Année" name="year" type="number" step="1" defaultValue={book?.year ?? ''} />
      <Field label="Exemplaires" name="copies" type="number" min="1" max={MAX_COPIES} defaultValue={book?.copies ?? 1} required />
      <Field label="ISBN" name="isbn" inputMode="numeric" defaultValue={book?.isbn} hint="Sert à afficher la couverture" />
      <Field wide label="Résumé">
        <textarea name="summary" rows="3" defaultValue={book?.summary} />
      </Field>
      <Field wide label="Image de couverture" name="image" type="file" accept="image/*" onChange={chooseCover} />
      {coverData && (
        <div className="field-wide cover-preview">
          <img src={coverData} alt="Couverture choisie" />
          <button type="button" className="link-button" onClick={() => setCoverData('')}>Retirer l’image</button>
        </div>
      )}
      {error && <p className="form-error field-wide" role="alert">{error}</p>}
      <div className="actions field-wide">
        <button className="button">{book ? 'Enregistrer' : 'Ajouter'}</button>
        <button type="button" className="button button-quiet" onClick={onCancel}>Annuler</button>
      </div>
    </form>
  )
}
