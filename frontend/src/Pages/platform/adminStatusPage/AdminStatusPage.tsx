import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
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
  const { user, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingTag, setDeletingTag] = useState<string | null>(null);
  const [promotingTag, setPromotingTag] = useState<string | null>(null);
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
      setError(responseMessage ?? 'Unable to load the admin status page.');
    } finally {
      setLoading(false);
    }
  }, [authLoading, canAccess]);

  useEffect(() => {
    if (authLoading || !canAccess) return;
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => window.clearInterval(timer);
  }, [authLoading, canAccess, refresh]);

  const deleteUser = async (user: UserRecord) => {
    if (!window.confirm(`Delete ${user.username} (${user.email}) and their seeded data?`)) return;
    setDeletingTag(user.userTagId);
    setNotice(null);
    setError(null);
    try {
      await axiosInstance.delete('/api/admin-status/users', {
        params: { userTagId: user.userTagId },
      });
      setUsers((current) => current.filter((entry) => entry.userTagId !== user.userTagId));
      setNotice(`Deleted ${user.username}.`);
    } catch (requestError) {
      const responseMessage = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      setError(responseMessage ?? `Unable to delete ${user.username}.`);
    } finally {
      setDeletingTag(null);
    }
  };

  const promoteUser = async (user: UserRecord) => {
    if (!window.confirm(`Promote ${user.username} (${user.email}) to administrator?`)) return;
    setPromotingTag(user.userTagId);
    setNotice(null);
    setError(null);
    try {
      await axiosInstance.patch('/api/admin-status/users', { userTagId: user.userTagId });
      setUsers((current) => current.map((entry) => (
        entry.userTagId === user.userTagId ? { ...entry, role: 'ADMIN' } : entry
      )));
      setNotice(`Promoted ${user.username} to administrator.`);
    } catch (requestError) {
      const responseMessage = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      setError(responseMessage ?? `Unable to promote ${user.username}.`);
    } finally {
      setPromotingTag(null);
    }
  };

  if (authLoading) {
    return <main className="p-6 text-on-surface-variant">Checking administrator access…</main>;
  }

  if (!canAccess) {
    return <Navigate to="/schedule" replace />;
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-on-surface-variant">Schedule / Admin</p>
          <h1 className="text-3xl font-semibold text-on-surface">Live status</h1>
          <p className="mt-1 text-on-surface-variant">Service availability and registered users.</p>
        </div>
        <button
          className="rounded-lg border border-outline px-4 py-2 text-sm font-medium hover:bg-surface-container-high disabled:opacity-50"
          disabled={loading}
          onClick={() => void refresh()}
          type="button"
        >
          Refresh
        </button>
      </header>

      {error && <p className="rounded-lg bg-error/10 p-3 text-error" role="alert">{error}</p>}
      {notice && <p className="rounded-lg bg-primary-container p-3 text-on-primary-container" role="status">{notice}</p>}

      <section className="rounded-xl border border-outline bg-surface-container-low p-4 sm:p-6" aria-labelledby="service-status-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-on-surface" id="service-status-heading">Services</h2>
        </div>
        {loading && !status ? (
          <p className="text-on-surface-variant">Checking services…</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {status?.services.map((service) => (
              <li className="flex items-center justify-between gap-3 rounded-lg border border-outline bg-surface p-3" key={service.name}>
                <span className="font-medium text-on-surface">{service.name}</span>
                <span className={`flex items-center gap-2 text-sm ${service.status === 'operational' ? 'text-primary' : 'text-error'}`}>
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${service.status === 'operational' ? 'bg-primary' : 'bg-error'}`} />
                  {service.status === 'operational' ? 'Available' : 'Unavailable'}
                </span>
              </li>
            ))}
          </ul>
        )}
        {status?.checkedAt && (
          <p className="mt-4 text-xs text-on-surface-variant">
            Last checked {new Date(status.checkedAt).toLocaleTimeString()}
          </p>
        )}
      </section>

      <section className="rounded-xl border border-outline bg-surface-container-low p-4 sm:p-6" aria-labelledby="user-list-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-on-surface" id="user-list-heading">Users</h2>
            <p className="text-sm text-on-surface-variant">{users.length} accounts from the auth user table</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-outline text-on-surface-variant">
                <th className="px-3 py-3 font-medium">Username</th>
                <th className="px-3 py-3 font-medium">Email</th>
                <th className="px-3 py-3 font-medium">User tag</th>
                <th className="px-3 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr className="border-b border-outline last:border-0" key={user.userTagId}>
                  <td className="px-3 py-3 font-medium text-on-surface">{user.username}</td>
                  <td className="px-3 py-3 text-on-surface-variant">{user.email}</td>
                  <td className="px-3 py-3 font-mono text-xs text-on-surface-variant">{user.userTagId}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      {user.role === 'USER' && (
                        <button
                          className="rounded-lg border border-primary/40 px-3 py-1.5 font-medium text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={deletingTag !== null || promotingTag !== null}
                          onClick={() => void promoteUser(user)}
                          type="button"
                        >
                          {promotingTag === user.userTagId ? 'Promoting…' : 'Promote to admin'}
                        </button>
                      )}
                      <button
                        className="rounded-lg border border-error/40 px-3 py-1.5 font-medium text-error hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={deletingTag !== null || promotingTag !== null || user.role === 'ADMIN'}
                        onClick={() => void deleteUser(user)}
                        type="button"
                      >
                        {user.role === 'ADMIN' ? 'Administrator' : deletingTag === user.userTagId ? 'Deleting…' : 'Delete user'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && users.length === 0 && (
                <tr><td className="px-3 py-6 text-center text-on-surface-variant" colSpan={4}>No users found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
