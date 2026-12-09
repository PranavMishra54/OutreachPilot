import { useEffect, useState } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { initAnalytics, trackPageView } from '@/lib/analytics';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import Marquee from '@/components/Marquee';
import Stats from '@/components/Stats';
import CTA from '@/components/CTA';
import Footer from '@/components/Footer';
import HowItWorksPage from '@/pages/HowItWorksPage';
import AuthPage from '@/pages/AuthPage';
import ResumeUploadPage from '@/pages/ResumeUploadPage';
import StartPage from '@/pages/StartPage';
import MatchesPage from '@/pages/MatchesPage';
import DashboardPage from '@/pages/DashboardPage';
import PersonPage from '@/pages/PersonPage';
import DraftPage from '@/pages/DraftPage';
import OutreachPage from '@/pages/OutreachPage';
import ProfilePage from '@/pages/ProfilePage';

function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const handleNavigation = () => setCurrentPath(window.location.pathname);
    const handleLinkClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a');
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
      const destination = new URL(anchor.href);
      if (destination.origin !== window.location.origin || destination.hash && destination.pathname === window.location.pathname) return;
      event.preventDefault();
      window.history.pushState({}, '', `${destination.pathname}${destination.search}${destination.hash}`);
      handleNavigation();
    };
    window.addEventListener('popstate', handleNavigation);
    document.addEventListener('click', handleLinkClick);
    return () => {
      window.removeEventListener('popstate', handleNavigation);
      document.removeEventListener('click', handleLinkClick);
    };
  }, []);

  const path = currentPath.replace(/\/+$/, '') || '/';

  useEffect(() => {
    initAnalytics();
    trackPageView(path);
  }, [path]);

  let page = null;

  if (path === '/login' || path === '/auth') {
    page = <AuthPage initialMode="signin" />;
  } else if (path === '/signup') {
    page = <AuthPage initialMode="signup" />;
  } else if (path === '/profile') {
    page = <ProfilePage />;
  } else if (path === '/resume') {
    page = <ResumeUploadPage />;
  } else if (path === '/start') {
    page = <StartPage />;
  } else if (path === '/matches') {
    page = <MatchesPage />;
  } else if (path === '/dashboard') {
    page = <DashboardPage />;
  } else if (path === '/outreach') {
    page = <OutreachPage />;
  } else if (path.startsWith('/people/')) {
    page = <PersonPage id={decodeURIComponent(path.slice('/people/'.length))} />;
  } else if (path.startsWith('/draft/')) {
    page = <DraftPage id={decodeURIComponent(path.slice('/draft/'.length))} />;
  } else if (path === '/how-it-works') {
    page = <HowItWorksPage />;
  } else if (path === '/') {
    page = (
      <main>
        <Hero />
        <Marquee />
        <Stats />
        <CTA />
      </main>
    );
  } else {
    page = (
      <main className="mx-auto min-h-[60vh] max-w-7xl px-5 pb-20 pt-32 sm:px-8">
        <h1 className="font-display text-4xl font-bold text-ink">Page not found</h1>
      </main>
    );
  }

  return (
    <AuthProvider>
      <div className="min-h-screen bg-cream text-ink antialiased">
        <Navbar />
        {page}
        <Footer />
      </div>
    </AuthProvider>
  );
}

export default App;
