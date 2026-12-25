import { Field } from '../../components/Field'
import type { BookFilters } from '../../domain/search'

interface CatalogueFiltersProps {
  filters: BookFilters
  genres: string[]
  onChange: (change: Partial<BookFilters>) => void
}

export function CatalogueFilters({ filters, genres, onChange }: CatalogueFiltersProps) {
  return (
    <search className="filters">
      <Field
        label="Titre, auteur ou ISBN"
        type="search"
        value={filters.query}
        onChange={(event) => onChange({ query: event.target.value })}
      />
      <Field label="Genre">
        <select value={filters.genre} onChange={(event) => onChange({ genre: event.target.value })}>
          <option value="">Tous</option>
          {genres.map((genre) => (
            <option key={genre}>{genre}</option>
          ))}
        </select>
      </Field>
      <Field label="Trier par">
        <select
          value={filters.sort}
          onChange={(event) => onChange({ sort: event.target.value as BookFilters['sort'] })}
        >
          <option value="title">Titre</option>
          <option value="author">Auteur</option>
          <option value="recent">Plus récents</option>
        </select>
      </Field>
      <label className="check">
        <input
          type="checkbox"
          checked={filters.onlyAvailable}
          onChange={(event) => onChange({ onlyAvailable: event.target.checked })}
        />
        Disponibles seulement
      </label>
    </search>
  )
}
