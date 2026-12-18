import path from 'node:path';

export const ALGORITHM = 'aes-256-gcm';
export const IV_LENGTH = 12;
export const SCRYPT_KEY_LENGTH = 64;
export const DEFAULT_TOKEN_MAX_AGE_MS = 15 * 60 * 1000;

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

export const SUPER_ADMIN_ID_CACHE_KEY = 'auth:super_admin_id';
export const AUTH_USER_CACHE_PREFIX = 'auth:user:';
export const AUTH_SUPER_ADMIN_CACHE_PREFIX = 'auth:is_super_admin:';
export const AUTH_REVOKED_SID_PREFIX = 'auth:revoked_sid:';
export const RBAC_ORG_MEMBER_PREFIX = 'rbac:org:';
export const RBAC_SERVICE_ORG_PREFIX = 'rbac:service_org:';
export const RBAC_INCIDENT_ORG_PREFIX = 'rbac:incident_org:';
export const RBAC_SCHEDULE_ORG_PREFIX = 'rbac:schedule_org:';
export const RBAC_RUNBOOK_ORG_PREFIX = 'rbac:runbook_org:';
export const REPORTS_SUMMARY_CACHE_PREFIX = 'reports:summary:';

export const ROLE_CACHE_TTL_SECONDS = 300;
export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 100;

export const GLOBAL_RATE_LIMIT_MAX = 100;
export const GLOBAL_RATE_LIMIT_WINDOW = '1 minute';
export const AUTH_RATE_LIMIT_MAX = 20;
export const AUTH_RATE_LIMIT_WINDOW = '1 minute';

export const CORS_WHITELIST = [
    'http://localhost:3000',
    'https://localhost:3000'
];

export const SWAGGER_PUBLIC_PATHS = new Set([
    '/health',
    '/api/auth/v1/register',
    '/api/auth/v1/login',
    '/api/auth/v1/refresh-token/',
    '/api/auth/v1/refresh-token'
]);

export const SENSITIVE_AUDIT_KEYS = new Set([
    'password',
    'newpassword',
    'currentpassword',
    'passwordhash',
    'hashpassword',
    'token',
    'refreshtoken',
    'accesstoken',
    'secret',
    'authorization'
]);

export const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const CSV_STORAGE_DIR = path.resolve(process.cwd(), 'storage/csv');
export const CSV_SAMPLE_BATCH_SIZE = 1000;
export const CSV_DB_INSERT_CHUNK_SIZE = 100;
export const CSV_PROGRESS_BATCH_INTERVAL = 5;
export const CSV_DOWNLOAD_PROGRESS_STEP_BYTES = 2 * 1024 * 1024;
export const CSV_DOWNLOAD_TIMEOUT_MS = 60 * 60 * 1000;
export const MAX_CSV_UPLOAD_BYTES = 1024 * 1024 * 1024;
export const MAX_MULTIPART_HEADER_BYTES = 64 * 1024;
export const CSV_WORKER_CONCURRENCY = 1;
export const CSV_WORKER_LOCK_DURATION_MS = 300000;
export const CSV_JOB_FAIL_RETENTION_SECONDS = 86400;
export const CSV_DEFAULT_IMPORT_PASSWORD = 'CsvImportedUser123!';
export const CSV_RAW_UPLOAD_CONTENT_TYPES = [
    'text/csv',
    'application/csv',
    'application/octet-stream',
    'text/plain'
] as const;

export const AUDIT_LOG_BUFFER_KEY = 'buffer:audit_logs';
export const AUDIT_LOG_BATCH_SIZE = 100;
export const AUDIT_LOG_FLUSH_INTERVAL_MS = 5000;

export const SUPER_ADMIN_ALERT_BUFFER_KEY = 'buffer:super_admin_alerts';
export const SUPER_ADMIN_ALERT_BATCH_SIZE = 25;
export const SUPER_ADMIN_ALERT_FLUSH_INTERVAL_MS = 3000;

export const REPORT_CACHE_TTL_SECONDS = 120;

export const CACHE_KEY_PREFIX = 'cache:';
export const ATOMIC_LPOP_BATCH_SCRIPT = `
local items = redis.call('LRANGE', KEYS[1], 0, tonumber(ARGV[1]) - 1)
if #items > 0 then
    redis.call('LTRIM', KEYS[1], tonumber(ARGV[1]), -1)
end
return items
`;