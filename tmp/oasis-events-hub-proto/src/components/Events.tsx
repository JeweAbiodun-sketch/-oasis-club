import { useState, type FormEvent } from 'react';
import { COVERS, coverById } from '../data/eventMedia';
import {
  DEMO_TODAY, EVENT_LIMITS, RSVP_LABEL, RSVP_ORDER, formatDate, isPast, pastEvents, upcomingEvents, validateEvent,
  type EventInput, type EventItem, type RsvpStatus,
} from '../data/events';
import { MEMBERS } from '../data/seed';
import { COVER_IDS } from '../state/store';
import { useStore } from '../state/StoreContext';
import { Avatar } from './Avatar';
import { EventDiscussion } from './Comments';
import { Gallery } from './Gallery';

const nameOf = (id: string) => MEMBERS.find((m) => m.id === id)?.name ?? 'Unknown';

function counts(rsvps: Record<string, RsvpStatus> | undefined) {
  const c: Record<RsvpStatus, number> = { going: 0, interested: 0, not_going: 0 };
  Object.values(rsvps ?? {}).forEach((s) => (c[s] += 1));
  return c;
}

function StatusBadge({ e }: { e: EventItem }) {
  if (e.status === 'cancelled') return <span className="badge-pill bad" data-testid={`status-${e.id}`}>Cancelled</span>;
  if (isPast(e)) return <span className="badge-pill" data-testid={`status-${e.id}`}>Past</span>;
  return null;
}

export function RsvpBar({ e, prefix }: { e: EventItem; prefix: string }) {
  const { state, dispatch } = useStore();
  const mine = state.rsvps[e.id]?.[state.actingId];
  const closed = e.status !== 'active' || isPast(e);
  return (
    <div className="rsvp" role="group" aria-label={`RSVP for ${e.title}`}>
      {RSVP_ORDER.map((s) => (
        <button
          key={s}
          type="button"
          className={`btn rsvp-btn${mine === s ? ' on' : ''}`}
          aria-pressed={mine === s}
          disabled={closed}
          data-testid={`${prefix}-${e.id}-${s}`}
          onClick={() => dispatch({ type: 'rsvp', eventId: e.id, status: s })}
        >
          {RSVP_LABEL[s]}
        </button>
      ))}
    </div>
  );
}

function EventCard({ e }: { e: EventItem }) {
  const { state } = useStore();
  const cover = coverById(e.coverId);
  const c = counts(state.rsvps[e.id]);
  return (
    <article className="card event-card" data-testid={`event-${e.id}`}>
      {cover && <img className="event-cover" src={cover.src} alt={cover.alt} />}
      <div className="event-body">
        <div className="event-top">
          <h2 className="event-title"><a href={`#/events/${e.id}`}>{e.title}</a></h2>
          <StatusBadge e={e} />
        </div>
        <p className="event-meta">{formatDate(e.date)} · {e.time}</p>
        <p className="event-meta">{e.location}</p>
        <p className="event-meta">Organizer: {nameOf(e.organizerId)}</p>
        <p className="event-counts" data-testid={`counts-${e.id}`}>{c.going} going · {c.interested} interested</p>
        {e.status === 'active' && !isPast(e) && <RsvpBar e={e} prefix="card-rsvp" />}
      </div>
    </article>
  );
}

export function EventsPage() {
  const { state } = useStore();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const up = upcomingEvents(state.events);
  const past = pastEvents(state.events);
  const list = tab === 'upcoming' ? up : past;
  return (
    <>
      <div className="page-head">
        <h1>Events</h1>
        <a className="btn primary" href="#/events/new" data-testid="create-event-link">Create event</a>
      </div>
      <p className="muted-note">Demo calendar date: {formatDate(DEMO_TODAY)} (fixed so the sample events stay in place).</p>
      <div className="tabs" role="tablist" aria-label="Event lists">
        <button type="button" role="tab" aria-selected={tab === 'upcoming'} className={`chip${tab === 'upcoming' ? ' on' : ''}`} onClick={() => setTab('upcoming')} data-testid="tab-upcoming">
          Upcoming ({up.length})
        </button>
        <button type="button" role="tab" aria-selected={tab === 'past'} className={`chip${tab === 'past' ? ' on' : ''}`} onClick={() => setTab('past')} data-testid="tab-past">
          Past ({past.length})
        </button>
      </div>
      {list.length === 0 && <p className="empty">No {tab} events.</p>}
      <div data-testid="event-list">
        {list.map((e) => (
          <EventCard key={e.id} e={e} />
        ))}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- form

function EventForm(props: { initial: EventInput; submitLabel: string; organizerId: string; onSubmit: (i: EventInput) => void; onCancel: () => void }) {
  const [v, setV] = useState<EventInput>(props.initial);
  const [tried, setTried] = useState(false);
  const errors = validateEvent(v, COVER_IDS);
  const set = (k: keyof EventInput) => (ev: { target: { value: string } }) => setV({ ...v, [k]: ev.target.value });
  const err = (k: keyof EventInput) =>
    tried && errors[k] ? (
      <span className="field-error" role="alert" id={`err-${k}`} data-testid={`error-${k}`}>{errors[k]}</span>
    ) : null;
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    setTried(true);
    if (Object.keys(errors).length === 0) props.onSubmit(v);
  };
  return (
    <form className="card event-form" onSubmit={submit} noValidate data-testid="event-form">
      <p className="muted-note">Organizer: <strong>{nameOf(props.organizerId)}</strong> (the member you are acting as)</p>
      <label className="field">Title
        <input type="text" value={v.title} onChange={set('title')} aria-invalid={tried && !!errors.title} aria-describedby={tried && errors.title ? 'err-title' : undefined} />
        <span className="count">{v.title.length}/{EVENT_LIMITS.title}</span>
        {err('title')}
      </label>
      <label className="field">Description
        <textarea rows={4} value={v.description} onChange={set('description')} aria-invalid={tried && !!errors.description} aria-describedby={tried && errors.description ? 'err-description' : undefined} />
        <span className="count">{v.description.length}/{EVENT_LIMITS.description}</span>
        {err('description')}
      </label>
      <div className="field-row">
        <label className="field">Date
          <input type="date" value={v.date} onChange={set('date')} aria-invalid={tried && !!errors.date} aria-describedby={tried && errors.date ? 'err-date' : undefined} />
          {err('date')}
        </label>
        <label className="field">Time
          <input type="time" value={v.time} onChange={set('time')} aria-invalid={tried && !!errors.time} aria-describedby={tried && errors.time ? 'err-time' : undefined} />
          {err('time')}
        </label>
      </div>
      <label className="field">Location (fictional)
        <input type="text" value={v.location} onChange={set('location')} aria-invalid={tried && !!errors.location} aria-describedby={tried && errors.location ? 'err-location' : undefined} />
        {err('location')}
      </label>
      <label className="field">Cover picture
        <select value={v.coverId} onChange={set('coverId')}>
          {COVERS.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
      </label>
      <div className="form-actions">
        <button type="submit" className="btn primary">{props.submitLabel}</button>
        <button type="button" className="btn" onClick={props.onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export function NewEventPage() {
  const { state, dispatch } = useStore();
  const blank: EventInput = { title: '', description: '', date: '', time: '', location: '', coverId: COVERS[0].id };
  return (
    <>
      <h1>Create an event</h1>
      <p className="muted-note">Everything here is fictional. Use an invented place.</p>
      <EventForm
        initial={blank}
        submitLabel="Create event"
        organizerId={state.actingId}
        onSubmit={(input) => {
          const id = `e${state.nextId}`;
          dispatch({ type: 'createEvent', input });
          window.location.hash = `#/events/${id}`;
        }}
        onCancel={() => (window.location.hash = '#/events')}
      />
    </>
  );
}

// ---------------------------------------------------------------- detail

export function EventPage({ id }: { id: string }) {
  const { state, dispatch } = useStore();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const e = state.events.find((x) => x.id === id);
  if (!e) {
    return (
      <section className="card" data-testid="event-missing">
        <h1>Event not found</h1>
        <p>That event does not exist in this demo.</p>
        <a className="btn" href="#/events">Back to events</a>
      </section>
    );
  }
  const cover = coverById(e.coverId);
  const c = counts(state.rsvps[e.id]);
  const isOrganizer = state.actingId === e.organizerId;
  const editable = e.status === 'active' && !isPast(e);
  const people = (s: RsvpStatus) => Object.entries(state.rsvps[e.id] ?? {}).filter(([, v]) => v === s).map(([m]) => nameOf(m));
  return (
    <>
      <p><a className="backlink" href="#/events">← All events</a></p>
      <article className="card event-detail" data-testid="event-detail">
        {cover && <img className="event-cover big" src={cover.src} alt={cover.alt} />}
        <div className="event-top">
          <h1 className="event-title">{e.title}</h1>
          <StatusBadge e={e} />
        </div>
        <p className="event-meta" data-testid="event-when">{formatDate(e.date)} · {e.time}</p>
        <p className="event-meta">{e.location}</p>
        <p className="event-meta organizer">
          <Avatar member={MEMBERS.find((m) => m.id === e.organizerId)!} size={24} /> Organizer: <a href={`#/member/${e.organizerId}`}>{nameOf(e.organizerId)}</a>
        </p>
        <p className="ptext">{e.description}</p>
        {e.status === 'cancelled' && <p className="notice-box" role="status">This event was cancelled by its organizer.</p>}
        <h2 className="section-title">Your RSVP</h2>
        <RsvpBar e={e} prefix="rsvp" />
        {!editable && <p className="muted-note">RSVP is closed for {e.status === 'cancelled' ? 'a cancelled' : 'a past'} event.</p>}
        <p className="event-counts" data-testid={`counts-${e.id}`}>{c.going} going · {c.interested} interested · {c.not_going} not going</p>
        <details className="who-list">
          <summary>Who responded</summary>
          {RSVP_ORDER.map((s) => (
            <p key={s}><strong>{RSVP_LABEL[s]}:</strong> {people(s).join(', ') || 'nobody yet'}</p>
          ))}
        </details>
        {isOrganizer && editable && !editing && (
          <section className="officer-box" aria-label="Organizer controls" data-testid="organizer-controls">
            <p className="muted-note"><strong>Organizer controls</strong> — a demonstration control, not real authorization.</p>
            <div className="form-actions">
              <button type="button" className="btn" onClick={() => setEditing(true)} data-testid="edit-event">Edit event</button>
              {!confirming && <button type="button" className="btn danger" onClick={() => setConfirming(true)} data-testid="cancel-event">Cancel event</button>}
              {confirming && (
                <>
                  <button type="button" className="btn danger" onClick={() => { dispatch({ type: 'cancelEvent', eventId: e.id }); setConfirming(false); }} data-testid="confirm-cancel-event">
                    Yes, cancel this event
                  </button>
                  <button type="button" className="btn" onClick={() => setConfirming(false)}>Keep event</button>
                </>
              )}
            </div>
          </section>
        )}
        {!isOrganizer && editable && (
          <p className="muted-note" data-testid="not-organizer">Only the organizer ({nameOf(e.organizerId)}) can edit or cancel this event (simulated rule).</p>
        )}
      </article>
      {editing && (
        <EventForm
          initial={{ title: e.title, description: e.description, date: e.date, time: e.time, location: e.location, coverId: e.coverId }}
          submitLabel="Save changes"
          organizerId={e.organizerId}
          onSubmit={(input) => { dispatch({ type: 'editEvent', eventId: e.id, input }); setEditing(false); }}
          onCancel={() => setEditing(false)}
        />
      )}
      <Gallery eventId={e.id} />
      <section className="card" aria-label="Event discussion" data-testid="event-discussion">
        <h2 className="section-title">Discussion ({state.eventComments.filter((x) => x.eventId === e.id).length})</h2>
        <EventDiscussion eventId={e.id} />
      </section>
    </>
  );
}
