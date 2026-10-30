type AuthSwitchTabProps = {
  activeTab: 'signin' | 'signup';
  onTabChange: (tab: 'signin' | 'signup') => void;
};

export default function AuthSwitchTab({ activeTab, onTabChange }: AuthSwitchTabProps) {
  return (
    <div className="flex p-1 bg-surface-container-lowest rounded-xl">
      <button
        className={`auth-tab ${activeTab === 'signin' ? 'auth-tab--active' : 'auth-tab--inactive'}`}
        onClick={() => onTabChange('signin')}
        type="button"
      >
        Sign In
      </button>
      <button
        className={`auth-tab ${activeTab === 'signup' ? 'auth-tab--active' : 'auth-tab--inactive'}`}
        onClick={() => onTabChange('signup')}
        type="button"
      >
        Create Account
      </button>
    </div>
  );
}