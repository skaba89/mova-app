'use client'

/**
 * MOVA Notification Bell
 * ========================
 * Compact bell button with unread badge that opens the full NotificationCenter Sheet.
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Bell } from 'lucide-react'
import NotificationCenter from '@/components/mova/notification-center'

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

// ─── Component ──────────────────────────────────────────────────────────

export default function NotificationBell() {
  const { user, token } = useAppStore()
  const userId = user?.id

  const [open, setOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Fetch unread count ──
  const fetchUnreadCount = useCallback(async () => {
    if (!userId) return
    try {
      const headers: Record<string, string> = {}
      if (token) headers['Authorization'] = `Bearer ${token}`
      const res = await fetch(
        `/api/mova/notifications?userId=${userId}&limit=1&offset=0`,
        { headers }
      )
      if (res.ok) {
        const json = await res.json()
        const count = json.meta?.unreadCount
        if (count !== undefined) {
          setUnreadCount(count)
        }
      }
    } catch {
      // Silently fail — use demo count
      setUnreadCount(3)
    }
  }, [userId, token])

  // ── Initial fetch + polling ──
  useEffect(() => {
    // Fire-and-forget the initial fetch via microtask to avoid sync setState in effect
    queueMicrotask(() => fetchUnreadCount())
    pollRef.current = setInterval(fetchUnreadCount, 30000)
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [fetchUnreadCount])

  // Don't render if no user
  if (!userId) return null

  return (
    <>
      {/* ── Bell button ── */}
      <Button
        variant="ghost"
        size="icon"
        className="relative rounded-full"
        onClick={() => setOpen(true)}
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center px-1 text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-background animate-[notificationPulse_2s_ease-in-out_infinite]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Button>

      {/* ── Notification Center Sheet ── */}
      <NotificationCenter open={open} onOpenChange={setOpen} />
    </>
  )
}
