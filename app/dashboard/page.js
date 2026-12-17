'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { supabase } from '@/lib/supabase'

const ListingsMap = dynamic(() => import('../../components/Map'), { ssr: false })

function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function timeLeft(expiry) {
  const diff = new Date(expiry) - new Date()
  if (diff <= 0) return { text: 'Expired', urgent: true }
  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  if (h >= 24) return { text: `${Math.floor(h / 24)}d ${h % 24}h left`, urgent: false }
  if (h > 0) return { text: `${h}h ${m}m left`, urgent: h < 2 }
  return { text: `${m}m left`, urgent: true }
}

const badge = {
  available: 'bg-green-100 text-green-800',
  claimed: 'bg-yellow-100 text-yellow-800',
  picked_up: 'bg-blue-100 text-blue-800',
}

function Stat({ icon, value, label }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-4 text-center">
      <div className="text-2xl">{icon}</div>
      <p className="text-2xl font-bold text-green-800">{value}</p>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  )
}

export default function Dashboard() {
  const router = useRouter()
  const [profile, setProfile] = useState(null)
  const [userId, setUserId] = useState(null)
  const [myListings, setMyListings] = useState([])
  const [available, setAvailable] = useState([])
  const [myClaims, setMyClaims] = useState([])
  const [myPos, setMyPos] = useState(null)
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    const user = session?.user
    if (!user) {
      router.push('/login')
      return
    }
    setUserId(user.id)
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    setProfile(prof)

    if (prof?.role === 'donor') {
      const { data: rows } = await supabase
        .from('listings').select('*').eq('donor_id', user.id)
        .order('created_at', { ascending: false })
      setMyListings(rows || [])
    } else {
      const { data: avail } = await supabase
        .from('listings').select('*, profiles!listings_donor_id_fkey(full_name)')
        .eq('status', 'available')
        .gt('expiry_time', new Date().toISOString())
      setAvailable(avail || [])
      const { data: claims } = await supabase
        .from('listings').select('*')
        .eq('claimed_by', user.id)
        .order('created_at', { ascending: false })
      setMyClaims(claims || [])
    }
  }, [router])

  useEffect(() => {
    load()
    navigator.geolocation?.getCurrentPosition(
      (pos) => setMyPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {}
    )
  }, [load])

  async function claim(id) {
    setMsg('')
    const { data, error } = await supabase
      .from('listings')
      .update({ status: 'claimed', claimed_by: userId })
      .eq('id', id)
      .eq('status', 'available')
      .select()
    if (error) setMsg(error.message)
    else if (!data || data.length === 0) setMsg('Sorry, someone else already claimed this.')
    else setMsg('🎉 Claimed! Please pick it up before it expires.')
    load()
  }

  async function markPicked(id) {
    await supabase.from('listings').update({ status: 'picked_up' }).eq('id', id)
    load()
  }

  async function logout() {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50 text-green-700">
        <div className="text-center">
          <div className="text-5xl animate-bounce">🍲</div>
          <p className="mt-2">Loading...</p>
        </div>
      </div>
    )
  }

  const sorted = available
    .map((l) => ({
      ...l,
      dist: myPos ? distanceKm(myPos.lat, myPos.lng, l.lat, l.lng) : null,
    }))
    .sort((a, b) =>
      a.dist !== null && b.dist !== null
        ? a.dist - b.dist
        : new Date(a.expiry_time) - new Date(b.expiry_time)
    )

  const isDonor = profile.role === 'donor'
  const initial = (profile.full_name || '?').charAt(0).toUpperCase()
  const mealsPosted = myListings.reduce((s, l) => s + l.quantity, 0)
  const mealsRescuedDonor = myListings
    .filter((l) => l.status === 'picked_up')
    .reduce((s, l) => s + l.quantity, 0)
  const mealsReceived = myClaims
    .filter((l) => l.status === 'picked_up')
    .reduce((s, l) => s + l.quantity, 0)

  return (
    <div className="min-h-screen bg-green-50">
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-green-100">
        <div className="max-w-4xl mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🍲</span>
            <span className="font-bold text-green-800 text-lg">FoodConnect</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right leading-tight">
              <p className="text-sm font-semibold text-gray-900">{profile.full_name}</p>
              <p className="text-xs text-gray-500 capitalize">{profile.role}</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-green-600 text-white flex items-center justify-center font-bold">
              {initial}
            </div>
            <button onClick={logout}
              className="text-sm text-red-600 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 transition">
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-5">
        {/* Greeting banner */}
        <div className="rounded-2xl bg-gradient-to-r from-green-600 to-emerald-500 text-white p-5 shadow">
          <h1 className="text-2xl font-bold">Hello, {profile.full_name} 👋</h1>
          <p className="text-green-50 text-sm mt-1">
            {isDonor
              ? 'Thank you for sharing surplus food. Every meal counts.'
              : 'Find fresh surplus food near you and claim it in one tap.'}
          </p>
        </div>

        {msg && (
          <p className="bg-white border border-green-200 text-green-800 p-3 rounded-xl text-sm shadow-sm">
            {msg}
          </p>
        )}

        {isDonor ? (
          <>
            <div className="grid grid-cols-3 gap-3">
              <Stat icon="📦" value={myListings.length} label="Posts" />
              <Stat icon="🍛" value={mealsPosted} label="Meals posted" />
              <Stat icon="✅" value={mealsRescuedDonor} label="Meals rescued" />
            </div>

            <button onClick={() => router.push('/post')}
              className="w-full bg-green-600 text-white font-semibold py-3.5 rounded-xl shadow hover:bg-green-700 active:scale-95 transition">
              + Post surplus food
            </button>

            <h2 className="text-lg font-semibold text-gray-800">Your listings</h2>
            {myListings.length === 0 && (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-500 border border-dashed border-green-200">
                <div className="text-4xl mb-2">🍽️</div>
                No listings yet. Post your first surplus food!
              </div>
            )}
            {myListings.map((l) => {
              const t = timeLeft(l.expiry_time)
              return (
                <div key={l.id}
                  className="bg-white p-4 rounded-2xl shadow-sm border border-green-100 flex justify-between items-start gap-3">
                  <div className="space-y-1">
                    <p className="font-semibold text-gray-900">{l.title}</p>
                    <p className="text-sm text-gray-600">🍛 {l.quantity} meals</p>
                    <p className="text-sm text-gray-500">📍 {l.address}</p>
                    <p className={`text-xs font-medium ${t.urgent ? 'text-orange-600' : 'text-gray-500'}`}>
                      ⏰ {t.text}
                    </p>
                  </div>
                  <span className={`text-xs px-3 py-1 rounded-full capitalize whitespace-nowrap ${badge[l.status]}`}>
                    {l.status.replace('_', ' ')}
                  </span>
                </div>
              )
            })}
          </>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              <Stat icon="🍲" value={sorted.length} label="Available now" />
              <Stat icon="🤝" value={myClaims.length} label="Your claims" />
              <Stat icon="✅" value={mealsReceived} label="Meals received" />
            </div>

            <h2 className="text-lg font-semibold text-gray-800">
              Food near you{' '}
              {!myPos && <span className="text-xs text-gray-500">(allow location to sort by distance)</span>}
            </h2>

            <ListingsMap listings={sorted} myPos={myPos} />

            {sorted.length === 0 && (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-500 border border-dashed border-green-200">
                <div className="text-4xl mb-2">🔍</div>
                No food available right now. Check back soon!
              </div>
            )}

            {sorted.map((l) => {
              const t = timeLeft(l.expiry_time)
              return (
                <div key={l.id}
                  className="bg-white p-4 rounded-2xl shadow-sm border border-green-100 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="font-semibold text-gray-900 text-lg">{l.title}</p>
                      <p className="text-sm text-gray-500">by {l.profiles?.full_name || 'Donor'}</p>
                    </div>
                    {l.dist !== null && (
                      <span className="text-xs bg-green-100 text-green-800 px-3 py-1 rounded-full whitespace-nowrap">
                        📍 {l.dist.toFixed(1)} km
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full">🍛 {l.quantity} meals</span>
                    <span className={`px-3 py-1 rounded-full ${t.urgent ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-700'}`}>
                      ⏰ {t.text}
                    </span>
                  </div>

                  {l.description && <p className="text-sm text-gray-600">{l.description}</p>}
                  <p className="text-sm text-gray-500">🏠 {l.address}</p>

                  <button onClick={() => claim(l.id)}
                    className="w-full bg-green-600 text-white font-semibold py-2.5 rounded-xl hover:bg-green-700 active:scale-95 transition">
                    Claim this food
                  </button>
                </div>
              )
            })}

            <h2 className="text-lg font-semibold text-gray-800 pt-2">Your claims</h2>
            {myClaims.length === 0 && (
              <p className="text-gray-500 text-sm">Nothing claimed yet.</p>
            )}
            {myClaims.map((l) => (
              <div key={l.id}
                className="bg-white p-4 rounded-2xl shadow-sm border border-green-100 flex justify-between items-center gap-3">
                <div>
                  <p className="font-semibold text-gray-900">{l.title}</p>
                  <p className="text-sm text-gray-500">📍 {l.address}</p>
                </div>
                {l.status === 'claimed' ? (
                  <button onClick={() => markPicked(l.id)}
                    className="bg-blue-600 text-white px-3 py-2 rounded-xl text-sm hover:bg-blue-700 whitespace-nowrap">
                    Mark picked up
                  </button>
                ) : (
                  <span className={`text-xs px-3 py-1 rounded-full ${badge[l.status]}`}>Picked up ✅</span>
                )}
              </div>
            ))}
          </>
        )}
      </main>
    </div>
  )
}