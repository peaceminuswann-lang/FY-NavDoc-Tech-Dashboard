(() => {
    const firebase = window.firebaseClient;
    const supabase = window.supabaseClient;
    if (!firebase || !firebase.auth || !supabase) {
        throw new Error('Firebase Auth or the Supabase data client is not initialized.');
    }

    const state = {
        user: null,
        role: null,
        canEditChart: false,
        error: null
    };

    function notifyAuthChanged() {
        document.dispatchEvent(new CustomEvent('dashboard-auth-change'));
    }

    async function applyUser(user) {
        state.user = user || null;
        state.role = null;
        state.canEditChart = false;
        state.error = null;

        if (state.user && !state.user.emailVerified) {
            state.error = new Error('The Firebase account email is not verified.');
        } else if (state.user) {
            const { data, error } = await supabase.rpc('register_app_user', {
                requested_display_name: state.user.displayName || null
            });
            if (error) {
                state.error = error;
                console.error('Unable to register the Firebase user with Supabase:', error);
            } else {
                state.role = typeof data === 'string' ? data : null;
                if (state.role === 'admin' || state.role === 'super_admin') {
                    state.canEditChart = true;
                } else {
                    const permission = await supabase.rpc('can_edit_chart_revision');
                    if (permission.error) {
                        state.error = permission.error;
                        state.canEditChart = false;
                        console.error('Unable to load Chart Revision access:', permission.error);
                    } else {
                        state.canEditChart = permission.data === true;
                    }
                }
            }
        }

        notifyAuthChanged();
    }

    let finishReady;
    const ready = new Promise(resolve => {
        finishReady = resolve;
    });

    let initialAuthState = true;
    firebase.onAuthStateChanged(firebase.auth, user => {
        const isInitialState = initialAuthState;
        initialAuthState = false;
        applyUser(user).catch(error => {
            state.error = error;
            state.role = null;
            state.canEditChart = false;
            console.error('Unable to refresh the Firebase user role:', error);
            notifyAuthChanged();
        }).finally(() => {
            if (isInitialState) finishReady();
        });
    }, error => {
        state.error = error;
        initialAuthState = false;
        console.error('Unable to initialize Firebase Auth:', error);
        notifyAuthChanged();
        finishReady();
    });

    function isAdmin() {
        return state.role === 'admin' || state.role === 'super_admin';
    }

    function canEditChart() {
        return state.canEditChart;
    }

    function hasAppAccess() {
        return isAdmin() || canEditChart();
    }

    async function signIn(email, password) {
        await ready;
        const credential = await firebase.signInWithEmailAndPassword(
            firebase.auth,
            String(email || '').trim().toLowerCase(),
            password
        );

        if (!credential.user.emailVerified) {
            try {
                await firebase.sendEmailVerification(credential.user);
            } catch (error) {
                console.error('Unable to send the Firebase verification email:', error);
                const reason = error && typeof error.message === 'string'
                    ? error.message
                    : 'Firebase Auth rejected the request.';
                await signOut();
                throw new Error(`Could not send a verification email: ${reason}`);
            }
            await signOut();
            throw new Error('A Firebase verification email was sent. Open its link, then sign in again.');
        }

        await applyUser(credential.user);

        if (!hasAppAccess()) {
            const roleLookupFailed = Boolean(state.error);
            const roleErrorMessage = state.error && state.error.message;
            await signOut();
            throw new Error(roleLookupFailed
                ? `Supabase rejected your Firebase account: ${roleErrorMessage || 'unknown role registration error'}`
                : 'This Firebase account does not have dashboard editing access.');
        }

        return state.user;
    }

    async function registerAccount(name, email, password) {
        await ready;
        if (state.user) {
            throw new Error('Sign out before creating another Firebase account.');
        }

        const displayName = String(name || '').trim();
        if (!displayName) {
            throw new Error('Enter your name.');
        }
        if (displayName.length > 100) {
            throw new Error('Name must be 100 characters or fewer.');
        }

        const credential = await firebase.createUserWithEmailAndPassword(
            firebase.auth,
            String(email || '').trim().toLowerCase(),
            password
        );
        try {
            await firebase.updateProfile(credential.user, { displayName });
        } catch (error) {
            console.error('Unable to save the Firebase account name:', error);
            const reason = error && typeof error.message === 'string'
                ? error.message
                : 'Firebase Auth rejected the request.';
            await signOut();
            throw new Error(`Account created, but its name could not be saved: ${reason}`);
        }

        try {
            await firebase.sendEmailVerification(credential.user);
        } catch (error) {
            console.error('Unable to send the Firebase verification email:', error);
            const reason = error && typeof error.message === 'string'
                ? error.message
                : 'Firebase Auth rejected the request.';
            await signOut();
            throw new Error(`Account created, but the verification email could not be sent: ${reason}`);
        }

        await signOut();
    }

    async function signOut() {
        await firebase.signOut(firebase.auth);
        await applyUser(null);
    }

    function loginUrl(next) {
        const returnTo = next || 'dashboard.html';
        return `login.html?next=${encodeURIComponent(returnTo)}`;
    }

    async function requireAdmin() {
        await ready;
        if (isAdmin()) return true;
        window.location.href = loginUrl(`${window.location.pathname.split('/').pop()}${window.location.search}`);
        return false;
    }

    window.dashboardAuth = {
        ready,
        signIn,
        registerAccount,
        signOut,
        isAdmin,
        canEditChart,
        hasAppAccess,
        isSuperAdmin: () => state.role === 'super_admin',
        getUser: () => state.user,
        getRole: () => state.role,
        getError: () => state.error,
        loginUrl,
        requireAdmin
    };
})();
