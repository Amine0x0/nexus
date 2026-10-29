import { useEffect, useState } from "react";
import { MyWelcome } from "./dashboard/welcome";
import { Datametric } from "./dashboard/datametric";
import { Mainsplit } from "./dashboard/mainsplit";
import {
  DashboardAPI,
  SEED_CURRENT_USER,
  SEED_USER_STATS,
  SEED_ACTIVE_TRACK,
  SEED_ACTIVITY_FEED,
  SEED_ONLINE_PEERS,
} from "../../../api/platform/api";

export function MyDashboard() {
  const [overview, setOverview] = useState({
    currentUser: SEED_CURRENT_USER,
    userStats: SEED_USER_STATS,
    activeTrack: SEED_ACTIVE_TRACK,
    activityFeed: SEED_ACTIVITY_FEED,
    onlinePeers: SEED_ONLINE_PEERS,
  });

  useEffect(() => {
    let isMounted = true;
    DashboardAPI.getOverview()
      .then((data) => {
        if (isMounted && data) {
          setOverview((prev) => ({
            currentUser: data.currentUser || prev.currentUser,
            userStats: data.userStats || prev.userStats,
            activeTrack: data.activeTrack || prev.activeTrack,
            activityFeed: data.activityFeed || prev.activityFeed,
            onlinePeers: data.onlinePeers || prev.onlinePeers,
          }));
        }
      })
      .catch((err) => console.error("Failed to load dashboard overview:", err));

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <>
      <MyWelcome user={overview.currentUser} userStats={overview.userStats} />
      <Datametric userstat={overview.userStats} onlinePeers={overview.onlinePeers} />
      <Mainsplit
        userStats={overview.userStats}
        activeTrack={overview.activeTrack}
        activityFeed={overview.activityFeed}
        onlinePeers={overview.onlinePeers}
      />
    </>
  );
}