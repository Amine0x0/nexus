import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { AuthUser } from '../../../../types/auth/auth';

interface WelcomeProps {
    user: AuthUser;
}

export function MyWelcome({ user }: WelcomeProps) {
    const navigate = useNavigate();
    const { t } = useTranslation();

    return (
        <div className="rounded-xl bg-surface-container/80 p-space-lg border border-outline">
            <div
                className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-space-lg">
                <div className="flex flex-col gap-space-xs">
                    <div className="flex flex-wrap items-center gap-space-sm">
                        <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-tertiary-container/15 text-tertiary font-label-sm text-label-sm font-medium">
                            {user.email}
                        </span>
                    </div>
                    <h1 className="font-headline-xl text-headline-xl text-text-main tracking-tight mt-1">
                        {t('dashboard.welcome', 'Welcome back,')} {(user.username ?? '').slice(0, 9)}{(user.username ?? '').length > 9 ? '...' : ''}
                    </h1>
                    <p className="font-body-md text-body-md text-text-muted mt-0.5">
                        {t('dashboard.studySubtitle', 'Track your study sessions, tasks, and daily progress.')}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-space-sm shrink-0">
                    <button
                        onClick={() => navigate('/live-study-rooms')}
                        className="group relative flex items-center gap-space-xs px-space-md py-2.5 rounded-lg bg-surface-container-high text-on-surface hover:bg-surface-bright transition-all border border-outline active:scale-95 cursor-pointer"
                        type="button">
                        <span
                            className="material-symbols-outlined text-headline-sm text-secondary group-hover:rotate-12 transition-transform">meeting_room</span>
                        <span className="font-label-md text-label-md">{t('nav.studyRooms', 'Study rooms')}</span>
                    </button>
                    <button
                        onClick={() => navigate('/ai-roadmap')}
                        className="flex items-center gap-space-xs px-space-md py-2.5 rounded-lg bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary transition-all border border-outline active:scale-95 cursor-pointer"
                        type="button">
                        <span className="material-symbols-outlined text-headline-sm">neurology</span>
                        <span className="font-label-md text-label-md font-semibold">{t('dashboard.newSprint', 'New AI Study Sprint')}</span>
                        <span className="material-symbols-outlined text-label-md rtl:rotate-180">arrow_forward</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
