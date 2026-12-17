// Запуск приложения. Загружается из main.jsx (после Telegram SDK, если сайт открыт внутри Telegram).
import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import 'leaflet/dist/leaflet.css'
import './styles.css'
import './design.css'
import './racing.css'
import App from './App'
import { I18nProvider } from './i18n'
import { StoreProvider } from './store'
import { initTelegram } from './telegram'

initTelegram() // внутри Telegram: на весь экран, цвета, внешние ссылки

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <I18nProvider>
        <StoreProvider>
          <App />
        </StoreProvider>
      </I18nProvider>
    </HashRouter>
  </React.StrictMode>
)
