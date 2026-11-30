import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

type LegalFooterProps = {
  // "inline" is the login card's one-line notice ("By continuing you accept
  // the Terms and Privacy Policy"). "bar" is the standalone footer used on
  // authenticated pages, where the visitor is no longer accepting anything.
  variant?: 'inline' | 'bar';
};

/**
 * The only place the Terms and Privacy Policy links are rendered.
 *
 * They used to live in AuthFooter, which is mounted by AuthCard, so they were
 * reachable only while signed out. Signed-in users had no link to either
 * document anywhere in the app.
 */
export default function LegalFooter({ variant = 'bar' }: LegalFooterProps) {
  const { t } = useTranslation();

  const termsLink = (
    <Link to="/terms" className="text-primary hover:text-primary-fixed transition-colors">
      {t('legal.termsTitle', 'Terms of Service')}
    </Link>
  );
  const privacyLink = (
    <Link to="/privacy" className="text-primary hover:text-primary-fixed transition-colors">
      {t('legal.privacyTitle', 'Privacy Policy')}
    </Link>
  );

  if (variant === 'inline') {
    return (
      <p className="text-center font-label-sm text-label-sm text-text-muted pt-space-xs">
        {t('auth.footer.notice', 'By continuing you accept the')} {termsLink}{' '}
        {t('auth.footer.and', 'and')} {privacyLink}
      </p>
    );
  }

  return (
    <footer className="fixed bottom-0 inset-x-0 z-30 min-h-16 border-t bg-background/95 backdrop-blur-sm px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-center">
      <nav
        aria-label={t('legal.footerNav', 'Legal')}
        className="flex flex-wrap items-center justify-center gap-x-space-md gap-y-space-xs font-label-sm text-label-sm text-text-muted"
      >
        {termsLink}
        <span aria-hidden="true" className="text-outline">
          ·
        </span>
        {privacyLink}
      </nav>
    </footer>
  );
}
