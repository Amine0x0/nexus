import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/auth/AuthContext';
import type { PlatformUser } from '../../../api/platform/api';

const SearchBar = () => (
    <div className="flex-1 max-w-2xl px-space-md">
        <div className="relative flex items-center w-full">
            <span className="material-symbols-outlined absolute left-3 text-text-muted pointer-events-none text-headline-sm">
                search
            </span>
            <input
                className="w-full h-10 pl-10 pr-12 rounded-lg bg-bg-input text-on-surface placeholder:text-text-muted font-body-md text-body-md outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-primary-container transition-all"
                placeholder="Search roadmaps, rooms, security logs... ⌘K"
                type="text"
            />
            <span className="absolute right-3 font-code-sm text-code-sm text-text-muted bg-surface-container-high px-1.5 py-0.5 rounded">
                ⌘K
            </span>
        </div>
    </div>
);

const UserProfile = ({ userProf }: { userProf: { username: string; email: string; avatarUrl: string | null; role: string } }) => (
    <div className="flex items-center gap-space-sm pl-space-xs">
        <div className="relative">
            {userProf.avatarUrl ? <img alt="Profile" className="w-8 h-8 rounded-full object-cover" src={userProf.avatarUrl} /> :
                <span aria-label={userProf.username} className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-semibold">{userProf.username.slice(0,1).toUpperCase()}</span>}
        </div>
        <div className="hidden md:flex flex-col">
            <span className="font-label-md text-label-md text-text-main leading-tight">{userProf.username}</span>
            <span className="font-label-sm text-label-sm text-text-muted">{userProf.email}</span>
        </div>
    </div>
);

export function MyNavbar({ onToggleSidebar }: { onToggleSidebar?: () => void } = {}) {
    const { user, logout } = useAuth();
    const [platformUser, setPlatformUser] = useState<PlatformUser | null>(() => {
        try {
            const saved = localStorage.getItem('hassan_platform_user');
            return saved ? (JSON.parse(saved) as PlatformUser) : null;
        } catch {
            return null;
        }
    });

    useEffect(() => {
        const handleUserChange = () => {
            try {
                const saved = localStorage.getItem('hassan_platform_user');
                setPlatformUser(saved ? (JSON.parse(saved) as PlatformUser) : null);
            } catch {
                setPlatformUser(null);
            }
        };
        window.addEventListener('hassan_user_changed', handleUserChange);
        return () => window.removeEventListener('hassan_user_changed', handleUserChange);
    }, []);

    const activeUser = user || platformUser;

    const handleSignout = async () => {
        localStorage.removeItem('hassan_platform_user');
        window.dispatchEvent(new Event('hassan_user_changed'));
        if (user) {
            await logout();
        }
    };
    return (
        <header className="fixed top-0 left-0 right-0 h-topbar-height bg-bg-surface/80 backdrop-blur-md z-40 px-gutter-desktop flex items-center justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
            <div className="flex items-center gap-space-lg w-sidebar-width shrink-0">
                <button
                    aria-label="Toggle Navigation Sidebar"
                    className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-surface-container-high transition-colors focus:ring-2 focus:ring-primary-container shrink-0 flex items-center justify-center cursor-pointer"
                    type="button"
                    onClick={onToggleSidebar}
                >
                    <span className="material-symbols-outlined text-headline-sm">menu_open</span>
                </button>
                <Link className="flex items-center gap-space-sm" to="/">
                    <img
                        alt="NexusCampus Logo"
                        className="h-8 w-auto object-contain"
                        src="/logoNexus.png"
                    />
                    <span className="font-headline-sm text-headline-sm text-text-main tracking-tight">
                        NexusCampus
                    </span>
                </Link>
            </div>

            <SearchBar />

            <div className="flex items-center gap-space-md shrink-0">
                <button
                    className="flex items-center gap-space-xs px-space-sm py-1.5 rounded-lg bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary transition-colors"
                    type="button"
                >
                    <span className="material-symbols-outlined text-headline-sm">auto_awesome</span>
                    <span className="font-label-md text-label-md">Copilot</span>
                </button>

                <button
                    className="relative p-2 rounded-lg text-text-muted hover:text-text-main hover:bg-surface-container-high transition-colors"
                    type="button"
                >
                    <span className="material-symbols-outlined text-headline-sm">notifications</span>
                </button>

                {activeUser && <UserProfile userProf={activeUser} />}
                {activeUser && (
                    <button onClick={() => void handleSignout()} className="px-2 py-1 rounded-lg text-text-muted hover:text-text-main text-sm cursor-pointer" type="button">
                        Sign out
                    </button>
                )}
            </div>
        </header>
    );
}
