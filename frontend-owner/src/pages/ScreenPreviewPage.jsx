import { useEffect, useState } from 'react'

import { useAuth } from '../context/AuthContext'
import { fetchScreen } from '../services/screens'
import ScreenPreview from './ScreenPreview'

export default function ScreenPreviewPage({ screenId, onNavigate }) {
  const { token } = useAuth()
  const [payload, setPayload] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setPayload(null)
    fetchScreen(screenId, token)
      .then((data) => {
        if (cancelled) return
        setPayload({
          ...data,
          seats: (data.seats || []).map((s) => ({ ...s, category: s.category || s.category_name || null })),
        })
      })
      .catch((err) => { if (!cancelled) setError(err.message || 'Could not load screen preview') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [screenId, token])

  function back() {
    onNavigate('screens')
  }

  return (
    <div className="scr screen-preview-page">
      <header className="scr-head">
        <div>
          <h1>Screen Preview{payload?.screen_name ? `: ${payload.screen_name}` : ''}</h1>
          <p>Read-only view of screen layout, seat map, categories, pricing, and status.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={back}>Back to Screens</button>
      </header>

      {loading ? (
        <div className="panel">Loading preview...</div>
      ) : error ? (
        <div className="panel error-state-box"><p>{error}</p></div>
      ) : payload ? (
        <div className="screen-preview-page-body">
          <ScreenPreview
            readOnly
            theatreId={payload.theatre_id}
            payload={payload}
            onBack={back}
            onDone={() => {}}
          />
        </div>
      ) : null}
    </div>
  )
}
