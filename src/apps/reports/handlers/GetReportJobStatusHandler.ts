import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TOrgIdQuery } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { TReportJobParam, TReportJobStatusResponse } from '../report.types.js';
import { JobTypes } from '../../../infra/job/job.types.js';
import { ensureSuperAdminForGlobalReport } from '../helpers/ensureSuperAdminForReport.js';

export const getReportJobStatusHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { jobId } = request.params as TReportJobParam;
        const { orgId } = request.query as TOrgIdQuery;
        if(!request.curUser) {
            throw new AppError('Authorization failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        const job = await request.server.reportJobQueue.getJobDetails(jobId);
        if(!job) {
            throw new AppError('Report job not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const jobOrgId = (job.data as JobTypes.TGenerateReportJobData | undefined)?.orgId;
        await ensureSuperAdminForGlobalReport(request.curUser, typeof orgId === 'number' ? orgId : jobOrgId);

        if(typeof orgId === 'number' && jobOrgId !== orgId) {
            throw new AppError('Access denied for this report job', httpConstants.HTTP_STATUS_FORBIDDEN, ErrorCodeEnum.ACCESS_DENIED);
        }

        const state = await job.getState();

        const response: TReportJobStatusResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                jobId: String(job.id),
                result: (job.returnvalue as JobTypes.TReportJobResult | undefined) ?? null,
                state,
                data: job.data as JobTypes.TGenerateReportJobData,
                failedReason: job.failedReason ?? null
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'getReportJobStatusHandler');
    }
};