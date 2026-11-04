import { useState, useEffect } from "react";
import { UserTagGate } from "../components/UserTagGate";
import { MyWelcome } from "./dashboard/welcome";
import { Scheduler } from "./dashboard/mainsplit_components/listsheduler";
import type { PlatformUser } from "../../../api/platform/api";

export function MyDashboard() {
  const [platformUser, setPlatformUser] = useState<PlatformUser | null>(() => {
    try {
      const saved = localStorage.getItem("hassan_platform_user");
      return saved ? (JSON.parse(saved) as PlatformUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleUserChange = () => {
      try {
        const saved = localStorage.getItem("hassan_platform_user");
        setPlatformUser(saved ? (JSON.parse(saved) as PlatformUser) : null);
      } catch {
        setPlatformUser(null);
      }
    };
    window.addEventListener("hassan_user_changed", handleUserChange);
    return () => window.removeEventListener("hassan_user_changed", handleUserChange);
  }, []);

  if (!platformUser) {
    return (
      <UserTagGate
        title="Dashboard Access"
        description="Enter your User Tag ID to enter your personal study dashboard. It will be verified in the database via hassan-service."
        onAuthenticated={(user) => setPlatformUser(user)}
      />
    );
  }

  return (
    <div className="space-y-space-lg">
      <MyWelcome user={platformUser as any} />
      <Scheduler user={platformUser} />
    </div>
  );
}
