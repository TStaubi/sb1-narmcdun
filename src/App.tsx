import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginForm } from './components/auth/LoginForm';
import { PasswordSetup } from './components/auth/PasswordSetup';
import { TherapistDashboard } from './components/TherapistDashboard';
import { PatientDashboard } from './components/PatientDashboard';
import { supabase } from './lib/supabase';

function AppContent() {
  const { user, profile, loading } = useAuth();
  const [setupToken, setSetupToken] = useState<string | null>(null);
  const [loginToken, setLoginToken] = useState<string | null>(null);
  const [tokenLoading, setTokenLoading] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const setupTkn = params.get('setup');
    const loginTkn = params.get('t');

    if (setupTkn) {
      setSetupToken(setupTkn);
    } else if (loginTkn) {
      setLoginToken(loginTkn);
      handleTokenLogin(loginTkn);
    }
  }, []);

  async function handleTokenLogin(token: string) {
    setTokenLoading(true);
    setTokenError(null);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/patient-token-login`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setTokenError(data.error || 'Token-Login fehlgeschlagen');
        setTokenLoading(false);
        return;
      }

      const exchangeUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/exchange-one-time-token`;

      const exchangeResponse = await fetch(exchangeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ token: data.one_time_token }),
      });

      const exchangeData = await exchangeResponse.json();

      if (!exchangeResponse.ok || !exchangeData.success) {
        setTokenError(exchangeData.error || 'Session-Erstellung fehlgeschlagen');
        setTokenLoading(false);
        return;
      }

      const { error: authError } = await supabase.auth.setSession({
        access_token: exchangeData.session.access_token,
        refresh_token: exchangeData.session.refresh_token,
      });

      if (authError) {
        setTokenError('Fehler beim Setzen der Session');
        setTokenLoading(false);
        return;
      }

      window.history.replaceState({}, '', '/');
      setLoginToken(null);
      setTokenLoading(false);
    } catch (error) {
      setTokenError('Unerwarteter Fehler beim Login');
      setTokenLoading(false);
    }
  }

  if (setupToken) {
    return <PasswordSetup token={setupToken} />;
  }

  if (loginToken || tokenLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-blue-50">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
          {tokenLoading ? (
            <>
              <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-teal-600 border-t-transparent mb-4"></div>
              <p className="text-gray-600 font-medium">Anmeldung läuft...</p>
            </>
          ) : tokenError ? (
            <>
              <div className="text-red-600 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Anmeldung fehlgeschlagen</h2>
              <p className="text-gray-600 mb-4">{tokenError}</p>
              <button
                onClick={() => window.location.href = '/'}
                className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium"
              >
                Zur Startseite
              </button>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-blue-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-teal-600 border-t-transparent mb-4"></div>
          <p className="text-gray-600 font-medium">Wird geladen...</p>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return <LoginForm />;
  }

  if (profile.role === 'therapist') {
    return <TherapistDashboard />;
  }

  return <PatientDashboard />;
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
