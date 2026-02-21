'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  FiMapPin,
  FiCalendar,
  FiClock,
  FiDollarSign,
  FiStar,
  FiCheck,
  FiAlertCircle,
  FiChevronDown,
  FiChevronUp,
  FiSend,
  FiSearch,
  FiX,
  FiArrowRight,
} from 'react-icons/fi'
import {
  MdFlight,
  MdHotel,
  MdLocationOn,
  MdStarRate,
  MdStarBorder,
  MdFlightTakeoff,
  MdFlightLand,
  MdLocalOffer,
} from 'react-icons/md'
import { HiOutlineGlobeAlt, HiOutlineClipboardList } from 'react-icons/hi'
import { BiTrip } from 'react-icons/bi'

// ============================================================
// Types
// ============================================================

interface ReturnFlight {
  flight_number: string
  departure_time: string
  arrival_time: string
  duration: string
  layovers: number
}

interface FlightInfo {
  airline: string
  flight_number: string
  departure_city: string
  arrival_city: string
  departure_time: string
  arrival_time: string
  duration: string
  layovers: number
  price: number
  class: string
  return_flight?: ReturnFlight
}

interface HotelInfo {
  name: string
  star_rating: number
  review_score: number
  distance_miles: number
  address: string
  nightly_rate: number
  total_cost: number
  amenities: string[]
}

interface Itinerary {
  rank: number
  flight: FlightInfo
  hotel: HotelInfo
  total_cost: number
  value_score: number
  recommendation: string
}

interface TravelWindow {
  earliest_departure: string
  latest_return: string
  total_days: number
}

interface CalendarConflict {
  date: string
  event: string
  time: string
}

interface TripSearchResult {
  itineraries: Itinerary[]
  travel_window: TravelWindow | null
  calendar_conflicts: CalendarConflict[]
  summary: string
}

interface ConfirmedTrip {
  id: string
  destination: string
  startDate: string
  endDate: string
  totalCost: number
  status: string
  itinerary: Itinerary
  confirmedAt: string
}

// ============================================================
// Constants
// ============================================================

const MANAGER_AGENT_ID = '6999634a0fc64800c899bbaf'

const LOADING_STEPS = [
  'Checking your calendar...',
  'Searching flights...',
  'Finding hotels...',
  'Ranking itineraries...',
]

const RANK_LABELS: Record<number, { label: string; color: string }> = {
  1: { label: 'Best Value', color: 'bg-emerald-600 text-white' },
  2: { label: 'Runner Up', color: 'bg-sky-600 text-white' },
  3: { label: 'Budget Friendly', color: 'bg-amber-600 text-white' },
}

// ============================================================
// Sample Data
// ============================================================

const SAMPLE_FORM = {
  destination: 'San Francisco, CA',
  meetingAddress: '123 Market Street, San Francisco, CA 94105',
  startDate: '2025-03-15',
  endDate: '2025-03-19',
  budgetMin: '150',
  budgetMax: '350',
  minStars: 4,
}

const SAMPLE_RESULTS: TripSearchResult = {
  itineraries: [
    {
      rank: 1,
      flight: {
        airline: 'United Airlines',
        flight_number: 'UA 1234',
        departure_city: 'New York (JFK)',
        arrival_city: 'San Francisco (SFO)',
        departure_time: '2025-03-15 08:00 AM',
        arrival_time: '2025-03-15 11:30 AM',
        duration: '5h 30m',
        layovers: 0,
        price: 389,
        class: 'Economy Plus',
        return_flight: {
          flight_number: 'UA 5678',
          departure_time: '2025-03-19 06:00 PM',
          arrival_time: '2025-03-20 02:15 AM',
          duration: '5h 15m',
          layovers: 0,
        },
      },
      hotel: {
        name: 'The Marker San Francisco',
        star_rating: 4,
        review_score: 8.7,
        distance_miles: 0.3,
        address: '501 Geary Street, San Francisco, CA',
        nightly_rate: 249,
        total_cost: 996,
        amenities: ['Free WiFi', 'Fitness Center', 'Rooftop Bar', 'Business Center', 'Room Service'],
      },
      total_cost: 1774,
      value_score: 92,
      recommendation: 'Excellent combination of direct flights and a top-rated hotel just 0.3 miles from your meeting. Best overall value with premium amenities.',
    },
    {
      rank: 2,
      flight: {
        airline: 'Delta Air Lines',
        flight_number: 'DL 2345',
        departure_city: 'New York (JFK)',
        arrival_city: 'San Francisco (SFO)',
        departure_time: '2025-03-15 10:15 AM',
        arrival_time: '2025-03-15 02:00 PM',
        duration: '5h 45m',
        layovers: 0,
        price: 425,
        class: 'Economy',
        return_flight: {
          flight_number: 'DL 6789',
          departure_time: '2025-03-19 04:30 PM',
          arrival_time: '2025-03-20 12:45 AM',
          duration: '5h 15m',
          layovers: 0,
        },
      },
      hotel: {
        name: 'Hotel Nikko San Francisco',
        star_rating: 4,
        review_score: 8.4,
        distance_miles: 0.5,
        address: '222 Mason Street, San Francisco, CA',
        nightly_rate: 289,
        total_cost: 1156,
        amenities: ['Pool', 'Spa', 'Free WiFi', 'Restaurant', 'Concierge'],
      },
      total_cost: 2006,
      value_score: 85,
      recommendation: 'Premium hotel with pool and spa. Slightly higher price but excellent comfort for extended stays.',
    },
    {
      rank: 3,
      flight: {
        airline: 'JetBlue',
        flight_number: 'B6 3456',
        departure_city: 'New York (JFK)',
        arrival_city: 'San Francisco (SFO)',
        departure_time: '2025-03-15 06:30 AM',
        arrival_time: '2025-03-15 10:45 AM',
        duration: '6h 15m',
        layovers: 1,
        price: 275,
        class: 'Economy',
        return_flight: {
          flight_number: 'B6 7890',
          departure_time: '2025-03-19 07:00 PM',
          arrival_time: '2025-03-20 03:30 AM',
          duration: '5h 30m',
          layovers: 0,
        },
      },
      hotel: {
        name: 'Chancellor Hotel on Union Square',
        star_rating: 3,
        review_score: 7.9,
        distance_miles: 0.4,
        address: '433 Powell Street, San Francisco, CA',
        nightly_rate: 179,
        total_cost: 716,
        amenities: ['Free WiFi', 'Restaurant', '24-Hour Front Desk'],
      },
      total_cost: 1266,
      value_score: 78,
      recommendation: 'Most affordable option with one layover on outbound. Great location near Union Square.',
    },
  ],
  travel_window: {
    earliest_departure: '2025-03-15',
    latest_return: '2025-03-19',
    total_days: 4,
  },
  calendar_conflicts: [
    {
      date: '2025-03-17',
      event: 'Team Standup',
      time: '9:00 AM - 9:30 AM EST',
    },
    {
      date: '2025-03-18',
      event: 'Quarterly Review',
      time: '2:00 PM - 3:00 PM EST',
    },
  ],
  summary: 'Found 3 itineraries for your 4-day business trip to San Francisco. Your calendar has 2 minor conflicts that can likely be joined remotely. The Best Value option (UA 1234 + The Marker) offers the ideal balance of convenience and cost at $1,774 total.',
}

const SAMPLE_TRIPS: ConfirmedTrip[] = [
  {
    id: 'TRP-20250215-A1B2',
    destination: 'Chicago, IL',
    startDate: '2025-02-20',
    endDate: '2025-02-22',
    totalCost: 1245,
    status: 'Upcoming',
    itinerary: {
      rank: 1,
      flight: {
        airline: 'American Airlines',
        flight_number: 'AA 1122',
        departure_city: 'New York (JFK)',
        arrival_city: 'Chicago (ORD)',
        departure_time: '2025-02-20 07:00 AM',
        arrival_time: '2025-02-20 09:00 AM',
        duration: '2h 50m',
        layovers: 0,
        price: 310,
        class: 'Economy',
        return_flight: {
          flight_number: 'AA 3344',
          departure_time: '2025-02-22 05:00 PM',
          arrival_time: '2025-02-22 09:00 PM',
          duration: '2h 45m',
          layovers: 0,
        },
      },
      hotel: {
        name: 'Palmer House Hilton',
        star_rating: 4,
        review_score: 8.2,
        distance_miles: 0.6,
        address: '17 E Monroe St, Chicago, IL',
        nightly_rate: 215,
        total_cost: 430,
        amenities: ['Pool', 'Fitness Center', 'Free WiFi', 'Business Center'],
      },
      total_cost: 1245,
      value_score: 88,
      recommendation: 'Great deal for a quick Chicago trip with direct flights and a classic downtown hotel.',
    },
    confirmedAt: '2025-02-10T14:30:00Z',
  },
]

// ============================================================
// Helpers
// ============================================================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function generateRefId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = 'TRP-'
  const now = new Date()
  result += `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-`
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

function formatCurrency(amount: number | undefined | null): string {
  if (amount == null || isNaN(amount)) return '$0'
  return `$${amount.toLocaleString()}`
}

function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return 'N/A'
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return dateStr
  }
}

// ============================================================
// Sub-components (defined inline, not exported)
// ============================================================

function StarRating({
  rating,
  interactive,
  onRate,
}: {
  rating: number
  interactive?: boolean
  onRate?: (r: number) => void
}) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => interactive && onRate?.(star)}
          className={interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'}
        >
          {star <= rating ? (
            <MdStarRate className="w-5 h-5 text-amber-400" />
          ) : (
            <MdStarBorder className="w-5 h-5 text-muted-foreground" />
          )}
        </button>
      ))}
    </div>
  )
}

function LoadingIndicator({ step }: { step: number }) {
  return (
    <div className="space-y-8 py-8">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-4 border-muted flex items-center justify-center">
            <div className="w-12 h-12 rounded-full border-4 border-t-emerald-500 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
          </div>
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground">{LOADING_STEPS[step % LOADING_STEPS.length]}</p>
          <p className="text-sm text-muted-foreground mt-1">This may take a moment</p>
        </div>
        <div className="flex gap-2 mt-2">
          {LOADING_STEPS.map((s, i) => (
            <div
              key={i}
              className={`h-1.5 w-8 rounded-full transition-all duration-500 ${i <= step ? 'bg-emerald-500' : 'bg-muted'}`}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="bg-card border-border">
            <CardContent className="p-6 space-y-4">
              <Skeleton className="h-6 w-24 bg-muted" />
              <Skeleton className="h-4 w-full bg-muted" />
              <Skeleton className="h-4 w-3/4 bg-muted" />
              <Separator className="my-3" />
              <Skeleton className="h-4 w-full bg-muted" />
              <Skeleton className="h-4 w-2/3 bg-muted" />
              <Separator className="my-3" />
              <Skeleton className="h-8 w-28 bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

function ItineraryCard({
  itinerary,
  onBook,
}: {
  itinerary: Itinerary
  onBook: (it: Itinerary) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const flight = itinerary?.flight
  const hotel = itinerary?.hotel
  const rankInfo = RANK_LABELS[itinerary?.rank ?? 0] ?? { label: `Option ${itinerary?.rank ?? '?'}`, color: 'bg-secondary text-secondary-foreground' }

  return (
    <Card className="bg-card border-border hover:border-emerald-700/50 transition-all duration-300 hover:shadow-lg hover:shadow-emerald-900/20 overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <Badge className={`${rankInfo.color} text-xs font-semibold px-3 py-1`}>{rankInfo.label}</Badge>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Value</span>
            <Badge variant="outline" className="border-emerald-600 text-emerald-400 font-mono text-sm">
              {itinerary?.value_score ?? 0}/100
            </Badge>
          </div>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-bold font-mono text-foreground">{formatCurrency(itinerary?.total_cost)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Total trip cost</p>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        {/* Flight Section */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <MdFlight className="w-4 h-4 text-emerald-400" />
            <span>Flight</span>
            <span className="ml-auto font-mono text-emerald-400">{formatCurrency(flight?.price)}</span>
          </div>
          <div className="bg-secondary/50 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{flight?.airline ?? 'N/A'}</span>
              <span className="text-xs font-mono text-muted-foreground">{flight?.flight_number ?? ''}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <MdFlightTakeoff className="w-3.5 h-3.5" />
              <span>{flight?.departure_city ?? ''}</span>
              <FiArrowRight className="w-3 h-3" />
              <MdFlightLand className="w-3.5 h-3.5" />
              <span>{flight?.arrival_city ?? ''}</span>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <FiClock className="w-3 h-3" />
                {flight?.duration ?? 'N/A'}
              </span>
              <span>{(flight?.layovers ?? 0) === 0 ? 'Direct' : `${flight?.layovers} stop${(flight?.layovers ?? 0) > 1 ? 's' : ''}`}</span>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">{flight?.class ?? 'Economy'}</Badge>
            </div>
          </div>
        </div>

        {/* Hotel Section */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <MdHotel className="w-4 h-4 text-emerald-400" />
            <span>Hotel</span>
            <span className="ml-auto font-mono text-emerald-400">{formatCurrency(hotel?.total_cost)}</span>
          </div>
          <div className="bg-secondary/50 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{hotel?.name ?? 'N/A'}</span>
              <span className="text-xs font-mono text-muted-foreground">{formatCurrency(hotel?.nightly_rate)}/night</span>
            </div>
            <div className="flex items-center gap-3">
              <StarRating rating={hotel?.star_rating ?? 0} />
              <Badge variant="outline" className="text-xs text-emerald-400 border-emerald-700">{hotel?.review_score ?? 'N/A'}/10</Badge>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MdLocationOn className="w-3.5 h-3.5" />
              <span>{hotel?.distance_miles ?? '?'} mi from meeting</span>
            </div>
          </div>
        </div>

        {/* Expandable Details */}
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 transition-colors w-full"
        >
          {expanded ? <FiChevronUp className="w-3.5 h-3.5" /> : <FiChevronDown className="w-3.5 h-3.5" />}
          <span>{expanded ? 'Hide details' : 'Show details'}</span>
        </button>

        {expanded && (
          <div className="space-y-3 text-xs animate-in fade-in duration-200">
            {/* Return flight */}
            {flight?.return_flight && (
              <div className="bg-secondary/30 rounded-lg p-3 space-y-1">
                <p className="font-semibold text-muted-foreground">Return Flight</p>
                <p className="font-mono">{flight.return_flight.flight_number ?? ''}</p>
                <p className="text-muted-foreground">{flight.return_flight.departure_time ?? ''} - {flight.return_flight.arrival_time ?? ''}</p>
                <p className="text-muted-foreground">
                  {flight.return_flight.duration ?? ''} | {(flight.return_flight.layovers ?? 0) === 0 ? 'Direct' : `${flight.return_flight.layovers} stop(s)`}
                </p>
              </div>
            )}

            {/* Hotel address and amenities */}
            <div className="bg-secondary/30 rounded-lg p-3 space-y-2">
              <p className="font-semibold text-muted-foreground">Hotel Address</p>
              <p>{hotel?.address ?? 'N/A'}</p>
              <p className="font-semibold text-muted-foreground mt-2">Amenities</p>
              <div className="flex flex-wrap gap-1.5">
                {Array.isArray(hotel?.amenities) &&
                  hotel.amenities.map((a, idx) => (
                    <Badge key={idx} variant="outline" className="text-[10px] border-border">
                      {a}
                    </Badge>
                  ))}
              </div>
            </div>

            {/* Recommendation */}
            {itinerary?.recommendation && (
              <div className="bg-emerald-900/20 border border-emerald-800/30 rounded-lg p-3">
                <p className="font-semibold text-emerald-400 mb-1">Recommendation</p>
                <p className="text-muted-foreground leading-relaxed">{itinerary.recommendation}</p>
              </div>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter className="pt-0 px-6 pb-6">
        <Button
          onClick={() => onBook(itinerary)}
          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
        >
          <FiCheck className="w-4 h-4 mr-2" />
          Confirm Booking
        </Button>
      </CardFooter>
    </Card>
  )
}

function TripCard({
  trip,
  defaultExpanded,
}: {
  trip: ConfirmedTrip
  defaultExpanded?: boolean
}) {
  const [expanded, setExpanded] = useState(defaultExpanded ?? false)

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4">
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="w-full text-left"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-900/40 flex items-center justify-center">
                <HiOutlineGlobeAlt className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="font-semibold text-sm text-foreground">{trip?.destination ?? 'Unknown'}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(trip?.startDate)} - {formatDate(trip?.endDate)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge
                variant="outline"
                className={trip?.status === 'Upcoming' ? 'border-emerald-600 text-emerald-400 text-xs' : 'border-border text-muted-foreground text-xs'}
              >
                {trip?.status ?? 'Unknown'}
              </Badge>
              <span className="font-mono font-semibold text-sm">{formatCurrency(trip?.totalCost)}</span>
              {expanded ? (
                <FiChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <FiChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
          </div>
        </button>

        {expanded && trip?.itinerary && (
          <div className="mt-4 pt-4 border-t border-border space-y-3 text-xs animate-in fade-in duration-200">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="font-semibold text-muted-foreground flex items-center gap-1">
                  <MdFlight className="w-3.5 h-3.5" /> Flight
                </p>
                <p>{trip.itinerary.flight?.airline ?? ''} ({trip.itinerary.flight?.flight_number ?? ''})</p>
                <p className="text-muted-foreground">{trip.itinerary.flight?.duration ?? ''} | {(trip.itinerary.flight?.layovers ?? 0) === 0 ? 'Direct' : `${trip.itinerary.flight?.layovers} stop(s)`}</p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-muted-foreground flex items-center gap-1">
                  <MdHotel className="w-3.5 h-3.5" /> Hotel
                </p>
                <p>{trip.itinerary.hotel?.name ?? ''}</p>
                <p className="text-muted-foreground">{formatCurrency(trip.itinerary.hotel?.nightly_rate)}/night</p>
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground">
              Ref: {trip?.id ?? 'N/A'} | Confirmed: {formatDate(trip?.confirmedAt)}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================
// Error Boundary
// ============================================================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// Main Page
// ============================================================

export default function Page() {
  // Navigation
  const [activeSection, setActiveSection] = useState<'planner' | 'trips'>('planner')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Form state
  const [destination, setDestination] = useState('')
  const [meetingAddress, setMeetingAddress] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [budgetMin, setBudgetMin] = useState('')
  const [budgetMax, setBudgetMax] = useState('')
  const [minStars, setMinStars] = useState(3)

  // Sample data toggle
  const [showSample, setShowSample] = useState(false)

  // Search state
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<TripSearchResult | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Booking state
  const [selectedItinerary, setSelectedItinerary] = useState<Itinerary | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [bookingSuccess, setBookingSuccess] = useState(false)
  const [bookingRef, setBookingRef] = useState('')

  // Trips state
  const [confirmedTrips, setConfirmedTrips] = useState<ConfirmedTrip[]>([])

  // Loading step animation
  useEffect(() => {
    if (!loading) return
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % LOADING_STEPS.length)
    }, 2000)
    return () => clearInterval(interval)
  }, [loading])

  // Apply sample data
  useEffect(() => {
    if (showSample) {
      setDestination(SAMPLE_FORM.destination)
      setMeetingAddress(SAMPLE_FORM.meetingAddress)
      setStartDate(SAMPLE_FORM.startDate)
      setEndDate(SAMPLE_FORM.endDate)
      setBudgetMin(SAMPLE_FORM.budgetMin)
      setBudgetMax(SAMPLE_FORM.budgetMax)
      setMinStars(SAMPLE_FORM.minStars)
      setResults(SAMPLE_RESULTS)
      setConfirmedTrips(SAMPLE_TRIPS)
      setError(null)
    } else {
      setDestination('')
      setMeetingAddress('')
      setStartDate('')
      setEndDate('')
      setBudgetMin('')
      setBudgetMax('')
      setMinStars(3)
      setResults(null)
      setConfirmedTrips([])
      setError(null)
    }
  }, [showSample])

  // Handle search
  const handleSearch = useCallback(async () => {
    if (!destination.trim()) {
      setError('Please enter a destination city.')
      return
    }
    if (!startDate || !endDate) {
      setError('Please select travel dates.')
      return
    }

    setError(null)
    setResults(null)
    setLoading(true)
    setLoadingStep(0)
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const budgetStr = budgetMin || budgetMax
        ? `\n- Budget: ${budgetMin ? `$${budgetMin}` : 'any'} - ${budgetMax ? `$${budgetMax}` : 'any'} per night`
        : ''

      const message = `Plan a business trip with these details:
- Destination: ${destination}
- Meeting Address: ${meetingAddress || 'Not specified'}
- Travel Dates: ${startDate} to ${endDate}${budgetStr}
- Minimum Star Rating: ${minStars}
Please check my calendar, find flights, and search for hotels. Return the top 3 itineraries.`

      const result = await callAIAgent(message, MANAGER_AGENT_ID)

      if (result.success && result.response) {
        const data = result.response?.result
        const itineraries = Array.isArray(data?.itineraries) ? data.itineraries : []
        const conflicts = Array.isArray(data?.calendar_conflicts) ? data.calendar_conflicts : []
        const travelWindow = data?.travel_window ?? null
        const summary = typeof data?.summary === 'string' ? data.summary : ''

        if (itineraries.length === 0) {
          // If no itineraries but we got text, try to show it
          const text = data?.text ?? result.response?.message ?? ''
          if (text) {
            setResults({
              itineraries: [],
              travel_window: travelWindow,
              calendar_conflicts: conflicts,
              summary: text,
            })
          } else {
            setError('No itineraries found. Try adjusting your search criteria.')
          }
        } else {
          setResults({
            itineraries,
            travel_window: travelWindow,
            calendar_conflicts: conflicts,
            summary,
          })
        }
      } else {
        setError(result.error ?? 'Something went wrong. Please try again.')
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [destination, meetingAddress, startDate, endDate, budgetMin, budgetMax, minStars])

  // Handle booking
  const handleBook = useCallback((itinerary: Itinerary) => {
    setSelectedItinerary(itinerary)
    setBookingSuccess(false)
    setBookingRef('')
    setModalOpen(true)
  }, [])

  const handleConfirmBooking = useCallback(() => {
    if (!selectedItinerary) return
    const ref = generateRefId()
    setBookingRef(ref)

    const newTrip: ConfirmedTrip = {
      id: ref,
      destination,
      startDate,
      endDate,
      totalCost: selectedItinerary.total_cost ?? 0,
      status: 'Upcoming',
      itinerary: selectedItinerary,
      confirmedAt: new Date().toISOString(),
    }

    setConfirmedTrips((prev) => [newTrip, ...prev])
    setBookingSuccess(true)
  }, [selectedItinerary, destination, startDate, endDate])

  const itineraries = Array.isArray(results?.itineraries) ? results.itineraries : []
  const conflicts = Array.isArray(results?.calendar_conflicts) ? results.calendar_conflicts : []
  const travelWindow = results?.travel_window ?? null

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <aside className={`${sidebarCollapsed ? 'w-16' : 'w-64'} flex-shrink-0 border-r border-border bg-[hsl(160,30%,5%)] flex flex-col transition-all duration-300`}>
          {/* Logo */}
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center flex-shrink-0">
                <HiOutlineGlobeAlt className="w-5 h-5 text-white" />
              </div>
              {!sidebarCollapsed && (
                <div>
                  <h1 className="font-bold text-sm text-foreground tracking-tight">Travel Concierge</h1>
                  <p className="text-[10px] text-muted-foreground">AI-Powered Trip Planning</p>
                </div>
              )}
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 p-3 space-y-1">
            <button
              type="button"
              onClick={() => setActiveSection('planner')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${activeSection === 'planner' ? 'bg-emerald-900/40 text-emerald-400' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'}`}
            >
              <FiSearch className="w-4 h-4 flex-shrink-0" />
              {!sidebarCollapsed && <span>Trip Planner</span>}
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('trips')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${activeSection === 'trips' ? 'bg-emerald-900/40 text-emerald-400' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'}`}
            >
              <BiTrip className="w-4 h-4 flex-shrink-0" />
              {!sidebarCollapsed && <span>My Trips</span>}
              {!sidebarCollapsed && confirmedTrips.length > 0 && (
                <Badge variant="outline" className="ml-auto text-[10px] border-emerald-700 text-emerald-400 px-1.5">
                  {confirmedTrips.length}
                </Badge>
              )}
            </button>
          </nav>

          {/* Sidebar toggle */}
          <div className="p-3 border-t border-border">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
            >
              {sidebarCollapsed ? <FiArrowRight className="w-3.5 h-3.5" /> : <FiX className="w-3.5 h-3.5" />}
              {!sidebarCollapsed && <span>Collapse</span>}
            </button>
          </div>

          {/* Agent info */}
          {!sidebarCollapsed && (
            <div className="p-3 border-t border-border">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Agents</p>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === MANAGER_AGENT_ID ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/30'}`} />
                  <span className="text-[10px] text-muted-foreground">Travel Coordinator</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId ? 'bg-emerald-400/60 animate-pulse' : 'bg-muted-foreground/30'}`} />
                  <span className="text-[10px] text-muted-foreground">Calendar Agent</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId ? 'bg-emerald-400/60 animate-pulse' : 'bg-muted-foreground/30'}`} />
                  <span className="text-[10px] text-muted-foreground">Flight Search Agent</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId ? 'bg-emerald-400/60 animate-pulse' : 'bg-muted-foreground/30'}`} />
                  <span className="text-[10px] text-muted-foreground">Hotel Search Agent</span>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Header */}
          <header className="flex-shrink-0 border-b border-border bg-card/50 px-6 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="font-semibold text-foreground">
                  {activeSection === 'planner' ? 'Trip Planner' : 'My Trips'}
                </h2>
                {activeSection === 'planner' && (
                  <Badge variant="outline" className="text-[10px] border-emerald-700 text-emerald-400">
                    <FiCalendar className="w-3 h-3 mr-1" />
                    Calendar Connected
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                  Sample Data
                </Label>
                <Switch
                  id="sample-toggle"
                  checked={showSample}
                  onCheckedChange={setShowSample}
                />
              </div>
            </div>
          </header>

          {/* Scrollable Content */}
          <ScrollArea className="flex-1">
            <div className="p-6">
              {/* ==================== TRIP PLANNER ==================== */}
              {activeSection === 'planner' && (
                <div className="max-w-6xl mx-auto space-y-6">
                  {/* Search Form */}
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <FiMapPin className="w-5 h-5 text-emerald-400" />
                        Plan Your Business Trip
                      </CardTitle>
                      <CardDescription className="text-muted-foreground">
                        Enter your trip details and we will find the best flight + hotel combinations, check your calendar for conflicts, and rank the options.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      {/* Row 1: Destination + Meeting Address */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="destination" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Destination City
                          </Label>
                          <div className="relative">
                            <HiOutlineGlobeAlt className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              id="destination"
                              placeholder="e.g. San Francisco, CA"
                              value={destination}
                              onChange={(e) => setDestination(e.target.value)}
                              className="pl-10 bg-secondary/30 border-border focus:border-emerald-600"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="meeting" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Meeting Address
                          </Label>
                          <div className="relative">
                            <MdLocationOn className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              id="meeting"
                              placeholder="e.g. 123 Market Street"
                              value={meetingAddress}
                              onChange={(e) => setMeetingAddress(e.target.value)}
                              className="pl-10 bg-secondary/30 border-border focus:border-emerald-600"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Row 2: Dates */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="start-date" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Departure Date
                          </Label>
                          <div className="relative">
                            <FiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              id="start-date"
                              type="date"
                              value={startDate}
                              onChange={(e) => setStartDate(e.target.value)}
                              className="pl-10 bg-secondary/30 border-border focus:border-emerald-600"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="end-date" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Return Date
                          </Label>
                          <div className="relative">
                            <FiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              id="end-date"
                              type="date"
                              value={endDate}
                              onChange={(e) => setEndDate(e.target.value)}
                              className="pl-10 bg-secondary/30 border-border focus:border-emerald-600"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Row 3: Budget + Stars */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="budget-min" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Min Budget / Night
                          </Label>
                          <div className="relative">
                            <FiDollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              id="budget-min"
                              type="number"
                              placeholder="100"
                              value={budgetMin}
                              onChange={(e) => setBudgetMin(e.target.value)}
                              className="pl-10 bg-secondary/30 border-border focus:border-emerald-600"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="budget-max" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Max Budget / Night
                          </Label>
                          <div className="relative">
                            <FiDollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              id="budget-max"
                              type="number"
                              placeholder="350"
                              value={budgetMax}
                              onChange={(e) => setBudgetMax(e.target.value)}
                              className="pl-10 bg-secondary/30 border-border focus:border-emerald-600"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Min Star Rating
                          </Label>
                          <div className="flex items-center h-10 px-3 rounded-md bg-secondary/30 border border-border">
                            <StarRating rating={minStars} interactive onRate={setMinStars} />
                            <span className="ml-2 text-xs text-muted-foreground font-mono">{minStars}+</span>
                          </div>
                        </div>
                      </div>

                      {/* Error display */}
                      {error && (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-900/20 border border-red-800/30 text-sm text-red-400">
                          <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                          <span>{error}</span>
                          <button
                            type="button"
                            onClick={() => setError(null)}
                            className="ml-auto"
                          >
                            <FiX className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Submit */}
                      <Button
                        onClick={handleSearch}
                        disabled={loading}
                        className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-8"
                        size="lg"
                      >
                        {loading ? (
                          <>
                            <div className="w-4 h-4 mr-2 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Planning...
                          </>
                        ) : (
                          <>
                            <FiSend className="w-4 h-4 mr-2" />
                            Plan My Trip
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Loading State */}
                  {loading && <LoadingIndicator step={loadingStep} />}

                  {/* Results */}
                  {!loading && results && (
                    <div className="space-y-6 animate-in fade-in duration-500">
                      {/* Summary + Travel Window + Conflicts */}
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        {/* Summary */}
                        <Card className="bg-card border-border lg:col-span-2">
                          <CardContent className="p-5">
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 rounded-lg bg-emerald-900/40 flex items-center justify-center flex-shrink-0 mt-0.5">
                                <HiOutlineClipboardList className="w-4 h-4 text-emerald-400" />
                              </div>
                              <div className="flex-1">
                                <p className="font-semibold text-sm mb-2 text-foreground">Trip Summary</p>
                                <div className="text-sm text-muted-foreground leading-relaxed">
                                  {results.summary ? renderMarkdown(results.summary) : <span>Your search results are ready below.</span>}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Travel Window + Conflicts */}
                        <div className="space-y-4">
                          {travelWindow && (
                            <Card className="bg-card border-border">
                              <CardContent className="p-4 space-y-2">
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                  <FiCalendar className="w-3.5 h-3.5" />
                                  Travel Window
                                </p>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                  <div>
                                    <p className="text-muted-foreground">Depart</p>
                                    <p className="font-medium">{formatDate(travelWindow.earliest_departure)}</p>
                                  </div>
                                  <div>
                                    <p className="text-muted-foreground">Return</p>
                                    <p className="font-medium">{formatDate(travelWindow.latest_return)}</p>
                                  </div>
                                </div>
                                <Badge variant="outline" className="text-[10px] border-emerald-700 text-emerald-400">
                                  {travelWindow.total_days ?? '?'} days
                                </Badge>
                              </CardContent>
                            </Card>
                          )}

                          {conflicts.length > 0 && (
                            <Card className="bg-card border-border border-amber-800/30">
                              <CardContent className="p-4 space-y-2">
                                <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                                  <FiAlertCircle className="w-3.5 h-3.5" />
                                  Calendar Conflicts
                                </p>
                                <div className="space-y-2">
                                  {conflicts.map((c, i) => (
                                    <div key={i} className="text-xs bg-amber-900/10 rounded-md p-2 border border-amber-800/20">
                                      <p className="font-medium text-amber-300">{c?.event ?? 'Event'}</p>
                                      <p className="text-muted-foreground">
                                        {formatDate(c?.date)} | {c?.time ?? ''}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}
                        </div>
                      </div>

                      {/* Itinerary Cards */}
                      {itineraries.length > 0 && (
                        <div>
                          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
                            Top {itineraries.length} Itineraries
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {itineraries.map((it, idx) => (
                              <ItineraryCard key={idx} itinerary={it} onBook={handleBook} />
                            ))}
                          </div>
                        </div>
                      )}

                      {itineraries.length === 0 && results.summary && (
                        <Card className="bg-card border-border">
                          <CardContent className="p-6 text-center">
                            <FiAlertCircle className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
                            <p className="text-sm text-muted-foreground">
                              No specific itineraries were returned. Check the summary above for details.
                            </p>
                            <Button
                              onClick={handleSearch}
                              variant="outline"
                              className="mt-4 border-emerald-700 text-emerald-400 hover:bg-emerald-900/30"
                            >
                              Try Again
                            </Button>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  )}

                  {/* Empty state (no results, no loading, no error) */}
                  {!loading && !results && !error && (
                    <div className="text-center py-16">
                      <div className="w-20 h-20 mx-auto rounded-2xl bg-emerald-900/30 flex items-center justify-center mb-6">
                        <MdFlight className="w-10 h-10 text-emerald-500/60" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">Ready to plan your next trip?</h3>
                      <p className="text-sm text-muted-foreground max-w-md mx-auto">
                        Fill in your destination, travel dates, and preferences above. Our AI agents will check your calendar, search flights, find hotels, and rank the best options for you.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* ==================== MY TRIPS ==================== */}
              {activeSection === 'trips' && (
                <div className="max-w-3xl mx-auto space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-semibold text-foreground">My Confirmed Trips</h3>
                    {confirmedTrips.length > 0 && (
                      <Badge variant="outline" className="border-emerald-700 text-emerald-400 text-xs">
                        {confirmedTrips.length} trip{confirmedTrips.length !== 1 ? 's' : ''}
                      </Badge>
                    )}
                  </div>

                  {confirmedTrips.length > 0 ? (
                    <div className="space-y-3">
                      {confirmedTrips.map((trip) => (
                        <TripCard key={trip.id} trip={trip} />
                      ))}
                    </div>
                  ) : (
                    <Card className="bg-card border-border">
                      <CardContent className="p-12 text-center">
                        <div className="w-16 h-16 mx-auto rounded-2xl bg-secondary/50 flex items-center justify-center mb-5">
                          <BiTrip className="w-8 h-8 text-muted-foreground" />
                        </div>
                        <h3 className="font-semibold text-foreground mb-2">No trips planned yet</h3>
                        <p className="text-sm text-muted-foreground mb-6">
                          Start by planning your first trip -- head to the Trip Planner to get started!
                        </p>
                        <Button
                          onClick={() => setActiveSection('planner')}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white"
                        >
                          <FiSearch className="w-4 h-4 mr-2" />
                          Plan a Trip
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </div>
          </ScrollArea>
        </main>

        {/* ==================== BOOKING MODAL ==================== */}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="bg-card border-border max-w-lg">
            {!bookingSuccess ? (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-foreground">
                    <MdLocalOffer className="w-5 h-5 text-emerald-400" />
                    Confirm Booking
                  </DialogTitle>
                  <DialogDescription className="text-muted-foreground">
                    Review the itinerary details below and confirm your booking.
                  </DialogDescription>
                </DialogHeader>

                {selectedItinerary && (
                  <div className="space-y-4 py-2">
                    {/* Flight summary */}
                    <div className="bg-secondary/30 rounded-lg p-4 space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <MdFlight className="w-3.5 h-3.5 text-emerald-400" />
                        Flight
                      </p>
                      <p className="text-sm font-medium">
                        {selectedItinerary.flight?.airline ?? 'N/A'} - {selectedItinerary.flight?.flight_number ?? ''}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{selectedItinerary.flight?.departure_city ?? ''}</span>
                        <FiArrowRight className="w-3 h-3" />
                        <span>{selectedItinerary.flight?.arrival_city ?? ''}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <span>{selectedItinerary.flight?.departure_time ?? ''}</span>
                        <span className="mx-2">|</span>
                        <span>{selectedItinerary.flight?.duration ?? ''}</span>
                        <span className="mx-2">|</span>
                        <span>{(selectedItinerary.flight?.layovers ?? 0) === 0 ? 'Direct' : `${selectedItinerary.flight?.layovers} stop(s)`}</span>
                      </div>
                      {selectedItinerary.flight?.return_flight && (
                        <div className="text-xs text-muted-foreground pt-1 border-t border-border mt-2">
                          <p className="font-medium text-foreground">Return: {selectedItinerary.flight.return_flight.flight_number ?? ''}</p>
                          <p>{selectedItinerary.flight.return_flight.departure_time ?? ''}</p>
                        </div>
                      )}
                      <p className="text-sm font-mono text-emerald-400">{formatCurrency(selectedItinerary.flight?.price)}</p>
                    </div>

                    {/* Hotel summary */}
                    <div className="bg-secondary/30 rounded-lg p-4 space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <MdHotel className="w-3.5 h-3.5 text-emerald-400" />
                        Hotel
                      </p>
                      <p className="text-sm font-medium">{selectedItinerary.hotel?.name ?? 'N/A'}</p>
                      <div className="flex items-center gap-2">
                        <StarRating rating={selectedItinerary.hotel?.star_rating ?? 0} />
                        <span className="text-xs text-muted-foreground">{selectedItinerary.hotel?.review_score ?? 'N/A'}/10</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{selectedItinerary.hotel?.address ?? ''}</p>
                      <p className="text-sm font-mono text-emerald-400">
                        {formatCurrency(selectedItinerary.hotel?.nightly_rate)}/night ({formatCurrency(selectedItinerary.hotel?.total_cost)} total)
                      </p>
                    </div>

                    {/* Dates & Total */}
                    <div className="bg-emerald-900/20 border border-emerald-800/30 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-muted-foreground">
                          <p>{formatDate(startDate)} - {formatDate(endDate)}</p>
                          <p className="text-muted-foreground">{destination}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Total Trip Cost</p>
                          <p className="text-xl font-bold font-mono text-emerald-400">
                            {formatCurrency(selectedItinerary.total_cost)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <DialogFooter className="gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setModalOpen(false)}
                    className="border-border text-muted-foreground hover:text-foreground"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={handleConfirmBooking}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white"
                  >
                    <FiCheck className="w-4 h-4 mr-2" />
                    Confirm Booking
                  </Button>
                </DialogFooter>
              </>
            ) : (
              <div className="py-8 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-emerald-600/20 flex items-center justify-center">
                  <FiCheck className="w-8 h-8 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Booking Confirmed!</h3>
                  <p className="text-sm text-muted-foreground mt-1">Your trip has been successfully booked.</p>
                </div>
                <div className="bg-secondary/30 rounded-lg p-4 inline-block">
                  <p className="text-xs text-muted-foreground">Reference ID</p>
                  <p className="font-mono font-bold text-lg text-emerald-400">{bookingRef}</p>
                </div>
                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    onClick={() => {
                      setModalOpen(false)
                      setActiveSection('trips')
                    }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white"
                  >
                    <BiTrip className="w-4 h-4 mr-2" />
                    View My Trips
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setModalOpen(false)}
                    className="border-border text-muted-foreground hover:text-foreground"
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
