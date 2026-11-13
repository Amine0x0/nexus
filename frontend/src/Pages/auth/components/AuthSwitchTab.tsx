import { useTranslation } from 'react-i18next';

type AuthSwitchTabProps = {
  activeTab: 'signin' | 'signup';
  onTabChange: (tab: 'signin' | 'signup') => void;
};

export default function AuthSwitchTab({ activeTab, onTabChange }: AuthSwitchTabProps) {
  const { t } = useTranslation();

  return (
    <div className="flex p-1 bg-surface-container-lowest rounded-xl">
      <button
        className={`auth-tab ${activeTab === 'signin' ? 'auth-tab--active' : 'auth-tab--inactive'}`}
        onClick={() => onTabChange('signin')}
        type="button"
      >
        {t('auth.tab.signIn', 'Sign In')}
      </button>
      <button
        className={`auth-tab ${activeTab === 'signup' ? 'auth-tab--active' : 'auth-tab--inactive'}`}
        onClick={() => onTabChange('signup')}
        type="button"
      >
        {t('auth.tab.createAccount', 'Create Account')}
      </button>
    </div>
  );
}