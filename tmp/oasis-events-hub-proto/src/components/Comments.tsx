import { useState, type FormEvent } from 'react';
import { MEMBERS } from '../data/seed';
import { isOfficer } from '../data/events';
import { LIMITS, relativeTime, validText } from '../state/store';
import { useStore } from '../state/StoreContext';
import { Avatar } from './Avatar';
import { ModerationControl } from './Moderation';

type Item = { id: string; parentId: string | null; authorId: string; text: string; ts: number };

function CommentForm(props: { parentId: string | null; label: string; onAdd: (text: string, parentId: string | null) => void; onDone?: () => void }) {
  const [text, setText] = useState('');
  const ok = validText(text, LIMITS.comment) !== null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    props.onAdd(text, props.parentId);
    setText('');
    props.onDone?.();
  };
  return (
    <form className="comment-form" onSubmit={submit}>
      <input
        type="text"
        aria-label={props.label}
        placeholder={props.label}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <span className="count" aria-hidden="true">{text.length}/{LIMITS.comment}</span>
      <button type="submit" className="btn small" disabled={!ok}>Send</button>
    </form>
  );
}

function Line({ x, noun }: { x: Item; noun: string }) {
  const { state } = useStore();
  const who = MEMBERS.find((m) => m.id === x.authorId)!;
  const hidden = state.hidden.includes(x.id);
  const officer = isOfficer(state.actingId);
  return (
    <>
      <span className="who">{who.name}</span> <span className="time">{relativeTime(x.ts, state.clock)}</span>
      {hidden && !officer && <p className="ctext hidden-note" data-testid={`hidden-${x.id}`}>This {noun} was hidden by an officer (demo moderation).</p>}
      {hidden && officer && (
        <p className="ctext dimmed" data-testid={`hidden-${x.id}`}>
          <span className="tag">Hidden</span> {x.text}
        </p>
      )}
      {!hidden && <p className="ctext">{x.text}</p>}
      <ModerationControl targetId={x.id} label={`${noun} by ${who.name}`} />
    </>
  );
}

function Row({ c, replies, noun, onAdd }: { c: Item; replies: Item[]; noun: string; onAdd: (text: string, parentId: string | null) => void }) {
  const [replying, setReplying] = useState(false);
  const who = MEMBERS.find((m) => m.id === c.authorId)!;
  return (
    <li className="comment" data-testid={`comment-${c.id}`}>
      <Avatar member={who} size={32} />
      <div className="cbody">
        <Line x={c} noun={noun} />
        <button type="button" className="linkbtn" onClick={() => setReplying((v) => !v)} aria-expanded={replying}>
          Reply
        </button>
        {replies.length > 0 && (
          <ul className="replies">
            {replies.map((r) => {
              const rw = MEMBERS.find((m) => m.id === r.authorId)!;
              return (
                <li className="comment reply" key={r.id} data-testid={`comment-${r.id}`}>
                  <Avatar member={rw} size={28} />
                  <div className="cbody"><Line x={r} noun="reply" /></div>
                </li>
              );
            })}
          </ul>
        )}
        {replying && <CommentForm parentId={c.id} label={`Reply to ${who.name}`} onAdd={onAdd} onDone={() => setReplying(false)} />}
      </div>
    </li>
  );
}

function Thread(props: { threadId: string; items: Item[]; noun: string; formLabel: string; onAdd: (text: string, parentId: string | null) => void }) {
  const top = props.items.filter((c) => c.parentId === null);
  return (
    <div className="comments" data-testid={`comments-${props.threadId}`}>
      <ul className="clist">
        {top.map((c) => (
          <Row key={c.id} c={c} noun={props.noun} replies={props.items.filter((r) => r.parentId === c.id)} onAdd={props.onAdd} />
        ))}
      </ul>
      <CommentForm parentId={null} label={props.formLabel} onAdd={props.onAdd} />
    </div>
  );
}

export function Comments({ postId }: { postId: string }) {
  const { state, dispatch } = useStore();
  const items = state.comments.filter((c) => c.postId === postId);
  return (
    <Thread
      threadId={postId}
      items={items}
      noun="comment"
      formLabel="Add a comment"
      onAdd={(text, parentId) => dispatch({ type: 'addComment', postId, text, parentId })}
    />
  );
}

export function EventDiscussion({ eventId }: { eventId: string }) {
  const { state, dispatch } = useStore();
  const items = state.eventComments.filter((c) => c.eventId === eventId);
  return (
    <Thread
      threadId={eventId}
      items={items}
      noun="comment"
      formLabel="Add to the discussion"
      onAdd={(text, parentId) => dispatch({ type: 'addEventComment', eventId, text, parentId })}
    />
  );
}
