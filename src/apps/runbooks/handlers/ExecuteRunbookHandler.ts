import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { serializeTimeline } from '../../incidents/helpers/incidentSerializerHelper.js';
import { ErrorCodeEnum, IncidentEventTypeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError, isValidObjectId } from '../../../utils/common.js';
import { serializeRunbook } from '../helpers/runbookSerializerHelper.js';
import {
    TExecuteRunbookBody,
    TExecuteRunbookResponse,
    TRunbookIdParam
} from '../runbook.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';

export const executeRunbookHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { runbookId } = request.params as TRunbookIdParam;
        const { incidentId, notes } = request.body as TExecuteRunbookBody;
        if(!request.curUser) {
            throw new AppError('Authorization failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const authRepo = AuthRepoProvider.getAuthRepo();
        const [runbook, incident] = await Promise.all([
            (async (runbookId: string) => {
                if(!isValidObjectId(runbookId)) {
                    throw new AppError('Invalid runbookId format', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
                }

                const runbook = await mongoRepo.getRunbookById(runbookId);
                if(!runbook) {
                    throw new AppError('Runbook not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
                }
                return runbook;
            })(runbookId),
            authRepo.getIncidentById(incidentId)
        ]);

        if(!incident) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        if(runbook.orgId !== incident.orgId) {
            if(request.orgId !== null && runbook.orgId !== request.orgId) {
                throw new AppError(
                    'Access denied for this resource',
                    httpConstants.HTTP_STATUS_FORBIDDEN,
                    ErrorCodeEnum.ACCESS_DENIED
                );
            }
            throw new AppError(
                'Runbook and incident belong to different organisations',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }

        const timeline = await mongoRepo.appendEntry(incident.id, incident.orgId, {
            type: IncidentEventTypeEnum.RUNBOOK_EXECUTED,
            actorUserId: request.curUser.id,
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

        const response: TExecuteRunbookResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                runbook: serializeRunbook(runbook),
                timeline: serializeTimeline(timeline)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'executeRunbookHandler');
    }
};