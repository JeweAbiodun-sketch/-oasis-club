import { useState } from 'react';
import { MEMBERS, type Post } from '../data/seed';
import { mediaById } from '../data/media';
import { relativeTime } from '../state/store';
import { useStore } from '../state/StoreContext';
import { Avatar } from './Avatar';
import { Comments } from './Comments';
import { ModerationControl } from './Moderation';
import { isOfficer } from '../data/events';

export function PostCard({ post }: { post: Post }) {
  const { state, dispatch } = useStore();
  const [open, setOpen] = useState(false);
  const author = MEMBERS.find((m) => m.id === post.authorId)!;
  const media = mediaById(post.imageId);
  const likes = state.likes[post.id] ?? [];
  const liked = likes.includes(state.actingId);
  const hidden = state.hidden.includes(post.id);
  const officer = isOfficer(state.actingId);
  const nComments = state.comments.filter((c) => c.postId === post.id).length;
  return (
    <article className="card post" data-testid={`post-${post.id}`}>
      <header className="post-head">
        <a className="author" href={`#/member/${author.id}`}>
          <Avatar member={author} />
          <span>
            <strong>{author.name}</strong>
            <small>{relativeTime(post.ts, state.clock)}</small>
          </span>
        </a>
      </header>
      {hidden && !officer && <p className="ptext hidden-note" data-testid={`hidden-${post.id}`}>This post was hidden by an officer (demo moderation).</p>}
      {hidden && officer && (
        <p className="ptext dimmed" data-testid={`hidden-${post.id}`}>
          <span className="tag">Hidden</span> {post.text}
        </p>
      )}
      {!hidden && <p className="ptext">{post.text}</p>}
      {media && (!hidden || officer) && <img className={`pimg${hidden ? ' dimmed' : ''}`} src={media.src} alt={media.alt} />}
      <div className="actions">
        <button
          type="button"
          className={`btn like${liked ? ' on' : ''}`}
          aria-pressed={liked}
          data-testid={`like-${post.id}`}
          onClick={() => dispatch({ type: 'toggleLike', postId: post.id })}
        >
          {liked ? 'Liked' : 'Like'} · <span data-testid={`likecount-${post.id}`}>{likes.length}</span>
        </button>
        <button
          type="button"
          className="btn"
          aria-expanded={open}
          data-testid={`toggle-comments-${post.id}`}
          onClick={() => setOpen((v) => !v)}
        >
          Comments · {nComments}
        </button>
        <ModerationControl targetId={post.id} label={`post by ${author.name}`} />
      </div>
      {open && <Comments postId={post.id} />}
    </article>
  );
}
