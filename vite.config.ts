import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Un disque synchronisé (pCloud) signale de faux changements et la page se recharge en boucle.
  // Vite compare donc la date des fichiers au lieu d'écouter le disque.
  server: { watch: { usePolling: true, interval: 500 } },
})
