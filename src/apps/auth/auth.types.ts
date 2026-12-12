import { Static, Type } from 'typebox';
import { StatusEnum, SystemRoleEnum, User } from '../../types/common.js';

export type TJwtPayload = {
    sub: string;
    email: string;
    systemRole: SystemRoleEnum;
    sid: string;
    jti: string;
    iat?: number;
    exp?: number;
};

declare module '@fastify/jwt' {
    interface FastifyJWT {
        payload: TJwtPayload;
        user: TJwtPayload;
    }
}

export const LoginBodySchema = Type.Object({
    email: Type.String({ minLength: 3, pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' }),
    password: Type.String({ minLength: 1 })
});
export type TLoginBody = Static<typeof LoginBodySchema>;

export const RefreshBodySchema = Type.Object({
    refreshToken: Type.String({ minLength: 16 })
});
export type TRefreshBody = Static<typeof RefreshBodySchema>;

export const AuthTokenResultSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        accessToken: Type.String(),
        accessTokenExpiresAt: Type.String(),
        refreshToken: Type.String(),
        refreshTokenExpiresAt: Type.String(),
        user: User
    })
});

export const ListUsersResponseSchema = Type.Array(
    Type.Object({
        id: Type.Optional(Type.String()),
        name: Type.String(),
        email: Type.String(),
        systemRole: Type.String(),
        isActive: Type.Boolean(),
        createdAt: Type.String(),
        updatedAt: Type.String()
    })
);
