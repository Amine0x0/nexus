import { useAuth } from "../../../context/auth/AuthContext";
import { MyWelcome } from "./dashboard/welcome";
import { Scheduler } from "./dashboard/mainsplit_components/listsheduler";

export function MyDashboard() {
  const { user, loading } = useAuth();
  const userTagId = user?.userTagId;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="font-body-md text-body-md text-text-muted">Loading dashboard...</p>
      </div>
    );
  }

  if (!userTagId || !user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-space-lg">
        <p className="font-headline-md text-headline-md text-text-muted">
          Please sign in to view your dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-space-lg animate-fadeIn">
      <MyWelcome user={user} />
      <Scheduler user={user} userTagId={userTagId} />
    </div>
  );
}
