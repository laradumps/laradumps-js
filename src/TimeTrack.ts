import { _LaraDumps, _TimeTrack } from "../types";

const trackers: Record<string, string> = {};

export default {
    time(label: string): _LaraDumps {
        return this.send("time_track", {
            "with_label": { label },
            "time_track": {
                tracker_id: (trackers[label] = this.makeUUID()),
                time: Date.now() / 1000,
                label
            }
        });
    },

    stopTime(label: string): _LaraDumps {
        const time = Date.now() / 1000;
        const tracker = trackers[label];
        delete trackers[label];
        return this.send("time_track", {
            "with_label": { label },
            "time_track": {
                time,
                label,
                end_time: time,
                tracker_id: tracker ?? this.makeUUID()
            }
        });
    }
} as _TimeTrack;