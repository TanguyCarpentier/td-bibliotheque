import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { FeedbackProvider } from './features/messages/feedback'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('Élément #root absent de index.html')

createRoot(root).render(
  <StrictMode>
    <FeedbackProvider>
      <App />
    </FeedbackProvider>
  </StrictMode>,
)
