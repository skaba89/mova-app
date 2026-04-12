'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ArrowLeft,
  Car,
  Bike,
  Package,
  Truck,
  User,
  Phone,
  MapPin,
  Calendar,
  Camera,
  Upload,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  ChevronRight,
  ChevronLeft,
  Shield,
  Star,
  CreditCard,
  Image as ImageIcon,
  Loader2,
  ArrowRight,
  Home,
  MessageCircle,
  Eye,
  Palette,
  CircleCheckBig,
  BadgeCheck,
  ClipboardList,
  Mail,
  Info,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────

type OnboardingStep = 1 | 2 | 3 | 4 | 5 | 6
type DriverRole = 'chauffeur' | 'coursier'
type VehicleCategory = 'standard' | 'premium' | 'van' | 'moto'
type DocumentStatusType = 'en_attente' | 'en_cours' | 'valide' | 'rejete'

interface DocumentUpload {
  type: string
  label: string
  description: string
  required: boolean
  file: File | null
  preview: string | null
  status: DocumentStatusType
  uploading: boolean
  error: string | null
}

interface VehiclePhoto {
  key: string
  label: string
  file: File | null
  preview: string | null
  uploading: boolean
}

interface PersonalInfo {
  fullName: string
  phone: string
  dateOfBirth: string
  zone: string
  profilePhoto: File | null
  profilePhotoPreview: string | null
  vehicleType: VehicleCategory
}

interface VehicleInfo {
  brand: string
  model: string
  plateNumber: string
  year: string
  color: string
  seats: string
  photos: VehiclePhoto[]
}

// ── Constants ──────────────────────────────────────────────────────

const CONAKRY_COMMUNES = [
  'Kaloum',
  'Dixinn',
  'Matam',
  'Ratoma',
  'Matoto',
]

const VEHICLE_BRANDS = [
  'Toyota',
  'Hyundai',
  'Kia',
  'Nissan',
  'Mercedes',
  'Honda',
  'Mitsubishi',
  'Suzuki',
  'Peugeot',
  'Renault',
  'Volkswagen',
  'BMW',
  'Audi',
  'Ford',
  'Chevrolet',
  'Dacia',
  'Other',
]

const VEHICLE_COLORS = [
  'Noir',
  'Blanc',
  'Argent',
  'Gris',
  'Rouge',
  'Bleu',
  'Vert',
  'Jaune',
  'Orange',
  'Marron',
  'Beige',
  'Bordeaux',
]

const VEHICLE_YEAR_MIN = 2005
const VEHICLE_YEAR_MAX = new Date().getFullYear() + 1

const STEP_LABELS: Record<OnboardingStep, string> = {
  1: 'Bienvenue',
  2: 'Profil',
  3: 'Documents',
  4: 'Véhicule',
  5: 'Vérification',
  6: 'Confirmation',
}

const STEP_ICONS: Record<OnboardingStep, React.ReactNode> = {
  1: <Star className="h-3.5 w-3.5" />,
  2: <User className="h-3.5 w-3.5" />,
  3: <FileText className="h-3.5 w-3.5" />,
  4: <Car className="h-3.5 w-3.5" />,
  5: <ClipboardList className="h-3.5 w-3.5" />,
  6: <CheckCircle2 className="h-3.5 w-3.5" />,
}

const ROLE_CONFIG = {
  chauffeur: {
    label: 'Chauffeur VTC',
    description: 'Transport de passagers avec votre véhicule',
    icon: <Car className="h-8 w-8" />,
    gradient: 'from-emerald-500 via-emerald-600 to-teal-700',
    documents: [
      { type: 'id_card', label: "Pièce d'identité", description: 'CNI ou passeport valide', required: true },
      { type: 'driver_license', label: 'Permis de conduire', description: 'Permis B ou supérieur', required: true },
      { type: 'vehicle_registration', label: 'Carte grise', description: 'Au nom du conducteur', required: true },
      { type: 'insurance', label: 'Assurance véhicule', description: 'Assurance en cours de validité', required: true },
    ],
  },
  coursier: {
    label: 'Coursier',
    description: 'Livraison de colis et courses',
    icon: <Package className="h-8 w-8" />,
    gradient: 'from-amber-500 via-orange-600 to-red-600',
    documents: [
      { type: 'id_card', label: "Pièce d'identité", description: 'CNI ou passeport valide', required: true },
      { type: 'attestation', label: 'Attestation', description: "Attestation d'assurance ou justificatif", required: true },
    ],
  },
}

const VEHICLE_TYPE_OPTIONS: { value: VehicleCategory; label: string; description: string; icon: React.ReactNode }[] = [
  { value: 'standard', label: 'Standard', description: 'Voiture économique 4 portes', icon: <Car className="h-5 w-5" /> },
  { value: 'premium', label: 'Premium', description: 'Berline confortable haut de gamme', icon: <Star className="h-5 w-5" /> },
  { value: 'van', label: 'Van', description: 'Véhicule utilitaire 7+ places', icon: <Truck className="h-5 w-5" /> },
  { value: 'moto', label: 'Moto', description: 'Moto-taxi rapide et agile', icon: <Bike className="h-5 w-5" /> },
]

// ── Helpers ────────────────────────────────────────────────────────

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

function getDocumentStatusBadge(status: DocumentStatusType) {
  switch (status) {
    case 'en_attente':
      return (
        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-xs">
          <Clock className="h-3 w-3 mr-1" />
          En attente
        </Badge>
      )
    case 'en_cours':
      return (
        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
          En cours
        </Badge>
      )
    case 'valide':
      return (
        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">
          <CheckCircle2 className="h-3 w-3 mr-1" />
          Validé
        </Badge>
      )
    case 'rejete':
      return (
        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 text-xs">
          <XCircle className="h-3 w-3 mr-1" />
          Rejeté
        </Badge>
      )
  }
}

function createFilePreview(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

const ACCEPTED_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

function validateFile(file: File): string | null {
  if (!ACCEPTED_FILE_TYPES.includes(file.type)) {
    return 'Format non supporté. Utilisez JPG, PNG, WEBP ou PDF.'
  }
  if (file.size > MAX_FILE_SIZE) {
    return `Fichier trop volumineux (${formatFileSize(file.size)}). Maximum 10 Mo.`
  }
  return null
}

// ── Sub-components ─────────────────────────────────────────────────

function StepIndicator({ currentStep, totalSteps, role }: {
  currentStep: OnboardingStep
  totalSteps: number
  role: DriverRole
}) {
  const effectiveTotal = role === 'coursier' && currentStep >= 4 ? totalSteps - 1 : totalSteps
  const progress = ((currentStep - 1) / (effectiveTotal - 1)) * 100

  return (
    <div className="space-y-2.5">
      <Progress value={progress} className="h-1.5 bg-muted" />
      <div className="flex items-center justify-between px-0.5">
        {(Object.keys(STEP_LABELS) as unknown as OnboardingStep[]).map((step) => {
          const isCompleted = step < currentStep
          const isCurrent = step === currentStep
          const isSkipped = role === 'coursier' && step === 4
          if (isSkipped) {
            return <div key={step} className="flex-1" />
          }
          return (
            <div
              key={step}
              className={`flex flex-col items-center gap-1 transition-all flex-1 ${
                isCurrent ? 'scale-110' : ''
              }`}
            >
              <motion.div
                animate={{
                  scale: isCurrent ? 1.15 : 1,
                }}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  isCompleted || isCurrent
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  STEP_ICONS[step]
                )}
              </motion.div>
              <span
                className={`text-[9px] sm:text-[10px] font-medium hidden sm:block ${
                  isCurrent
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-muted-foreground'
                }`}
              >
                {STEP_LABELS[step]}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function FileUploadZone({
  label,
  description,
  file,
  preview,
  uploading,
  error,
  onFileSelect,
  onRemove,
  accept = 'image/*,.pdf',
}: {
  label: string
  description: string
  file: File | null
  preview: string | null
  uploading: boolean
  error: string | null
  onFileSelect: (file: File) => void
  onRemove: () => void
  accept?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragOver(false)
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) onFileSelect(droppedFile)
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
    setIsDragOver(true)
  }

  function handleDragLeave() {
    setIsDragOver(false)
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (selected) onFileSelect(selected)
    e.target.value = ''
  }

  if (uploading) {
    return (
      <Card className="overflow-hidden">
        <CardContent className="p-4">
          <div className="flex flex-col items-center justify-center py-6 gap-3">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="text-center space-y-1">
              <p className="text-sm font-medium">Téléchargement en cours...</p>
              <Skeleton className="h-3 w-32 mx-auto" />
            </div>
            <Loader2 className="h-5 w-5 text-emerald-500 animate-spin" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (file && preview) {
    const isPdf = file.type === 'application/pdf'
    return (
      <Card className={`overflow-hidden ${error ? 'border-red-300' : 'border-emerald-200'}`}>
        <CardContent className="p-3 space-y-2">
          <div className="flex items-center gap-3">
            {isPdf ? (
              <div className="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <FileText className="h-6 w-6 text-red-500" />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-muted">
                
                <img
                  src={preview}
                  alt={label}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{file.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(file.size)}
              </p>
              {error && (
                <p className="text-xs text-red-500 mt-0.5">{error}</p>
              )}
            </div>
            <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs shrink-0">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Prêt
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs flex-1"
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="h-3 w-3 mr-1" />
              Remplacer
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-red-500 hover:text-red-700 hover:bg-red-50"
              onClick={onRemove}
            >
              <XCircle className="h-3 w-3 mr-1" />
              Supprimer
            </Button>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={handleInputChange}
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card
      className={`overflow-hidden cursor-pointer transition-all duration-200 ${
        isDragOver
          ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-md'
          : error
            ? 'border-red-300'
            : 'hover:border-emerald-300 hover:shadow-sm'
      }`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => inputRef.current?.click()}
    >
      <CardContent className="p-4">
        <div className="flex flex-col items-center justify-center py-4 gap-2">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            isDragOver
              ? 'bg-emerald-200 dark:bg-emerald-800'
              : 'bg-muted'
          }`}>
            <Upload className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium">{label}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {description}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Upload className="h-3 w-3" />
              Glisser-déposer
            </span>
            <span>ou</span>
            <span className="text-emerald-600 font-medium">Parcourir</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            JPG, PNG, WEBP, PDF — Max 10 Mo
          </p>
          {error && (
            <p className="text-xs text-red-500 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {error}
            </p>
          )}
        </div>
      </CardContent>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleInputChange}
      />
    </Card>
  )
}

function PhotoUploadZone({
  label,
  preview,
  uploading,
  onFileSelect,
  onRemove,
}: {
  label: string
  preview: string | null
  uploading: boolean
  onFileSelect: (file: File) => void
  onRemove: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (selected) onFileSelect(selected)
    e.target.value = ''
  }

  if (uploading) {
    return (
      <div className="aspect-square rounded-xl bg-muted flex flex-col items-center justify-center gap-2">
        <Loader2 className="h-5 w-5 text-emerald-500 animate-spin" />
        <Skeleton className="h-3 w-16" />
      </div>
    )
  }

  if (preview) {
    return (
      <div className="relative group aspect-square rounded-xl overflow-hidden border border-emerald-200">
        
        <img
          src={preview}
          alt={label}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button
            variant="secondary"
            size="icon"
            className="h-8 w-8 rounded-full"
            onClick={(e) => {
              e.stopPropagation()
              inputRef.current?.click()
            }}
          >
            <Upload className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="h-8 w-8 rounded-full text-red-500"
            onClick={(e) => {
              e.stopPropagation()
              onRemove()
            }}
          >
            <XCircle className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
          <p className="text-[10px] text-white font-medium text-center">{label}</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleInputChange}
        />
      </div>
    )
  }

  return (
    <div
      className="aspect-square rounded-xl border-2 border-dashed border-muted-foreground/25 hover:border-emerald-400 bg-muted/30 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors"
      onClick={() => inputRef.current?.click()}
    >
      <Camera className="h-5 w-5 text-muted-foreground" />
      <p className="text-[10px] text-muted-foreground font-medium text-center px-1">{label}</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleInputChange}
      />
    </div>
  )
}

function SkeletonCard() {
  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <Skeleton className="h-20 w-full rounded-lg" />
      </CardContent>
    </Card>
  )
}

// ── Main Component ─────────────────────────────────────────────────

export default function DriverOnboardingView() {
  const { goBack, user, setView } = useAppStore()

  // Step management
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(1)
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward')

  // Role selection
  const [selectedRole, setSelectedRole] = useState<DriverRole>('chauffeur')

  // Personal info
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>({
    fullName: user?.name || '',
    phone: user?.phone || '+224',
    dateOfBirth: '',
    zone: user?.zone || '',
    profilePhoto: null,
    profilePhotoPreview: user?.avatar || null,
    vehicleType: 'standard',
  })

  // Documents
  const [documents, setDocuments] = useState<DocumentUpload[]>(
    ROLE_CONFIG.chauffeur.documents.map((doc) => ({
      ...doc,
      file: null,
      preview: null,
      status: 'en_attente' as DocumentStatusType,
      uploading: false,
      error: null,
    }))
  )

  // Vehicle info
  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo>({
    brand: '',
    model: '',
    plateNumber: '',
    year: '',
    color: '',
    seats: '4',
    photos: [
      { key: 'front', label: 'Avant', file: null, preview: null, uploading: false },
      { key: 'back', label: 'Arrière', file: null, preview: null, uploading: false },
      { key: 'left', label: 'Côté gauche', file: null, preview: null, uploading: false },
      { key: 'right', label: 'Côté droit', file: null, preview: null, uploading: false },
    ],
  })

  // Submission
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  // Profile photo camera ref
  const profilePhotoInputRef = useRef<HTMLInputElement>(null)

  // Computed
  const requiredDocs = documents.filter((d) => d.required)
  const uploadedDocs = requiredDocs.filter((d) => d.file !== null).length
  const totalRequiredDocs = requiredDocs.length
  const allDocsUploaded = uploadedDocs === totalRequiredDocs

  const vehiclePhotosUploaded = vehicleInfo.photos.filter((p) => p.file !== null).length
  const allVehiclePhotos = vehiclePhotosUploaded === 4

  // Update documents when role changes
  useEffect(() => {
    const roleDocs = ROLE_CONFIG[selectedRole].documents
    setDocuments(
      roleDocs.map((doc) => ({
        ...doc,
        file: null,
        preview: null,
        status: 'en_attente' as DocumentStatusType,
        uploading: false,
        error: null,
      }))
    )
  }, [selectedRole])

  // Pre-fill user data
  useEffect(() => {
    if (user) {
      setPersonalInfo((prev) => ({
        ...prev,
        fullName: user.name || prev.fullName,
        phone: user.phone || prev.phone,
        zone: user.zone || prev.zone,
        profilePhotoPreview: user.avatar || prev.profilePhotoPreview,
      }))
    }
  }, [user])

  // Navigation helpers
  const goToStep = useCallback(
    (step: OnboardingStep, dir: 'forward' | 'backward') => {
      setDirection(dir)
      setCurrentStep(step)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    []
  )

  function goNext() {
    const maxStep = selectedRole === 'coursier' ? 5 : 6
    if (currentStep < maxStep) {
      const nextStep = currentStep + 1
      if (selectedRole === 'coursier' && nextStep === 4) {
        goToStep(5 as OnboardingStep, 'forward')
      } else {
        goToStep(nextStep as OnboardingStep, 'forward')
      }
    }
  }

  function goPrev() {
    if (currentStep > 1) {
      const prevStep = currentStep - 1
      if (selectedRole === 'coursier' && prevStep === 4) {
        goToStep(3 as OnboardingStep, 'backward')
      } else {
        goToStep(prevStep as OnboardingStep, 'backward')
      }
    }
  }

  function handleBack() {
    if (currentStep === 1) {
      goBack()
    } else {
      goPrev()
    }
  }

  // Step validation
  function validateCurrentStep(): boolean {
    switch (currentStep) {
      case 1:
        if (!selectedRole) {
          toast.error('Veuillez sélectionner un rôle')
          return false
        }
        return true
      case 2:
        if (!personalInfo.fullName.trim()) {
          toast.error('Veuillez saisir votre nom complet')
          return false
        }
        if (!personalInfo.phone.trim() || personalInfo.phone.replace(/\s/g, '').length < 10) {
          toast.error('Veuillez saisir un numéro de téléphone valide')
          return false
        }
        if (!personalInfo.dateOfBirth) {
          toast.error('Veuillez saisir votre date de naissance')
          return false
        }
        if (!personalInfo.zone) {
          toast.error('Veuillez sélectionner votre zone')
          return false
        }
        return true
      case 3:
        if (!allDocsUploaded) {
          toast.error(`Veuillez télécharger tous les documents (${uploadedDocs}/${totalRequiredDocs})`)
          return false
        }
        return true
      case 4:
        if (selectedRole === 'chauffeur') {
          if (!vehicleInfo.brand) {
            toast.error('Veuillez sélectionner la marque du véhicule')
            return false
          }
          if (!vehicleInfo.model.trim()) {
            toast.error('Veuillez saisir le modèle du véhicule')
            return false
          }
          if (!vehicleInfo.plateNumber.trim()) {
            toast.error('Veuillez saisir le numéro de plaque')
            return false
          }
          if (!vehicleInfo.year) {
            toast.error('Veuillez sélectionner l\'année du véhicule')
            return false
          }
          if (!vehicleInfo.color) {
            toast.error('Veuillez sélectionner la couleur du véhicule')
            return false
          }
        }
        return true
      default:
        return true
    }
  }

  function handleNext() {
    if (validateCurrentStep()) {
      goNext()
    }
  }

  // Document upload handler
  const handleDocumentFile = useCallback((index: number, file: File) => {
    const error = validateFile(file)
    if (error) {
      setDocuments((prev) =>
        prev.map((d, i) => (i === index ? { ...d, error } : d))
      )
      toast.error(error)
      return
    }

    setDocuments((prev) =>
      prev.map((d, i) =>
        i === index ? { ...d, file, error: null, uploading: true, status: 'en_cours' } : d
      )
    )

    // Capture the document label before async operations
    const docLabel = documents[index]?.label || 'Document'

    // Generate preview
    if (file.type.startsWith('image/')) {
      createFilePreview(file).then((preview) => {
        setDocuments((prev) =>
          prev.map((d, i) =>
            i === index ? { ...d, preview, uploading: false, status: 'valide' } : d
          )
        )
        toast.success(`${docLabel} ajouté avec succès`)
      })
    } else {
      // For PDFs, use a short delay to simulate processing
      setTimeout(() => {
        setDocuments((prev) =>
          prev.map((d, i) =>
            i === index ? { ...d, preview: null, uploading: false, status: 'valide' } : d
          )
        )
        toast.success(`${docLabel} ajouté avec succès`)
      }, 500)
    }
  }, [])

  const handleDocumentRemove = useCallback((index: number) => {
    setDocuments((prev) =>
      prev.map((d, i) =>
        i === index ? { ...d, file: null, preview: null, status: 'en_attente', error: null } : d
      )
    )
  }, [])

  // Profile photo handler
  const handleProfilePhoto = useCallback(async (file: File) => {
    const error = validateFile(file)
    if (error) {
      toast.error(error)
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('La photo de profil doit être une image')
      return
    }
    try {
      const preview = await createFilePreview(file)
      setPersonalInfo((prev) => ({ ...prev, profilePhoto: file, profilePhotoPreview: preview }))
      toast.success('Photo de profil mise à jour')
    } catch {
      toast.error('Erreur lors du chargement de la photo')
    }
  }, [])

  // Vehicle photo handler
  const handleVehiclePhoto = useCallback(async (index: number, file: File) => {
    const error = validateFile(file)
    if (error) {
      toast.error(error)
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('La photo du véhicule doit être une image')
      return
    }

    setVehicleInfo((prev) => ({
      ...prev,
      photos: prev.photos.map((p, i) =>
        i === index ? { ...p, file, uploading: true } : p
      ),
    }))

    try {
      const preview = await createFilePreview(file)
      setVehicleInfo((prev) => ({
        ...prev,
        photos: prev.photos.map((p, i) =>
          i === index ? { ...p, preview, uploading: false } : p
        ),
      }))
    } catch {
      setVehicleInfo((prev) => ({
        ...prev,
        photos: prev.photos.map((p, i) =>
          i === index ? { ...p, uploading: false } : p
        ),
      }))
      toast.error('Erreur lors du chargement de la photo')
    }
  }, [])

  const handleVehiclePhotoRemove = useCallback((index: number) => {
    setVehicleInfo((prev) => ({
      ...prev,
      photos: prev.photos.map((p, i) =>
        i === index ? { ...p, file: null, preview: null } : p
      ),
    }))
  }, [])

  // Submit onboarding
  async function handleSubmit() {
    if (!user?.id) {
      toast.error('Utilisateur non connecté')
      return
    }

    setIsSubmitting(true)

    try {
      // Upload documents first
      const uploadedDocuments: Array<{ type: string; documentId?: string; status: string }> = []
      for (let i = 0; i < documents.length; i++) {
        const doc = documents[i]
        if (doc.file) {
          try {
            const formData = new FormData()
            formData.append('file', doc.file)
            formData.append('type', doc.type)
            formData.append('driverId', user.id)

            const docRes = await fetch('/api/mova/documents', {
              method: 'POST',
              body: formData,
            })

            if (docRes.ok) {
              const docData = await docRes.json()
              uploadedDocuments.push({
                type: doc.type,
                documentId: docData?.data?.id || docData?.id,
                status: 'pending',
              })
            } else {
              // Still continue with submission even if document upload fails
              uploadedDocuments.push({
                type: doc.type,
                status: 'pending',
              })
            }
          } catch {
            uploadedDocuments.push({
              type: doc.type,
              status: 'pending',
            })
          }
        }
      }

      // Upload vehicle photos
      const uploadedVehiclePhotos: string[] = []
      if (selectedRole === 'chauffeur') {
        for (const photo of vehicleInfo.photos) {
          if (photo.file) {
            try {
              const formData = new FormData()
              formData.append('file', photo.file)
              formData.append('type', `vehicle_photo_${photo.key}`)
              formData.append('driverId', user.id)

              const photoRes = await fetch('/api/mova/documents', {
                method: 'POST',
                body: formData,
              })

              if (photoRes.ok) {
                const photoData = await photoRes.json()
                uploadedVehiclePhotos.push(photoData?.data?.id || photoData?.id || photo.key)
              }
            } catch {
              // Non-blocking
            }
          }
        }
      }

      // Submit onboarding data
      const payload: Record<string, unknown> = {
        role: selectedRole,
        personalInfo: {
          fullName: personalInfo.fullName,
          phone: personalInfo.phone,
          dateOfBirth: personalInfo.dateOfBirth,
          zone: personalInfo.zone,
          vehicleType: personalInfo.vehicleType,
        },
        documents: uploadedDocuments,
        onboardingStatus: 'document_uploaded',
      }

      if (selectedRole === 'chauffeur') {
        payload.vehicle = {
          brand: vehicleInfo.brand,
          model: vehicleInfo.model,
          plateNumber: vehicleInfo.plateNumber,
          year: vehicleInfo.year,
          color: vehicleInfo.color,
          seats: parseInt(vehicleInfo.seats) || 4,
          type: personalInfo.vehicleType,
          photos: uploadedVehiclePhotos,
        }
      }

      const res = await fetch(`/api/mova/drivers/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        throw new Error('Erreur lors de la soumission')
      }

      setIsSubmitted(true)
      toast.success('Dossier soumis avec succès !')
      goToStep(6 as OnboardingStep, 'forward')
    } catch (err) {
      toast.error('Erreur lors de la soumission', {
        description:
          err instanceof Error ? err.message : 'Veuillez réessayer',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Slide variants
  const slideVariants = {
    enter: (dir: 'forward' | 'backward') => ({
      x: dir === 'forward' ? 50 : -50,
      opacity: 0,
    }),
    center: { x: 0, opacity: 1 },
    exit: (dir: 'forward' | 'backward') => ({
      x: dir === 'forward' ? -50 : 50,
      opacity: 0,
    }),
  }

  // ── Render ───────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border/50">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full shrink-0"
            onClick={handleBack}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
              {selectedRole === 'chauffeur' ? (
                <Car className="h-5 w-5 text-white" />
              ) : (
                <Package className="h-5 w-5 text-white" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold truncate">
                Inscription {selectedRole === 'chauffeur' ? 'Chauffeur' : 'Coursier'}
              </h1>
              <p className="text-xs text-muted-foreground">
                Étape {currentStep} sur {selectedRole === 'coursier' && currentStep >= 4 ? 5 : 6}
              </p>
            </div>
          </div>
        </div>
      </header>

      <ScrollArea className="h-[calc(100vh-64px)]">
        <div className="max-w-2xl mx-auto px-4 py-4 space-y-5 pb-32">
          {/* ── Step Indicator ── */}
          <StepIndicator
            currentStep={currentStep}
            totalSteps={6}
            role={selectedRole}
          />

          {/* ── Animated Step Content ── */}
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentStep}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25, ease: 'easeInOut' }}
            >
              {/* ══════════════════════════════════════════════════════
                  STEP 1: BIENVENUE
              ══════════════════════════════════════════════════════ */}
              {currentStep === 1 && (
                <div className="space-y-5">
                  {/* Welcome Hero */}
                  <div className="text-center py-6 space-y-4">
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                      className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-xl shadow-emerald-500/25"
                    >
                      {selectedRole === 'chauffeur' ? (
                        <Car className="h-12 w-12 text-white" />
                      ) : (
                        <Package className="h-12 w-12 text-white" />
                      )}
                    </motion.div>
                    <div>
                      <h2 className="text-2xl font-bold">
                        Rejoignez{' '}
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-500">
                          MOVA
                        </span>
                      </h2>
                      <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
                        Gagnez de l&apos;argent en conduisant ou en livrant avec la super-app
                        de mobilité africaine.
                      </p>
                    </div>
                  </div>

                  {/* Role Selection */}
                  <div>
                    <Label className="text-sm font-semibold flex items-center gap-2 mb-3">
                      <User className="h-4 w-4 text-emerald-600" />
                      Choisissez votre rôle
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(Object.entries(ROLE_CONFIG) as [DriverRole, typeof ROLE_CONFIG.chauffeur][]).map(
                        ([role, config]) => (
                          <motion.div
                            key={role}
                            whileTap={{ scale: 0.97 }}
                          >
                            <Card
                              className={`cursor-pointer transition-all duration-300 overflow-hidden ${
                                selectedRole === role
                                  ? 'ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/20'
                                  : 'hover:shadow-md'
                              }`}
                              onClick={() => setSelectedRole(role)}
                            >
                              <div
                                className={`relative bg-gradient-to-br ${config.gradient} flex items-center justify-center h-28`}
                              >
                                <motion.div
                                  className="text-white/90 relative z-10"
                                  animate={{
                                    scale: selectedRole === role ? 1.1 : 1,
                                  }}
                                >
                                  {config.icon}
                                </motion.div>
                                {selectedRole === role && (
                                  <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    className="absolute top-3 right-3 w-6 h-6 rounded-full bg-white/25 backdrop-blur-sm flex items-center justify-center"
                                  >
                                    <CheckCircle2 className="h-4 w-4 text-white" />
                                  </motion.div>
                                )}
                              </div>
                              <CardContent className="p-3">
                                <h3 className="font-semibold text-sm">{config.label}</h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {config.description}
                                </p>
                              </CardContent>
                            </Card>
                          </motion.div>
                        )
                      )}
                    </div>
                  </div>

                  {/* Requirements */}
                  <Card className="border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Info className="h-4 w-4 text-emerald-600" />
                        Conditions requises
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>Être âgé d&apos;au moins 21 ans</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>Permis de conduire valide (B ou supérieur)</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>Smartphone avec GPS activé</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>Compte Mobile Money actif</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>
                          {selectedRole === 'chauffeur'
                            ? 'Véhicule assuré en bon état'
                            : 'Moyen de locomotion (moto/vélo)'}
                        </span>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Benefits */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Star className="h-4 w-4 text-amber-500" />
                        Avantages MOVA
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                          <CreditCard className="h-4 w-4 text-emerald-500 shrink-0" />
                          <span className="text-xs">Paiement hebdomadaire</span>
                        </div>
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                          <Shield className="h-4 w-4 text-blue-500 shrink-0" />
                          <span className="text-xs">Assurance inclus</span>
                        </div>
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                          <MessageCircle className="h-4 w-4 text-purple-500 shrink-0" />
                          <span className="text-xs">Support 24h/24</span>
                        </div>
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                          <Star className="h-4 w-4 text-amber-500 shrink-0" />
                          <span className="text-xs">Bonus performance</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Button
                    className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-base font-semibold"
                    onClick={handleNext}
                  >
                    Commencer
                    <ChevronRight className="h-5 w-5 ml-2" />
                  </Button>
                </div>
              )}

              {/* ══════════════════════════════════════════════════════
                  STEP 2: INFORMATIONS PERSONNELLES
              ══════════════════════════════════════════════════════ */}
              {currentStep === 2 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-bold flex items-center gap-2">
                      <User className="h-5 w-5 text-emerald-600" />
                      Informations personnelles
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      Complétez votre profil pour continuer
                    </p>
                  </div>

                  <Card>
                    <CardContent className="p-4 space-y-4">
                      {/* Profile Photo */}
                      <div className="flex flex-col items-center gap-3">
                        <div className="relative group">
                          {personalInfo.profilePhotoPreview ? (
                            <div className="w-24 h-24 rounded-full overflow-hidden border-3 border-emerald-500 shadow-lg shadow-emerald-500/20">
                              
                              <img
                                src={personalInfo.profilePhotoPreview}
                                alt="Photo de profil"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center border-2 border-dashed border-muted-foreground/25">
                              <User className="h-8 w-8 text-muted-foreground" />
                            </div>
                          )}
                          <Button
                            size="icon"
                            className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg"
                            onClick={() => profilePhotoInputRef.current?.click()}
                          >
                            <Camera className="h-4 w-4" />
                          </Button>
                        </div>
                        <input
                          ref={profilePhotoInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) handleProfilePhoto(file)
                            e.target.value = ''
                          }}
                        />
                        <p className="text-xs text-muted-foreground">
                          Ajoutez une photo de profil
                        </p>
                      </div>

                      <Separator />

                      {/* Full Name */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Nom complet *
                        </Label>
                        <Input
                          placeholder="Ex: Mamadou Diallo"
                          value={personalInfo.fullName}
                          onChange={(e) =>
                            setPersonalInfo((prev) => ({
                              ...prev,
                              fullName: e.target.value,
                            }))
                          }
                          className="h-11 rounded-xl"
                        />
                      </div>

                      {/* Phone */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Numéro de téléphone *
                        </Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            type="tel"
                            placeholder="+224 6xx xx xx xx"
                            value={personalInfo.phone}
                            onChange={(e) =>
                              setPersonalInfo((prev) => ({
                                ...prev,
                                phone: e.target.value,
                              }))
                            }
                            className="h-11 rounded-xl pl-10"
                          />
                        </div>
                      </div>

                      {/* Date of Birth */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Date de naissance *
                        </Label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            type="date"
                            value={personalInfo.dateOfBirth}
                            max={new Date(
                              new Date().getFullYear() - 21,
                              new Date().getMonth(),
                              new Date().getDate()
                            )
                              .toISOString()
                              .split('T')[0]}
                            onChange={(e) =>
                              setPersonalInfo((prev) => ({
                                ...prev,
                                dateOfBirth: e.target.value,
                              }))
                            }
                            className="h-11 rounded-xl pl-10"
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          Vous devez avoir au moins 21 ans
                        </p>
                      </div>

                      {/* Zone / Commune */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Zone / Commune *
                        </Label>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Select
                            value={personalInfo.zone}
                            onValueChange={(v) =>
                              setPersonalInfo((prev) => ({
                                ...prev,
                                zone: v,
                              }))
                            }
                          >
                            <SelectTrigger className="h-11 rounded-xl pl-10">
                              <SelectValue placeholder="Sélectionnez votre commune" />
                            </SelectTrigger>
                            <SelectContent>
                              {CONAKRY_COMMUNES.map((commune) => (
                                <SelectItem key={commune} value={commune}>
                                  {commune}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Vehicle Type (for drivers) */}
                      {selectedRole === 'chauffeur' && (
                        <>
                          <Separator />
                          <div className="space-y-2">
                            <Label className="text-sm font-medium flex items-center gap-1.5">
                              <Car className="h-4 w-4 text-emerald-600" />
                              Type de véhicule
                            </Label>
                            <div className="grid grid-cols-2 gap-2">
                              {VEHICLE_TYPE_OPTIONS.map((option) => (
                                <motion.div
                                  key={option.value}
                                  whileTap={{ scale: 0.97 }}
                                >
                                  <Card
                                    className={`cursor-pointer transition-all p-3 ${
                                      personalInfo.vehicleType === option.value
                                        ? 'ring-2 ring-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
                                        : 'hover:bg-muted/50'
                                    }`}
                                    onClick={() =>
                                      setPersonalInfo((prev) => ({
                                        ...prev,
                                        vehicleType: option.value,
                                      }))
                                    }
                                  >
                                    <div className="flex items-center gap-2">
                                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                        personalInfo.vehicleType === option.value
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-muted text-muted-foreground'
                                      }`}>
                                        {option.icon}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold">{option.label}</p>
                                        <p className="text-[10px] text-muted-foreground truncate">
                                          {option.description}
                                        </p>
                                      </div>
                                    </div>
                                  </Card>
                                </motion.div>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>

                  {/* Navigation */}
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="flex-1 h-11"
                      onClick={goPrev}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Retour
                    </Button>
                    <Button
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 h-11"
                      onClick={handleNext}
                    >
                      Suivant
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}

              {/* ══════════════════════════════════════════════════════
                  STEP 3: DOCUMENTS REQUIS
              ══════════════════════════════════════════════════════ */}
              {currentStep === 3 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-bold flex items-center gap-2">
                      <FileText className="h-5 w-5 text-emerald-600" />
                      Documents requis
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      Téléchargez les documents nécessaires pour vérification
                    </p>
                  </div>

                  {/* Progress */}
                  <Card className="border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Documents téléchargés</span>
                        <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                          {uploadedDocs} / {totalRequiredDocs}
                        </span>
                      </div>
                      <Progress
                        value={(uploadedDocs / totalRequiredDocs) * 100}
                        className="h-2 bg-emerald-100 dark:bg-emerald-900/50"
                      />
                      {!allDocsUploaded && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Il reste {totalRequiredDocs - uploadedDocs} document(s) à télécharger
                        </p>
                      )}
                      {allDocsUploaded && (
                        <motion.div
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex items-center gap-1.5 mt-2 text-emerald-700 dark:text-emerald-400"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span className="text-xs font-medium">Tous les documents sont prêts</span>
                        </motion.div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Document Upload Areas */}
                  <div className="space-y-3">
                    {documents.map((doc, index) => (
                      <motion.div
                        key={`${selectedRole}-${doc.type}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <Badge
                            variant="outline"
                            className={`text-xs ${
                              doc.required
                                ? 'bg-red-50 text-red-600 border-red-200'
                                : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            {doc.required ? 'Obligatoire' : 'Optionnel'}
                          </Badge>
                          <span className="text-sm font-medium">{doc.label}</span>
                          {doc.file && getDocumentStatusBadge(doc.status)}
                        </div>
                        <FileUploadZone
                          label={doc.label}
                          description={doc.description}
                          file={doc.file}
                          preview={doc.preview}
                          uploading={doc.uploading}
                          error={doc.error}
                          onFileSelect={(file) => handleDocumentFile(index, file)}
                          onRemove={() => handleDocumentRemove(index)}
                        />
                      </motion.div>
                    ))}
                  </div>

                  {/* Info box */}
                  <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/20">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2">
                        <Shield className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                        <div className="text-xs text-muted-foreground space-y-1">
                          <p className="font-medium text-blue-700 dark:text-blue-400">
                            Sécurité de vos données
                          </p>
                          <p>
                            Vos documents sont chiffrés et stockés de manière sécurisée.
                            Ils sont uniquement utilisés pour la vérification de votre profil
                            et ne sont jamais partagés avec des tiers.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Navigation */}
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="flex-1 h-11"
                      onClick={goPrev}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Retour
                    </Button>
                    <Button
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 h-11"
                      onClick={handleNext}
                      disabled={!allDocsUploaded}
                    >
                      Suivant
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}

              {/* ══════════════════════════════════════════════════════
                  STEP 4: VÉHICULE (Drivers only)
              ══════════════════════════════════════════════════════ */}
              {currentStep === 4 && selectedRole === 'chauffeur' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-bold flex items-center gap-2">
                      <Car className="h-5 w-5 text-emerald-600" />
                      Informations du véhicule
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      Décrivez votre véhicule avec précision
                    </p>
                  </div>

                  <Card>
                    <CardContent className="p-4 space-y-4">
                      {/* Brand */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Marque *
                        </Label>
                        <Select
                          value={vehicleInfo.brand}
                          onValueChange={(v) =>
                            setVehicleInfo((prev) => ({ ...prev, brand: v }))
                          }
                        >
                          <SelectTrigger className="h-11 rounded-xl">
                            <SelectValue placeholder="Sélectionnez la marque" />
                          </SelectTrigger>
                          <SelectContent>
                            {VEHICLE_BRANDS.map((brand) => (
                              <SelectItem key={brand} value={brand}>
                                {brand === 'Other' ? 'Autre' : brand}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Model */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Modèle *
                        </Label>
                        <Input
                          placeholder="Ex: Corolla, Tucson, Ceed..."
                          value={vehicleInfo.model}
                          onChange={(e) =>
                            setVehicleInfo((prev) => ({
                              ...prev,
                              model: e.target.value,
                            }))
                          }
                          className="h-11 rounded-xl"
                        />
                      </div>

                      {/* Plate Number & Year */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Immatriculation *
                          </Label>
                          <Input
                            placeholder="Ex: AK-123-AB"
                            value={vehicleInfo.plateNumber}
                            onChange={(e) =>
                              setVehicleInfo((prev) => ({
                                ...prev,
                                plateNumber: e.target.value.toUpperCase(),
                              }))
                            }
                            className="h-11 rounded-xl uppercase"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm font-medium flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Année *
                          </Label>
                          <Select
                            value={vehicleInfo.year}
                            onValueChange={(v) =>
                              setVehicleInfo((prev) => ({ ...prev, year: v }))
                            }
                          >
                            <SelectTrigger className="h-11 rounded-xl">
                              <SelectValue placeholder="Année" />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from(
                                { length: VEHICLE_YEAR_MAX - VEHICLE_YEAR_MIN + 1 },
                                (_, i) => VEHICLE_YEAR_MAX - i
                              ).map((year) => (
                                <SelectItem key={year} value={year.toString()}>
                                  {year}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Color & Seats */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium flex items-center gap-1.5">
                            <Palette className="h-4 w-4 text-emerald-600" />
                            Couleur *
                          </Label>
                          <Select
                            value={vehicleInfo.color}
                            onValueChange={(v) =>
                              setVehicleInfo((prev) => ({ ...prev, color: v }))
                            }
                          >
                            <SelectTrigger className="h-11 rounded-xl">
                              <SelectValue placeholder="Couleur" />
                            </SelectTrigger>
                            <SelectContent>
                              {VEHICLE_COLORS.map((color) => (
                                <SelectItem key={color} value={color}>
                                  {color}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm font-medium flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Places
                          </Label>
                          <Select
                            value={vehicleInfo.seats}
                            onValueChange={(v) =>
                              setVehicleInfo((prev) => ({ ...prev, seats: v }))
                            }
                          >
                            <SelectTrigger className="h-11 rounded-xl">
                              <SelectValue placeholder="Places" />
                            </SelectTrigger>
                            <SelectContent>
                              {['2', '4', '5', '7', '8', '9', '12'].map((seats) => (
                                <SelectItem key={seats} value={seats}>
                                  {seats} place{seats !== '1' ? 's' : ''}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Vehicle Photos */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <Label className="text-sm font-semibold flex items-center gap-2">
                        <ImageIcon className="h-4 w-4 text-emerald-600" />
                        Photos du véhicule
                      </Label>
                      <span className="text-xs text-muted-foreground">
                        {vehiclePhotosUploaded}/4
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {vehicleInfo.photos.map((photo, index) => (
                        <PhotoUploadZone
                          key={photo.key}
                          label={photo.label}
                          preview={photo.preview}
                          uploading={photo.uploading}
                          onFileSelect={(file) => handleVehiclePhoto(index, file)}
                          onRemove={() => handleVehiclePhotoRemove(index)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Navigation */}
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="flex-1 h-11"
                      onClick={goPrev}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Retour
                    </Button>
                    <Button
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 h-11"
                      onClick={handleNext}
                    >
                      Suivant
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}

              {/* ══════════════════════════════════════════════════════
                  STEP 5: VÉRIFICATION / SUMMARY
              ══════════════════════════════════════════════════════ */}
              {currentStep === 5 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-bold flex items-center gap-2">
                      <ClipboardList className="h-5 w-5 text-emerald-600" />
                      Récapitulatif
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      Vérifiez vos informations avant de soumettre votre dossier
                    </p>
                  </div>

                  {/* Personal Info Summary */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <User className="h-4 w-4 text-emerald-600" />
                        Informations personnelles
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Nom complet</span>
                        <span className="text-sm font-medium">{personalInfo.fullName}</span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Téléphone</span>
                        <span className="text-sm font-medium">{personalInfo.phone}</span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Date de naissance</span>
                        <span className="text-sm font-medium">
                          {personalInfo.dateOfBirth
                            ? new Date(personalInfo.dateOfBirth).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              })
                            : '—'}
                        </span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Zone</span>
                        <span className="text-sm font-medium">{personalInfo.zone}</span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Rôle</span>
                        <Badge
                          className={`text-xs ${
                            selectedRole === 'chauffeur'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {ROLE_CONFIG[selectedRole].label}
                        </Badge>
                      </div>
                      {selectedRole === 'chauffeur' && (
                        <>
                          <Separator />
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">Type de véhicule</span>
                            <Badge variant="outline" className="text-xs">
                              {VEHICLE_TYPE_OPTIONS.find((v) => v.value === personalInfo.vehicleType)?.label || personalInfo.vehicleType}
                            </Badge>
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>

                  {/* Documents Summary */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <FileText className="h-4 w-4 text-emerald-600" />
                        Documents ({uploadedDocs}/{totalRequiredDocs})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {documents.map((doc) => (
                        <div
                          key={doc.type}
                          className="flex items-center justify-between py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            {doc.file ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-amber-500" />
                            )}
                            <span className="text-sm">{doc.label}</span>
                          </div>
                          {doc.file ? (
                            <span className="text-xs text-muted-foreground">
                              {formatFileSize(doc.file.size)}
                            </span>
                          ) : (
                            <Badge variant="outline" className="text-xs text-amber-600">
                              Manquant
                            </Badge>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Vehicle Summary (for drivers) */}
                  {selectedRole === 'chauffeur' && (
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Car className="h-4 w-4 text-emerald-600" />
                          Véhicule
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Véhicule</span>
                          <span className="text-sm font-medium">
                            {vehicleInfo.brand} {vehicleInfo.model}
                          </span>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Immatriculation</span>
                          <span className="text-sm font-medium">{vehicleInfo.plateNumber}</span>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Année</span>
                          <span className="text-sm font-medium">{vehicleInfo.year}</span>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Couleur</span>
                          <div className="flex items-center gap-1.5">
                            <div className="w-3 h-3 rounded-full border border-border" />
                            <span className="text-sm font-medium">{vehicleInfo.color}</span>
                          </div>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Places</span>
                          <span className="text-sm font-medium">{vehicleInfo.seats} places</span>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Photos</span>
                          <span className={`text-sm font-medium ${
                            allVehiclePhotos ? 'text-emerald-600' : 'text-amber-600'
                          }`}>
                            {vehiclePhotosUploaded}/4 photos
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Warning if missing items */}
                  {!allDocsUploaded && (
                    <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                          <p className="text-xs text-amber-700 dark:text-amber-400">
                            Certains documents requis sont manquants. Retournez à l&apos;étape
                            Documents pour les télécharger.
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Terms */}
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-muted/50 border">
                    <input
                      type="checkbox"
                      id="onboarding-terms"
                      className="mt-1 h-4 w-4 rounded border-border text-emerald-600 focus:ring-emerald-500"
                      defaultChecked={false}
                      onChange={(e) => {
                        const submitBtn = document.getElementById('submit-onboarding-btn') as HTMLButtonElement | null
                        if (submitBtn) {
                          submitBtn.disabled = !e.target.checked
                        }
                      }}
                    />
                    <Label
                      htmlFor="onboarding-terms"
                      className="text-xs text-muted-foreground leading-relaxed cursor-pointer"
                    >
                      Je certifie que toutes les informations fournies sont exactes et à jour.
                      J&apos;accepte les conditions générales de MOVA et la politique de
                      confidentialité. Je comprends que toute fausse déclaration entraînera
                      le rejet de ma candidature.
                    </Label>
                  </div>

                  {/* Navigation */}
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="flex-1 h-11"
                      onClick={goPrev}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Retour
                    </Button>
                    <Button
                      id="submit-onboarding-btn"
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 h-11 font-semibold"
                      disabled={true}
                      onClick={handleSubmit}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Soumission...
                        </>
                      ) : (
                        <>
                          <BadgeCheck className="h-4 w-4 mr-2" />
                          Soumettre pour validation
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}

              {/* ══════════════════════════════════════════════════════
                  STEP 6: CONFIRMATION
              ══════════════════════════════════════════════════════ */}
              {currentStep === 6 && (
                <div className="space-y-5">
                  {/* Success Animation */}
                  <div className="text-center py-8 space-y-4">
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        type: 'spring',
                        stiffness: 200,
                        damping: 12,
                        delay: 0.2,
                      }}
                      className="w-28 h-28 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center"
                    >
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          type: 'spring',
                          stiffness: 300,
                          damping: 15,
                          delay: 0.5,
                        }}
                      >
                        <CircleCheckBig className="h-14 w-14 text-emerald-600" />
                      </motion.div>
                    </motion.div>

                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.7 }}
                    >
                      <h2 className="text-2xl font-bold">
                        Dossier soumis !
                      </h2>
                      <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
                        Votre dossier est en cours de vérification. Notre équipe
                        examinera vos documents dans les plus brefs délais.
                      </p>
                    </motion.div>
                  </div>

                  {/* Status Card */}
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.9 }}
                  >
                    <Card className="border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20">
                      <CardContent className="p-5 space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
                            <Clock className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold">
                              Vérification en cours
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Délai estimé : 24 à 48 heures
                            </p>
                          </div>
                        </div>

                        <Separator />

                        <div className="space-y-2.5">
                          <div className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span>Dossier reçu avec succès</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4 shrink-0" />
                            <span>Vérification des documents</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4 shrink-0" />
                            <span>Validation du véhicule</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4 shrink-0" />
                            <span>Activation du compte</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>

                  {/* What happens next */}
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 1.1 }}
                  >
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Info className="h-4 w-4 text-emerald-600" />
                          Que se passe-t-il ensuite ?
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="flex items-start gap-2">
                          <span className="text-xs font-bold text-emerald-600 mt-0.5 shrink-0">1</span>
                          <p className="text-xs text-muted-foreground">
                            Notre équipe vérifie vos documents et votre dossier
                          </p>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-xs font-bold text-emerald-600 mt-0.5 shrink-0">2</span>
                          <p className="text-xs text-muted-foreground">
                            Vous recevez une notification par SMS et dans l&apos;application
                          </p>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-xs font-bold text-emerald-600 mt-0.5 shrink-0">3</span>
                          <p className="text-xs text-muted-foreground">
                            Si votre dossier est approuvé, vous pouvez commencer à recevoir
                            des courses immédiatement
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>

                  {/* Notification settings hint */}
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 1.3 }}
                  >
                    <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/20">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-2">
                          <Mail className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                          <div className="text-xs text-muted-foreground space-y-1">
                            <p className="font-medium text-blue-700 dark:text-blue-400">
                              Restez informé
                            </p>
                            <p>
                              Activez les notifications push pour suivre l&apos;avancement
                              de votre vérification en temps réel.
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>

                  {/* Actions */}
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 1.5 }}
                    className="space-y-3"
                  >
                    <Button
                      className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-base font-semibold"
                      onClick={() => setView('hub')}
                    >
                      <Home className="h-5 w-5 mr-2" />
                      Retour à l&apos;accueil
                    </Button>

                    <div className="text-center space-y-1">
                      <p className="text-xs text-muted-foreground">
                        Une question sur votre inscription ?
                      </p>
                      <Button
                        variant="link"
                        className="text-emerald-600 text-sm p-0 h-auto"
                        onClick={() => setView('support')}
                      >
                        <MessageCircle className="h-4 w-4 mr-1" />
                        Contacter le support
                      </Button>
                    </div>
                  </motion.div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </ScrollArea>

      {/* ── Bottom Action Bar (for steps 1-4) ── */}
      {currentStep >= 1 && currentStep <= 4 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 mova-glass border-t border-border/50">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="text-muted-foreground"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Retour
            </Button>
            <div className="text-xs text-muted-foreground">
              {currentStep} / {selectedRole === 'coursier' && currentStep >= 4 ? 5 : 6}
            </div>
            <Button
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleNext}
              disabled={
                (currentStep === 3 && !allDocsUploaded)
              }
            >
              {currentStep === 4 && selectedRole === 'chauffeur'
                ? 'Vérifier'
                : 'Suivant'}
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
