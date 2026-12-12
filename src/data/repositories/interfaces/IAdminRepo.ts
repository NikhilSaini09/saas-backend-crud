import { TIncidentReportSummary } from '../../data.types.js';

export interface IAdminRepo {
    getIncidentSummaryReport(orgId? : number): Promise<TIncidentReportSummary>;
}