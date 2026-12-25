import { Button } from '../../components/Button'
import { deleteDamagedData, readDamagedData, useLibrary } from '../../store/store'

function download() {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([readDamagedData()], { type: 'application/json' }))
  link.download = 'mediatheque-donnees-illisibles.json'
  link.click()
  URL.revokeObjectURL(link.href)
}

// La copie contient les coordonnées des adhérents : seul un administrateur peut la récupérer ou la supprimer.
export function DamagedDataNotice() {
  const { user, damaged } = useLibrary()
  if (!damaged) return null
  return (
    <div className="damaged" role="alert">
      <p>
        <strong>Les données enregistrées étaient illisibles.</strong> L’application est repartie des données de départ.
        L’ancien contenu a été gardé de côté.
        {user?.role !== 'admin' && ' Prévenez un administrateur.'}
      </p>
      {user?.role === 'admin' && (
        <div className="actions">
          <Button onClick={download}>Télécharger l’ancien contenu</Button>
          <Button
            variant="danger"
            onClick={() => {
              if (confirm('Supprimer définitivement l’ancien contenu ? Téléchargez-le d’abord pour le garder.'))
                deleteDamagedData()
            }}
          >
            Le supprimer
          </Button>
        </div>
      )}
    </div>
  )
}
