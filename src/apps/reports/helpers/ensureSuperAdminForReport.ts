import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { ErrorCodeEnum, SystemRoleEnum, TUser } from '../../../types/common.js';
import { AppError } from '../../../utils/common.js';
import { constants as httpConstants } from 'http2';

export async function ensureSuperAdminForGlobalReport(caller: TUser, orgId?: number): Promise<void> {
    if(typeof orgId === 'number') {
        return;
    }

    if(caller.systemRole === SystemRoleEnum.SUPER_ADMIN) {
        const authRepo = AuthRepoProvider.getAuthRepo();
        const isSuperAdmin = await authRepo.isUserSuperAdmin(caller.id);
        if(isSuperAdmin) {
            return;
        }
    }

    throw new AppError(
        'orgId is required for non-super-admin report requests',
        httpConstants.HTTP_STATUS_FORBIDDEN,
        ErrorCodeEnum.ACCESS_DENIED
    );
};