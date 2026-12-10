export type TIncidentReportSummary = {
    orgId: number | null;
    totalIncidents: number;
    byStatus: Record<string, number>;
    bySeverity: Record<string, number>;
};

export interface IAdminRepo {
    getIncidentSummaryReport(orgId?: number): Promise<TIncidentReportSummary>;
}