import { Active_study } from './mainsplit_components/activestudy';
import { Scheduler } from './mainsplit_components/listsheduler';
import { Live_activity } from './mainsplit_components/liveactivity';
import { Online_peers } from "./mainsplit_components/onlinepeers";
import type { ActivityFeedItem, ScheduleItem } from '../../../../api/platform/api';

interface MainsplitProps {
    userTagId?: string;
    notes?: any[];
    schedules?: ScheduleItem[];
    onlinePeers?: any[];
    metrics?: any;
    activityFeed?: ActivityFeedItem[];
}

export function Mainsplit({
    userTagId,
    notes = [],
    schedules = [],
    onlinePeers = [],
    metrics,
    activityFeed,
}: MainsplitProps) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-lg items-start">
            <div className="lg:col-span-2 flex flex-col gap-space-lg min-w-0">
                <Active_study notes={notes} metrics={metrics} />
                <Scheduler userTagId={userTagId} initialSchedules={schedules} />
            </div>
            <div className="flex flex-col gap-space-lg min-w-0">
                <Live_activity activityFeed={activityFeed} schedules={schedules} notes={notes} />
                <Online_peers onlinePeers={onlinePeers} />
            </div>
        </div>
    );
}
