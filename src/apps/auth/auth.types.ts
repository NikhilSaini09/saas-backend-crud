import { Type, Static } from 'typebox';
import { StatusEnum, UserSchema } from '../../types/common.js';

export const LoginBodySchema = Type.Object({
    email: Type.String({ minLength: 3, pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' }),
    password: Type.String({ minLength: 8 })
});
export type TLoginBody = Static<typeof LoginBodySchema>;

export const RefreshBodySchema = Type.Object({
    email: Type.String({ minLength: 3, pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' }),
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
        user: UserSchema
    })
});
export type TAuthTokenResult = Static<typeof AuthTokenResultSchema>;