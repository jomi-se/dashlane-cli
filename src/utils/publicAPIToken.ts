export const getPublicAPIToken = (options: { token?: string }): string => {
    const rawToken = options.token ?? process.env.DASHLANE_PUBLIC_API_TOKEN;
    if (!rawToken) {
        throw new Error(
            'Public API token is required. Provide --token or set DASHLANE_PUBLIC_API_TOKEN in your environment.'
        );
    }

    return rawToken.startsWith('Bearer ') ? rawToken.slice('Bearer '.length) : rawToken;
};
