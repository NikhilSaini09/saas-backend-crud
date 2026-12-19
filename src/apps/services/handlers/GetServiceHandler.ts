import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TServiceIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeService } from '../helpers/serviceSerializerHelper.js';
import { TServiceResponse } from '../service.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';

export const getServiceHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId } = request.params as TServiceIdParam;
        
        const authRepo = AuthRepoProvider.getAuthRepo();
        const service = await authRepo.getServiceById(serviceId);
        if(!service) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const response: TServiceResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                service: serializeService(service)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'getServiceHandler');
    }
};