'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function PostFood() {
  const router = useRouter()
  const [userId, setUserId] = useState(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [quantity, setQuantity] = useState('')
  const [expiry, setExpiry] = useState('')
  const [address, setAddress] = useState('')
  const [coords, setCoords] = useState(null)
  const [locMsg, setLocMsg] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function check() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }
      setUserId(session.user.id)
    }
    check()
  }, [router])

  function getLocation() {
    setLocMsg('Getting location...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLocMsg('Location captured ✅')
      },
      () => setLocMsg('Could not get location. Please allow location access.')
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess(false)
    if (!coords) {
      setError('Please click "Use my current location" first.')
      return
    }
    setLoading(true)
    try {
      const { error } = await supabase.from('listings').insert({
        donor_id: userId,
        title,
        description,
        quantity: Number(quantity),
        expiry_time: new Date(expiry).toISOString(),
        address,
        lat: coords.lat,
        lng: coords.lng,
      })
      if (error) {
        setError(error.message)
      } else {
        setSuccess(true)
        setTitle('')
        setDescription('')
        setQuantity('')
        setExpiry('')
      }
    } catch (err) {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full border border-gray-300 bg-white text-gray-900 placeholder-gray-400 px-4 py-3 rounded-xl outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-200'

  return (
    <main className="min-h-screen bg-green-50 p-4">
      <div className="max-w-lg mx-auto">
        <button onClick={() => router.push('/dashboard')} className="text-green-700 mb-3 hover:underline">
          ← Back to dashboard
        </button>

        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-xl space-y-4">
          <h1 className="text-2xl font-bold text-green-800">🍽️ Post surplus food</h1>

          {success && (
            <div className="bg-green-50 text-green-800 p-3 rounded-xl text-sm">
              ✅ Food posted successfully! You can post another one below.
            </div>
          )}

          <input className={inputClass} placeholder="Food item (e.g. Veg biryani)"
            value={title} onChange={(e) => setTitle(e.target.value)} required />

          <textarea className={inputClass} placeholder="Description (optional)" rows={2}
            value={description} onChange={(e) => setDescription(e.target.value)} />

          <input className={inputClass} type="number" min="1" placeholder="Quantity (number of meals)"
            value={quantity} onChange={(e) => setQuantity(e.target.value)} required />

          <div>
            <label className="text-sm text-gray-600">Best before</label>
            <input className={inputClass} type="datetime-local"
              value={expiry} onChange={(e) => setExpiry(e.target.value)} required />
          </div>

          <input className={inputClass} placeholder="Pickup address"
            value={address} onChange={(e) => setAddress(e.target.value)} required />

          <div className="flex items-center gap-3">
            <button type="button" onClick={getLocation}
              className="bg-green-100 text-green-800 px-4 py-2 rounded-xl hover:bg-green-200 transition">
              📍 Use my current location
            </button>
            <span className="text-sm text-gray-600">{locMsg}</span>
          </div>

          {error && <p className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">{error}</p>}

          <button disabled={loading}
            className="w-full bg-green-600 text-white font-semibold py-3 rounded-xl hover:bg-green-700 active:scale-95 transition disabled:opacity-50">
            {loading ? 'Posting...' : 'Post food'}
          </button>
        </form>
      </div>
    </main>
  )
}