import { MEMBERS } from '../data/seed';
import { useStore } from '../state/StoreContext';
import type { Route } from '../state/route';
import { Avatar } from './Avatar';
import { RoleNote } from './Moderation';

export function DemoBanner() {
  const { resetDemo } = useStore();
  return (
    <div className="banner" role="status" data-testid="demo-banner">
      <strong>SYNTHETIC DEMO — no real data</strong>
      <button type="button" className="btn small" onClick={resetDemo}>
        Reset demo data
      </button>
    </div>
  );
}

export function ActingMemberPicker() {
  const { state, dispatch } = useStore();
  return (
    <div className="picker-wrap">
    <label className="picker">
      <span>Acting as</span>
      <select
        aria-label="Acting as"
        value={state.actingId}
        onChange={(e) => dispatch({ type: 'setActing', memberId: e.target.value })}
      >
        {MEMBERS.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
    </label>
    <RoleNote />
    </div>
  );
}

export function NavBar({ route }: { route: Route }) {
  const { state } = useStore();
  const own = route.name === 'member' && route.id === state.actingId;
  const unread = state.notices.filter((n) => n.toId === state.actingId && !n.read).length;
  const inEvents = route.name === 'events' || route.name === 'eventNew' || route.name === 'event';
  return (
    <nav className="nav" aria-label="Main" data-testid="main-nav">
      <a href="#/feed" aria-current={route.name === 'feed' ? 'page' : undefined}>Feed</a>
      <a href="#/events" aria-current={inEvents ? 'page' : undefined}>Events</a>
      <a href="#/notifications" aria-current={route.name === 'notifications' ? 'page' : undefined} aria-label={unread ? `Alerts, ${unread} unread` : 'Alerts'}>
        Alerts{unread > 0 && <span className="count-badge" data-testid="unread-count">{unread}</span>}
      </a>
      <a href={`#/member/${state.actingId}`} aria-current={own ? 'page' : undefined}>My profile</a>
      <a href="#/about" aria-current={route.name === 'about' ? 'page' : undefined}>About</a>
    </nav>
  );
}

export function MemberList({ className }: { className: string }) {
  return (
    <section className={className} aria-label="Members">
      <h2 className="side-title">Members</h2>
      <ul className="member-list">
        {MEMBERS.map((m) => (
          <li key={m.id}>
            <a className="member-link" href={`#/member/${m.id}`}>
              <Avatar member={m} size={32} />
              <span>{m.name}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
