export function Field({ label, hint, wide, children, ...input }) {
  return (
    <label className={wide ? 'field field-wide' : 'field'}>
      <span>{label}{input.required && <abbr title="obligatoire"> *</abbr>}</span>
      {children ?? <input {...input} />}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export const formValues = (form) => Object.fromEntries(new FormData(form))
