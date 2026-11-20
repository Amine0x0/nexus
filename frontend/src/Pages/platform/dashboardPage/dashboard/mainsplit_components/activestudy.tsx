import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { SeedUserStat, SeedActiveTrack } from "../../../../../api/platform/api";

interface ActiveStudyProps {
    userStats?: SeedUserStat;
    activeTrack?: SeedActiveTrack;
    notes?: any[];
    metrics?: {
        totalTasks?: number;
        completedTasks?: number;
        totalNotes?: number;
    };
}

export function Active_study({
    userStats,
    notes = [],
    metrics,
}: ActiveStudyProps) {
    const navigate = useNavigate();
    const { t } = useTranslation();

    const totalTasks = metrics?.totalTasks ?? (userStats?.completed_tasks_count ? userStats.completed_tasks_count + 2 : 0);
    const completedTasks = metrics?.completedTasks ?? userStats?.completed_tasks_count ?? 0;
    const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progressPct / 100) * circumference;

    const totalNotes = metrics?.totalNotes ?? notes.length;
    const activeNote = notes.find((n) => n.type === "note") || notes[0];

    return (
        <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg border border-outline">
            <div className="flex items-center justify-between pb-space-md">
                <div className="flex items-center gap-space-sm">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined text-headline-sm">edit_note</span>
                    </div>
                    <div>
                        <h2 className="font-headline-md text-headline-md text-text-main">
                            {t('dashboard.activeStudy.title', 'Study Workspace')}
                        </h2>
                        <span className="font-body-sm text-body-sm text-text-muted">
                            {totalNotes} {totalNotes === 1 ? t('dashboard.activeStudy.docSingular', 'Note / Document') : t('dashboard.activeStudy.docPlural', 'Notes & Documents')} {t('dashboard.activeStudy.inKnowledgeBase', 'in Knowledge Base')}
                        </span>
                    </div>
                </div>
                <button
                    onClick={() => navigate('/notes')}
                    className="p-1.5 rounded-lg bg-surface-container-high hover:bg-surface-bright text-text-muted hover:text-text-main transition-colors cursor-pointer"
                    title={t('nav.notes', 'Notes & AI Studio')}
                    type="button"
                >
                    <span className="material-symbols-outlined text-headline-sm">open_in_new</span>
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-space-lg items-center py-space-xs">
                {/* Circular Radial SVG Progress */}
                <div className="md:col-span-5 flex flex-col items-center justify-center p-space-sm rounded-xl bg-surface-container-lowest/50">
                    <div className="relative flex items-center justify-center">
                        <svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 120 120">
                            <circle
                                className="text-surface-container-highest"
                                cx="60"
                                cy="60"
                                fill="none"
                                r={radius}
                                stroke="currentColor"
                                strokeWidth="8"
                            />
                            {/* Progress Fill */}
                            <circle
                                className="text-primary transition-all duration-1000"
                                cx="60"
                                cy="60"
                                fill="none"
                                r={radius}
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeWidth="8"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeDashoffset}
                            />
                        </svg>
                        <div className="absolute flex flex-col items-center justify-center text-center">
                            <span className="font-headline-xl text-headline-xl text-text-main font-bold tracking-tight leading-none">
                                {progressPct}%
                            </span>
                            <span className="font-label-sm text-label-sm text-text-muted mt-1 uppercase tracking-wider">
                                {t('dashboard.metrics.tasksDone', 'Completed')}
                            </span>
                        </div>
                    </div>
                    <div className="mt-space-sm flex items-center gap-space-md text-center font-code-sm text-code-sm">
                        <div>
                            <span className="text-text-muted block">{t('dashboard.metrics.tasksDone', 'Completed')}</span>
                            <span className="text-text-main font-semibold">{completedTasks} / {totalTasks}</span>
                        </div>
                        <div className="w-px h-6 bg-surface-container-highest"></div>
                        <div>
                            <span className="text-text-muted block">{t('dashboard.metrics.saved', 'Saved')} {t('dashboard.metrics.notes', 'Notes')}</span>
                            <span className="text-primary font-semibold">{totalNotes}</span>
                        </div>
                    </div>
                </div>

                {/* Real Study Notes Preview */}
                <div className="md:col-span-7 flex flex-col gap-space-sm">
                    {activeNote ? (
                        <div className="p-space-md rounded-xl bg-surface-container-high/60 flex flex-col gap-space-xs">
                            <div className="flex items-center justify-between">
                                <span className="font-label-sm text-label-sm text-primary uppercase font-bold tracking-wider">
                                    {t('dashboard.activeStudy.recentNote', 'Recent Note')}
                                </span>
                                <span className="font-code-sm text-code-sm px-2 py-0.5 rounded bg-surface-container text-secondary">
                                    {activeNote.type || t('dashboard.activeStudy.document', 'Document')}
                                </span>
                            </div>
                            <h3 className="font-headline-sm text-headline-sm text-text-main truncate">
                                {activeNote.name}
                            </h3>
                            <p className="font-body-sm text-body-sm text-text-muted line-clamp-2">
                                {activeNote.content ? activeNote.content.replace(/[#*`_]/g, '').slice(0, 120) : t('dashboard.activeStudy.defaultDocDesc', 'Interactive notes and study documentation.')}
                            </p>
                            <div className="flex items-center justify-between pt-space-xs mt-1">
                                <span className="font-code-sm text-code-sm text-text-muted">
                                    {t('dashboard.activeStudy.availableInNotes', 'Available in Notes Studio')}
                                </span>
                                <button
                                    onClick={() => navigate('/notes')}
                                    className="px-3 py-1 rounded bg-primary text-on-primary font-label-sm text-label-sm hover:brightness-110 transition-all font-semibold cursor-pointer"
                                    type="button"
                                >
                                    {t('dashboard.activeStudy.openNote', 'Open Note')}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="p-space-md rounded-xl bg-surface-container-high/60 flex flex-col items-center justify-center text-center gap-2 py-8">
                            <span className="material-symbols-outlined text-headline-lg text-text-muted">note_add</span>
                            <p className="font-body-md text-body-md text-text-main"> {t('dashboard.metrics.nostudyet', 'No study notes yet')}</p>
                            <p className="font-body-sm text-body-sm text-text-muted">{t('dashboard.metrics.createfirsttask', 'Create your first study note to organize your learning.')}</p>
                            <button
                                onClick={() => navigate('/notes')}
                                className="mt-2 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label-sm text-label-sm hover:brightness-110 transition-all font-semibold cursor-pointer"
                                type="button"
                            >
                                {t('dashboard.activeStudy.goToNotes', 'Go to Notes & AI Studio')}
                            </button>
                        </div>
                    )}

                    {/* Secondary notes list preview if multiple exist */}
                    {notes.length > 1 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                            {notes.slice(1, 4).map((n) => (
                                <button
                                    key={n.id}
                                    onClick={() => navigate('/notes')}
                                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container-lowest/80 text-text-muted hover:text-text-main hover:bg-surface-container text-xs transition-colors cursor-pointer truncate max-w-[200px]"
                                    type="button"
                                >
                                    <span className="material-symbols-outlined text-sm text-primary">description</span>
                                    <span className="truncate">{n.name}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
