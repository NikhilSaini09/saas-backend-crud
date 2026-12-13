import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { serviceCatalogService } from '../../../service/ServiceCatalogService.js';
import { StatusEnum, TServiceIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeService } from '../helpers/serviceSerializerHelper.js';
import { TServiceResponse, TUpdateServiceBody } from '../service.types.js';

export const updateServiceHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId } = request.params as TServiceIdParam;
        const body = request.body as TUpdateServiceBody;
        const service = await serviceCatalogService.updateService(serviceId, body);

        const response: TServiceResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                service: serializeService(service)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateServiceHandler');
    }
};
