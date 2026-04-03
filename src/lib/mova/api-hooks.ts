'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

// ─── Types ───────────────────────────────────────────────────────────

export interface LoyaltyTier {
  name: string;
  label: string;
  min: number;
  color: string;
  benefits: string[];
}

export interface LoyaltyProgress {
  current: number;
  required: number;
  percentage: number;
}

export interface LoyaltyTransaction {
  id: string;
  type: string;
  points: number;
  description: string;
  referenceType: string | null;
  referenceId: string | null;
  createdAt: string;
}

export interface LoyaltyData {
  id: string;
  points: number;
  tier: string;
  tierLabel: string;
  tierColor: string;
  tierBenefits: string[];
  totalEarned: number;
  totalSpent: number;
  ridesCount: number;
  memberSince: string;
  progressToNext: LoyaltyProgress | null;
  nextTier: string | null;
  allTiers: LoyaltyTier[];
  recentTransactions: LoyaltyTransaction[];
}

interface LoyaltyEarnResult {
  transactionId: string;
  pointsEarned: number;
  pointsSpent: number;
  newBalance: number;
  newTier: string;
  newTierLabel: string;
  tierUpgraded: boolean;
  previousTier: string;
  multiplier: number;
  message: string;
}

// ─── Fallback mock data ─────────────────────────────────────────────

const MOCK_LOYALTY: LoyaltyData = {
  id: 'mock-loyalty',
  points: 1250,
  tier: 'argent',
  tierLabel: 'Argent',
  tierColor: '#C0C0C0',
  tierBenefits: [
    '1.5x points par course complétée',
    'Réduction 5% sur les courses premium',
    'Support prioritaire par chat',
    'Accès aux ventes privées',
  ],
  totalEarned: 1250,
  totalSpent: 0,
  ridesCount: 42,
  memberSince: new Date('2024-06-15').toISOString(),
  progressToNext: {
    current: 750,
    required: 1500,
    percentage: 50,
  },
  nextTier: 'Or',
  allTiers: [
    { name: 'bronze', label: 'Bronze', min: 0, color: '#CD7F32', benefits: ['1 point par course complétée', 'Accès aux promotions standard', 'Support par email'] },
    { name: 'argent', label: 'Argent', min: 500, color: '#C0C0C0', benefits: ['1.5x points par course complétée', 'Réduction 5% sur les courses premium', 'Support prioritaire par chat', 'Accès aux ventes privées'] },
    { name: 'or', label: 'Or', min: 2000, color: '#FFD700', benefits: ['2x points par course complétée', 'Réduction 10% sur toutes les courses', 'Support dédié 24/7', 'Livraison gratuite 1x/mois', 'Accès anticipé aux nouvelles fonctionnalités'] },
    { name: 'platine', label: 'Platine', min: 5000, color: '#E5E4E2', benefits: ['3x points par course complétée', 'Réduction 15% sur toutes les courses', 'Conciergerie MOVA dédiée', 'Livraison gratuite illimitée', 'Priorité d\'attribution des chauffeurs', 'Invitations aux événements exclusifs'] },
  ],
  recentTransactions: [
    { id: 't1', type: 'earn', points: 15, description: 'Course Kipé → Centre-ville', referenceType: 'ride', referenceId: 'r1', createdAt: new Date().toISOString() },
    { id: 't2', type: 'earn', points: 12, description: 'Course Aéroport → Hôtel Riviera', referenceType: 'ride', referenceId: 'r2', createdAt: new Date(Date.now() - 86400000).toISOString() },
    { id: 't3', type: 'bonus', points: 50, description: 'Bonus bienvenue', referenceType: null, referenceId: null, createdAt: new Date(Date.now() - 172800000).toISOString() },
  ],
};

// ─── useLoyalty hook ─────────────────────────────────────────────────

export function useLoyalty(userId: string | null) {
  const [data, setData] = useState<LoyaltyData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLoyalty = useCallback(async () => {
    if (!userId) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/mova/loyalty?userId=${encodeURIComponent(userId)}`);

      if (!res.ok) {
        throw new Error(`Erreur ${res.status}`);
      }

      const json = await res.json();

      if (json.success && json.data) {
        setData(json.data);
      } else {
        // Fallback to mock data
        setData(MOCK_LOYALTY);
      }
    } catch {
      // Fallback to mock data on network error
      setData(MOCK_LOYALTY);
      setError('Données de démonstration chargées');
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchLoyalty();
  }, [fetchLoyalty]);

  const earnPoints = useCallback(
    async (points: number, description: string, referenceType?: string, referenceId?: string): Promise<LoyaltyEarnResult | null> => {
      if (!userId) return null;

      try {
        const res = await fetch('/api/mova/loyalty', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            action: 'earn',
            points,
            description,
            referenceType,
            referenceId,
          }),
        });

        if (!res.ok) {
          throw new Error(`Erreur ${res.status}`);
        }

        const json = await res.json();

        if (json.success && json.data) {
          // Refresh loyalty data
          await fetchLoyalty();
          return json.data;
        }

        return null;
      } catch {
        // Simulate success with mock
        return {
          transactionId: `mock-${Date.now()}`,
          pointsEarned: points,
          pointsSpent: 0,
          newBalance: (data?.points ?? 1250) + points,
          newTier: data?.tier ?? 'argent',
          newTierLabel: data?.tierLabel ?? 'Argent',
          tierUpgraded: false,
          previousTier: data?.tier ?? 'argent',
          multiplier: 1,
          message: `+${points} points gagnés !`,
        };
      }
    },
    [userId, fetchLoyalty, data]
  );

  return {
    data,
    isLoading,
    error,
    refetch: fetchLoyalty,
    earnPoints,
  };
}

// ─── Chat / Assistant hooks ───────────────────────────────────────────

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

interface UseConversationReturn {
  messages: ChatMessage[]
  isLoading: boolean
  error: string | null
  sendMessage: (content: string) => Promise<void>
  clearConversation: () => void
}

let messageIdCounter = 0
function generateChatId(): string {
  messageIdCounter += 1
  return `msg-${Date.now()}-${messageIdCounter}`
}

export function useConversation(): UseConversationReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: generateChatId(),
      role: 'assistant',
      content:
        "Bonjour ! 👋 Je suis l'assistant MOVA, votre guide pour la mobilité à Conakry.\n\nComment puis-je vous aider aujourd'hui ?",
      timestamp: Date.now(),
    },
  ])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return

    const userMessage: ChatMessage = {
      id: generateChatId(),
      role: 'user',
      content: content.trim(),
      timestamp: Date.now(),
    }

    // Add user message immediately
    setMessages((prev) => [...prev, userMessage])
    setIsLoading(true)
    setError(null)

    // Abort previous request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    abortControllerRef.current = new AbortController()

    try {
      // Build conversation history (exclude system messages)
      const history = [...messages, userMessage]
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role, content: m.content }))

      const response = await fetch('/api/mova/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content.trim(),
          history,
        }),
        signal: abortControllerRef.current.signal,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(
          errorData.error || `Erreur serveur (${response.status})`
        )
      }

      const data = await response.json()

      const assistantMessage: ChatMessage = {
        id: generateChatId(),
        role: 'assistant',
        content: data.reply || "Désolé, je n'ai pas pu comprendre votre demande.",
        timestamp: Date.now(),
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return
      }
      const errorMessage =
        err instanceof Error ? err.message : 'Erreur de connexion'

      setError(errorMessage)

      const errorMessageObj: ChatMessage = {
        id: generateChatId(),
        role: 'assistant',
        content: `⚠️ ${errorMessage}\n\nVeuillez réessayer. Si le problème persiste, contactez le support à support@mova.gn.`,
        timestamp: Date.now(),
      }

      setMessages((prev) => [...prev, errorMessageObj])
    } finally {
      setIsLoading(false)
      abortControllerRef.current = null
    }
  }, [messages, isLoading])

  const clearConversation = useCallback(() => {
    // Abort any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setMessages([
      {
        id: generateChatId(),
        role: 'assistant',
        content:
          "Bonjour ! 👋 Je suis l'assistant MOVA, votre guide pour la mobilité à Conakry.\n\nComment puis-je vous aider aujourd'hui ?",
        timestamp: Date.now(),
      },
    ])
    setIsLoading(false)
    setError(null)
  }, [])

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    clearConversation,
  }
}
