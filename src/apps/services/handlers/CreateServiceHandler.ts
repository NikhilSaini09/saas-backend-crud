import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { serviceCatalogService } from '../../../service/ServiceCatalogService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeService } from '../helpers/serviceSerializerHelper.js';
import { TCreateServiceBody, TServiceResponse } from '../service.types.js';

export const createServiceHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const body = request.body as TCreateServiceBody;
        const service = await serviceCatalogService.createService(body.orgId, body);

        const response: TServiceResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                service: serializeService(service)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'createServiceHandler');
    }
};
