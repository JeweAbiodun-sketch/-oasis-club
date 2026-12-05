import { MEMBERS } from '../data/seed';
import { useStore } from '../state/StoreContext';
import { Avatar } from './Avatar';
import { Composer } from './Composer';
import { PostCard } from './PostCard';
import { Welcome } from './Welcome';

export function FeedPage() {
  const { state } = useStore();
  return (
    <>
      <h1 className="sr">Feed</h1>
      <Welcome />
      <section className="strip" aria-label="Members strip">
        {MEMBERS.map((m) => (
          <a key={m.id} className="strip-item" href={`#/member/${m.id}`} aria-label={m.name}>
            <Avatar member={m} size={48} />
          </a>
        ))}
      </section>
      <Composer />
      {state.posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </>
  );
}

export function ProfilePage({ id }: { id: string }) {
  const { state } = useStore();
  const m = MEMBERS.find((x) => x.id === id)!;
  const posts = state.posts.filter((p) => p.authorId === id);
  return (
    <>
      <section className="card profile" data-testid="profile">
        <Avatar member={m} size={96} />
        <div>
          <h1>{m.name}</h1>
          <p className="handle">@{m.handle}</p>
          <p>{m.bio}</p>
        </div>
      </section>
      <h2 className="section-title">Posts ({posts.length})</h2>
      {posts.length === 0 && <p className="empty">No posts yet.</p>}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </>
  );
}

export function AboutPage() {
  const { resetDemo } = useStore();
  return (
    <section className="card about">
      <h1>About this demo</h1>
      <p>
        OASIS Events Hub is an independent prototype with entirely fictional members, posts and artificial pictures.
        It runs only in this browser: nothing is sent anywhere, there is no sign-in, and nothing real is stored.
      </p>
      <ul>
        <li>Milestone M1: social feed, likes, comments and replies.</li>
        <li>Milestone M2: events, RSVP, galleries, event discussions, simulated officer moderation and in-app notifications.</li>
        <li>
          Roles are a demonstration only. "Acting as" lets you switch between fictional members; Lucius Hartwell-Pike and
          Philippa Dunmore are simulated officers. This is not real authorization or security.
        </li>
        <li>Your changes are kept in this browser only. Use the button below to restore the original demo content.</li>
      </ul>
      <button type="button" className="btn primary" onClick={resetDemo}>
        Reset demo data
      </button>
    </section>
  );
}
