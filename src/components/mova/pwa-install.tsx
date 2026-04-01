'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Download, X } from 'lucide-icons'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function getInitialDismissed(): boolean {
  if (typeof window === 'undefined') return false
  return !!localStorage.getItem('mova_pwa_dismissed')
}

export default function PwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showBanner, setShowBanner] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    // Check if user previously dismissed the banner (external system: localStorage)
    const wasDismissed = localStorage.getItem('mova_pwa_dismissed')
    if (wasDismissed) {
      queueMicrotask(() => setDismissed(true))
      return
    }

    // Subscribe for beforeinstallprompt events from the browser
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      // Show the custom banner after a brief delay
      setTimeout(() => setShowBanner(true), 3000)
    }

    window.addEventListener('beforeinstallprompt', handler)

    return () => {
      window.removeEventListener('beforeinstallprompt', handler)
    }
  }, [])

  // Auto-prompt after 30 seconds if still not installed and not dismissed
  useEffect(() => {
    if (dismissed || !deferredPrompt) return

    const timer = setTimeout(() => {
      if (!localStorage.getItem('mova_pwa_installed')) {
        setShowBanner(true)
      }
    }, 30000)

    return () => clearTimeout(timer)
  }, [deferredPrompt, dismissed])

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return

    try {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice

      if (outcome === 'accepted') {
        localStorage.setItem('mova_pwa_installed', 'true')
        setShowBanner(false)
      }
    } catch {
      // User cancelled or error occurred
    }

    setDeferredPrompt(null)
  }, [deferredPrompt])

  const handleDismiss = useCallback(() => {
    setShowBanner(false)
    setDismissed(true)
    localStorage.setItem('mova_pwa_dismissed', 'true')
  }, [])

  // Don't render if: no prompt available, dismissed, or already installed
  if (!deferredPrompt || dismissed || !showBanner) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md animate-[mova-slide-up_0.3s_ease-out] md:bottom-6 md:left-1/2 md:right-auto md:-translate-x-1/2">
      <div className="rounded-xl border border-emerald-200 bg-white p-4 shadow-lg dark:border-emerald-800 dark:bg-emerald-950">
        <div className="flex items-start gap-3">
          {/* MOVA icon */}
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl mova-gradient">
            <svg width="24" height="24" viewBox="0 0 512 512" fill="none">
              <path d="M256 80L100 400H412L256 80Z" fill="white" fillOpacity="0.9" />
              <circle cx="256" cy="320" r="48" fill="white" fillOpacity="0.7" />
            </svg>
          </div>

          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-sm text-foreground">
              Installer MOVA
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Ajoutez MOVA à votre écran d&apos;accueil pour un accès rapide.
            </p>
          </div>

          <button
            onClick={handleDismiss}
            className="shrink-0 rounded-lg p-1 text-muted-foreground hover:bg-muted transition-colors"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          <Button
            onClick={handleInstall}
            className="flex-1 mova-gradient text-white text-sm font-medium rounded-lg h-9"
          >
            <Download className="h-4 w-4 mr-1.5" />
            Installer
          </Button>
          <Button
            variant="ghost"
            onClick={handleDismiss}
            className="text-sm text-muted-foreground h-9"
          >
            Plus tard
          </Button>
        </div>
      </div>
    </div>
  )
}
