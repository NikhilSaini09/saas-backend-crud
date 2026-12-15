import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeRunbook } from '../helpers/runbookSerializerHelper.js';
import { TCreateRunbookBody, TRunbookResponse } from '../runbook.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';

export const createRunbookHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId, serviceId, name, triggerSeverities, steps } = request.body as TCreateRunbookBody;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const service = await authRepo.getServiceById(serviceId);
        if(!service || service.orgId !== orgId) {
            throw new AppError(
                'Service not found in this organisation',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }

        const sortedSteps = (steps ?? []).slice().sort((a, b) => a.order - b.order);
        
        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const runbook = await mongoRepo.createRunbook({
            orgId,
            serviceId,
            name: name.trim(),
            triggerSeverities: triggerSeverities ?? [],
            steps: sortedSteps
        });

        const response: TRunbookResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                runbook: serializeRunbook(runbook)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'createRunbookHandler');
    }
};