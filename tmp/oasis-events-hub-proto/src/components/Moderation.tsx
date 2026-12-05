import { isOfficer } from '../data/events';
import { useStore } from '../state/StoreContext';

// Simulated officer moderation: a demonstration control, not real authorization or security.
export function ModerationControl({ targetId, label }: { targetId: string; label: string }) {
  const { state, dispatch } = useStore();
  if (!isOfficer(state.actingId)) return null;
  const hidden = state.hidden.includes(targetId);
  return (
    <button
      type="button"
      className="linkbtn officer"
      data-testid={`${hidden ? 'restore' : 'hide'}-${targetId}`}
      aria-label={`${hidden ? 'Restore' : 'Hide'} ${label} (officer demo control)`}
      onClick={() => dispatch({ type: 'moderate', targetId, hide: !hidden })}
    >
      {hidden ? 'Restore' : 'Hide'}
    </button>
  );
}

export function RoleNote() {
  const { state } = useStore();
  const officer = isOfficer(state.actingId);
  return (
    <p className="role-note" data-testid="role-note">
      Demo role: <strong>{officer ? 'Officer' : 'Member'}</strong>
      <span className="role-sub"> — simulated, not real authorization</span>
    </p>
  );
}
