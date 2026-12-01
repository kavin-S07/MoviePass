import { Fragment, useEffect, useMemo, useRef, useState } from 'react'

import { useAuth } from '../context/AuthContext'
import { fetchShowBookingSummary, fetchShowSeats } from '../services/shows'
import { buildGridTemplate, cleanGaps, fitSeatSize, gridVars, toDesignPx, rowLabel, seatKey } from './seatLayoutUtils'
import '../styles/pages/add-screen.css'

function fmtTime(t) {
  if (!t) return ''
  return String(t).slice(0, 5)
}

function money(n) {
  const num = Number(n || 0)
  return `₹${num.toFixed(2)}`
}

export default function ShowDetailsPage({ showId, onNavigate }) {
  const { token } = useAuth()
  const [summary, setSummary] = useState(null)
  const [seatLayout, setSeatLayout] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [sumRes, seatRes] = await Promise.allSettled([
        fetchShowBookingSummary(showId, token),
        fetchShowSeats(showId, token),
      ])
      if (sumRes.status === 'fulfilled') setSummary(sumRes.value)
      else throw sumRes.reason
      if (seatRes.status === 'fulfilled') setSeatLayout(seatRes.value)
      else setError((prev) => prev || seatRes.reason?.message || 'Could not load seat layout')
    } catch (err) {
      setError(err.message || 'Could not load show details')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showId, token])

  const layoutConfig = seatLayout?.layout_config || {}
  const rowLabels = Array.isArray(layoutConfig.row_labels) ? layoutConfig.row_labels : []
  const columnLabels = Array.isArray(layoutConfig.column_labels) ? layoutConfig.column_labels : []
  const maxRow = seatLayout?.no_of_rows || 0
  const maxCol = seatLayout?.no_of_columns || 0

  function seatStatusClass(seat) {
    const status = seat?.availability_status
    if (status === 'BOOKED') return 'seat-booked'
    if (status === 'LOCKED' || status === 'LOCKED_BY_YOU') return 'seat-locked'
    if (status === 'INACTIVE') return 'seat-unavailable'
    return ''
  }

  const categories = seatLayout?.categories || []
  const colorOf = (name) => categories.find((c) => c.category_name === name)?.color || '#7A7A8C'

  const vGaps = useMemo(() => cleanGaps(layoutConfig.column_gaps, maxCol), [layoutConfig.column_gaps, maxCol])
  const hGaps = useMemo(() => cleanGaps(layoutConfig.row_gaps, maxRow), [layoutConfig.row_gaps, maxRow])
  const template = useMemo(() => buildGridTemplate(maxCol, vGaps), [maxCol, vGaps])
  const vGapSet = useMemo(() => new Set(vGaps), [vGaps])
  const hGapSet = useMemo(() => new Set(hGaps), [hGaps])

  const seatMap = useMemo(() => {
    const map = new Map()
    ;(seatLayout?.seats || []).forEach((s) => map.set(seatKey(s.row_number - 1, s.column_number - 1), s))
    return map
  }, [seatLayout])

  const mapRef = useRef(null)
  const [seatSize, setSeatSize] = useState(30)

  useEffect(() => {
    const fit = () => {
      const el = mapRef.current
      if (!el || !maxCol) return
      setSeatSize(fitSeatSize(toDesignPx(el.clientWidth) - 32, maxCol, vGaps.length))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [maxCol, vGaps.length])

  if (loading) return <div className="dash-loading">Loading show details...</div>
  if (error && !summary) return <div className="dash-error"><p>{error}</p><button className="btn-secondary" onClick={() => onNavigate('shows')}>Back to Shows</button></div>

  return (
    <div className="dash show-details-page">
      <header className="dash-header">
        <div>
          <h1>Show Details</h1>
          <p>{summary?.movie_name || 'Show'} • {summary?.theatre_name || 'Theatre'} • {summary?.screen_name || 'Screen'}</p>
        </div>
        <div className="dash-quick">
          <button className="btn-secondary" onClick={() => onNavigate('shows')}>Back to Shows</button>
          <button className="btn-secondary" onClick={load}>Refresh</button>
        </div>
      </header>

      {error && <p className="error">{error}</p>}

      {summary && (
        <>
          <section className="panel">
            <div className="panel-head"><h2>Show Information</h2></div>
            <div className="details-grid">
              <div><p>Movie</p><strong>{summary.movie_name || 'N/A'}</strong></div>
              <div><p>Theatre</p><strong>{summary.theatre_name || 'N/A'}</strong></div>
              <div><p>Screen</p><strong>{summary.screen_name || 'N/A'}</strong></div>
              <div><p>Date</p><strong>{summary.show_date || 'N/A'}</strong></div>
              <div><p>Time</p><strong>{fmtTime(summary.start_time)} - {fmtTime(summary.end_time)}</strong></div>
              <div><p>Status</p><strong>{summary.show_status || 'N/A'}</strong></div>
            </div>
          </section>

          <section className="summary-grid" style={{ marginBottom: 0 }}>
            <div className="summary-card tone-blue"><div className="summary-value">{summary.total_seats}</div><div className="summary-label">Total Seats</div></div>
            <div className="summary-card tone-green"><div className="summary-value">{summary.booked_seats}</div><div className="summary-label">Booked / Held Seats</div></div>
            <div className="summary-card tone-amber"><div className="summary-value">{summary.locked_seats}</div><div className="summary-label">Locked Seats</div></div>
            <div className="summary-card tone-violet"><div className="summary-value">{summary.available_seats}</div><div className="summary-label">Available Seats</div></div>
            <div className="summary-card"><div className="summary-value">{summary.confirmed_bookings}</div><div className="summary-label">Confirmed Bookings</div></div>
            <div className="summary-card tone-red"><div className="summary-value">{money(summary.confirmed_revenue)}</div><div className="summary-label">Confirmed Revenue</div></div>
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Booking Summary</h2></div>
            <div className="details-grid">
              <div><p>Total Bookings</p><strong>{summary.total_bookings}</strong></div>
              <div><p>Confirmed</p><strong>{summary.confirmed_bookings}</strong></div>
              <div><p>Pending / Payment Pending</p><strong>{summary.pending_bookings}</strong></div>
              <div><p>Cancelled / Expired</p><strong>{summary.cancelled_bookings}</strong></div>
              <div><p>Failed</p><strong>{summary.failed_bookings}</strong></div>
              <div><p>Total Amount (all bookings)</p><strong>{money(summary.total_revenue)}</strong></div>
            </div>
          </section>
        </>
      )}

      <section className="panel asw-card asw-preview-map show-seat-status" aria-label="Seat Status">
        <div className="panel-head">
          <h2>Seat Status</h2>
          <span className="muted">Read-only view of seat availability for this show</span>
        </div>

        {!seatLayout ? (
          <p className="muted">Seat layout unavailable.</p>
        ) : (
          <div className="asw asw-show-seatmap">
            <div className="asw-stage">
              <div className="asw-stage-scroll" ref={mapRef}>
                <div className="asw-grid" style={gridVars(seatSize)} role="img" aria-label={`Seat map for ${summary?.screen_name || 'screen'}: ${maxRow} rows, ${maxCol} columns`}>
                  <div className="seat-row asw-colhead" style={{ gridTemplateColumns: template }}>
                    <span />
                    {Array.from({ length: maxCol }, (_, c) => (
                      <Fragment key={c}>
                        <span className="asw-colnum">{columnLabels[c] ?? (c + 1)}</span>
                        {vGapSet.has(c) && <span className="seat-gap" />}
                      </Fragment>
                    ))}
                  </div>

                  {Array.from({ length: maxRow }, (_, r) => (
                    <Fragment key={r}>
                      <div className="seat-row" style={{ gridTemplateColumns: template }}>
                        <div className="row-label">{rowLabels[r] || rowLabel(r)}</div>
                        {Array.from({ length: maxCol }, (_, c) => {
                          const seat = seatMap.get(seatKey(r, c))
                          const status = seat ? seatStatusClass(seat) : ''
                          const catColor = seat ? (seat.category_color || colorOf(seat.category_name)) : null
                          return (
                            <Fragment key={c}>
                              {!seat
                                ? <div className="seat-placeholder" />
                                : (
                                  <div
                                    className={`seat seat-static ${status} ${!seat.is_active ? 'seat-unavailable' : ''}`}
                                    style={seat.is_active && seat.availability_status === 'AVAILABLE' ? { background: catColor, borderColor: catColor } : undefined}
                                    title={`${seat.seat_name}${seat.category_name ? ` • ${seat.category_name}` : ''} • ${money(seat.category_price)} • ${seat.availability_status}`}
                                  >
                                    {seat.seat_name}
                                  </div>
                                )}
                              {vGapSet.has(c) && <span className="seat-gap" />}
                            </Fragment>
                          )
                        })}
                      </div>
                      {hGapSet.has(r) && r < maxRow - 1 && <div className="asw-hgap" />}
                    </Fragment>
                  ))}

                  <div className="asw-screen asw-screen-bottom" aria-label="Movie screen position">
                    <div className="asw-screen-curve" />
                    <div className="asw-screen-label">MOVIE SCREEN</div>
                    <div className="screen-caption">All seats face this way</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="seat-legend asw-legend" aria-label="Legend" style={{ marginTop: 12 }}>
              <span className="legend-item"><span className="legend-dot" style={{ background: '#94A3B8' }} /> Booked</span>
              <span className="legend-item"><span className="legend-dot" style={{ background: '#F59E0B' }} /> Locked</span>
              <span className="legend-item"><span className="legend-dot dot-unavailable" /> Unavailable/Inactive</span>
              {categories.map((cat) => (
                <span className="legend-item" key={cat.category_name}>
                  <span className="legend-dot" style={{ background: cat.color }} />
                  {cat.category_name}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
