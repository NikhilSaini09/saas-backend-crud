import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { TGenerateReportBody, TGenerateReportResponse } from '../report.types.js';
import { ensureSuperAdminForGlobalReport } from '../helpers/ensureSuperAdminForReport.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { JobTypes } from '../../../infra/job/job.types.js';

export const generateReportHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.body as TGenerateReportBody;
        if(!request.curUser) {
            throw new AppError('Authorization failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        await ensureSuperAdminForGlobalReport(request.curUser, orgId);

        if(typeof orgId === 'number') {
            const authRepo = AuthRepoProvider.getAuthRepo();
            const org = await authRepo.getOrganisationById(orgId);
            if(!org) {
                throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
            }
        }

        const job = await request.server.reportJobQueue.addJobToQueue(JobTypes.JobTypeEnum.GENERATE_REPORT, {
            orgId,
            requestedByUserId: request.curUser.id
        });

        const response: TGenerateReportResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                jobId: String(job.id),
                status: 'queued',
                orgId: typeof orgId === 'number' ? orgId : null
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_ACCEPTED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'generateReportHandler');
    }
};