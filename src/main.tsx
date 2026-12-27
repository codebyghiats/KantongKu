/// <reference types="vite/client" />
import '@fontsource-variable/plus-jakarta-sans/wght.css'
import { Capacitor } from '@capacitor/core';
import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './App'
import './index.css'

import { initializeVault } from './services/vault'
import { StorageService } from './services/storage'
import { hashPin } from './services/pin'

const root = ReactDOM.createRoot(document.getElementById('root')!)
async function start() {
  await initializeVault()
  const security = StorageService.getSecuritySettings()
  if (security.pinHash && /^\d{4}$/.test(security.pinHash)) {
    StorageService.saveSecuritySettings({...security, pinHash: await hashPin(security.pinHash)})
  }
  StorageService.getAIRules()
  root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
}
start().catch(() => root.render(<p role="alert">Penyimpanan lokal tidak dapat dibuka. Buka melalui HTTPS atau localhost, aktifkan penyimpanan browser, lalu muat ulang.</p>))
if (!Capacitor.isNativePlatform() && import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(console.error)
}
