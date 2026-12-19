import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TSuccessMessageResult } from '../../../types/common.js';
import { AppError, handleRouteError, isValidObjectId } from '../../../utils/common.js';
import { TRunbookIdParam } from '../runbook.types.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { invalidateRunbookCache } from '../../../utils/cache.js';

export const deleteRunbookHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { runbookId } = request.params as TRunbookIdParam;

        if(!isValidObjectId(runbookId)) {
            throw new AppError('Invalid runbookId format', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const runbook = await mongoRepo.getRunbookById(runbookId);
        if(!runbook) {
            throw new AppError('Runbook not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        const deleted = await mongoRepo.deleteRunbook(runbookId);
        if(!deleted) {
            throw new AppError('Runbook not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        await invalidateRunbookCache(runbookId);


        const response: TSuccessMessageResult = {
            status: StatusEnum.SUCCESS,
            result: {
                message: 'Runbook deleted successfully'
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'deleteRunbookHandler');
    }
};