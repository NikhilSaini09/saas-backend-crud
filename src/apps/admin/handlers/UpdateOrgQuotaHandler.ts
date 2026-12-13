import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { adminService } from '../../../service/AdminService.js';
import { StatusEnum, TOrgIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { TAdminOrgResponse, TUpdateOrgQuotaBody } from '../admin.types.js';
import { serializeAdminOrg } from '../helpers/adminSerializerHelper.js';

export const updateOrgQuotaHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const { monthlyAlertQuota } = request.body as TUpdateOrgQuotaBody;

        const updated = await adminService.updateOrganisationQuota(orgId, monthlyAlertQuota);
        const response: TAdminOrgResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                organisation: serializeAdminOrg(updated)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateOrgQuotaHandler');
    }
};
