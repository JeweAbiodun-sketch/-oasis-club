import logo128 from './assets/oasis-logo-128.png';
import { ActingMemberPicker, DemoBanner, MemberList, NavBar } from './components/Chrome';
import { EventPage, EventsPage, NewEventPage } from './components/Events';
import { NotificationsPage } from './components/Notifications';
import { AboutPage, FeedPage, ProfilePage } from './components/Pages';
import { useRoute } from './state/route';
import { StoreProvider } from './state/StoreContext';

/** `online` hides the offline demo's controls (banner and "Acting as" picker): online, identity comes from sign-in. */
export function Shell({ online = false }: { online?: boolean } = {}) {
  const route = useRoute();
  return (
    <div className="shell">
      {!online && <DemoBanner />}
      <header className="top">
        <span className="brandwrap">
          <img className="brand-logo" src={logo128} alt="OASIS Club of Otun Ekiti logo" width={40} height={40} />
          <span className="brand">OASIS Events Hub</span>
        </span>
        {!online && <ActingMemberPicker />}
      </header>
      <NavBar route={route} />
      <main className="main">
        {route.name === 'feed' && <FeedPage />}
        {route.name === 'member' && <ProfilePage id={route.id} />}
        {route.name === 'about' && <AboutPage />}
        {route.name === 'events' && <EventsPage />}
        {route.name === 'eventNew' && <NewEventPage />}
        {route.name === 'event' && <EventPage id={route.id} />}
        {route.name === 'notifications' && <NotificationsPage />}
      </main>
      <MemberList className="side" />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
