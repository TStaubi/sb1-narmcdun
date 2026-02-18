import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { UserPlus, Users, Search, MessageCircle, Edit, Trash2 } from 'lucide-react';
import { PatientDetail } from './PatientDetail';

interface PatientProfile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  phone: string | null;
  date_of_birth: string | null;
  created_at: string;
  updated_at: string;
}

export function PatientManagement() {
  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientProfile | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [deletingPatient, setDeletingPatient] = useState<PatientProfile | null>(null);

  useEffect(() => {
    loadPatients();
  }, []);

  async function loadPatients() {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'patient')
      .order('full_name');

    if (!error && data) {
      setPatients(data);
    }
    setLoading(false);
  }

  function handleDeletePatient(patient: PatientProfile) {
    setDeletingPatient(patient);
  }

  const filteredPatients = patients.filter(patient => {
    const search = searchTerm.toLowerCase();
    return patient.full_name.toLowerCase().includes(search) ||
           patient.email.toLowerCase().includes(search);
  });

  if (selectedPatientId) {
    return (
      <PatientDetail
        patientId={selectedPatientId}
        onBack={() => setSelectedPatientId(null)}
      />
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="text-teal-600" size={24} />
            Patientenverwaltung
          </h2>
          <p className="text-sm sm:text-base text-gray-600 mt-1">Verwalten Sie Ihre Patienten und deren Zugang</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-semibold transition-colors shadow-md w-full sm:w-auto"
        >
          <UserPlus size={18} />
          <span className="text-sm sm:text-base">Neuer Patient</span>
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="mb-4 sm:mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Patient suchen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm sm:text-base"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-teal-600 border-t-transparent"></div>
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            {searchTerm ? 'Keine Patienten gefunden' : 'Noch keine Patienten vorhanden'}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPatients.map((patient) => (
              <PatientCard
                key={patient.id}
                patient={patient}
                onSelect={() => setSelectedPatientId(patient.id)}
                onEdit={(e) => {
                  e.stopPropagation();
                  setEditingPatient(patient);
                }}
                onDelete={(e) => {
                  e.stopPropagation();
                  handleDeletePatient(patient);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {showAddForm && (
        <AddPatientModal onClose={() => setShowAddForm(false)} onSuccess={loadPatients} />
      )}

      {editingPatient && (
        <EditPatientModal
          patient={editingPatient}
          onClose={() => setEditingPatient(null)}
          onSuccess={loadPatients}
        />
      )}

      {deletingPatient && (
        <DeletePatientModal
          patient={deletingPatient}
          onClose={() => setDeletingPatient(null)}
          onSuccess={loadPatients}
        />
      )}
    </div>
  );
}

function PatientCard({
  patient,
  onSelect,
  onEdit,
  onDelete
}: {
  patient: PatientProfile;
  onSelect: () => void;
  onEdit: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  return (
    <div className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:border-teal-500 hover:shadow-md transition-all cursor-pointer" onClick={onSelect}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 hover:text-teal-600 transition-colors truncate">
            {patient.full_name}
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 truncate">{patient.email}</p>
          {patient.phone && (
            <p className="text-xs sm:text-sm text-gray-600 mt-1">Tel: {patient.phone}</p>
          )}
          {patient.date_of_birth && (
            <p className="text-xs sm:text-sm text-gray-600">
              Geburtsdatum: {new Date(patient.date_of_birth).toLocaleDateString('de-DE')}
            </p>
          )}
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <button
            onClick={onEdit}
            className="p-2 text-gray-600 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
            title="Bearbeiten"
          >
            <Edit size={18} />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="Löschen"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

function AddPatientModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    phone: '',
    date_of_birth: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [setupLink, setSetupLink] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { data, error } = await supabase.rpc('create_patient', {
      patient_email: formData.email,
      patient_name: formData.full_name,
      patient_phone: formData.phone || null,
      patient_dob: formData.date_of_birth || null,
    });

    if (error) {
      if (error.message.includes('duplicate key') || error.message.includes('already exists')) {
        setError('Diese E-Mail-Adresse ist bereits registriert. Bitte verwenden Sie eine andere E-Mail-Adresse.');
      } else {
        setError(error.message);
      }
      setLoading(false);
      return;
    }

    if (!data || !data.setup_token) {
      setError('Fehler beim Erstellen des Patienten');
      setLoading(false);
      return;
    }

    const link = `${window.location.origin}?setup=${data.setup_token}`;
    setSetupLink(link);
    setLoading(false);
  }

  if (setupLink) {
    const whatsappMessage = encodeURIComponent(
      `Hallo ${formData.full_name},\n\n` +
      `willkommen in unserem Physiotherapie-Portal! Bitte richten Sie Ihren Zugang ein:\n\n` +
      `${setupLink}\n\n` +
      `Der Link ist 7 Tage gültig. Danach können Sie sich mit Ihrer E-Mail und Ihrem gewählten Passwort anmelden.`
    );
    const whatsappLink = `https://wa.me/${formData.phone.replace(/[^0-9]/g, '')}?text=${whatsappMessage}`;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Patient erfolgreich angelegt</h3>

          <div className="space-y-4">
            <div className="bg-teal-50 border border-teal-200 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-900 mb-2">Setup-Link generiert</p>
              <p className="text-sm text-gray-700 mb-3">
                Der Patient kann mit diesem Link sein eigenes Passwort festlegen und sich dann anmelden.
              </p>
              <p className="text-xs text-gray-600 mb-3">
                Der Link ist 7 Tage gültig.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={setupLink}
                  readOnly
                  className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded text-sm font-mono text-xs"
                />
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(setupLink);
                    alert('Link kopiert!');
                  }}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded text-sm font-medium whitespace-nowrap"
                >
                  Kopieren
                </button>
              </div>
            </div>

            {formData.phone && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <MessageCircle size={18} className="text-green-600" />
                  Per WhatsApp senden
                </p>
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                >
                  <MessageCircle size={20} />
                  WhatsApp öffnen
                </a>
                <p className="text-xs text-gray-600 mt-2">
                  Öffnet WhatsApp mit vorbereiteter Nachricht an {formData.phone}
                </p>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-900 mb-2">Workflow</p>
              <ol className="text-sm text-gray-700 space-y-1 list-decimal list-inside">
                <li>Patient erhält Setup-Link (per WhatsApp, E-Mail, SMS, etc.)</li>
                <li>Patient klickt auf Link und wählt sein Passwort</li>
                <li>Patient meldet sich an mit: <span className="font-mono text-xs bg-white px-2 py-0.5 rounded">{formData.email}</span></li>
                <li>Patient kann nun Termine und Übungen einsehen</li>
              </ol>
            </div>
          </div>

          <button
            onClick={() => {
              onSuccess();
              onClose();
            }}
            className="w-full px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-lg font-medium mt-6"
          >
            Fertig
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Neuen Patienten anlegen</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
              type="text"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">E-Mail *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Geburtsdatum</label>
            <input
              type="date"
              value={formData.date_of_birth}
              onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {loading ? 'Wird erstellt...' : 'Patient anlegen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditPatientModal({
  patient,
  onClose,
  onSuccess,
}: {
  patient: PatientProfile;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [formData, setFormData] = useState({
    full_name: patient.full_name,
    phone: patient.phone || '',
    date_of_birth: patient.date_of_birth || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: formData.full_name,
        phone: formData.phone || null,
        date_of_birth: formData.date_of_birth || null,
      })
      .eq('id', patient.id);

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    onSuccess();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Patient bearbeiten</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">E-Mail</label>
            <input
              type="email"
              value={patient.email}
              disabled
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
            />
            <p className="text-xs text-gray-500 mt-1">Die E-Mail-Adresse kann nicht geändert werden</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
              type="text"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Geburtsdatum</label>
            <input
              type="date"
              value={formData.date_of_birth}
              onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {loading ? 'Wird gespeichert...' : 'Speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeletePatientModal({
  patient,
  onClose,
  onSuccess,
}: {
  patient: PatientProfile;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleDelete() {
    setError('');
    setLoading(true);

    const { error: deleteError } = await supabase.rpc('delete_patient', {
      patient_id: patient.id,
    });

    if (deleteError) {
      setError(deleteError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    onSuccess();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Patient löschen</h3>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
            {error}
          </div>
        )}

        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-gray-900 font-medium mb-2">
            Möchten Sie den Patienten <span className="font-bold">{patient.full_name}</span> wirklich löschen?
          </p>
          <p className="text-sm text-gray-700 mb-3">
            Diese Aktion kann nicht rückgängig gemacht werden. Folgende Daten werden gelöscht:
          </p>
          <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
            <li>Patientenprofil</li>
            <li>Alle Patientenakten</li>
            <li>Alle zugewiesenen Übungen</li>
            <li>Alle Termine</li>
            <li>Login-Zugang</li>
          </ul>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium disabled:opacity-50"
          >
            Abbrechen
          </button>
          <button
            onClick={handleDelete}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              'Wird gelöscht...'
            ) : (
              <>
                <Trash2 size={18} />
                Löschen
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
