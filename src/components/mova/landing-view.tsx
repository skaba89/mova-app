'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  MapPin,
  Car,
  Navigation,
  CheckCircle,
  Crown,
  Users,
  Shield,
  Share2,
  Headphones,
  Umbrella,
  Menu,
  Star,
  Phone,
  Mail,
  MapPinned,
  ChevronRight,
  Zap,
  Clock,
  TrendingUp,
  Download,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useAppStore } from '@/lib/mova/store'

/* ═══════════════════════════════════════════════════════════════════════════════
   ANIMATION VARIANTS
   ═══════════════════════════════════════════════════════════════════════════════ */
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: 'easeOut' },
  }),
}

const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.5 } },
}

const stagger = {
  visible: { transition: { staggerChildren: 0.12 } },
}

/* ═══════════════════════════════════════════════════════════════════════════════
   STATIC DATA
   ═══════════════════════════════════════════════════════════════════════════════ */
const navLinks = [
  { label: 'Comment ça marche', href: '#how-it-works' },
  { label: 'Tarifs', href: '#pricing' },
  { label: 'Chauffeurs', href: '#driver-cta' },
  { label: 'Télécharger', href: '#footer' },
]

const statsData = [
  { value: '10 000+', label: 'Courses' },
  { value: '500+', label: 'Chauffeurs' },
  { value: '5', label: 'Quartiers' },
  { value: '4.9', label: 'Note moyenne' },
]

const stepsData = [
  {
    num: '01',
    icon: MapPin,
    title: 'Entrez votre destination',
    desc: 'Indiquez où vous allez et nous trouvons le meilleur chauffeur pour vous.',
  },
  {
    num: '02',
    icon: Car,
    title: 'Choisissez votre course',
    desc: 'Standard, Premium ou Van — sélectionnez le véhicule adapté à vos besoins.',
  },
  {
    num: '03',
    icon: CheckCircle,
    title: 'Profitez du trajet',
    desc: 'Suivez votre course en temps réel et arrivez en toute sérénité.',
  },
]

const vehiclesData = [
  {
    icon: Car,
    name: 'Standard',
    price: 'À partir de 3 000 GNF',
    desc: 'Trajets quotidiens au meilleur prix avec des véhicules confortables.',
    popular: false,
  },
  {
    icon: Crown,
    name: 'Premium',
    price: 'À partir de 8 000 GNF',
    desc: 'Véhicules haut de gamme avec chauffeurs expérimentés.',
    popular: true,
  },
  {
    icon: Users,
    name: 'Van',
    price: 'À partir de 15 000 GNF',
    desc: "Parfait pour les groupes et les familles jusqu'à 6 passagers.",
    popular: false,
  },
]

const zonesData = [
  {
    name: 'Kaloum',
    desc: 'Centre-ville, institutions gouvernementales et zone portuaire',
    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  },
  {
    name: 'Dixinn',
    desc: 'Quartier résidentiel avec ambassades et campus universitaires',
    color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  },
  {
    name: 'Matam',
    desc: 'Cœur commercial avec marchés et boutiques traditionnelles',
    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  },
  {
    name: 'Ratoma',
    desc: 'Quartier le plus peuplé, vie nocturne et restaurants',
    color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  },
  {
    name: 'Matoto',
    desc: 'Zone résidentielle en expansion et aéroport international',
    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  },
]

const safetyData = [
  {
    icon: Share2,
    title: 'Partage de localisation',
    desc: 'Partagez votre trajet en temps réel avec vos proches.',
  },
  {
    icon: Shield,
    title: 'Vérification des chauffeurs',
    desc: 'Tous nos chauffeurs sont vérifiés et approuvés.',
  },
  {
    icon: Headphones,
    title: 'Support 24h/24',
    desc: 'Notre équipe est disponible à tout moment pour vous aider.',
  },
  {
    icon: Umbrella,
    title: 'Assurance trajet',
    desc: 'Chaque course est couverte par une assurance complète.',
  },
]

const driverPerks = [
  {
    icon: TrendingUp,
    value: '500 000+',
    label: 'GNF gagnés en moyenne/mois',
  },
  {
    icon: Clock,
    value: 'Flexibilité',
    label: 'Vous choisissez vos horaires',
  },
  {
    icon: Shield,
    value: 'Sécurisé',
    label: 'Assurance incluse chaque course',
  },
  {
    icon: Zap,
    value: 'Rapide',
    label: 'Inscription en 24h',
  },
]

const footerLinks = [
  { label: 'Comment ça marche', href: '#how-it-works' },
  { label: 'Tarifs', href: '#pricing' },
  { label: 'Sécurité', href: '#safety' },
  { label: 'Aide', href: '#footer' },
]

const legalLinks = [
  "Conditions d'utilisation",
  'Politique de confidentialité',
  'Mentions légales',
]

/* ═══════════════════════════════════════════════════════════════════════════════
   SUB-COMPONENTS  (defined outside render to satisfy react-hooks/static-components)
   ═══════════════════════════════════════════════════════════════════════════════ */

interface NavbarProps {
  mobileOpen: boolean
  setMobileOpen: (v: boolean) => void
  scrollTo: (href: string) => void
  onReserve: () => void
}

function Navbar({ mobileOpen, setMobileOpen, scrollTo, onReserve }: NavbarProps) {
  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="fixed top-0 left-0 right-0 z-50 mova-glass"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <button onClick={() => scrollTo('#top')} className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white font-bold text-lg">
            M
          </div>
          <span className="text-xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400">
            MOVA
          </span>
        </button>

        {/* Desktop nav links */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <button
              key={link.href}
              onClick={() => scrollTo(link.href)}
              className="text-sm font-medium text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              {link.label}
            </button>
          ))}
        </div>

        {/* Desktop CTAs */}
        <div className="hidden md:flex items-center gap-3">
          <Button
            variant="ghost"
            onClick={onReserve}
            className="text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
          >
            S&apos;inscrire
          </Button>
          <Button
            onClick={onReserve}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            Connexion
          </Button>
        </div>

        {/* Mobile hamburger */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white font-bold text-sm">
                  M
                </div>
                MOVA
              </SheetTitle>
            </SheetHeader>
            <div className="flex flex-col gap-2 px-4 pt-4">
              {navLinks.map((link) => (
                <button
                  key={link.href}
                  onClick={() => scrollTo(link.href)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20 dark:hover:text-emerald-400 transition-colors"
                >
                  {link.label}
                  <ChevronRight className="ml-auto h-4 w-4 opacity-40" />
                </button>
              ))}
              <Separator className="my-2" />
              <Button
                variant="outline"
                className="mt-2"
                onClick={() => {
                  setMobileOpen(false)
                  onReserve()
                }}
              >
                S&apos;inscrire
              </Button>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() => {
                  setMobileOpen(false)
                  onReserve()
                }}
              >
                Connexion
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </motion.nav>
  )
}

/* ─── Hero ─── */
interface HeroProps {
  onReserve: () => void
  onDriver: () => void
}

function Hero({ onReserve, onDriver }: HeroProps) {
  return (
    <section
      id="top"
      className="relative overflow-hidden mova-gradient pt-28 pb-20 md:pt-36 md:pb-28"
    >
      {/* Decorative blurs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-0 -left-32 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-emerald-300/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          {/* Text */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={stagger}
            className="text-center lg:text-left"
          >
            <motion.div variants={fadeUp} custom={0}>
              <Badge className="mb-6 border-amber-300/40 bg-amber-400/20 text-amber-100 px-4 py-1.5 text-sm font-medium backdrop-blur-sm">
                <Zap className="mr-1.5 h-3.5 w-3.5" />
                Nouveau à Conakry
              </Badge>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              custom={1}
              className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              Conakry,{' '}
              <span className="relative inline-block">
                en mouvement
                <svg
                  className="absolute -bottom-2 left-0 w-full"
                  viewBox="0 0 300 12"
                  fill="none"
                >
                  <path
                    d="M2 8C50 2 100 2 150 6C200 10 250 4 298 8"
                    stroke="rgba(245,158,11,0.7)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              custom={2}
              className="mt-6 max-w-xl text-lg leading-relaxed text-emerald-50/90 sm:text-xl lg:max-w-lg"
            >
              La première plateforme de mobilité premium de Guinée. Réservez un
              trajet en quelques secondes et découvrez Conakry autrement.
            </motion.p>

            <motion.div
              variants={fadeUp}
              custom={3}
              className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center lg:justify-start"
            >
              <Button
                size="lg"
                onClick={onReserve}
                className="h-12 bg-white px-8 text-base font-semibold text-emerald-700 shadow-lg hover:bg-emerald-50 transition-colors"
              >
                <Navigation className="mr-2 h-5 w-5" />
                Réserver une course
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={onDriver}
                className="h-12 border-white/30 bg-white/10 px-8 text-base font-semibold text-white backdrop-blur-sm hover:bg-white/20 transition-colors"
              >
                <Car className="mr-2 h-5 w-5" />
                Devenir chauffeur
              </Button>
            </motion.div>

            {/* Trust micro-proof */}
            <motion.div
              variants={fadeUp}
              custom={4}
              className="mt-8 flex items-center gap-4 sm:justify-center lg:justify-start"
            >
              <div className="flex -space-x-2">
                {['bg-amber-400', 'bg-emerald-400', 'bg-amber-500', 'bg-emerald-500'].map(
                  (bg, i) => (
                    <div
                      key={i}
                      className={`h-8 w-8 rounded-full ${bg} border-2 border-white/30 flex items-center justify-center text-[10px] font-bold text-white`}
                    >
                      {['AD', 'MK', 'SD', 'LB'][i]}
                    </div>
                  )
                )}
              </div>
              <div className="text-sm text-emerald-100/80">
                <span className="font-semibold text-white">2 000+</span> passagers
                satisfaits
              </div>
            </motion.div>
          </motion.div>

          {/* Animated illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.7 }}
            className="relative hidden lg:flex items-center justify-center"
          >
            <div className="relative h-[420px] w-[420px]">
              {/* Outer ring */}
              <div className="absolute inset-0 rounded-full border-2 border-dashed border-white/20 animate-[spin_30s_linear_infinite]" />

              {/* Pulse ring */}
              <div
                className="absolute inset-8 rounded-full border border-amber-400/30 animate-ping"
                style={{ animationDuration: '3s' }}
              />

              {/* Center circle */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
                className="absolute inset-16 flex items-center justify-center rounded-full bg-white/15 backdrop-blur-md border border-white/20 shadow-2xl"
              >
                <div className="text-center">
                  <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-white/20">
                    <Car className="h-8 w-8 text-white" />
                  </div>
                  <p className="text-sm font-semibold text-white">En route</p>
                  <p className="text-xs text-emerald-100/70 mt-1">3 min d&apos;arrivée</p>
                </div>
              </motion.div>

              {/* Floating icons */}
              <motion.div
                animate={{ y: [0, -10, 0], rotate: [0, 5, -5, 0] }}
                transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}
                className="absolute top-4 right-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400 shadow-lg shadow-amber-400/30"
              >
                <MapPin className="h-7 w-7 text-white" />
              </motion.div>

              <motion.div
                animate={{ y: [0, 8, 0], rotate: [0, -5, 5, 0] }}
                transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut', delay: 1 }}
                className="absolute bottom-12 left-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-lg"
              >
                <Navigation className="h-6 w-6 text-emerald-600" />
              </motion.div>

              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut', delay: 0.5 }}
                className="absolute top-20 left-0 flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-md"
              >
                <Clock className="h-5 w-5 text-amber-500" />
              </motion.div>

              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut', delay: 1.5 }}
                className="absolute bottom-4 right-12 flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow-md"
              >
                <Star className="h-5 w-5 text-amber-400 fill-amber-400" />
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

/* ─── Stats Bar ─── */
function StatsBar() {
  return (
    <section className="relative z-10 -mt-8">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          variants={stagger}
          className="grid grid-cols-2 gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-lg shadow-emerald-900/5 dark:border-emerald-800/50 dark:bg-emerald-950/80 dark:shadow-emerald-900/20 sm:gap-6 sm:p-6 md:grid-cols-4"
        >
          {statsData.map((s, i) => (
            <motion.div
              key={s.label}
              variants={fadeUp}
              custom={i}
              className="flex flex-col items-center gap-1 text-center sm:gap-2"
            >
              <span className="text-2xl font-extrabold text-amber-500 sm:text-3xl">
                {s.value}
              </span>
              <span className="text-xs font-medium text-muted-foreground sm:text-sm">
                {s.label}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

/* ─── How It Works ─── */
function HowItWorks() {
  return (
    <section id="how-it-works" className="py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="text-center"
        >
          <motion.div variants={fadeIn}>
            <Badge variant="secondary" className="mb-4 px-4 py-1.5">
              Simple et rapide
            </Badge>
          </motion.div>
          <motion.h2
            variants={fadeUp}
            custom={0}
            className="text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Comment ça marche ?
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={1}
            className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground"
          >
            Trois étapes simples pour réserver votre course en toute sécurité.
          </motion.p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={stagger}
          className="mt-14 grid gap-8 md:grid-cols-3"
        >
          {stepsData.map((step, i) => {
            const Icon = step.icon
            return (
              <motion.div key={step.num} variants={fadeUp} custom={i}>
                <Card className="mova-card-hover relative overflow-hidden border-emerald-100 dark:border-emerald-800/50">
                  <div className="pointer-events-none absolute top-4 right-4 text-7xl font-black text-emerald-50 dark:text-emerald-900/30">
                    {step.num}
                  </div>
                  <CardContent className="relative pt-8 pb-8">
                    <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900/40">
                      <Icon className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h3 className="text-lg font-bold mb-2">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {step.desc}
                    </p>
                  </CardContent>
                  {i < stepsData.length - 1 && (
                    <div className="pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 hidden md:flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40 z-10">
                      <ArrowRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                  )}
                </Card>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}

/* ─── Vehicle Types ─── */
function VehicleTypes({ onReserve }: { onReserve: () => void }) {
  return (
    <section id="pricing" className="bg-emerald-50/50 py-16 md:py-24 dark:bg-emerald-950/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="text-center"
        >
          <motion.div variants={fadeIn}>
            <Badge variant="secondary" className="mb-4 px-4 py-1.5">
              Nos offres
            </Badge>
          </motion.div>
          <motion.h2
            variants={fadeUp}
            custom={0}
            className="text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Choisissez votre véhicule
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={1}
            className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground"
          >
            Des options pour chaque besoin et chaque budget.
          </motion.p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={stagger}
          className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {vehiclesData.map((v, i) => {
            const Icon = v.icon
            return (
              <motion.div key={v.name} variants={fadeUp} custom={i}>
                <Card
                  className={`mova-card-hover relative overflow-hidden ${
                    v.popular
                      ? 'border-emerald-600 ring-2 ring-emerald-600/20 dark:border-emerald-400 dark:ring-emerald-400/20'
                      : 'border-emerald-100 dark:border-emerald-800/50'
                  }`}
                >
                  {v.popular && (
                    <div className="absolute top-0 right-0">
                      <div className="rounded-bl-xl bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                        Populaire
                      </div>
                    </div>
                  )}
                  <CardContent className="pt-8 pb-8">
                    <div
                      className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${
                        v.popular
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : 'bg-emerald-100 dark:bg-emerald-900/40'
                      }`}
                    >
                      <Icon
                        className={`h-7 w-7 ${
                          v.popular
                            ? 'text-white'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      />
                    </div>
                    <h3 className="text-xl font-bold">{v.name}</h3>
                    <p className="mt-1 text-lg font-semibold text-amber-600 dark:text-amber-400">
                      {v.price}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {v.desc}
                    </p>
                    <Button
                      className="mt-6 w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={onReserve}
                    >
                      Réserver
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}

/* ─── Conakry Zones ─── */
function ConakryZones() {
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="text-center"
        >
          <motion.div variants={fadeIn}>
            <Badge variant="secondary" className="mb-4 px-4 py-1.5">
              <MapPinned className="mr-1.5 h-3.5 w-3.5" />
              Zones de service
            </Badge>
          </motion.div>
          <motion.h2
            variants={fadeUp}
            custom={0}
            className="text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Conakry, commune par commune
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={1}
            className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground"
          >
            MOVA dessert les 5 communes de Conakry pour vous emmener partout.
          </motion.p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={stagger}
          className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {zonesData.map((zone, i) => (
            <motion.div key={zone.name} variants={fadeUp} custom={i}>
              <Card className="mova-card-hover border-emerald-100 dark:border-emerald-800/50 overflow-hidden">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${zone.color}`}
                        >
                          <MapPin className="h-5 w-5" />
                        </div>
                        <h3 className="font-bold text-lg">{zone.name}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {zone.desc}
                      </p>
                    </div>
                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800 shrink-0">
                      Zone active
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}

          {/* Expansion card */}
          <motion.div variants={fadeUp} custom={5} className="sm:col-span-2 lg:col-span-3">
            <Card className="mova-card-hover border-emerald-100 dark:border-emerald-800/50 overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                        <MapPinned className="h-5 w-5" />
                      </div>
                      <h3 className="font-bold text-lg">Extension continue</h3>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      MOVA continue d&apos;étendre sa couverture. Bientôt disponible dans les
                      préfectures environnantes de Dubréka, Coyah et Kindia.
                    </p>
                  </div>
                  <Badge className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800 shrink-0">
                    Bientôt
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

/* ─── Safety ─── */
function Safety() {
  return (
    <section id="safety" className="bg-emerald-50/50 py-16 md:py-24 dark:bg-emerald-950/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="text-center"
        >
          <motion.div variants={fadeIn}>
            <Badge variant="secondary" className="mb-4 px-4 py-1.5">
              <Shield className="mr-1.5 h-3.5 w-3.5" />
              Sécurité
            </Badge>
          </motion.div>
          <motion.h2
            variants={fadeUp}
            custom={0}
            className="text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Votre sécurité, notre priorité
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={1}
            className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground"
          >
            Nous mettons tout en œuvre pour que chaque trajet soit sûr et agréable.
          </motion.p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={stagger}
          className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {safetyData.map((feat, i) => {
            const Icon = feat.icon
            return (
              <motion.div key={feat.title} variants={fadeUp} custom={i}>
                <Card className="mova-card-hover h-full border-emerald-100 dark:border-emerald-800/50">
                  <CardContent className="pt-8 pb-8 flex flex-col items-center text-center">
                    <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900/40">
                      <Icon className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h3 className="font-bold mb-2">{feat.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feat.desc}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}

/* ─── Driver CTA ─── */
function DriverCTA({ onDriver }: { onDriver: () => void }) {
  return (
    <section id="driver-cta" className="relative overflow-hidden bg-emerald-900 py-16 md:py-24">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-emerald-800/50 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="grid items-center gap-12 lg:grid-cols-2"
        >
          <motion.div variants={fadeUp} custom={0}>
            <Badge className="mb-6 border-amber-400/30 bg-amber-400/10 text-amber-300 px-4 py-1.5">
              <TrendingUp className="mr-1.5 h-3.5 w-3.5" />
              Rejoignez-nous
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Devenez chauffeur{' '}
              <span className="text-amber-400">MOVA</span>
            </h2>
            <p className="mt-4 text-lg text-emerald-100/80 leading-relaxed">
              Gagnez de l&apos;argent de manière flexible avec votre propre véhicule.
              Définissez vos horaires et profitez d&apos;un revenu complémentaire
              ou à temps plein.
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Button
                size="lg"
                onClick={onDriver}
                className="h-12 bg-amber-500 hover:bg-amber-600 text-emerald-900 font-semibold px-8 shadow-lg shadow-amber-500/20"
              >
                Commencez maintenant
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid grid-cols-2 gap-4"
          >
            {driverPerks.map((item, i) => {
              const Icon = item.icon
              return (
                <motion.div
                  key={item.label}
                  variants={fadeUp}
                  custom={i}
                  className="rounded-2xl border border-emerald-700/50 bg-emerald-800/40 p-5 backdrop-blur-sm"
                >
                  <Icon className="h-6 w-6 text-amber-400 mb-3" />
                  <p className="text-lg font-bold text-white">{item.value}</p>
                  <p className="text-sm text-emerald-200/70 mt-1">{item.label}</p>
                </motion.div>
              )
            })}
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

/* ─── Footer ─── */
function Footer({ scrollTo }: { scrollTo: (href: string) => void }) {
  return (
    <footer id="footer" className="border-t bg-white dark:bg-emerald-950/30">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white font-bold text-lg">
                M
              </div>
              <span className="text-xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400">
                MOVA
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
              Mobilité pour Tous — La première plateforme de mobilité premium
              de Conakry, Guinée. Déplacez-vous simplement, en toute sécurité.
            </p>
            <div className="mt-5 flex gap-3">
              {[
                { label: 'M', href: '#' },
                { label: 'f', href: '#' },
                { label: 'in', href: '#' },
                { label: 'tw', href: '#' },
              ].map((social) => (
                <button
                  key={social.label}
                  onClick={() => scrollTo('#footer')}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 text-xs font-bold dark:bg-emerald-900/40 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-900/60 transition-colors"
                >
                  {social.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="font-semibold mb-4">Liens rapides</h4>
            <ul className="space-y-2.5">
              {footerLinks.map((link) => (
                <li key={link.label}>
                  <button
                    onClick={() => scrollTo(link.href)}
                    className="text-sm text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold mb-4">Légal</h4>
            <ul className="space-y-2.5">
              {legalLinks.map((item) => (
                <li key={item}>
                  <span className="text-sm text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold mb-4">Contact</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-sm text-muted-foreground">Conakry, Guinée</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-sm text-muted-foreground">contact@mova.gn</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-sm text-muted-foreground">+224 620 00 00 00</span>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            &copy; 2025 MOVA. Tous droits réservés.
          </p>
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <Button
              variant="link"
              size="sm"
              className="text-emerald-600 dark:text-emerald-400 p-0 h-auto"
            >
              Télécharger l&apos;application
            </Button>
          </div>
        </div>
      </div>
    </footer>
  )
}

/* ═══════════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════════════ */
export default function LandingView() {
  const { setView, loginAs } = useAppStore()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleReserve = () => {
    loginAs('passenger')
    setView('passenger')
    toast.success('Bienvenue ! Vous êtes connecté en tant que passager.')
  }

  const handleDriver = () => {
    loginAs('driver')
    setView('driver')
    toast.success('Bienvenue ! Vous êtes connecté en tant que chauffeur.')
  }

  const scrollTo = (href: string) => {
    setMobileOpen(false)
    const el = document.querySelector(href)
    el?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        scrollTo={scrollTo}
        onReserve={handleReserve}
      />
      <main className="flex-1">
        <Hero onReserve={handleReserve} onDriver={handleDriver} />
        <StatsBar />
        <HowItWorks />
        <VehicleTypes onReserve={handleReserve} />
        <ConakryZones />
        <Safety />
        <DriverCTA onDriver={handleDriver} />
      </main>
      <Footer scrollTo={scrollTo} />
    </div>
  )
}
