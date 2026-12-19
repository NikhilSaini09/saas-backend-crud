import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError, slugify } from '../../../utils/common.js';
import { serializeService } from '../helpers/serviceSerializerHelper.js';
import { TCreateServiceBody, TServiceResponse } from '../service.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { ServiceTier } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';

export const createServiceHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId, name, slug, tier, slaResponseMins } = request.body as TCreateServiceBody;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const org = await authRepo.getOrganisationById(orgId);
        if(!org) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        if(org.isSuspended) {
            throw new AppError('Organisation is suspended', httpConstants.HTTP_STATUS_FORBIDDEN, ErrorCodeEnum.ACCESS_DENIED);
        }

        const computedSlug = slugify(slug || name);
        if(!computedSlug) {
            throw new AppError('Service slug is invalid', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }
        
        const existing = await authRepo.getServiceByOrgAndSlug(orgId, computedSlug);
        if(existing) {
            throw new AppError(
                'Service slug already exists in this organisation',
                httpConstants.HTTP_STATUS_CONFLICT,
                ErrorCodeEnum.CONFLICT
            );
        }

        const service = await authRepo.createService({
            orgId,
            name: name.trim(),
            slug: computedSlug,
            tier: tier as ServiceTier | undefined,
            slaResponseMins
        });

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