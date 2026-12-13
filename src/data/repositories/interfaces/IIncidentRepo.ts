import {
    TCreateIncidentInput,
    TListIncidentsFilter,
    TPaginatedResult,
    TPrismaIncident,
    TUpdateIncidentInput
} from '../../data.types.js';

export interface IIncidentRepo {
    countMonthlyOrgIncidents(orgId: number, since: Date): Promise<number>;
    findOpenIncidentByFingerprint(serviceId: number, fingerprint: string): Promise<TPrismaIncident | null>;
    findPrimaryOnCallUserId(serviceId: number, at: Date): Promise<string | null>;
    createIncident(data: TCreateIncidentInput): Promise<TPrismaIncident>;
    listIncidents(filters: TListIncidentsFilter): Promise<TPaginatedResult<TPrismaIncident>>;
    getIncidentById(incidentId: number): Promise<TPrismaIncident | null>;
    updateIncident(incidentId: number, data: TUpdateIncidentInput): Promise<TPrismaIncident | null>;
    deleteIncident(incidentId: number): Promise<boolean>;
}
