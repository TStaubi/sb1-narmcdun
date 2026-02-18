import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Lock, CheckCircle, AlertCircle } from 'lucide-react';

interface PasswordSetupProps {
  token: string;
}

export function PasswordSetup({ token }: PasswordSetupProps) {
  const [loading, setLoading] = useState(true);
  const [validToken, setValidToken] = useState(false);
  const [patientEmail, setPatientEmail] = useState('');
  const [patientName, setPatientName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    validateToken();
  }, [token]);

  async function validateToken() {
    const { data: tokenData, error: tokenError } = await supabase
      .from('patient_setup_tokens')
      .select('*, profiles!patient_setup_tokens_patient_id_fkey(email, full_name)')
      .eq('token', token)
      .eq('used', false)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();

    if (tokenError || !tokenData) {
      setValidToken(false);
      setLoading(false);
      return;
    }

    setValidToken(true);
    setPatientEmail(tokenData.profiles.email);
    setPatientName(tokenData.profiles.full_name);
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Das Passwort muss mindestens 8 Zeichen lang sein');
      return;
    }

    if (password !== confirmPassword) {
      setError('Die Passwörter stimmen nicht überein');
      return;
    }

    setSubmitting(true);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/set-patient-password`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          token: token,
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Fehler beim Setzen des Passworts');
        setSubmitting(false);
        return;
      }

      setSuccess(true);
      setSubmitting(false);

      setTimeout(() => {
        window.location.href = '/';
      }, 2000);
    } catch (err) {
      setError('Fehler beim Setzen des Passworts. Bitte versuchen Sie es später erneut.');
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-teal-600 border-t-transparent"></div>
            <p className="mt-4 text-gray-600">Validiere Token...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!validToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full">
          <div className="text-center">
            <AlertCircle className="mx-auto text-red-600 mb-4" size={48} />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Ungültiger Link</h2>
            <p className="text-gray-600 mb-6">
              Dieser Einrichtungslink ist ungültig oder bereits abgelaufen. Bitte kontaktieren Sie Ihre Praxis für einen neuen Link.
            </p>
            <button
              onClick={() => window.location.href = '/'}
              className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium"
            >
              Zur Startseite
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full">
          <div className="text-center">
            <CheckCircle className="mx-auto text-green-600 mb-4" size={48} />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Passwort erfolgreich gesetzt!</h2>
            <p className="text-gray-600 mb-6">
              Sie werden automatisch zur Anmeldeseite weitergeleitet...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-blue-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full">
        <div className="text-center mb-6">
          <Lock className="mx-auto text-teal-600 mb-4" size={48} />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Passwort festlegen</h2>
          <p className="text-gray-600">
            Willkommen, <span className="font-semibold">{patientName}</span>
          </p>
          <p className="text-sm text-gray-500 mt-1">{patientEmail}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Neues Passwort
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              placeholder="Mindestens 8 Zeichen"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Passwort bestätigen
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              placeholder="Passwort wiederholen"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-4 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Wird gespeichert...' : 'Passwort festlegen'}
          </button>
        </form>

        <p className="text-xs text-gray-500 text-center mt-6">
          Nach dem Festlegen können Sie sich mit Ihrer E-Mail und diesem Passwort anmelden.
        </p>
      </div>
    </div>
  );
}
