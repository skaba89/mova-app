'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  MessageCircle,
  X,
  Send,
  RotateCcw,
  Sparkles,
  Car,
  MapPin,
  UserPlus,
  Headphones,
  Loader2,
} from 'lucide-react'
import { useConversation, type ChatMessage } from '@/lib/mova/api-hooks'

// ── Quick Action Buttons ──────────────────────────────────────────────

const QUICK_ACTIONS = [
  {
    id: 'booking',
    label: 'Comment réserver une course ?',
    icon: Car,
    message: 'Comment réserver une course avec MOVA ?',
  },
  {
    id: 'pricing',
    label: 'Tarifs et zones disponibles',
    icon: MapPin,
    message: 'Quels sont les tarifs et zones disponibles à Conakry ?',
  },
  {
    id: 'driver',
    label: 'Devenir chauffeur',
    icon: UserPlus,
    message: 'Comment devenir chauffeur MOVA ?',
  },
  {
    id: 'support',
    label: 'Contacter le support',
    icon: Headphones,
    message: 'Comment contacter le support MOVA ?',
  },
]

// ── Typing Indicator (standalone component) ──────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-start gap-2 px-4 py-2">
      <div className="w-7 h-7 rounded-full mova-gradient flex items-center justify-center flex-shrink-0 mt-0.5">
        <Sparkles className="h-3.5 w-3.5 text-white" />
      </div>
      <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-2 h-2 rounded-full bg-emerald-500"
              animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                delay: i * 0.15,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Chat Message Bubble ──────────────────────────────────────────────

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'

  // Simple markdown-like rendering: convert \n to <br>
  const content = message.content.replace(/\n/g, '<br/>')

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex items-start gap-2 px-4 py-1.5 ${
        isUser ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Avatar */}
      {!isUser && (
        <div className="w-7 h-7 rounded-full mova-gradient flex items-center justify-center flex-shrink-0 mt-0.5">
          <Sparkles className="h-3.5 w-3.5 text-white" />
        </div>
      )}

      {/* Bubble */}
      <div
        className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
          isUser
            ? 'bg-emerald-600 text-white rounded-tr-sm'
            : 'bg-muted text-foreground rounded-tl-sm'
        }`}
        dangerouslySetInnerHTML={{ __html: content }}
      />

      {/* User avatar */}
      {isUser && (
        <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0 mt-0.5">
          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">U</span>
        </div>
      )}
    </motion.div>
  )
}

// ── Main Assistant Panel ─────────────────────────────────────────────

export default function AssistantPanel() {
  const { messages, isLoading, sendMessage, clearConversation } =
    useConversation()
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector(
        '[data-radix-scroll-area-viewport]'
      )
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [messages, isLoading])

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      queueMicrotask(() => inputRef.current?.focus())
    }
  }, [isOpen])

  const handleSend = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed || isLoading) return
    sendMessage(trimmed)
    setInput('')
  }, [input, isLoading, sendMessage])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend]
  )

  const handleQuickAction = useCallback(
    (message: string) => {
      sendMessage(message)
    },
    [sendMessage]
  )

  const showQuickActions = messages.length <= 1 && !isLoading

  return (
    <>
      {/* Floating Toggle Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-[60] w-14 h-14 rounded-full mova-gradient text-white shadow-xl shadow-emerald-500/30 flex items-center justify-center hover:shadow-2xl hover:shadow-emerald-500/40 transition-shadow"
          >
            <MessageCircle className="h-6 w-6" />
            {/* Notification dot */}
            <span className="absolute top-0 right-0 w-4 h-4 bg-amber-400 rounded-full border-2 border-background flex items-center justify-center">
              <span className="text-[8px] font-bold text-amber-900">1</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed bottom-6 right-6 z-[60] w-[calc(100vw-2rem)] sm:w-[400px] max-h-[70vh] flex flex-col rounded-2xl overflow-hidden border border-border shadow-2xl shadow-emerald-900/10 bg-card"
          >
            {/* Header */}
            <div className="mova-gradient text-white px-4 py-3 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
                  <Sparkles className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">Assistant MOVA</h3>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                    <span className="text-[11px] text-white/80">
                      {isLoading ? 'En train d\'écrire...' : 'En ligne'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white/80 hover:text-white hover:bg-white/20 rounded-lg"
                  onClick={clearConversation}
                  title="Nouvelle conversation"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white/80 hover:text-white hover:bg-white/20 rounded-lg"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea ref={scrollRef} className="flex-1 min-h-0 mova-scrollbar">
              <div className="py-3 space-y-1">
                {messages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} />
                ))}
                {isLoading && <TypingIndicator />}
              </div>
            </ScrollArea>

            {/* Quick Actions */}
            {showQuickActions && (
              <div className="px-4 py-2 flex-shrink-0">
                <div className="grid grid-cols-2 gap-2">
                  {QUICK_ACTIONS.map((action) => (
                    <button
                      key={action.id}
                      onClick={() => handleQuickAction(action.message)}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-muted/70 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-border/50 hover:border-emerald-200 dark:hover:border-emerald-800 transition-colors text-left group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-200 dark:group-hover:bg-emerald-800/40 transition-colors">
                        <action.icon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <span className="text-xs font-medium text-foreground leading-tight">
                        {action.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <Separator className="flex-shrink-0" />

            {/* Input Area */}
            <div className="px-3 py-3 flex items-center gap-2 flex-shrink-0">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Écrivez votre message..."
                disabled={isLoading}
                className="flex-1 h-10 px-3.5 rounded-xl bg-muted/70 border border-border/50 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300 disabled:opacity-50 transition-colors"
              />
              <Button
                size="icon"
                className="h-10 w-10 rounded-xl mova-gradient text-white shadow-md shadow-emerald-500/20 hover:shadow-lg hover:shadow-emerald-500/30 disabled:opacity-50 disabled:shadow-none flex-shrink-0"
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
