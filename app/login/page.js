'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [isSignup, setIsSignup] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('donor')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

    const withTimeout = (promise) =>
    Promise.race([
      promise,
      new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error('Request timed out. Please try again.')),
          15000
        )
      ),
    ])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isSignup) {
        const { data, error } = await withTimeout(
          supabase.auth.signUp({ email, password })
        )
        if (error) throw error
        const { error: profileError } = await withTimeout(
          supabase.from('profiles').insert({
            id: data.user.id,
            full_name: name,
            role: role,
          })
        )
        if (profileError) throw profileError
      } else {
        const { error } = await withTimeout(
          supabase.auth.signInWithPassword({ email, password })
        )
        if (error) throw error
      }
      window.location.href = '/dashboard'
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }
      

  const inputClass =
    'w-full border border-gray-300 bg-white text-gray-900 placeholder-gray-400 px-4 py-3 rounded-xl outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-200'

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-100 via-white to-emerald-100 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">🍲</div>
          <h1 className="text-3xl font-bold text-green-800">FoodConnect</h1>
          <p className="text-gray-600 mt-1">Share surplus food. Feed someone today.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-xl space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">
            {isSignup ? 'Create your account' : 'Welcome back'}
          </h2>

          {isSignup && (
            <>
              <input
                className={inputClass}
                placeholder="Full name / Organization"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('donor')}
                  className={`p-3 rounded-xl border-2 text-center transition ${
                    role === 'donor'
                      ? 'border-green-600 bg-green-50 text-green-800'
                      : 'border-gray-200 text-gray-600 hover:border-green-300'
                  }`}
                >
                  <div className="text-2xl">🍽️</div>
                  <div className="text-sm font-medium">Donate food</div>
                  <div className="text-xs">Restaurant / Hostel</div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('receiver')}
                  className={`p-3 rounded-xl border-2 text-center transition ${
                    role === 'receiver'
                      ? 'border-green-600 bg-green-50 text-green-800'
                      : 'border-gray-200 text-gray-600 hover:border-green-300'
                  }`}
                >
                  <div className="text-2xl">🤝</div>
                  <div className="text-sm font-medium">Receive food</div>
                  <div className="text-xs">NGO / Volunteer</div>
                </button>
              </div>
            </>
          )}

          <input
            className={inputClass}
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="relative">
            <input
              className={inputClass}
              type={showPass ? 'text' : 'password'}
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-3 top-3 text-sm text-gray-500 hover:text-green-700"
            >
              {showPass ? 'Hide' : 'Show'}
            </button>
          </div>

          {error && (
            <p className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">{error}</p>
          )}

          <button
            disabled={loading}
            className="w-full bg-green-600 text-white font-semibold py-3 rounded-xl hover:bg-green-700 active:scale-95 transition disabled:opacity-50"
          >
            {loading ? 'Please wait...' : isSignup ? 'Sign up' : 'Log in'}
          </button>

          <p
            className="text-sm text-center cursor-pointer text-green-700 hover:underline"
            onClick={() => {
              setIsSignup(!isSignup)
              setError('')
            }}
          >
            {isSignup ? 'Already have an account? Log in' : 'New here? Sign up'}
          </p>
        </form>
      </div>
    </main>
  )
}