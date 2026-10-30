export default function AuthBranding() {
  const features = [
    {
      icon: 'forum',
      title: 'Real-time study rooms',
      desc: 'Chat, presence and friends, live across every connected browser.',
    },
    {
      icon: 'auto_awesome',
      title: 'AI note copilot',
      desc: 'Streamed answers, summaries and flashcards next to your notes.',
    },
    {
      icon: 'corporate_fare',
      title: 'Organizations and roles',
      desc: 'Create cohorts, manage members, and control access by role.',
    },
    {
      icon: 'folder_special',
      title: 'Resource vault',
      desc: 'Upload, preview and manage your study files.',
    },
    {
      icon: 'terminal',
      title: 'Public API',
      desc: 'Build on your data with an API key and documentation.',
    },
    {
      icon: 'lock',
      title: 'Secure sign-in',
      desc: 'OAuth providers and two-factor authentication.',
    },
  ];

  return (
      <section className="self-start lg:col-span-7 flex flex-col justify-between rounded-l-2xl bg-bg-main px-6 py-8 lg:px-10 lg:py-12">
      <div className="flex items-center gap-3">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-surface-container p-2.5 shadow-inner ring-1 ring-primary-container/30">
          <img
            alt="NexusCampus Logo"
            className="h-full w-full object-contain"
            src="/logoNexus.png"
          />
        </div>
        <span className="text-xl font-bold tracking-tight text-text-main">NexusCampus</span>
      </div>

      <div className="mt-12">
        <h1 className="mb-4 text-4xl font-extrabold leading-[1.15] tracking-tight text-text-main lg:text-5xl">
          Study together, think faster.
        </h1>
        <p className="mb-10 max-w-xl text-base font-normal leading-relaxed text-text-muted lg:text-lg">
          Real-time rooms, AI-assisted notes and organizations for your cohort, in one workspace.
        </p>
      </div>

      <div className="grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
        {features.map((item, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-border-subtle bg-surface-container-low/70 p-4 backdrop-blur-sm transition-all hover:border-primary-container/40 hover:bg-surface-container"
          >
            <div className="flex items-center gap-3 mb-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container/10 text-primary-container">
                <span className="material-symbols-outlined text-[19px]">{item.icon}</span>
              </span>
              <h3 className="text-sm font-semibold text-text-main">{item.title}</h3>
            </div>
            <p className="text-xs leading-normal text-text-muted">{item.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );

}