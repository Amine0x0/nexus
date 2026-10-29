import { Active_study } from './mainsplit_components/activestudy';
import { Scheduler } from './mainsplit_components/listsheduler';
import { Live_activity } from './mainsplit_components/liveactivity';
import { Online_peers } from "./mainsplit_components/onlinepeers";
import type { SeedUserStat, SeedActiveTrack, ActivityFeedItem, SeedUser } from '../../../../api/platform/api';

interface MainsplitProps {
    userStats?: SeedUserStat;
    activeTrack?: SeedActiveTrack;
    activityFeed?: ActivityFeedItem[];
    onlinePeers?: SeedUser[];
}

export function Mainsplit({
    userStats,
    activeTrack,
    activityFeed,
    onlinePeers,
}: MainsplitProps) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-lg items-start">
            <div className="lg:col-span-2 flex flex-col gap-space-lg">
                <Active_study userStats={userStats} activeTrack={activeTrack} />
                <Scheduler />
            </div>
            <div className="flex flex-col gap-space-lg">
                <Live_activity activityFeed={activityFeed} />
                <Online_peers onlinePeers={onlinePeers} />
            </div>
        </div>
    );
}
