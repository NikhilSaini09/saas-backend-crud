import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError, isValidObjectId } from '../../../utils/common.js';
import { serializeRunbook } from '../helpers/runbookSerializerHelper.js';
import { TRunbookIdParam, TRunbookResponse, TUpdateRunbookBody } from '../runbook.types.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';

export const updateRunbookHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { runbookId } = request.params as TRunbookIdParam;
        const { name, triggerSeverities, steps } = request.body as TUpdateRunbookBody;

        if(!isValidObjectId(runbookId)) {
            throw new AppError('Invalid runbookId format', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const runbook = await mongoRepo.getRunbookById(runbookId);
        if(!runbook) {
            throw new AppError('Runbook not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const updated = await mongoRepo.updateRunbook(runbookId, {
            ...(name !== undefined ? { name: name.trim() } : {}),
            ...(triggerSeverities !== undefined ? { triggerSeverities } : {}),
            ...(steps !== undefined ? { steps: steps.slice().sort((a, b) => a.order - b.order) } : {})
        });

        if(!updated) {
            throw new AppError('Runbook not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const response: TRunbookResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                runbook: serializeRunbook(updated)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateRunbookHandler');
    }
};