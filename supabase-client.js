(() => {
    const createClient = window.supabase && window.supabase.createClient;
    if (typeof createClient !== 'function') {
        throw new Error('Supabase SDK did not load.');
    }

    const supabaseUrl = 'https://mefobbecnrgleyuimsld.supabase.co';
    const supabaseOrigin = new URL(supabaseUrl).origin;
    const nativeFetch = window.fetch.bind(window);

    function getFirebaseUser() {
        const dashboardAuth = window.dashboardAuth;
        if (dashboardAuth && dashboardAuth.getUser()) return dashboardAuth.getUser();
        const firebaseAuth = window.firebaseClient && window.firebaseClient.auth;
        return firebaseAuth && firebaseAuth.currentUser;
    }

    async function fetchWithFirebaseToken(resource, options) {
        const isRequest = typeof Request !== 'undefined' && resource instanceof Request;
        const requestUrl = isRequest
            ? resource.url
            : (resource instanceof URL ? resource.href : String(resource));
        const parsedUrl = new URL(requestUrl, window.location.href);
        if (parsedUrl.origin !== supabaseOrigin) {
            return nativeFetch(resource, options);
        }

        const user = getFirebaseUser();
        if (!user) return nativeFetch(resource, options);

        const token = await user.getIdToken();
        const headers = new Headers(
            (options && options.headers) || (isRequest ? resource.headers : undefined)
        );
        headers.set('Authorization', `Bearer ${token}`);
        return nativeFetch(resource, { ...options, headers });
    }

    const client = createClient(
        supabaseUrl,
        'sb_publishable_Kl-0wxh6IDu_m5HTJEutqQ_q-vXu7e7',
        {
            auth: {
                persistSession: false,
                autoRefreshToken: false,
                detectSessionInUrl: false
            },
            global: {
                fetch: fetchWithFirebaseToken
            },
            accessToken: async () => {
                const user = getFirebaseUser();
                return user ? await user.getIdToken() : null;
            }
        }
    );

    window.supabaseClient = client;
    window.supabase = client;
})();