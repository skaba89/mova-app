'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
  X,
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

// ─── Component ──────────────────────────────────────────────────────────

export default function NotificationBell() {
  const { user } = useAppStore()
  const userId = user?.id

  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [markingAll, setMarkingAll] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Fetch notifications ──
  const fetchNotifications = useCallback(async () => {
    if (!userId) return
    try {
      const res = await fetch(
        `/api/mova/notifications?userId=${userId}&limit=30&offset=0`
      )
      if (res.ok) {
        const json = await res.json()
        setNotifications(json.data || [])
        setUnreadCount(json.meta?.unreadCount || 0)
      }
    } catch {
      // Silently fail — notifications are non-critical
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

  // ── Close on click outside ──
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as HTMLElement
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [open])

  // ── Mark single as read ──
  const markAsRead = useCallback(
    async (id: string) => {
      try {
        await fetch('/api/mova/notifications/' + id, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'read' }),
        })
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, status: 'read' } : n))
        )
        setUnreadCount((c) => Math.max(0, c - 1))
      } catch {
        // Silently fail
      }
    },
    []
  )

  // ── Mark all as read ──
  const markAllAsRead = useCallback(async () => {
    if (!userId || markingAll) return
    setMarkingAll(true)
    try {
      const res = await fetch('/api/mova/notifications/read-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      })
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, status: 'read' })))
        setUnreadCount(0)
        toast.success('Toutes les notifications ont été marquées comme lues')
      }
    } catch {
      toast.error('Erreur lors du marquage')
    } finally {
      setMarkingAll(false)
    }
  }, [userId, markingAll])

  // ── Delete notification ──
  const deleteNotification = useCallback(
    async (id: string) => {
      try {
        await fetch('/api/mova/notifications/' + id, { method: 'DELETE' })
        setNotifications((prev) => {
          const n = prev.find((item) => item.id === id)
          if (n?.status === 'unread') {
            setUnreadCount((c) => Math.max(0, c - 1))
          }
          return prev.filter((item) => item.id !== id)
        })
      } catch {
        toast.error('Erreur lors de la suppression')
      }
    },
    []
  )

  // ── Handle notification click ──
  const handleNotificationClick = useCallback(
    (notification: NotificationItem) => {
      if (notification.status === 'unread') {
        markAsRead(notification.id)
      }
    },
    [markAsRead]
  )

  // Don't render if no user
  if (!userId) return null

  return (
    <div className="relative">
      {/* ── Bell button ── */}
      <Button
        ref={buttonRef}
        variant="ghost"
        size="icon"
        className="relative rounded-full"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center px-1 text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-background animate-[notificationPulse_2s_ease-in-out_infinite]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Button>

      {/* ── Dropdown panel ── */}
      <div
        ref={panelRef}
        className={`absolute right-0 top-full mt-2 w-[360px] max-w-[calc(100vw-2rem)] sm:w-[400px] z-[100] rounded-2xl border border-border bg-card shadow-2xl shadow-black/10 overflow-hidden transition-all duration-200 origin-top-right ${
          open
            ? 'opacity-100 scale-100 pointer-events-auto'
            : 'opacity-0 scale-95 pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-sm">Notifications</h3>
            {unreadCount > 0 && (
              <Badge
                variant="secondary"
                className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-[10px] font-bold px-2 py-0 h-5"
              >
                {unreadCount} nouvelle{unreadCount > 1 ? 's' : ''}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                onClick={markAllAsRead}
                disabled={markingAll}
              >
                <CheckCheck className="h-3.5 w-3.5 mr-1" />
                {markingAll ? '...' : 'Tout lire'}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-full"
              onClick={() => setOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Notification list */}
        <ScrollArea className="h-[320px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-3">
                <Bell className="h-7 w-7 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-muted-foreground">
                Aucune notification
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                Vos alertes apparaîtront ici
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`group flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors duration-150 hover:bg-accent/50 ${
                    notification.status === 'unread'
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/10'
                      : ''
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  {/* Icon */}
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${getTypeBg(notification.type)}`}
                  >
                    {getTypeIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-sm leading-tight ${
                          notification.status === 'unread'
                            ? 'font-semibold text-foreground'
                            : 'font-medium text-foreground/80'
                        }`}
                      >
                        {notification.title}
                      </p>
                      {notification.status === 'unread' && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0 mt-1.5" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                      {notification.message}
                    </p>
                    <p className="text-[11px] text-muted-foreground/60 mt-1">
                      {timeAgo(notification.createdAt)}
                    </p>
                  </div>

                  {/* Delete button (visible on hover) */}
                  <button
                    className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 p-1 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 flex-shrink-0 mt-0.5"
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteNotification(notification.id)
                    }}
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-red-500" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        {notifications.length > 0 && (
          <>
            <Separator />
            <div className="px-4 py-2.5">
              <button
                className="w-full text-center text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors py-1"
                onClick={() => {
                  setOpen(false)
                  toast.info('Page de notifications — à venir')
                }}
              >
                Voir toutes les notifications
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
