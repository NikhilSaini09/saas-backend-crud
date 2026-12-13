const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export const slugify = (input: string): string => {
    return input
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

export const isValidObjectId = (id: string): boolean => {
    return OBJECT_ID_REGEX.test(id);
};

export const toIsoString = (value: Date | string): string => {
    return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
};

export const toNullableIsoString = (value: Date | string | null | undefined): string | null => {
    if(!value) {
        return null;
    }
    return toIsoString(value);
};
