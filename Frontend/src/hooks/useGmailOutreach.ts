import { useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { trackEmailSendFailed, trackEmailSent } from '@/lib/analytics';
import { sendFounderEmail, type SendFounderEmailResponse } from '@/lib/api';

type SendOutreachParams = {
  founderId: string;
  founderName: string;
  company: string;
  sector: string;
  subject: string;
  body: string;
  threadId?: string;
  trackConsentOverride?: boolean;
};

export type SendOutreachResult = {
  toEmail: string;
  tracked: boolean;
  response: SendFounderEmailResponse;
};

export function useGmailOutreach() {
  const { user, backendUser, gmailAccessToken, connectGmailAccess } = useAuth();

  const sendEmail = useCallback(
    async ({
      founderId,
      founderName,
      company,
      sector,
      subject,
      body,
      threadId,
      trackConsentOverride,
    }: SendOutreachParams): Promise<SendOutreachResult> => {
      const toEmail = (backendUser?.email || user?.email || '').trim();
      if (!toEmail) {
        throw new Error('No email address is available on your signed-in account.');
      }

      try {
        let token = gmailAccessToken;
        if (!token) {
          token = await connectGmailAccess();
        }
        if (!token) {
          throw new Error('Google Gmail permission is required to send email on your behalf.');
        }

        let response: SendFounderEmailResponse;
        try {
          response = await sendFounderEmail({
            founderId,
            toEmail,
            subject,
            body,
            gmailAccessToken: token,
            threadId,
          });
        } catch (firstErr) {
          const message = firstErr instanceof Error ? firstErr.message : '';
          if (message.toLowerCase().includes('gmail')) {
            const refreshed = await connectGmailAccess();
            if (!refreshed) throw firstErr;
            response = await sendFounderEmail({
              founderId,
              toEmail,
              subject,
              body,
              gmailAccessToken: refreshed,
              threadId,
            });
          } else {
            throw firstErr;
          }
        }

        const tracked =
          typeof trackConsentOverride === 'boolean'
            ? trackConsentOverride
            : Boolean(backendUser?.email_track_consent || response.tracked);

        if (tracked) {
          trackEmailSent({
            founderId,
            founderName,
            company,
            sector,
            toEmail,
          });
        }

        return { toEmail, tracked, response };
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : 'Failed to send email.';
        if (backendUser?.email_track_consent) {
          trackEmailSendFailed({ founderId, reason: message });
        }
        throw cause;
      }
    },
    [backendUser, user, gmailAccessToken, connectGmailAccess]
  );

  return { sendEmail };
}
