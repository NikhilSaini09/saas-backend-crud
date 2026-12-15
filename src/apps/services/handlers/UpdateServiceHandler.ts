import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TServiceIdParam } from '../../../types/common.js';
import { AppError, handleRouteError, slugify } from '../../../utils/common.js';
import { serializeService } from '../helpers/serviceSerializerHelper.js';
import { TServiceResponse, TUpdateServiceBody } from '../service.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { ServiceTier } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';

export const updateServiceHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId } = request.params as TServiceIdParam;
        const { name, slug, tier, slaResponseMins } = request.body as TUpdateServiceBody;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existing = await authRepo.getServiceById(serviceId);
        if(!existing) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const updateData: { name?: string; slug?: string; tier?: ServiceTier; slaResponseMins?: number } = {};
        if(name !== undefined) {
            updateData.name = name.trim();
        }
        if(slug !== undefined) {
            const computedSlug = slugify(slug);
            if(!computedSlug) {
                throw new AppError('Service slug is invalid', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
            }
            if(computedSlug !== existing.slug) {
                const collision = await authRepo.getServiceByOrgAndSlug(existing.orgId, computedSlug);
                if(collision && collision.id !== serviceId) {
                    throw new AppError('Service slug already exists in this organisation', httpConstants.HTTP_STATUS_CONFLICT, ErrorCodeEnum.CONFLICT);
                }
            }
            updateData.slug = computedSlug;
        }
        if(tier !== undefined) {
            updateData.tier = tier as ServiceTier;
        }
        if(slaResponseMins !== undefined) {
            updateData.slaResponseMins = slaResponseMins;
        }

        const updated = await authRepo.updateService(serviceId, updateData);
        if(!updated) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const response: TServiceResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                service: serializeService(updated)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateServiceHandler');
    }
};