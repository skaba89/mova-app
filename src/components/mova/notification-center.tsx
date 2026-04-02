'use client'

/**
 * MOVA Notification Center
 * =========================
 * A full notification center that can be opened from the bell icon.
 * Shows notifications grouped by today/yesterday/earlier with full
 * read/unread management, push notification settings, and demo data.
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { usePushNotifications } from '@/hooks/use-push-notifications'
import { toast } from 'sonner'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Bell,
  Car,
  Truck,
  Wallet,
  Gift,
  Shield,
  Info,
  CheckCheck,
  Trash2,
  BellOff,
  BellRing,
  Settings,
  ChevronRight,
} from 'lucide-react'

// ─── Types ──────────────────────────────────────────────────────────────

interface NotificationItem {
  id: string
  userId: string
  title: string
  message: string
  type: string
  status: string
  data: string | null
  createdAt: string
}

interface NotificationCenterProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// ─── Demo Notifications ────────────────────────────────────────────────

const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'demo-1',
    userId: 'demo',
    title: 'Course acceptée !',
    message: 'Mamadou Diallo accepte votre course de Kipé vers Centre-ville. Arrivée estimée : 5 min.',
    type: 'ride',
    status: 'unread',
    data: null,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-2',
    userId: 'demo',
    title: 'Promotion spéciale',
    message: 'Profitez de -20% sur votre prochaine course avec le code BIENVENUE. Valable jusqu\'au 31 janvier.',
    type: 'promo',
    status: 'unread',
    data: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: 'demo-3',
    userId: 'demo',
    title: 'Paiement reçu',
    message: 'Votre paiement de 8 500 GNF via Orange Money a été confirmé avec succès.',
    type: 'wallet',
    status: 'unread',
    data: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    id: 'demo-4',
    userId: 'demo',
    title: 'Course terminée',
    message: 'Votre course de Aéroport Gbessia vers Madina est terminée. Notez votre chauffeur !',
    type: 'ride',
    status: 'read',
    data: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: 'demo-5',
    userId: 'demo',
    title: 'Livraison en cours',
    message: 'Votre colis est en route vers l\'adresse de livraison. Suivez-le en temps réel.',
    type: 'delivery',
    status: 'read',
    data: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: 'demo-6',
    userId: 'demo',
    title: 'Alerte de sécurité',
    message: 'Partagez votre trajet en direct avec vos proches pour voyager en toute sécurité.',
    type: 'safety',
    status: 'read',
    data: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: 'demo-7',
    userId: 'demo',
    title: 'Bienvenue sur MOVA !',
    message: 'Merci d\'avoir rejoint MOVA. Découvrez toutes nos fonctionnalités de déplacement à Conakry.',
    type: 'system',
    status: 'read',
    data: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
  },
]

// ─── Helpers ────────────────────────────────────────────────────────────

function getTypeIcon(type: string) {
  switch (type) {
    case 'ride':
      return <Car className="h-4 w-4 text-emerald-600" />
    case 'delivery':
      return <Truck className="h-4 w-4 text-amber-600" />
    case 'wallet':
      return <Wallet className="h-4 w-4 text-emerald-500" />
    case 'promo':
      return <Gift className="h-4 w-4 text-amber-500" />
    case 'safety':
      return <Shield className="h-4 w-4 text-red-500" />
    default:
      return <Info className="h-4 w-4 text-muted-foreground" />
  }
}

function getTypeBg(type: string) {
  switch (type) {
    case 'ride':
      return 'bg-emerald-100 dark:bg-emerald-900/30'
    case 'delivery':
      return 'bg-amber-100 dark:bg-amber-900/30'
    case 'wallet':
      return 'bg-emerald-50 dark:bg-emerald-950/40'
    case 'promo':
      return 'bg-amber-50 dark:bg-amber-950/40'
    case 'safety':
      return 'bg-red-100 dark:bg-red-900/30'
    default:
      return 'bg-muted'
  }
}

function getTypeBadge(type: string) {
  switch (type) {
    case 'ride':
      return <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-[10px] h-5 px-1.5">Course</Badge>
    case 'delivery':
      return <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[10px] h-5 px-1.5">Livraison</Badge>
    case 'wallet':
      return <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-[10px] h-5 px-1.5">Paiement</Badge>
    case 'promo':
      return <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[10px] h-5 px-1.5">Promo</Badge>
    case 'safety':
      return <Badge variant="secondary" className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-[10px] h-5 px-1.5">Sécurité</Badge>
    default:
      return <Badge variant="secondary" className="text-[10px] h-5 px-1.5">Système</Badge>
  }
}

function timeAgo(dateStr: string): string {
  const now = Date.now()
  const date = new Date(dateStr).getTime()
  const diffMs = now - date
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHr = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHr / 24)

  if (diffSec < 60) return 'À l\'instant'
  if (diffMin < 60) return `il y a ${diffMin} min`
  if (diffHr < 24) return `il y a ${diffHr}h`
  if (diffDay < 7) return `il y a ${diffDay}j`
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  })
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Classify a notification into a time group */
type TimeGroup = 'today' | 'yesterday' | 'earlier'

function getTimeGroup(dateStr: string): TimeGroup {
  const now = new Date()
  const date = new Date(dateStr)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)

  if (date >= today) return 'today'
  if (date >= yesterday) return 'yesterday'
  return 'earlier'
}

function groupNotifications(notifications: NotificationItem[]): { group: TimeGroup; label: string; items: NotificationItem[] }[] {
  const groups: Record<TimeGroup, NotificationItem[]> = {
    today: [],
    yesterday: [],
    earlier: [],
  }

  for (const n of notifications) {
    groups[getTimeGroup(n.createdAt)].push(n)
  }

  const result: { group: TimeGroup; label: string; items: NotificationItem[] }[] = []

  if (groups.today.length > 0) {
    result.push({ group: 'today', label: "Aujourd'hui", items: groups.today })
  }
  if (groups.yesterday.length > 0) {
    result.push({ group: 'yesterday', label: 'Hier', items: groups.yesterday })
  }
  if (groups.earlier.length > 0) {
    result.push({ group: 'earlier', label: 'Plus ancien', items: groups.earlier })
  }

  return result
}

// ─── Notification Row ──────────────────────────────────────────────────

function NotificationRow({
  notification,
  onRead,
  onDelete,
}: {
  notification: NotificationItem
  onRead: (id: string) => void
  onDelete: (id: string) => void
}) {
  const isUnread = notification.status === 'unread'

  return (
    <div
      className={`group flex items-start gap-3 px-4 py-3.5 cursor-pointer transition-colors duration-150 hover:bg-accent/50 ${
        isUnread ? 'bg-emerald-50/50 dark:bg-emerald-950/10' : ''
      }`}
      onClick={() => {
        if (isUnread) onRead(notification.id)
      }}
    >
      {/* Icon */}
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${getTypeBg(notification.type)}`}
      >
        {getTypeIcon(notification.type)}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <p
              className={`text-sm leading-tight truncate ${
                isUnread
                  ? 'font-semibold text-foreground'
                  : 'font-medium text-foreground/80'
              }`}
            >
              {notification.title}
            </p>
            {isUnread && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0 mt-1.5" />
            )}
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {getTypeBadge(notification.type)}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
          {notification.message}
        </p>
        <p className="text-[11px] text-muted-foreground/60 mt-1.5">
          {timeAgo(notification.createdAt)} · {formatTime(notification.createdAt)}
        </p>
      </div>

      {/* Delete button (visible on hover) */}
      <button
        className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 p-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 flex-shrink-0 mt-0.5"
        onClick={(e) => {
          e.stopPropagation()
          onDelete(notification.id)
        }}
        aria-label="Supprimer"
      >
        <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-red-500 transition-colors" />
      </button>
    </div>
  )
}

// ─── Push Notification Settings ────────────────────────────────────────

function PushSettings() {
  const {
    isSupported,
    permissionStatus,
    isSubscribed,
    isLoading,
    requestPermission,
    unsubscribe,
  } = usePushNotifications()

  const permissionLabel: Record<string, string> = {
    default: 'Non demandé',
    granted: 'Autorisé',
    denied: 'Refusé',
    unavailable: 'Non supporté',
  }

  const permissionColor: Record<string, string> = {
    default: 'text-amber-600 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30',
    granted: 'text-emerald-600 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/30',
    denied: 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/30',
    unavailable: 'text-muted-foreground bg-muted',
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isSubscribed ? (
            <BellRing className="h-4 w-4 text-emerald-600" />
          ) : (
            <BellOff className="h-4 w-4 text-muted-foreground" />
          )}
          <span className="text-sm font-medium">Notifications push</span>
        </div>
        <Badge
          variant="secondary"
          className={`text-[10px] h-5 px-1.5 font-medium ${permissionColor[permissionStatus]}`}
        >
          {permissionLabel[permissionStatus]}
        </Badge>
      </div>

      {!isSupported ? (
        <p className="text-xs text-muted-foreground">
          Les notifications push ne sont pas supportées par votre navigateur.
        </p>
      ) : isSubscribed ? (
        <Button
          variant="outline"
          size="sm"
          className="w-full text-xs h-8 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900/50 dark:hover:bg-red-950/30"
          onClick={unsubscribe}
          disabled={isLoading}
        >
          <BellOff className="h-3.5 w-3.5 mr-1.5" />
          {isLoading ? 'Chargement...' : 'Désactiver les notifications push'}
        </Button>
      ) : (
        <Button
          size="sm"
          className="w-full text-xs h-8 mova-gradient text-white hover:opacity-90"
          onClick={() => {
            requestPermission().then((granted) => {
              if (granted) {
                toast.success('Notifications push activées !')
              } else {
                toast.error('Autorisation refusée. Activez les notifications dans les paramètres de votre navigateur.')
              }
            })
          }}
          disabled={isLoading}
        >
          <BellRing className="h-3.5 w-3.5 mr-1.5" />
          {isLoading ? 'Chargement...' : 'Activer les notifications push'}
        </Button>
      )}

      <p className="text-[11px] text-muted-foreground/70 leading-relaxed">
        Recevez des alertes en temps réel : courses, promos, paiements et alertes de sécurité.
      </p>
    </div>
  )
}

// ─── Empty State ───────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-4">
        <Bell className="h-9 w-9 text-muted-foreground/50" />
      </div>
      <p className="text-sm font-semibold text-muted-foreground">
        Aucune notification
      </p>
      <p className="text-xs text-muted-foreground/70 mt-1.5 max-w-[220px] leading-relaxed">
        Vos alertes de courses, promotions et mises à jour apparaîtront ici.
      </p>
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────

export default function NotificationCenter({ open, onOpenChange }: NotificationCenterProps) {
  const { user, token } = useAppStore()
  const userId = user?.id

  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [markingAll, setMarkingAll] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Fetch notifications from backend ──
  const fetchNotifications = useCallback(async () => {
    if (!userId) return
    try {
      const headers: Record<string, string> = {}
      if (token) headers['Authorization'] = `Bearer ${token}`
      const res = await fetch(
        `/api/mova/notifications?userId=${userId}&limit=50&offset=0`,
        { headers }
      )
      if (res.ok) {
        const json = await res.json()
        const fetched: NotificationItem[] = json.data || []
        // If no real notifications, use demo data
        setNotifications(fetched.length > 0 ? fetched : DEMO_NOTIFICATIONS)
        setUnreadCount(json.meta?.unreadCount ?? DEMO_NOTIFICATIONS.filter(n => n.status === 'unread').length)
      } else {
        // Use demo data on error
        setNotifications(DEMO_NOTIFICATIONS)
        setUnreadCount(DEMO_NOTIFICATIONS.filter(n => n.status === 'unread').length)
      }
    } catch {
      // Use demo data on network error
      setNotifications(DEMO_NOTIFICATIONS)
      setUnreadCount(DEMO_NOTIFICATIONS.filter(n => n.status === 'unread').length)
    }
  }, [userId])

  // ── Initial fetch + polling ──
  useEffect(() => {
    fetchNotifications()
    pollRef.current = setInterval(fetchNotifications, 30000)
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [fetchNotifications])

  // Reset settings view when opening
  useEffect(() => {
    if (open) {
      setShowSettings(false)
    }
  }, [open])

  // ── Mark single as read ──
  const markAsRead = useCallback(async (id: string) => {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`
      await fetch('/api/mova/notifications/' + id, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: 'read' }),
      })
    } catch {
      // Non-critical
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: 'read' } : n))
    )
    setUnreadCount((c) => Math.max(0, c - 1))
  }, [])

  // ── Mark all as read ──
  const markAllAsRead = useCallback(async () => {
    setMarkingAll(true)
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`
      const res = await fetch('/api/mova/notifications/read-all', {
        method: 'POST',
        headers,
      })
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, status: 'read' })))
        setUnreadCount(0)
        toast.success('Toutes les notifications ont été marquées comme lues')
      }
    } catch {
      // Still update locally
      setNotifications((prev) => prev.map((n) => ({ ...n, status: 'read' })))
      setUnreadCount(0)
      toast.success('Toutes les notifications ont été marquées comme lues')
    } finally {
      setMarkingAll(false)
    }
  }, [])

  // ── Delete notification ──
  const deleteNotification = useCallback(
    (id: string) => {
      setNotifications((prev) => {
        const n = prev.find((item) => item.id === id)
        if (n?.status === 'unread') {
          setUnreadCount((c) => Math.max(0, c - 1))
        }
        return prev.filter((item) => item.id !== id)
      })
      // Also delete on backend (fire-and-forget)
      fetch('/api/mova/notifications/' + id, { method: 'DELETE' }).catch(() => {})
    },
    []
  )

  const grouped = groupNotifications(notifications)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[420px] p-0 flex flex-col"
      >
        {/* ── Header ── */}
        <SheetHeader className="px-4 pt-4 pb-3 border-b border-border">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2.5 text-lg">
              <div className="w-8 h-8 rounded-lg mova-gradient flex items-center justify-center">
                <Bell className="h-4 w-4 text-white" />
              </div>
              Notifications
              {unreadCount > 0 && (
                <Badge className="bg-red-500 text-white text-[10px] font-bold px-1.5 h-5 min-w-[20px] justify-center">
                  {unreadCount}
                </Badge>
              )}
            </SheetTitle>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg"
              onClick={() => setShowSettings(!showSettings)}
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between mt-3">
            {unreadCount > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                onClick={markAllAsRead}
                disabled={markingAll}
              >
                <CheckCheck className="h-3.5 w-3.5 mr-1" />
                {markingAll ? 'Chargement...' : 'Tout marquer comme lu'}
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">Tout est à jour</span>
            )}
            <span className="text-[11px] text-muted-foreground">
              {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
            </span>
          </div>
        </SheetHeader>

        {/* ── Push Settings (collapsible) ── */}
        {showSettings && (
          <div className="border-b border-border px-4 py-4 transition-all duration-200">
            <PushSettings />
          </div>
        )}

        {/* ── Notification List ── */}
        <ScrollArea className="flex-1 h-0">
          {notifications.length === 0 ? (
            <EmptyState />
          ) : (
            <div>
              {grouped.map(({ group, label, items }) => (
                <div key={group}>
                  {/* Group header */}
                  <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm border-b border-border/50 px-4 py-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {label}
                    </p>
                  </div>

                  {/* Notification items */}
                  <div className="divide-y divide-border/30">
                    {items.map((notification) => (
                      <NotificationRow
                        key={notification.id}
                        notification={notification}
                        onRead={markAsRead}
                        onDelete={deleteNotification}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        {/* ── Footer ── */}
        {notifications.length > 0 && (
          <>
            <Separator />
            <div className="px-4 py-3">
              <button
                className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                onClick={() => {
                  toast.info('Historique complet — à venir')
                }}
              >
                Voir l'historique complet
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
