import {
    TCreateTimelineEntryInput,
    TTimelineRecord,
    TUpdateTimelineEntryInput
} from '../../data.types.js';

export interface ITimelineRepo {
    getByIncidentId(incidentId: number): Promise<TTimelineRecord | null>;
    appendEntry(incidentId: number, orgId: number, entry: TCreateTimelineEntryInput): Promise<TTimelineRecord>;
    updateEntry(
        incidentId: number,
        entryId: string,
        data: TUpdateTimelineEntryInput
    ): Promise<TTimelineRecord | null>;
    removeEntry(incidentId: number, entryId: string): Promise<TTimelineRecord | null>;
    deleteByIncidentId(incidentId: number): Promise<boolean>;
}
