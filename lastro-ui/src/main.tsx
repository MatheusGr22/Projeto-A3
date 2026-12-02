import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import './index.css'
import './pages/Home/Home.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 4000,
        style: {
          border: '1px solid #e3e8e2',
          borderRadius: '10px',
          color: '#182c28',
          fontSize: '12px',
        },
        success: { iconTheme: { primary: '#147d5a', secondary: '#fff' } },
        error: { iconTheme: { primary: '#a43838', secondary: '#fff' } },
      }}
    />
  </StrictMode>,
)
