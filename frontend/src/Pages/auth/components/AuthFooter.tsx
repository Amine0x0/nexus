import { useTranslation } from 'react-i18next';

export default function AuthFooter() {
  const { t } = useTranslation();

  return (
    <p className="text-center font-label-sm text-label-sm text-text-muted pt-space-xs">
      {t('auth.footer.byContinuing', 'By continuing you accept the')}{' '}
      <a href="/terms" className="text-primary hover:text-primary-fixed transition-colors">
        {t('auth.footer.terms', 'Terms of Service')}
      </a>
      {' '}{t('auth.footer.and', 'and')}{' '}
      <a href="/privacy" className="text-primary hover:text-primary-fixed transition-colors">
        {t('auth.footer.privacy', 'Privacy Policy')}
      </a>
    </p>
  );
}