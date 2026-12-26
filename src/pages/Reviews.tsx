import { useEffect, useState } from 'react'
import { Btn, Empty, Header, confirmDo } from '../components/ui'
import { loadReviews, updateReview, useReviews, waitingCount, type AdminReview } from '../reviewsAdmin'
import { fmtDate } from '../util'

type Category = 'pending' | 'approved' | 'deleted'

/** Admin Review Management: approve pending reviews, keep pending, pin favourites, or soft-delete. */
export default function Reviews() {
  const { list, loaded, setup, error } = useReviews()
  const pending = waitingCount(list)
  const approved = list.filter((r) => r.status === 'approved').length
  const deleted = list.filter((r) => r.status === 'deleted').length

  const [category, setCategory] = useState<Category>('pending')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [reloading, setReloading] = useState(false)

  useEffect(() => {
    void loadReviews()
  }, [])

  const shown = list
    .filter((r) => r.status === category)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at.localeCompare(a.at))

  const tab = (c: Category, label: string) => (
    <button key={c} role="tab" aria-selected={category === c} onClick={() => setCategory(c)}
      className={`h-10 px-4 rounded-full text-[14px] font-semibold whitespace-nowrap transition-colors ${category === c ? 'bg-ink text-white' : 'text-ink/70 hover:bg-white'}`}>{label}</button>
  )

  const act = async (id: string, fn: () => Promise<{ ok: boolean; error?: string }>, okText: string) => {
    if (busyId) return
    setBusyId(id)
    setNotice('')
    const res = await fn()
    setBusyId(null)
    if (res.ok) setNotice(okText)
  }

  const refresh = async () => {
    if (reloading) return
    setReloading(true)
    setNotice('')
    const res = await loadReviews()
    setReloading(false)
    if (res.ok) setNotice('Reviews refreshed.')
  }

  return (
    <div className="pb-10">
      <Header
        title="Review Management"
        hint="All visitor reviews start as Pending. Approve reviews to publish them on the website, keep reviews pending, or delete them safely."
        right={
          !setup && (
            <button type="button" onClick={() => void refresh()} disabled={reloading}
              className="h-10 px-4 rounded-full bg-mist hover:bg-lime text-[13.5px] font-semibold text-ink disabled:opacity-50 transition-colors">
              {reloading ? 'Refreshing…' : 'Refresh'}
            </button>
          )
        }
      />
      <div className="px-5 max-w-3xl">
        {setup ? (
          <div className="rounded-3xl bg-warn p-5 text-warntext">
            <p className="font-semibold">One-time setup needed</p>
            <p className="text-[14px] mt-1">Reviews need the database setup. Run <b>supabase/reviews.sql</b> and <b>supabase/reviews-moderation.sql</b> in the Supabase SQL Editor, then check again.</p>
            <div className="mt-3"><Btn variant="ghost" full={false} onClick={() => void loadReviews()}>Check again</Btn></div>
          </div>
        ) : !loaded ? (
          <p className="text-ink/60 animate-pulse py-10 text-center">Loading reviews…</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2.5 mb-4">
              <div className="rounded-2xl bg-warn/60 p-3.5">
                <p className="text-[11.5px] font-semibold uppercase tracking-wide text-warntext">Pending Reviews</p>
                <p className="text-2xl font-bold text-ink mt-0.5 tabular-nums">{pending}</p>
              </div>
              <div className="rounded-2xl bg-good/70 p-3.5">
                <p className="text-[11.5px] font-semibold uppercase tracking-wide text-goodtext">Approved Reviews</p>
                <p className="text-2xl font-bold text-ink mt-0.5 tabular-nums">{approved}</p>
              </div>
              <div className="rounded-2xl bg-bad/60 p-3.5">
                <p className="text-[11.5px] font-semibold uppercase tracking-wide text-badtext">Deleted Reviews</p>
                <p className="text-2xl font-bold text-ink mt-0.5 tabular-nums">{deleted}</p>
              </div>
            </div>

            <div role="tablist" className="inline-flex rounded-full bg-mist p-1 gap-1 max-w-full overflow-x-auto">
              {tab('pending', `Pending Reviews (${pending})`)}
              {tab('approved', `Approved Reviews (${approved})`)}
              {tab('deleted', `Deleted Reviews (${deleted})`)}
            </div>

            {notice && <p className="mt-3 rounded-2xl bg-good px-4 py-2.5 text-[14px] text-goodtext font-medium" role="status">{notice}</p>}
            {error && <p className="mt-3 rounded-2xl bg-bad px-4 py-2.5 text-[14px] text-badtext font-medium" role="alert">{error}</p>}

            <div className="mt-4 grid gap-3">
              {shown.map((r) => (
                <Card
                  key={r.id}
                  r={r}
                  busy={busyId === r.id}
                  onApprove={() => void act(r.id, () => updateReview(r.id, { status: 'approved' }), 'Review approved and now visible on the website.')}
                  onKeepPending={() => void act(r.id, () => updateReview(r.id, { status: 'pending' }), r.status === 'pending' ? 'Review kept in Pending Reviews (not shown on website).' : 'Review moved to Pending Reviews and hidden from the website.')}
                  onPin={() => void act(r.id, () => updateReview(r.id, { pinned: !r.pinned }), r.pinned ? 'Review unpinned.' : 'Review pinned to top.')}
                  onDelete={() => confirmDo(`Delete review from "${r.name || 'Anonymous'}"? It will move to Deleted Reviews and never appear publicly.`, () => void act(r.id, () => updateReview(r.id, { status: 'deleted' }), 'Review moved to Deleted Reviews and removed from the public website.'))}
                />
              ))}
              {shown.length === 0 && (
                <Empty
                  title={
                    category === 'pending' ? 'No pending reviews'
                    : category === 'approved' ? 'No approved reviews yet'
                    : 'No deleted reviews'
                  }
                  hint={
                    category === 'pending'
                      ? 'New visitor reviews start as Pending and appear here for your approval.'
                      : category === 'approved'
                        ? 'Approved reviews automatically appear on the public website.'
                        : 'Reviews deleted by admin appear here and never show on the public website.'
                  }
                />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Card({ r, busy, onApprove, onKeepPending, onPin, onDelete }: {
  r: AdminReview
  busy: boolean
  onApprove: () => void
  onKeepPending: () => void
  onPin: () => void
  onDelete: () => void
}) {
  const badge = r.status === 'approved'
    ? { cls: r.pinned ? 'bg-lime text-ink' : 'bg-good text-goodtext', label: r.pinned ? 'Approved · Pinned' : 'Approved' }
    : r.status === 'deleted'
      ? { cls: 'bg-bad text-badtext', label: 'Deleted' }
      : { cls: 'bg-warn text-warntext', label: 'Pending Approval' }

  return (
    <article className={`rounded-3xl border-2 p-4 md:p-5 ${r.status === 'approved' ? 'border-ink/10 bg-white' : r.status === 'deleted' ? 'border-badtext/25 bg-bad/20' : 'border-warntext/30 bg-warn/40'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold truncate">
            {r.name || 'Anonymous'}
            {r.role && <span className="ml-2 inline-block rounded-full bg-mist px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink/70">{r.role}</span>}
          </p>
          <p className="text-[12.5px] text-ink/55 mt-0.5">Submitted: {fmtDate(r.at.slice(0, 10))}</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 h-7 grid place-items-center text-[12px] font-semibold ${badge.cls}`}>{badge.label}</span>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line break-words">{r.body}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {r.status !== 'approved' && (
          <Btn full={false} disabled={busy} onClick={onApprove}>{busy ? 'Saving…' : 'Approve Review'}</Btn>
        )}
        <Btn full={false} disabled={busy} variant="ghost" onClick={onKeepPending}>Keep Pending</Btn>
        {r.status === 'approved' && (
          <Btn full={false} disabled={busy} variant={r.pinned ? 'ghost' : 'lime'} onClick={onPin}>{r.pinned ? 'Unpin' : 'Pin to top'}</Btn>
        )}
        {r.status !== 'deleted' && (
          <Btn full={false} disabled={busy} variant="danger" onClick={onDelete}>Delete Review</Btn>
        )}
      </div>
    </article>
  )
}
