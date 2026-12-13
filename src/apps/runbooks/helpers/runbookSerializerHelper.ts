import { TRunbookRecord } from '../../../data/data.types.js';
import { toIsoString } from '../../../utils/slugUtil.js';
import { TRunbookItem } from '../runbook.types.js';

export const serializeRunbook = (runbook: TRunbookRecord): TRunbookItem => ({
    id: runbook._id,
    orgId: runbook.orgId,
    serviceId: runbook.serviceId,
    name: runbook.name,
    triggerSeverities: runbook.triggerSeverities,
    steps: runbook.steps.map((step) => ({
        order: step.order,
        title: step.title,
        stepType: step.stepType,
        config: step.config ?? null
    })),
    createdAt: toIsoString(runbook.createdAt),
    updatedAt: toIsoString(runbook.updatedAt)
});
