import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { adminService } from '../../../service/AdminService.js';
import { StatusEnum, TOrgIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { TAdminOrgResponse, TUpdateOrgSuspendBody } from '../admin.types.js';
import { serializeAdminOrg } from '../helpers/adminSerializerHelper.js';

export const updateOrgSuspendHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const { isSuspended } = request.body as TUpdateOrgSuspendBody;

        const updated = await adminService.updateOrganisationSuspension(orgId, isSuspended);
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
