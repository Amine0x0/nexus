import { useTranslation } from 'react-i18next';

export default function AuthBranding() {
  const { t } = useTranslation();
  const features = [
    {
      icon: 'forum',
      title: t('auth.branding.roomsTitle', 'Real-time study rooms'),
      desc: t('auth.branding.roomsDesc', 'Chat, presence and friends, live across every connected browser.'),
    },
    {
      icon: 'auto_awesome',
      title: t('auth.branding.copilotTitle', 'AI note copilot'),
      desc: t('auth.branding.copilotDesc', 'Streamed answers, summaries and flashcards next to your notes.'),
    },
    {
      icon: 'corporate_fare',
      title: t('auth.branding.orgsTitle', 'Organizations and roles'),
      desc: t('auth.branding.orgsDesc', 'Create cohorts, manage members, and control access by role.'),
    },
    {
      icon: 'folder_special',
      title: t('auth.branding.vaultTitle', 'Resource vault'),
      desc: t('auth.branding.vaultDesc', 'Upload, preview and manage your study files.'),
    },
    {
      icon: 'terminal',
      title: t('auth.branding.apiTitle', 'Public API'),
      desc: t('auth.branding.apiDesc', 'Build on your data with an API key and documentation.'),
    },
    {
      icon: 'lock',
      title: t('auth.branding.securityTitle', 'Secure sign-in'),
      desc: t('auth.branding.securityDesc', 'OAuth providers and two-factor authentication.'),
    },
  ];

  return (
      <section className="self-stretch lg:col-span-7 flex flex-col rounded-l-2xl bg-bg-main px-6 py-8 lg:px-10 lg:py-12">
      <div className="flex items-center gap-3">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-surface-container p-2.5 border border-outline ring-1 ring-primary-container/30">
          <img
            alt={t('auth.branding.logoAlt')}
            className="h-full w-full object-contain"
            src="/logoNexus.png"
          />
        </div>
        <span className="text-xl font-bold tracking-tight text-text-main">NexusCampus</span>
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <div className="text-center">
          <h1 className="mb-4 text-4xl font-extrabold leading-[1.15] tracking-tight text-text-main lg:text-5xl">
            {t('auth.branding.headline', 'Study together, think faster.')}
          </h1>
          <p className="mx-auto mb-10 max-w-xl text-base font-normal leading-relaxed text-text-muted lg:text-lg">
            {t('auth.branding.subheadline', 'Real-time rooms, AI-assisted notes and organizations for your cohort, in one workspace.')}
          </p>
        </div>

        <div className="mx-auto grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
          {features.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-border-subtle bg-surface-container-low/70 p-4 backdrop-blur-sm transition-all hover:border-primary-container/40 hover:bg-surface-container"
            >
              <div className="mb-2 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container/10 text-primary-container">
                  <span className="material-symbols-outlined text-[19px]">{item.icon}</span>
                </span>
                <h3 className="text-sm font-semibold text-text-main">{item.title}</h3>
              </div>
              <p className="text-xs leading-normal text-text-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

}