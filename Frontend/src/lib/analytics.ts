declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function resolveMeasurementId(): string {
  const explicitGa = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim();
  if (explicitGa) return explicitGa;

  const firebaseMeasurement = import.meta.env.VITE_FIREBASE_MEASUREMENT_ID?.trim();
  if (firebaseMeasurement) return firebaseMeasurement;

  const senderOrMeasurement = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim();
  if (senderOrMeasurement && senderOrMeasurement.startsWith('G-')) {
    return senderOrMeasurement;
  }

  return '';
}

const GA_MEASUREMENT_ID = resolveMeasurementId();
let initialized = false;

export function isAnalyticsConfigured(): boolean {
  return Boolean(GA_MEASUREMENT_ID);
}

export function initAnalytics(): void {
  if (initialized || !GA_MEASUREMENT_ID || typeof window === 'undefined') return;
  initialized = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };

  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, {
    send_page_view: false,
  });

  if (!document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
    document.head.appendChild(script);
  }
}

export function trackEvent(eventName: string, params?: Record<string, unknown>): void {
  if (!GA_MEASUREMENT_ID || typeof window === 'undefined') return;
  if (!initialized) initAnalytics();
  window.gtag?.('event', eventName, params || {});
}

export function trackPageView(path: string): void {
  trackEvent('page_view', {
    page_path: path,
    page_location: typeof window !== 'undefined' ? window.location.href : path,
    page_title: typeof document !== 'undefined' ? document.title : 'OutreachPilot',
  });
}

export function trackConsentUpdated(params: {
  emailSendConsent: boolean;
  emailTrackConsent: boolean;
}): void {
  trackEvent('outreach_consent_updated', {
    email_send_consent: params.emailSendConsent,
    email_track_consent: params.emailTrackConsent,
  });
}

export function trackEmailSent(params: {
  founderId: string;
  founderName: string;
  company: string;
  sector: string;
  toEmail: string;
}): void {
  trackEvent('email_sent', {
    founder_id: params.founderId,
    founder_name: params.founderName,
    company: params.company,
    sector: params.sector,
    recipient_domain: params.toEmail.split('@')[1] || '',
  });
}

export function trackEmailSendFailed(params: { founderId: string; reason: string }): void {
  trackEvent('email_send_failed', {
    founder_id: params.founderId,
    reason: params.reason.slice(0, 100),
  });
}

export function trackEmailReplyReceived(params: { newRepliesCount: number }): void {
  trackEvent('email_reply_received', {
    new_replies_count: params.newRepliesCount,
  });
}
