import { useState, type FormEvent } from 'react';
import { MEDIA } from '../data/media';
import { MEMBERS } from '../data/seed';
import { LIMITS, validText } from '../state/store';
import { useStore } from '../state/StoreContext';
import { Avatar } from './Avatar';

export function Composer() {
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');
  const [imageId, setImageId] = useState<string | null>(null);
  const me = MEMBERS.find((m) => m.id === state.actingId)!;
  const ok = validText(text, LIMITS.post) !== null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    dispatch({ type: 'addPost', text, imageId });
    setText('');
    setImageId(null);
  };
  return (
    <form className="card composer" onSubmit={submit} aria-label="New post">
      <div className="composer-head">
        <Avatar member={me} />
        <label className="grow">
          <span className="sr">Write a post</span>
          <textarea
            rows={3}
            placeholder={`What's on your mind, ${me.name.split(' ')[0]}?`}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      </div>
      <div className="picker-row" role="group" aria-label="Attach an artificial picture (optional)">
        <button type="button" className={`chip${imageId === null ? ' on' : ''}`} aria-pressed={imageId === null} onClick={() => setImageId(null)}>
          No picture
        </button>
        {MEDIA.map((m) => (
          <button
            type="button"
            key={m.id}
            className={`chip${imageId === m.id ? ' on' : ''}`}
            aria-pressed={imageId === m.id}
            onClick={() => setImageId(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="composer-foot">
        <span className={`count${text.trim().length > LIMITS.post ? ' bad' : ''}`}>{text.length}/{LIMITS.post}</span>
        <button type="submit" className="btn primary" disabled={!ok}>
          Post
        </button>
      </div>
    </form>
  );
}
