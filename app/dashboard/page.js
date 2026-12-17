'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import dynamic from 'next/dynamic'

const ListingsMap = dynamic(() => import('@/components/Map'), { ssr: false })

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

const badge = {
  available: 'bg-green-100 text-green-800',
  claimed: 'bg-yellow-100 text-yellow-800',
  picked_up: 'bg-blue-100 text-blue-800',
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
    const { data: { user } } = await supabase.auth.getUser()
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
    else setMsg('Claimed! Please pick it up before it expires.')
    load()
  }

  async function markPicked(id) {
    await supabase.from('listings').update({ status: 'picked_up' }).eq('id', id)
    load()
  }

  async function logout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (!profile) return <p className="p-6 text-gray-700">Loading...</p>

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

  return (
    <main className="min-h-screen bg-green-50 p-6">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow">
          <div>
            <h1 className="text-2xl font-bold text-green-800">Hello, {profile.full_name} 👋</h1>
            <p className="text-gray-600 capitalize">Role: {profile.role}</p>
          </div>
          <button onClick={logout}
            className="bg-red-500 text-white px-4 py-2 rounded-xl hover:bg-red-600 transition">
            Log out
          </button>
        </div>

        {msg && <p className="bg-white text-green-800 p-3 rounded-xl shadow text-sm">{msg}</p>}

        {profile.role === 'donor' ? (
          <>
            <button onClick={() => router.push('/post')}
              className="w-full bg-green-600 text-white font-semibold py-3 rounded-xl hover:bg-green-700 active:scale-95 transition">
              + Post surplus food
            </button>
            <h2 className="text-lg font-semibold text-gray-800">Your listings</h2>
            {myListings.length === 0 && <p className="text-gray-600">No listings yet.</p>}
            {myListings.map((l) => (
              <div key={l.id} className="bg-white p-4 rounded-2xl shadow flex justify-between items-center">
                <div>
                  <p className="font-semibold text-gray-900">{l.title}</p>
                  <p className="text-sm text-gray-600">
                    {l.quantity} meals · expires {new Date(l.expiry_time).toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500">{l.address}</p>
                </div>
                <span className={`text-xs px-3 py-1 rounded-full capitalize ${badge[l.status]}`}>
                  {l.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold text-gray-800">
              🍲 Food available near you {!myPos && <span className="text-sm text-gray-500">(allow location to sort by distance)</span>}
            </h2><ListingsMap listings={sorted} myPos={myPos} />
            {sorted.length === 0 && <p className="text-gray-600">No food available right now.</p>}
            {sorted.map((l) => (
              <div key={l.id} className="bg-white p-4 rounded-2xl shadow space-y-2">
                <div className="flex justify-between">
                  <p className="font-semibold text-gray-900">{l.title}</p>
                  {l.dist !== null && (
                    <span className="text-sm text-green-700 font-medium">{l.dist.toFixed(1)} km away</span>
                  )}
                </div>
                <p className="text-sm text-gray-600">
                  {l.quantity} meals · by {l.profiles?.full_name || 'Donor'}
                </p>
                <p className="text-sm text-gray-600">⏰ Expires {new Date(l.expiry_time).toLocaleString()}</p>
                <p className="text-sm text-gray-500">📍 {l.address}</p>
                <button onClick={() => claim(l.id)}
                  className="w-full bg-green-600 text-white py-2 rounded-xl hover:bg-green-700 active:scale-95 transition">
                  Claim this food
                </button>
              </div>
            ))}

            <h2 className="text-lg font-semibold text-gray-800 pt-4">Your claims</h2>
            {myClaims.length === 0 && <p className="text-gray-600">Nothing claimed yet.</p>}
            {myClaims.map((l) => (
              <div key={l.id} className="bg-white p-4 rounded-2xl shadow flex justify-between items-center">
                <div>
                  <p className="font-semibold text-gray-900">{l.title}</p>
                  <p className="text-sm text-gray-500">📍 {l.address}</p>
                </div>
                {l.status === 'claimed' ? (
                  <button onClick={() => markPicked(l.id)}
                    className="bg-blue-600 text-white px-3 py-2 rounded-xl text-sm hover:bg-blue-700">
                    Mark picked up
                  </button>
                ) : (
                  <span className={`text-xs px-3 py-1 rounded-full ${badge[l.status]}`}>Picked up ✅</span>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </main>
  )
}