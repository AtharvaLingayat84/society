import React from "react";

import { WorldEvent } from "../models/types";

interface EventFeedProps {
  events: WorldEvent[];
}

export const EventFeed: React.FC<EventFeedProps> = ({ events }) => (
  <div className="space-y-3">
    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Live events</p>
    <div className="max-h-48 space-y-2 overflow-auto pr-2 text-sm">
      {events.length === 0 ? (
        <p className="text-slate-500">No events yet.</p>
      ) : (
        events.slice(0, 10).map((event, index) => (
          <div key={`${event.day}-${index}`} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-xs text-slate-400">Day {event.day}</p>
            <p className="font-semibold text-slate-100">{event.title}</p>
            <p className="text-xs text-slate-400">{event.description}</p>
            {event.impact ? <p className="text-xs text-violet-300">{event.impact}</p> : null}
          </div>
        ))
      )}
    </div>
  </div>
);
