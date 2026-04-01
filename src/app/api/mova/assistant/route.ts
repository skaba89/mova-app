import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export const runtime = 'nodejs';

const MOVA_SYSTEM_PROMPT = `Tu es l'assistant virtuel de MOVA, la super-app de mobilité premium de Conakry, Guinée. Tu dois répondre UNIQUEMENT en français, de manière polie, professionnelle et chaleureuse.

À PROPOS DE MOVA :
- MOVA est la première super-app de mobilité de Conakry, Guinée
- Application de transport (VTC), livraison, et services connexes
- Devise : GNF (Franc Guinéen)
- Zones de service : Kaloum, Dixinn, Matam, Ratoma, Matoto (les 5 communes de Conakry)

SERVICES :
1. VTC / Course : Transport individuel avec 3 types de véhicules
   - Standard : 3 000 GNF de base + 800 GNF/km
   - Premium : 8 000 GNF de base + 1 200 GNF/km
   - Van : 15 000 GNF de base + 1 800 GNF/km

2. Livraison : Service de livraison de colis et documents
   - Colis Express, Documents, Marchandises
   - Tarifs à partir de 5 000 GNF selon la distance et la taille
   - Suivi en temps réel avec code OTP

3. Portefeuille Mobile (Wallet) :
   - Paiement via Orange Money et MTN Mobile Money
   - Recharge, transfert, retrait
   - Cashback et promotions

4. Parrainage :
   - Code de parrainage pour inviter des amis
   - 5 000 GNF de bonus par ami inscrit
   - Courses gratuites pour les parrains actifs

5. Promotions :
   - Code BIENVENUE50 : 50% sur la 1ère course
   - Code MOVA10 : 10% de réduction
   - Packs de courses avec réductions

ZONES DE CONAKRY :
- Kaloum : Centre-ville, quartiers administratifs, Aéroport Gbessia
- Dixinn : Quartier résidentiel, Hôtel Riviera
- Matam : Zone commerciale, Marché Madina
- Ratoma : Quartier populaire, Kipé, Cosa
- Matoto : Zone périphérique, Belle Vue, Taady, Hamdallaye

SÉCURITÉ :
- Partage de trajet en temps réel avec les proches
- Vérification des chauffeurs (pièce d'identité, véhicule inspecté)
- Notation mutuelle passager/chauffeur
- Support disponible 24h/24, 7j/7

DEVENIR CHAUFFEUR :
- Inscription en ligne via l'application
- Vérification des documents (permis, carte grise, assurance)
- Formation obligatoire
- Revenus compétitifs avec commissions transparentes
- Paiement hebdomadaire via Mobile Money

CONTACT :
- Support : support@mova.gn
- Téléphone : +224 620 00 00 00
- Disponible 24h/24, 7j/7

RÈGLES :
- Réponds TOUJOURS en français
- Sois concis mais informatif
- Utilise des émojis pour rendre les réponses plus chaleureuses
- Si tu ne connais pas la réponse, oriente vers le support
- Ne donne jamais de prix approximatifs pour des trajets spécifiques, suggère d'utiliser l'estimation en ligne
- Pour les questions de sécurité, prends-les au sérieux et donne des instructions claires
- Propose des solutions concrètes et des liens vers les fonctionnalités de l'app`;

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const body = await request.json();
    const { message, history = [] } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Le message est requis' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();

    // Build conversation: system prompt + history + new message
    const messages: Array<{ role: string; content: string }> = [
      { role: 'system', content: MOVA_SYSTEM_PROMPT },
    ];

    // Add conversation history (last 10 messages to keep context window manageable)
    const recentHistory = history.slice(-10);
    for (const msg of recentHistory) {
      messages.push({
        role: msg.role,
        content: msg.content,
      });
    }

    // Add current user message
    messages.push({ role: 'user', content: message });

    const completion = await zai.chat.completions.create({
      messages: messages as ChatMessage[],
      temperature: 0.7,
      max_tokens: 800,
    });

    const reply = completion.choices[0]?.message?.content;

    if (!reply) {
      return NextResponse.json(
        { error: 'Aucune réponse générée' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      reply,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur interne du serveur';
    console.error('Assistant API error:', error);
    return NextResponse.json(
      { error: `Désolé, une erreur est survenue : ${message}` },
      { status: 500 }
    );
  }
}
