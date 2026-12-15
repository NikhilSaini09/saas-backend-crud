import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TOrgIdParam } from '../../../types/common.js';
import { AppError, handleRouteError, slugify } from '../../../utils/common.js';
import { serializeOrg } from '../helpers/orgSerializerHelper.js';
import { TOrgResponse, TUpdateOrgBody } from '../org.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { AdminRepoProvider } from '../../../data/factories/AdminRepoProvider.js';

export const updateOrgHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const { name, slug } = request.body as TUpdateOrgBody;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existing = await authRepo.getOrganisationById(orgId);
        if(!existing) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const updateData: { name?: string; slug?: string } = {};
        if(name !== undefined) {
            updateData.name = name.trim();
        }
        if(slug !== undefined) {
            const computedSlug = slugify(slug);
            if(!computedSlug) {
                throw new AppError('Organisation slug is invalid', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
            }
            if(computedSlug !== existing.slug) {
                const collision = await authRepo.getOrganisationBySlug(computedSlug);
                if(collision && collision.id !== orgId) {
                    throw new AppError('Organisation slug already exists', httpConstants.HTTP_STATUS_CONFLICT, ErrorCodeEnum.CONFLICT);
                }
            }
            updateData.slug = computedSlug;
        }

        const adminRepo = AdminRepoProvider.getAdminRepo();
        const updatedOrg = await adminRepo.updateOrganisation(orgId, updateData);
        if(!updatedOrg) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const response: TOrgResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                organisation: serializeOrg(updatedOrg)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateOrgHandler');
    }
};