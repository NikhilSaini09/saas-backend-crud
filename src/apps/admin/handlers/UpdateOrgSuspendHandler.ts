import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TOrgIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { TAdminOrgResponse, TUpdateOrgSuspendBody } from '../admin.types.js';
import { serializeAdminOrg } from '../helpers/adminSerializerHelper.js';
import { invalidateOrgRelatedCaches } from '../../../utils/cache.js';
import { AdminRepoProvider } from '../../../data/factories/AdminRepoProvider.js';

export const updateOrgSuspendHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const { isSuspended } = request.body as TUpdateOrgSuspendBody;

        const adminRepo = AdminRepoProvider.getAdminRepo();
        const updated = await adminRepo.updateOrganisation(orgId, { isSuspended });
        if(!updated) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await invalidateOrgRelatedCaches(orgId);
        
        const response: TAdminOrgResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                organisation: serializeAdminOrg(updated)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateOrgSuspendHandler');
    }
};