import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { serviceCatalogService } from '../../../service/ServiceCatalogService.js';
import { StatusEnum, TServiceIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeSchedule } from '../helpers/serviceSerializerHelper.js';
import { TCreateScheduleBody, TScheduleResponse } from '../service.types.js';

export const createScheduleHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId } = request.params as TServiceIdParam;
        const body = request.body as TCreateScheduleBody;
        const schedule = await serviceCatalogService.createSchedule(serviceId, body);

        const response: TScheduleResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                schedule: serializeSchedule(schedule)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'createScheduleHandler');
    }
};
