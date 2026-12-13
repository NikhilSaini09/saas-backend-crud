import { constants as httpConstants } from 'http2';
import { IncidentRepoProvider } from '../data/factories/IncidentRepoProvider.js';
import { RunbookRepoProvider } from '../data/factories/RunbookRepoProvider.js';
import { ServiceRepoProvider } from '../data/factories/ServiceRepoProvider.js';
import { TimelineRepoProvider } from '../data/factories/TimelineRepoProvider.js';
import {
    TPaginatedResult,
    TRunbookRecord,
    TRunbookStepData,
    TTimelineRecord
} from '../data/data.types.js';
import {
    ErrorCodeEnum,
    IncidentEventTypeEnum,
    SeverityEnum,
    TUser
} from '../types/common.js';
import { invalidateRunbookCache } from '../utils/cacheUtil.js';
import { AppError } from '../utils/errorUtil.js';
import { normalizePagination } from '../utils/paginationUtil.js';
import { isValidObjectId } from '../utils/slugUtil.js';

export class RunbookService {
    async createRunbook(
        orgId: number,
        input: {
            serviceId: number;
            name: string;
            triggerSeverities?: SeverityEnum[];
            steps?: TRunbookStepData[];
        }
    ): Promise<TRunbookRecord> {
        const service = await ServiceRepoProvider.getServiceRepo().getServiceById(input.serviceId);
        if(!service || service.orgId !== orgId) {
            throw new AppError(
                'Service not found in this organisation',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }

        const sortedSteps = (input.steps ?? []).slice().sort((a, b) => a.order - b.order);
        return RunbookRepoProvider.getRunbookRepo().createRunbook({
            orgId,
            serviceId: input.serviceId,
            name: input.name.trim(),
            triggerSeverities: input.triggerSeverities ?? [],
            steps: sortedSteps
        });
    }

    async listRunbooks(input: {
        orgId: number;
        serviceId?: number;
        page?: number;
        limit?: number;
    }): Promise<TPaginatedResult<TRunbookRecord> & { page: number; limit: number }> {
        const { page, limit, skip } = normalizePagination(input.page, input.limit);
        const res = await RunbookRepoProvider.getRunbookRepo().listRunbooks(
            input.orgId,
            input.serviceId,
            skip,
            limit
        );
        return { ...res, page, limit };
    }

    async getRunbookById(runbookId: string): Promise<TRunbookRecord> {
        if(!isValidObjectId(runbookId)) {
            throw new AppError('Invalid runbookId format', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        const runbook = await RunbookRepoProvider.getRunbookRepo().getRunbookById(runbookId);
        if(!runbook) {
            throw new AppError('Runbook not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        return runbook;
    }

    async updateRunbook(
        runbookId: string,
        input: {
            name?: string;
            triggerSeverities?: SeverityEnum[];
            steps?: TRunbookStepData[];
        }
    ): Promise<TRunbookRecord> {
        await this.getRunbookById(runbookId);

        const updated = await RunbookRepoProvider.getRunbookRepo().updateRunbook(runbookId, {
            ...(input.name !== undefined ? { name: input.name.trim() } : {}),
            ...(input.triggerSeverities !== undefined ? { triggerSeverities: input.triggerSeverities } : {}),
            ...(input.steps !== undefined
                ? { steps: input.steps.slice().sort((a, b) => a.order - b.order) }
                : {})
        });

        if(!updated) {
            throw new AppError('Runbook not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        return updated;
    }

    async deleteRunbook(runbookId: string): Promise<void> {
        await this.getRunbookById(runbookId);
        const deleted = await RunbookRepoProvider.getRunbookRepo().deleteRunbook(runbookId);
        if(!deleted) {
            throw new AppError('Runbook not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        await invalidateRunbookCache(runbookId);
    }

    async executeRunbookOnIncident(
        runbookId: string,
        incidentId: number,
        actorUser: TUser,
        notes?: string
    ): Promise<{ runbook: TRunbookRecord; timeline: TTimelineRecord }> {
        const [runbook, incident] = await Promise.all([
            this.getRunbookById(runbookId),
            IncidentRepoProvider.getIncidentRepo().getIncidentById(incidentId)
        ]);

        if(!incident) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        if(runbook.orgId !== incident.orgId) {
            throw new AppError(
                'Runbook and incident belong to different organisations',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }

        const timeline = await TimelineRepoProvider.getTimelineRepo().appendEntry(incident.id, incident.orgId, {
            type: IncidentEventTypeEnum.RUNBOOK_EXECUTED,
            actorUserId: actorUser.id,
            message: notes?.trim()
                ? `Executed runbook "${runbook.name}": ${notes.trim()}`
                : `Executed runbook "${runbook.name}" (${runbook.steps.length} steps).`,
            metadata: {
                runbookId: runbook._id,
                runbookName: runbook.name,
                serviceId: runbook.serviceId,
                executedSteps: runbook.steps.map((step) => ({
                    order: step.order,
                    title: step.title,
                    stepType: step.stepType
                }))
            }
        });

        return { runbook, timeline };
    }
}

export const runbookService = new RunbookService();
