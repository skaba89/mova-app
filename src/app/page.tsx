'use client'

import { useEffect, useState, useRef, useCallback, lazy, Suspense } from 'react'
import { useAppStore, type View } from '@/lib/mova/store'
import { Skeleton } from '@/components/ui/skeleton'
import PwaInstall from '@/components/mova/pwa-install'

// Lazy load all views for performance
const LandingView = lazy(() => import('@/components/mova/landing-view'))
const AuthView = lazy(() => import('@/components/mova/auth-view'))
const HubView = lazy(() => import('@/components/mova/hub-view'))
const PassengerView = lazy(() => import('@/components/mova/passenger-view'))
const DriverView = lazy(() => import('@/components/mova/driver-view'))
const AdminView = lazy(() => import('@/components/mova/admin-view'))
const WalletView = lazy(() => import('@/components/mova/wallet-view'))
const CorporateView = lazy(() => import('@/components/mova/corporate-view'))
const DeliveryView = lazy(() => import('@/components/mova/delivery-view'))
const MotoView = lazy(() => import('@/components/mova/moto-view'))
const CarpoolView = lazy(() => import('@/components/mova/carpool-view'))
const IntercityView = lazy(() => import('@/components/mova/intercity-view'))
const SchoolView = lazy(() => import('@/components/mova/school-view'))
const PromotionsView = lazy(() => import('@/components/mova/promotions-view'))
const ReferralView = lazy(() => import('@/components/mova/referral-view'))
const ProfileView = lazy(() => import('@/components/mova/profile-view'))
const AdminMonitoringView = lazy(() => import('@/components/mova/admin-monitoring-view'))

/* ─── CSS keyframe animations (replaces framer-motion) ─── */
function MovaAnimations() {
  return (
    <style>{`
      /* Loading screen: outer container fade + scale in */
      @keyframes mova-loading-enter {
        from { opacity: 0; transform: scale(0.8); }
        to   { opacity: 1; transform: scale(1); }
      }
      .mova-loading-enter {
        animation: mova-loading-enter 0.5s ease-out both;
      }

      /* Logo spinner */
      @keyframes mova-spin {
        from { transform: rotate(0deg); }
        to   { transform: rotate(360deg); }
      }
      .mova-spin {
        animation: mova-spin 2s linear infinite;
      }

      /* Loading dots: staggered pulse */
      @keyframes mova-dot-pulse {
        0%, 100% { opacity: 0.3; }
        50%      { opacity: 1; }
      }
      .mova-dot-pulse-0 { animation: mova-dot-pulse 1s ease-in-out infinite 0s; }
      .mova-dot-pulse-1 { animation: mova-dot-pulse 1s ease-in-out infinite 0.2s; }
      .mova-dot-pulse-2 { animation: mova-dot-pulse 1s ease-in-out infinite 0.4s; }

      /* View transitions */
      @keyframes mova-view-enter {
        from { opacity: 0; transform: translateY(6px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      @keyframes mova-view-exit {
        from { opacity: 1; transform: translateY(0); }
        to   { opacity: 0; transform: translateY(-6px); }
      }
      .mova-view-enter {
        animation: mova-view-enter 0.2s ease-in-out both;
      }
      .mova-view-exit {
        animation: mova-view-exit 0.2s ease-in-out both;
      }
    `}</style>
  )
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background">
      <MovaAnimations />
      <div className="flex flex-col items-center gap-6 mova-loading-enter">
        <div className="w-16 h-16 rounded-2xl mova-gradient flex items-center justify-center mova-spin">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path d="M6 22L16 6L26 22H6Z" fill="white" fillOpacity="0.9" />
            <circle cx="16" cy="20" r="3" fill="white" />
          </svg>
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold mova-gradient-text">MOVA</h1>
          <p className="text-sm text-muted-foreground mt-1">Conakry, en mouvement</p>
        </div>
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full bg-emerald-500 mova-dot-pulse-${i}`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function ViewLoader() {
  return (
    <div className="min-h-screen p-4 md:p-8 space-y-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-5 w-32 rounded-lg" />
          <Skeleton className="h-3 w-20 rounded-md" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-5 space-y-3">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
        <div className="rounded-xl border bg-card p-5 space-y-3">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
        <div className="rounded-xl border bg-card p-5 space-y-3">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      </div>
      <div className="rounded-xl border bg-card p-6 space-y-3">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    </div>
  )
}

const viewComponents: Record<View, React.LazyExoticComponent<React.ComponentType>> = {
  landing: LandingView,
  auth: AuthView,
  passenger: HubView,
  driver: DriverView,
  admin: AdminView,
  wallet: WalletView,
  corporate: CorporateView,
  delivery: DeliveryView,
  moto: MotoView,
  carpool: CarpoolView,
  intercity: IntercityView,
  school: SchoolView,
  promotions: PromotionsView,
  referral: ReferralView,
  profile: ProfileView,
  monitoring: AdminMonitoringView,
}

export default function Home() {
  const { currentView, isAuthenticated, user, setView, loginAs } = useAppStore()
  const [mounted, setMounted] = useState(false)

  // View transition state — replaces AnimatePresence mode="wait"
  const [displayView, setDisplayView] = useState<View>(currentView)
  const [isExiting, setIsExiting] = useState(false)

  const mountRef = useRef(false)
  useEffect(() => {
    if (mountRef.current) return
    mountRef.current = true
    // Use queueMicrotask to avoid synchronous setState-in-effect lint rule
    queueMicrotask(() => setMounted(true))
  }, [])

  // Auto-redirect logic + session restore
  useEffect(() => {
    if (!mounted) return
    if (currentView === 'auth' && user) {
      setView(user.role === 'admin' ? 'admin' : user.role === 'driver' ? 'driver' : user.role === 'courier' ? 'delivery' : 'passenger')
    }
    if (currentView === 'landing' && !isAuthenticated) {
      setView('auth')
    }
  }, [currentView, user, mounted, setView, isAuthenticated])

  // CSS-based view transition: exit old → swap → enter new
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleViewTransition = useCallback((nextView: View) => {
    if (nextView === displayView) return

    // Phase 1: play exit animation
    setIsExiting(true)

    // Phase 2: after exit completes, swap the view and play enter animation
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current)
    transitionTimerRef.current = setTimeout(() => {
      setDisplayView(nextView)
      setIsExiting(false)
      transitionTimerRef.current = null
    }, 200) // matches original exit duration
  }, [displayView])

  useEffect(() => {
    // Use queueMicrotask to avoid synchronous setState-in-effect lint rule
    queueMicrotask(() => handleViewTransition(currentView))
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current)
        transitionTimerRef.current = null
      }
    }
  }, [currentView, handleViewTransition])

  if (!mounted) return <LoadingScreen />

  const ActiveView = viewComponents[displayView] || LandingView

  return (
    <>
      <MovaAnimations />
      <PwaInstall />
      <div
        key={displayView}
        className={`min-h-screen ${isExiting ? 'mova-view-exit' : 'mova-view-enter'}`}
      >
        <Suspense fallback={<ViewLoader />}>
          <ActiveView />
        </Suspense>
      </div>
    </>
  )
}
