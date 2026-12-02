import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import { axiosInstance } from '../../../api/auth/axiosInstance';
import { useAuth } from '../../../context/auth/AuthContext';

type UserRecord = {
  userTagId: string;
  username: string;
  email: string;
  role: string;
};

type ServiceRecord = {
  name: string;
  status: 'operational' | 'unavailable';
};

type StatusResponse = {
  status: 'operational' | 'degraded';
  services: ServiceRecord[];
  checkedAt: string;
};

export function AdminStatusPage() {
  const { t, i18n } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingTag, setDeletingTag] = useState<string | null>(null);
  const [promotingTag, setPromotingTag] = useState<string | null>(null);
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editingUsername, setEditingUsername] = useState('');
  const [editingRole, setEditingRole] = useState('USER');
  const [savingTag, setSavingTag] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const canAccess = user?.role === 'ADMIN';

  const refresh = useCallback(async () => {
    if (authLoading || !canAccess) return;
    setError(null);
    try {
      const [statusResponse, usersResponse] = await Promise.all([
        axiosInstance.get<StatusResponse>('/api/admin-status/status'),
        axiosInstance.get<{ users: UserRecord[] }>('/api/admin-status/users'),
      ]);
      setStatus(statusResponse.data);
      setUsers(usersResponse.data.users);
    } catch (requestError) {
      const responseMessage = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      setError(responseMessage ?? t('adminStatus.loadError'));
    } finally {
      setLoading(false);
    }
  }, [authLoading, canAccess, t]);

  useEffect(() => {
    if (authLoading || !canAccess) return;
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => window.clearInterval(timer);
  }, [authLoading, canAccess, refresh]);

  const deleteUser = async (target: UserRecord) => {
    if (!window.confirm(t('adminStatus.confirmDelete', { username: target.username, email: target.email }))) return;
    setDeletingTag(target.userTagId);
    setNotice(null);
    setError(null);
    try {
      await axiosInstance.delete('/api/admin-status/users', {
        params: { userTagId: target.userTagId },
      });
      setUsers((current) => current.filter((entry) => entry.userTagId !== target.userTagId));
      setNotice(t('adminStatus.deletedNotice', { username: target.username }));
    } catch (requestError) {
      const responseMessage = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      setError(responseMessage ?? t('adminStatus.deleteError', { username: target.username }));
    } finally {
      setDeletingTag(null);
    }
  };

  const promoteUser = async (target: UserRecord) => {
    if (!window.confirm(t('adminStatus.confirmPromote', { username: target.username, email: target.email }))) return;
    setPromotingTag(target.userTagId);
    setNotice(null);
    setError(null);
    try {
      await axiosInstance.patch('/api/admin-status/users', {
        userTagId: target.userTagId,
        role: 'ADMIN',
      });
      setUsers((current) => current.map((entry) => (
        entry.userTagId === target.userTagId ? { ...entry, role: 'ADMIN' } : entry
      )));
      setNotice(t('adminStatus.promotedNotice', { username: target.username }));
    } catch (requestError) {
      const responseMessage = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      setError(responseMessage ?? t('adminStatus.promoteError', { username: target.username }));
    } finally {
      setPromotingTag(null);
    }
  };

  const startEditUser = (target: UserRecord) => {
    setEditingTag(target.userTagId);
    setEditingUsername(target.username);
    setEditingRole(target.role);
  };

  const cancelEditUser = () => {
    setEditingTag(null);
  };

  const saveEditUser = async (target: UserRecord) => {
    if (!window.confirm(t('adminStatus.confirmSave', { username: target.username }))) return;
    setSavingTag(target.userTagId);
    setError(null);
    try {
      await axiosInstance.patch('/api/admin-status/users', {
        userTagId: target.userTagId,
        username: editingUsername,
        role: editingRole,
      });
      setUsers((current) => current.map((entry) => (
        entry.userTagId === target.userTagId ? { ...entry, username: editingUsername, role: editingRole } : entry
      )));
      setNotice(t('adminStatus.savedNotice', { username: target.username }));
      setEditingTag(null);
    } catch (requestError) {
      const responseMessage = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      setError(responseMessage ?? t('adminStatus.saveError', { username: target.username }));
    } finally {
      setSavingTag(null);
    }
  };

  if (authLoading) {
    return <main className="p-6 text-on-surface-variant">{t('adminStatus.checkingAccess')}</main>;
  }

  if (!canAccess) {
    return <Navigate to="/schedule" replace />;
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-on-surface-variant">{t('adminStatus.breadcrumb')}</p>
          <h1 className="text-3xl font-semibold text-on-surface">{t('adminStatus.title')}</h1>
          <p className="mt-1 text-on-surface-variant">{t('adminStatus.subtitle')}</p>
        </div>
        <button
          className="rounded-lg border border-outline px-4 py-2 text-sm font-medium hover:bg-surface-container-high disabled:opacity-50"
          disabled={loading}
          onClick={() => void refresh()}
          type="button"
        >
          {t('adminStatus.refresh')}
        </button>
      </header>

      {error && <p className="rounded-lg bg-error/10 p-3 text-error" role="alert">{error}</p>}
      {notice && <p className="rounded-lg bg-primary-container p-3 text-on-primary-container" role="status">{notice}</p>}

      <section className="rounded-xl border border-outline bg-surface-container-low p-4 sm:p-6" aria-labelledby="service-status-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-on-surface" id="service-status-heading">{t('adminStatus.servicesTitle')}</h2>
        </div>
        {loading && !status ? (
          <p className="text-on-surface-variant">{t('adminStatus.checkingServices')}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {status?.services.map((service) => (
              <li className="flex items-center justify-between gap-3 rounded-lg border border-outline bg-surface p-3" key={service.name}>
                <span className="font-medium text-on-surface">{service.name}</span>
                <span className={`flex items-center gap-2 text-sm ${service.status === 'operational' ? 'text-primary' : 'text-error'}`}>
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${service.status === 'operational' ? 'bg-primary' : 'bg-error'}`} />
                  {service.status === 'operational' ? t('adminStatus.available') : t('adminStatus.unavailable')}
                </span>
              </li>
            ))}
          </ul>
        )}
        {status?.checkedAt && (
          <p className="mt-4 text-xs text-on-surface-variant">
            {t('adminStatus.lastChecked', { time: new Date(status.checkedAt).toLocaleTimeString(i18n.language || undefined) })}
          </p>
        )}
      </section>

      <section className="rounded-xl border border-outline bg-surface-container-low p-4 sm:p-6" aria-labelledby="user-list-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-on-surface" id="user-list-heading">{t('adminStatus.usersTitle')}</h2>
            <p className="text-sm text-on-surface-variant">{t('adminStatus.usersCount', { count: users.length })}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-180 border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-outline text-on-surface-variant">
                <th className="px-3 py-3 font-medium">{t('adminStatus.username')}</th>
                <th className="px-3 py-3 font-medium">{t('adminStatus.email')}</th>
                <th className="px-3 py-3 font-medium">{t('adminStatus.role')}</th>
                <th className="px-3 py-3 font-medium">{t('adminStatus.userTag')}</th>
                <th className="px-3 py-3 font-medium">{t('adminStatus.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((entry) => (
                <tr className="border-b border-outline last:border-0" key={entry.userTagId}>
                  <td className="px-3 py-3 font-medium text-on-surface">
                    {editingTag === entry.userTagId ? (
                      <input
                        className="w-full rounded-lg border border-outline bg-surface-container-low px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary"
                        value={editingUsername}
                        onChange={(e) => setEditingUsername(e.target.value)}
                        type="text"
                        placeholder={t('adminStatus.username')}
                        aria-label={t('adminStatus.username')}
                      />
                    ) : entry.username}
                  </td>
                  <td className="px-3 py-3 text-on-surface-variant">{entry.email}</td>
                  <td className="px-3 py-3">
                    {editingTag === entry.userTagId ? (
                      <select
                        className="rounded-lg border border-outline bg-surface-container-low px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary"
                        value={editingRole}
                        onChange={(e) => setEditingRole(e.target.value)}
                        aria-label={t('adminStatus.role')}
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="USER">USER</option>
                        <option value="GUEST">GUEST</option>
                      </select>
                    ) : (
                      <span className="rounded-full bg-surface-container-high px-2.5 py-1 text-xs font-semibold text-on-surface">{entry.role}</span>
                    )}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-on-surface-variant">{entry.userTagId}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      {entry.role === 'USER' && editingTag !== entry.userTagId && (
                        <button
                          className="rounded-lg border border-primary/40 px-3 py-1.5 font-medium text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={deletingTag !== null || promotingTag !== null}
                          onClick={() => void promoteUser(entry)}
                          type="button"
                        >
                          {promotingTag === entry.userTagId ? t('adminStatus.promoting') : t('adminStatus.promote')}
                        </button>
                      )}
                      {editingTag === entry.userTagId ? (
                        <>
                          <button
                            className="rounded-lg border border-primary/40 px-3 py-1.5 font-medium text-primary hover:bg-primary/10"
                            onClick={() => void saveEditUser(entry)}
                            type="button"
                          >
                            {savingTag === entry.userTagId ? t('adminStatus.saving') : t('adminStatus.save')}
                          </button>
                          <button
                            className="rounded-lg border border-error/40 px-3 py-1.5 font-medium text-error hover:bg-error/10"
                            onClick={() => void cancelEditUser()}
                            type="button"
                          >
                            {t('adminStatus.cancel')}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="rounded-lg border border-primary/40 px-3 py-1.5 font-medium text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={deletingTag !== null || promotingTag !== null || savingTag !== null}
                            onClick={() => startEditUser(entry)}
                            type="button"
                          >
                            {t('adminStatus.edit')}
                          </button>
                          <button
                            className="rounded-lg border border-error/40 px-3 py-1.5 font-medium text-error hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={deletingTag !== null || promotingTag !== null || entry.role === 'ADMIN'}
                            onClick={() => void deleteUser(entry)}
                            type="button"
                          >
                            {entry.role === 'ADMIN'
                              ? t('adminStatus.administrator')
                              : deletingTag === entry.userTagId
                                ? t('adminStatus.deleting')
                                : t('adminStatus.deleteUser')}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && users.length === 0 && (
                <tr><td className="px-3 py-6 text-center text-on-surface-variant" colSpan={5}>{t('adminStatus.noUsers')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
