import logo512 from '../assets/oasis-logo-512.png';
import { useStore } from '../state/StoreContext';

export function Welcome() {
  const { welcomeHidden, hideWelcome } = useStore();
  if (welcomeHidden) return null;
  return (
    <section className="card welcome" aria-labelledby="welcome-title" data-testid="welcome">
      <img className="welcome-logo" src={logo512} alt="OASIS Club of Otun Ekiti logo" width={112} height={112} />
      <div className="welcome-body">
        <h2 id="welcome-title">Welcome to OASIS Events Hub</h2>
        <p className="welcome-motto">Club of Otun Ekiti · Be Fruitful</p>
        <p className="welcome-note">A demo of the social feed. Every member and post here is fictional.</p>
        <button type="button" className="btn small" onClick={hideWelcome} aria-label="Hide welcome card">
          Hide
        </button>
      </div>
    </section>
  );
}
