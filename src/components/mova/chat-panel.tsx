"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import {
  Send,
  X,
  MessageCircle,
  Check,
  CheckCheck,
  Smile,
  Paperclip,
} from "lucide-react"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"

// ─── Types ─────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string
  text: string
  timestamp: Date
  sent: boolean
  read: boolean
}

interface ChatPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contactName: string
  contactPhone: string
  vehiclePlate?: string
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
}

// ─── Mock Data ─────────────────────────────────────────────────────────────────

const CHAT_STORAGE_KEY = "mova_chat_history"

function createInitialMessages(): ChatMessage[] {
  const now = Date.now()
  const min = 60 * 1000
  return [
    {
      id: "msg-1",
      text: "Bonjour ! Je suis votre chauffeur MOVA pour cette course.",
      timestamp: new Date(now - 18 * min),
      sent: false,
      read: true,
    },
    {
      id: "msg-2",
      text: "J'accepte votre course. Je suis en route vers votre position.",
      timestamp: new Date(now - 17 * min),
      sent: false,
      read: true,
    },
    {
      id: "msg-3",
      text: "Bonjour ! Je vous attends devant le marche Madina, cote parking.",
      timestamp: new Date(now - 16.5 * min),
      sent: true,
      read: true,
    },
    {
      id: "msg-4",
      text: "Tres bien. J'arrive dans environ 10 minutes selon le trafic.",
      timestamp: new Date(now - 15 * min),
      sent: false,
      read: true,
    },
    {
      id: "msg-5",
      text: "Parfait, je serai pret. Merci.",
      timestamp: new Date(now - 14 * min),
      sent: true,
      read: true,
    },
    {
      id: "msg-6",
      text: "Je suis a 5 minutes de vous maintenant. Le trafic est fluide.",
      timestamp: new Date(now - 10 * min),
      sent: false,
      read: true,
    },
    {
      id: "msg-7",
      text: "J'arrive",
      timestamp: new Date(now - 9 * min),
      sent: true,
      read: true,
    },
    {
      id: "msg-8",
      text: "Je suis la ! Devant le marche, cote entree principale.",
      timestamp: new Date(now - 7 * min),
      sent: false,
      read: true,
    },
    {
      id: "msg-9",
      text: "Je suis la",
      timestamp: new Date(now - 6 * min),
      sent: true,
      read: true,
    },
    {
      id: "msg-10",
      text: "Je vous vois ! Je suis stationne, Toyota Corolla noir, plaque CG-123-AB.",
      timestamp: new Date(now - 5 * min),
      sent: false,
      read: true,
    },
    {
      id: "msg-11",
      text: "Je vous vois, j'arrive tout de suite.",
      timestamp: new Date(now - 4 * min),
      sent: true,
      read: true,
    },
    {
      id: "msg-12",
      text: "Merci",
      timestamp: new Date(now - 2 * min),
      sent: true,
      read: true,
    },
  ]
}

const autoReplies = [
  "Bien recu ! J'arrive bientot.",
  "D'accord, pas de souci.",
  "Parfait, je suis en route.",
  "5 minutes",
  "Je suis presque arrive.",
  "Merci pour votre patience.",
  "Oui, je vois votre position.",
  "Je me gare maintenant.",
]

const quickReplies = ["J'arrive", "5 minutes", "Je suis la", "Merci"]

// ─── Component ─────────────────────────────────────────────────────────────────

export default function ChatPanel({
  open,
  onOpenChange,
  contactName,
  contactPhone,
  vehiclePlate,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window === 'undefined') return createInitialMessages()
    try {
      const stored = localStorage.getItem(CHAT_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        return parsed.map((m: Record<string, unknown>) => ({
          ...m,
          timestamp: new Date(m.timestamp as string),
        })) as ChatMessage[]
      }
    } catch { /* ignore corrupt data */ }
    return createInitialMessages()
  })
  const [inputValue, setInputValue] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const autoReplyTimers = useRef<ReturnType<typeof setTimeout>[]>([])

  // Persist messages to localStorage on every change
  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages))
    } catch { /* storage full – ignore */ }
  }, [messages])

  // Auto-scroll to bottom on new messages or typing indicator
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isTyping])

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      autoReplyTimers.current.forEach(clearTimeout)
    }
  }, [])

  // TODO: Connect to real messaging API (WebSocket or REST)
  const sendMessage = useCallback((text: string) => {
    if (!text.trim()) return

    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      text: text.trim(),
      timestamp: new Date(),
      sent: true,
      read: false,
    }

    setMessages((prev) => [...prev, newMessage])
    setInputValue("")

    // Mark the sent message as "read" after a short delay (simulate delivery + read)
    const readTimer = setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === newMessage.id ? { ...m, read: true } : m))
      )
    }, 1200)
    autoReplyTimers.current.push(readTimer)

    // Simulate auto-reply: contact starts typing after 2-3 seconds
    const replyDelay = 2000 + Math.random() * 1000
    const replyTimer = setTimeout(() => {
      setIsTyping(true)

      // Show typing for ~1.5s, then deliver the reply
      const typingTimer = setTimeout(() => {
        setIsTyping(false)
        const reply: ChatMessage = {
          id: `msg-${Date.now()}-reply`,
          text: autoReplies[Math.floor(Math.random() * autoReplies.length)],
          timestamp: new Date(),
          sent: false,
          read: true,
        }
        setMessages((prev) => [...prev, reply])
      }, 1500)

      autoReplyTimers.current.push(typingTimer)
    }, replyDelay)
    autoReplyTimers.current.push(replyTimer)
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage(inputValue)
    }
  }

  // ── Shared Chat Body (rendered inside both Sheet and Desktop panel) ──

  const chatBody = (
    <div className="flex flex-col h-full">
      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50 mova-glass shrink-0">
        <div className="relative shrink-0">
          <Avatar className="h-11 w-11">
            <AvatarFallback className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 font-bold text-sm">
              {getInitials(contactName)}
            </AvatarFallback>
          </Avatar>
          {/* Online status dot */}
          <span className="absolute bottom-0 right-0 size-3 rounded-full bg-emerald-500 border-2 border-background" />
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold truncate">{contactName}</h3>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
            <MessageCircle className="size-3 shrink-0 text-emerald-500" />
            <span className="truncate">
              {vehiclePlate || contactPhone}
            </span>
            <span className="shrink-0 text-border mx-0.5" />
            <span className="shrink-0">En ligne</span>
          </div>
        </div>

        {/* Close button */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full shrink-0"
          onClick={() => onOpenChange(false)}
        >
          <X className="size-4" />
        </Button>
      </div>

      {/* ── Messages Area ── */}
      <ScrollArea className="flex-1">
        <div className="px-4 py-4 space-y-3 mova-scrollbar">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sent ? "justify-end" : "justify-start"}`}
            >
              <div className="max-w-[80%] min-w-0">
                {/* Message bubble */}
                <div
                  className={`px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    message.sent
                      ? "bg-emerald-600 text-white rounded-2xl rounded-br-md"
                      : "bg-muted text-foreground rounded-2xl rounded-bl-md"
                  }`}
                >
                  {message.text}
                </div>

                {/* Timestamp + Read receipt */}
                <div
                  className={`flex items-center gap-1 mt-1 px-1 ${
                    message.sent ? "justify-end" : "justify-start"
                  }`}
                >
                  <span className="text-[10px] text-muted-foreground">
                    {formatTime(message.timestamp)}
                  </span>
                  {message.sent &&
                    (message.read ? (
                      <CheckCheck className="size-3.5 text-emerald-500" />
                    ) : (
                      <Check className="size-3.5 text-muted-foreground" />
                    ))}
                </div>
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:0ms]" />
                  <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:150ms]" />
                  <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            </div>
          )}

          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* ── Quick Replies ── */}
      <div className="px-4 py-2 flex gap-2 overflow-x-auto shrink-0 mova-scrollbar border-t border-border/30">
        {quickReplies.map((reply) => (
          <Button
            key={reply}
            variant="outline"
            size="sm"
            className="rounded-full text-xs whitespace-nowrap shrink-0 h-8 border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
            onClick={() => sendMessage(reply)}
          >
            {reply}
          </Button>
        ))}
      </div>

      {/* ── Input Area ── */}
      <div className="flex items-center gap-2 px-4 py-3 border-t border-border/50 mova-glass shrink-0">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-full shrink-0 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Emoji"
              disabled
            >
              <Smile className="size-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4}>
            Bientôt disponible
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-full shrink-0 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Joindre un fichier"
              disabled
            >
              <Paperclip className="size-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4}>
            Bientôt disponible
          </TooltipContent>
        </Tooltip>
        <Input
          placeholder="Votre message..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 rounded-full border-border/50 bg-muted/50 h-9 text-sm focus-visible:ring-emerald-500/30"
        />
        <Button
          size="icon"
          className="h-9 w-9 rounded-full shrink-0 mova-gradient text-white shadow-md disabled:opacity-40 transition-opacity"
          onClick={() => sendMessage(inputValue)}
          disabled={!inputValue.trim()}
          aria-label="Envoyer"
        >
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  )

  return (
    <>
      {/* ── Mobile: Bottom Sheet (slide-up) ── */}
      <div className="sm:hidden">
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent
            side="bottom"
            className="h-[85vh] rounded-t-2xl p-0 gap-0 [&>button:last-child]:hidden"
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
            </div>

            {/* Accessibility: visually hidden title and description */}
            <SheetTitle className="sr-only">
              Discussion avec {contactName}
            </SheetTitle>
            <SheetDescription className="sr-only">
              Conversation pendant la course
            </SheetDescription>

            {chatBody}
          </SheetContent>
        </Sheet>
      </div>

      {/* ── Desktop: Fixed Right Panel ── */}
      {open && (
        <div className="hidden sm:flex fixed right-0 top-0 h-full w-[380px] z-50 border-l border-border/50 bg-background shadow-2xl flex-col animate-in slide-in-from-right duration-300">
          {chatBody}
        </div>
      )}
    </>
  )
}
