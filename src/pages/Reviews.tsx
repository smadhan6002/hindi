import { useState } from 'react'
import { Btn, Empty, Header, confirmDo } from '../components/ui'
import { loadReviews, removeReview, updateReview, useReviews, waitingCount, type AdminReview } from '../reviewsAdmin'
import { fmtDate } from '../util'

type Filter = 'hidden' | 'published' | 'all'

/** Reviews visitors wrote on the website: publish, pin (pinned show first), hide or delete. */
export default function Reviews() {
  const { list, loaded, setup, error } = useReviews()
  const waiting = waitingCount(list)
  const [filter, setFilter] = useState<Filter>('published')
  const shown = list.filter((r) => filter === 'all' || (filter === 'hidden' ? r.status === 'pending' : r.status === 'published'))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at.localeCompare(a.at))
  const published = list.filter((r) => r.status === 'published').length
  const tab = (f: Filter, label: string) => (
    <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
      className={`h-10 px-4 rounded-full text-[14px] font-semibold whitespace-nowrap ${filter === f ? 'bg-ink text-white' : 'text-ink/70 hover:bg-white'}`}>{label}</button>
  )

  return (
    <div className="pb-10">
      <Header title="Reviews" hint="Reviews written by visitors on your website. New reviews appear on the website at once. You can pin, hide or delete any of them. Pinned reviews show first." />
      <div className="px-5 max-w-3xl">
        {setup ? (
          <div className="rounded-3xl bg-warn p-5 text-warntext">
            <p className="font-semibold">One-time setup needed</p>
            <p className="text-[14px] mt-1">Reviews need a small database setup. Ask your developer to run <b>supabase/reviews.sql</b> in the Supabase SQL editor, then come back here.</p>
            <div className="mt-3"><Btn variant="ghost" full={false} onClick={() => void loadReviews()}>Check again</Btn></div>
          </div>
        ) : !loaded ? (
          <p className="text-ink/60 animate-pulse py-10 text-center">Loading reviews…</p>
        ) : (
          <>
            <div role="tablist" className="inline-flex rounded-full bg-mist p-1 gap-1 max-w-full overflow-x-auto">
              {tab('published', `On website (${published})`)}{tab('hidden', `Hidden (${waiting})`)}{tab('all', `All (${list.length})`)}
            </div>
            {error && <p className="mt-3 text-[14px] text-badtext font-medium" role="alert">{error}</p>}
            <div className="mt-4 grid gap-3">
              {shown.map((r) => <Card key={r.id} r={r} />)}
              {shown.length === 0 && <Empty title={filter === 'hidden' ? 'No hidden reviews' : filter === 'published' ? 'No reviews on the website yet' : 'No reviews yet'} hint={filter === 'hidden' ? 'Reviews you hide are kept here. You can show them again.' : 'When a visitor writes a review it appears here and on your website.'} />}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Card({ r }: { r: AdminReview }) {
  const live = r.status === 'published'
  return (
    <article className={`rounded-3xl border-2 p-4 md:p-5 ${live ? 'border-ink/10 bg-white' : 'border-warntext/30 bg-warn/40'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold truncate">{r.name || 'Anonymous'}{r.role && <span className="ml-2 text-[12px] font-semibold uppercase tracking-wide text-ink/55">{r.role}</span>}</p>
          <p className="text-[12.5px] text-ink/50">{fmtDate(r.at.slice(0, 10))}</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 h-7 grid place-items-center text-[12.5px] font-semibold ${live ? (r.pinned ? 'bg-lime text-ink' : 'bg-good text-goodtext') : 'bg-warn text-warntext'}`}>{live ? (r.pinned ? 'Pinned' : 'On website') : 'Hidden'}</span>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line break-words">{r.body}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {live
          ? <>
              <Btn full={false} variant={r.pinned ? 'ghost' : 'lime'} onClick={() => void updateReview(r.id, { pinned: !r.pinned })}>{r.pinned ? 'Unpin' : 'Pin to top'}</Btn>
              <Btn full={false} variant="ghost" onClick={() => void updateReview(r.id, { status: 'pending' })}>Hide</Btn>
            </>
          : <Btn full={false} onClick={() => void updateReview(r.id, { status: 'published' })}>Show on website</Btn>}
        <Btn full={false} variant="danger" onClick={() => confirmDo('Delete this review for good? This cannot be undone.', () => void removeReview(r.id))}>Delete</Btn>
      </div>
    </article>
  )
}
