import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError, slugify } from '../../../utils/common.js';
import { serializeOrg } from '../helpers/orgSerializerHelper.js';
import { TCreateOrgBody, TOrgResponse } from '../org.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { invalidateOrgMemberCache } from '../../../utils/cache.js';

export const createOrgHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { name, slug, monthlyAlertQuota } = request.body as TCreateOrgBody;
        if(!request.curUser) {
            throw new AppError('Authorization failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }
        
        const computedSlug = slugify(slug || name);
        if(!computedSlug) {
            throw new AppError('Organisation slug is invalid', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existingSlug = await authRepo.getOrganisationBySlug(computedSlug);
        if(existingSlug) {
            throw new AppError('Organisation slug already exists', httpConstants.HTTP_STATUS_CONFLICT, ErrorCodeEnum.CONFLICT);
        }

        const org = await authRepo.createOrganisationWithOwner({
            name: name.trim(),
            slug: computedSlug,
            monthlyAlertQuota,
            ownerUserId: request.curUser.id
        });

        await invalidateOrgMemberCache(request.curUser.id, org.id);

        const response: TOrgResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                organisation: serializeOrg(org)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'createOrgHandler');
    }
};