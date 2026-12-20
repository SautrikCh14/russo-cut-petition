
import { useEffect, useState } from 'react'
import './App.css'

const API_URL = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/signatures`
const STORAGE_KEY = 'russo_petition_device_id'

function getDeviceId() {
  let id = localStorage.getItem(STORAGE_KEY)

  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(STORAGE_KEY, id)
  }

  return id
}

function App() {
  const [name, setName] = useState('')
  const [count, setCount] = useState(0)
  const [deviceId, setDeviceId] = useState('')
  const [hasSigned, setHasSigned] = useState(false)
  const [checkingStatus, setCheckingStatus] = useState(true)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const fetchCount = async () => {
    try {
      const response = await fetch(`${API_URL}/count`)
      const data = await response.json()
      setCount(data.count)
    } catch (error) {
      console.error('Unable to fetch signature count:', error)
    }
  }

  useEffect(() => {
    const id = getDeviceId()
    setDeviceId(id)

    const checkStatus = async () => {
      try {
        const response = await fetch(
          `${API_URL}/status/${encodeURIComponent(id)}`
        )
        const data = await response.json()
        setHasSigned(data.signed)
      } catch (error) {
        console.error('Unable to check signature status:', error)
      } finally {
        setCheckingStatus(false)
      }
    }

    checkStatus()
    fetchCount()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!name.trim() || !deviceId || hasSigned) return

    setLoading(true)
    setMessage('')

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: name.trim(),
          deviceId
        })
      })

      const data = await response.json()

      if (response.status === 409) {
        setHasSigned(true)
        setMessage('This device has already signed.')
        return
      }

      if (!response.ok) {
        throw new Error(data.error || 'Unable to sign petition')
      }

      setHasSigned(true)
      setName('')
      setMessage('Your signature has been recorded. Thank you!')
      fetchCount()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  const progress = Math.min((count / 100000) * 100, 100)

  return (
    <div className="app">
      <nav className="navbar">
        <div className="nav-logo">RUSSO CUT</div>
        <div className="nav-label">THE PETITION</div>
      </nav>

      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">THE FANS HAVE SPOKEN</p>
          <h1>
            RELEASE THE
            <br />
            <span>RUSSO CUT.</span>
          </h1>
          <p className="hero-description">
            We know there's more to the story. Let the world see the
            vision the directors intended.
          </p>
          <a href="#petition" className="hero-button">
            SIGN THE PETITION
          </a>
        </div>

        <div className="hero-poster">
          <img
            src="/doomsday-poster.jpg"
            alt="Avengers Doomsday poster"
          />
        </div>
      </section>

      <section className="petition" id="petition">
        <p className="eyebrow">MAKE YOUR VOICE COUNT</p>
        <h2>ONE SIGNATURE. ONE DEMAND.</h2>

        <div className="signature-count">{count.toLocaleString()}</div>
        <p className="count-label">SIGNATURES COLLECTED</p>

        <div className="progress-container">
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="progress-labels">
            <span>{progress.toFixed(1)}% COMPLETE</span>
            <span>GOAL: 100,000</span>
          </div>
        </div>

        <form className="petition-form" onSubmit={handleSubmit}>
          {!hasSigned && (
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
              disabled={checkingStatus || loading}
            />
          )}

          <button
            type={hasSigned ? 'button' : 'submit'}
            disabled={hasSigned || checkingStatus || loading}
          >
            {checkingStatus
              ? 'CHECKING...'
              : hasSigned
                ? '✓ SIGNED'
                : loading
                  ? 'SUBMITTING...'
                  : 'SIGN PETITION'}
          </button>
        </form>

        {message && <p className="form-message">{message}</p>}
      </section>

      <footer className="footer">
        <p>AN UNOFFICIAL FAN-MADE PETITION.</p>
      </footer>
    </div>
  )
}

export default App
