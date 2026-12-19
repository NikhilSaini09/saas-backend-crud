import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TPaginationQuery, TServiceIdParam } from '../../../types/common.js';
import { handleRouteError, buildPaginationMeta, AppError, normalizePagination } from '../../../utils/common.js';
import { serializeSchedule } from '../helpers/serviceSerializerHelper.js';
import { TListSchedulesResponse } from '../service.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';

export const listSchedulesHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId } = request.params as TServiceIdParam;
        const query = request.query as TPaginationQuery;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const service = await authRepo.getServiceById(serviceId);
        if(!service) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const { page, limit, skip } = normalizePagination(query.page, query.limit);
        const res = await authRepo.listSchedulesByService(serviceId, skip, limit);

        const response: TListSchedulesResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: res.items.map(serializeSchedule),
                meta: buildPaginationMeta(page, limit, res.total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listSchedulesHandler');
    }
};