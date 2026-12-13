import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { serviceCatalogService } from '../../../service/ServiceCatalogService.js';
import { StatusEnum, TServiceIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeSchedule } from '../helpers/serviceSerializerHelper.js';
import { TCurrentOnCallResponse } from '../service.types.js';

export const getCurrentOnCallHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId } = request.params as TServiceIdParam;
        const schedules = await serviceCatalogService.getCurrentOnCall(serviceId);

        const response: TCurrentOnCallResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                schedules: schedules.map(serializeSchedule)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'getCurrentOnCallHandler');
    }
};
