import { useEffect, useState } from 'react';
import { supabase, Profile, PatientRecord, Appointment } from '../../lib/supabase';
import {
  ArrowLeft,
  User,
  Calendar,
  FileText,
  Plus,
  Clock,
  CheckCircle,
  XCircle,
  Activity,
  Video,
  Upload,
  Trash2,
  Play,
  QrCode
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { AppointmentScheduler } from './AppointmentScheduler';

interface PatientDetailProps {
  patientId: string;
  onBack: () => void;
}

interface Exercise {
  id: string;
  title: string;
  description: string;
  video_url: string;
  sets: number | null;
  repetitions: number | null;
  notes: string | null;
  patient_record_id: string;
  created_at: string;
}

export function PatientDetail({ patientId, onBack }: PatientDetailProps) {
  const [patient, setPatient] = useState<Profile | null>(null);
  const [records, setRecords] = useState<PatientRecord[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'records' | 'appointments' | 'exercises'>('records');
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [showScheduler, setShowScheduler] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  const [patientLoginLink, setPatientLoginLink] = useState('');

  useEffect(() => {
    loadPatientData();
  }, [patientId]);

  async function loadPatientData() {
    setLoading(true);

    const [patientResult, recordsResult, appointmentsResult, exercisesResult] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', patientId).maybeSingle(),
      supabase.from('patient_records').select('*, therapist:therapist_id(*)').eq('patient_id', patientId).order('created_at', { ascending: false }),
      supabase.from('appointments').select('*, therapist:therapist_id(*)').eq('patient_id', patientId).order('appointment_date', { ascending: false }),
      supabase.from('exercises').select('*, patient_record:patient_record_id(*)').eq('patient_record_id', 'patient_records.id').order('created_at', { ascending: false })
    ]);

    if (patientResult.data) setPatient(patientResult.data);
    if (recordsResult.data) setRecords(recordsResult.data);
    if (appointmentsResult.data) setAppointments(appointmentsResult.data);

    if (recordsResult.data && recordsResult.data.length > 0) {
      const recordIds = recordsResult.data.map(r => r.id);
      const { data: exerciseData } = await supabase
        .from('exercises')
        .select('*')
        .in('patient_record_id', recordIds)
        .order('created_at', { ascending: false });

      if (exerciseData) setExercises(exerciseData);
    }

    setLoading(false);
  }

  async function generatePatientLoginLink() {
    try {
      if (!patient) return;

      const loginEmail = patient.full_name.replace(/\s+/g, '@');

      const loginInfo = {
        url: 'https://physiotherapie-train-zbls.bolt.host/',
        email: loginEmail,
        password: 'Physiotherapie',
        name: patient.full_name
      };

      const qrData = `URL: ${loginInfo.url}\nEmail: ${loginInfo.email}\nPasswort: ${loginInfo.password}\nPatient: ${loginInfo.name}`;

      setPatientLoginLink(qrData);
      setShowQRCode(true);
    } catch (error) {
      console.error('Error generating login link:', error);
      alert('Fehler beim Generieren des QR-Codes');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-teal-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Patient nicht gefunden</p>
        <button onClick={onBack} className="mt-4 text-teal-600 hover:text-teal-700">
          Zurück zur Übersicht
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors text-sm sm:text-base"
      >
        <ArrowLeft size={18} />
        <span className="hidden sm:inline">Zurück zur Patientenübersicht</span>
        <span className="sm:hidden">Zurück</span>
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-teal-100 rounded-full flex items-center justify-center flex-shrink-0">
              <User size={24} className="text-teal-600 sm:w-8 sm:h-8" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">{patient.full_name}</h1>
              <p className="text-sm sm:text-base text-gray-600 truncate">{patient.email}</p>
              {patient.phone && <p className="text-sm sm:text-base text-gray-600">Tel: {patient.phone}</p>}
              {patient.date_of_birth && (
                <p className="text-sm sm:text-base text-gray-600">
                  Geburtsdatum: {new Date(patient.date_of_birth).toLocaleDateString('de-DE')}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={generatePatientLoginLink}
            className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg font-medium transition-colors w-full sm:w-auto flex-shrink-0"
          >
            <QrCode size={18} />
            <span className="text-sm sm:text-base">QR-Code generieren</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200 overflow-x-auto">
          <nav className="flex min-w-max sm:min-w-0">
            <button
              onClick={() => setActiveTab('records')}
              className={`flex-1 px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium transition-colors ${
                activeTab === 'records'
                  ? 'text-teal-600 border-b-2 border-teal-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center justify-center gap-1 sm:gap-2">
                <FileText size={16} className="sm:w-[18px] sm:h-[18px]" />
                <span className="whitespace-nowrap">Befunde</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('exercises')}
              className={`flex-1 px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium transition-colors ${
                activeTab === 'exercises'
                  ? 'text-teal-600 border-b-2 border-teal-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center justify-center gap-1 sm:gap-2">
                <Video size={16} className="sm:w-[18px] sm:h-[18px]" />
                <span className="whitespace-nowrap">Übungen</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('appointments')}
              className={`flex-1 px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium transition-colors ${
                activeTab === 'appointments'
                  ? 'text-teal-600 border-b-2 border-teal-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center justify-center gap-1 sm:gap-2">
                <Calendar size={16} className="sm:w-[18px] sm:h-[18px]" />
                <span className="whitespace-nowrap">Termine</span>
              </div>
            </button>
          </nav>
        </div>

        <div className="p-4 sm:p-6">
          {activeTab === 'records' && (
            <RecordsTab
              records={records}
              onAddRecord={() => setShowRecordForm(true)}
              onRecordAdded={loadPatientData}
            />
          )}
          {activeTab === 'exercises' && (
            <ExercisesTab
              exercises={exercises}
              records={records}
              onExerciseAdded={loadPatientData}
            />
          )}
          {activeTab === 'appointments' && (
            <AppointmentsTab
              appointments={appointments}
              onAddAppointment={() => setShowScheduler(true)}
            />
          )}
        </div>
      </div>

      {showRecordForm && (
        <RecordForm
          patientId={patientId}
          onClose={() => setShowRecordForm(false)}
          onSuccess={() => {
            setShowRecordForm(false);
            loadPatientData();
          }}
        />
      )}

      {showScheduler && patient && (
        <AppointmentScheduler
          patientId={patientId}
          patientName={patient.full_name}
          onClose={() => setShowScheduler(false)}
          onSuccess={() => {
            setShowScheduler(false);
            loadPatientData();
          }}
        />
      )}

      {showQRCode && patientLoginLink && (
        <QRCodeModal
          patientName={patient?.full_name || ''}
          loginLink={patientLoginLink}
          onClose={() => setShowQRCode(false)}
        />
      )}
    </div>
  );
}

function ExercisesTab({ exercises, records, onExerciseAdded }: { exercises: Exercise[]; records: PatientRecord[]; onExerciseAdded: () => void }) {
  const [showAddForm, setShowAddForm] = useState(false);

  if (records.length === 0) {
    return (
      <div className="text-center py-8 sm:py-12">
        <Video size={40} className="mx-auto text-gray-400 mb-4 sm:w-12 sm:h-12" />
        <p className="text-sm sm:text-base text-gray-500 mb-4 px-4">Legen Sie zuerst einen Befund an, bevor Sie Übungen hinzufügen können.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h3 className="text-base sm:text-lg font-semibold text-gray-900">Übungsvideos</h3>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg font-medium transition-colors w-full sm:w-auto"
        >
          <Plus size={16} />
          <span className="text-sm sm:text-base">Video hochladen</span>
        </button>
      </div>

      {exercises.length === 0 ? (
        <div className="text-center py-8 sm:py-12 text-sm sm:text-base text-gray-500">
          Noch keine Übungen vorhanden
        </div>
      ) : (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {exercises.map((exercise) => (
            <ExerciseCard key={exercise.id} exercise={exercise} onDelete={onExerciseAdded} />
          ))}
        </div>
      )}

      {showAddForm && (
        <AddExerciseForm
          records={records}
          onClose={() => setShowAddForm(false)}
          onSuccess={() => {
            setShowAddForm(false);
            onExerciseAdded();
          }}
        />
      )}
    </div>
  );
}

function ExerciseCard({ exercise, onDelete }: { exercise: Exercise; onDelete: () => void }) {
  const [showPreview, setShowPreview] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!confirm('Möchten Sie diese Übung wirklich löschen?')) return;

    setDeleting(true);

    const { error: deleteError } = await supabase
      .from('exercises')
      .delete()
      .eq('id', exercise.id);

    if (!deleteError) {
      const fileName = exercise.video_url.split('/').pop();
      if (fileName) {
        await supabase.storage
          .from('exercise-videos')
          .remove([fileName]);
      }
      onDelete();
    }

    setDeleting(false);
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden hover:border-teal-500 transition-all">
      <div className="aspect-video bg-gray-100 flex items-center justify-center relative group">
        <Video className="text-gray-400" size={40} />
        <button
          onClick={() => setShowPreview(true)}
          className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center"
        >
          <Play size={40} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>
      </div>
      <div className="p-3 sm:p-4">
        <h4 className="text-sm sm:text-base font-semibold text-gray-900 mb-2">{exercise.title}</h4>
        <p className="text-xs sm:text-sm text-gray-600 mb-3 line-clamp-2">{exercise.description}</p>
        {(exercise.sets || exercise.repetitions) && (
          <p className="text-xs text-gray-500 mb-2">
            {exercise.sets && `${exercise.sets} Sätze`}
            {exercise.sets && exercise.repetitions && ' × '}
            {exercise.repetitions && `${exercise.repetitions} Wdh.`}
          </p>
        )}
        {exercise.notes && (
          <p className="text-xs text-gray-500 mb-3 italic line-clamp-2">{exercise.notes}</p>
        )}
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="w-full flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs sm:text-sm font-medium transition-colors disabled:opacity-50"
        >
          <Trash2 size={14} />
          {deleting ? 'Wird gelöscht...' : 'Löschen'}
        </button>
      </div>

      {showPreview && (
        <VideoPreviewModal
          exercise={exercise}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}

function VideoPreviewModal({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900">{exercise.title}</h3>
            <p className="text-gray-600 mt-1">{exercise.description}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XCircle size={24} />
          </button>
        </div>

        <video
          src={exercise.video_url}
          controls
          className="w-full rounded-lg bg-black"
          autoPlay
        />

        {(exercise.sets || exercise.repetitions || exercise.notes) && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            {(exercise.sets || exercise.repetitions) && (
              <p className="text-sm text-gray-700 mb-2">
                <strong>Empfohlene Ausführung:</strong>{' '}
                {exercise.sets && `${exercise.sets} Sätze`}
                {exercise.sets && exercise.repetitions && ' × '}
                {exercise.repetitions && `${exercise.repetitions} Wiederholungen`}
              </p>
            )}
            {exercise.notes && (
              <p className="text-sm text-gray-700">
                <strong>Hinweise:</strong> {exercise.notes}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AddExerciseForm({ records, onClose, onSuccess }: { records: PatientRecord[]; onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    patient_record_id: records[0]?.id || '',
    title: '',
    description: '',
    sets: '',
    repetitions: '',
    notes: '',
  });
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!videoFile) {
      setError('Bitte wählen Sie eine Video-Datei aus');
      return;
    }

    if (!formData.patient_record_id) {
      setError('Bitte wählen Sie einen Befund aus');
      return;
    }

    setError('');
    setUploading(true);
    setUploadProgress(0);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('Nicht angemeldet');
      setUploading(false);
      return;
    }

    const fileExt = videoFile.name.split('.').pop();
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const filePath = fileName;

    const { error: uploadError } = await supabase.storage
      .from('exercise-videos')
      .upload(filePath, videoFile, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      setError(`Upload fehlgeschlagen: ${uploadError.message}`);
      setUploading(false);
      return;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('exercise-videos')
      .getPublicUrl(filePath);

    const { error: insertError } = await supabase.from('exercises').insert({
      patient_record_id: formData.patient_record_id,
      title: formData.title,
      description: formData.description,
      video_url: publicUrl,
      sets: formData.sets ? parseInt(formData.sets) : null,
      repetitions: formData.repetitions ? parseInt(formData.repetitions) : null,
      notes: formData.notes || null,
      created_by: user.id,
    });

    if (insertError) {
      setError(insertError.message);
      await supabase.storage.from('exercise-videos').remove([filePath]);
      setUploading(false);
      return;
    }

    onSuccess();
  }

  const maxSize = 50 * 1024 * 1024;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 pt-6 pb-4 border-b border-gray-200">
          <h3 className="text-xl font-bold text-gray-900">Übungsvideo hochladen</h3>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Befund auswählen *</label>
            <select
              value={formData.patient_record_id}
              onChange={(e) => setFormData({ ...formData, patient_record_id: e.target.value })}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              {records.map((record) => (
                <option key={record.id} value={record.id}>
                  {record.diagnosis} - {new Date(record.created_at).toLocaleDateString('de-DE')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Übungstitel *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              placeholder="z.B. Rückenstreckung im Stehen"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Beschreibung *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              rows={3}
              placeholder="Kurze Beschreibung der Übung"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sätze</label>
              <input
                type="number"
                value={formData.sets}
                onChange={(e) => setFormData({ ...formData, sets: e.target.value })}
                min="1"
                placeholder="z.B. 3"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Wiederholungen</label>
              <input
                type="number"
                value={formData.repetitions}
                onChange={(e) => setFormData({ ...formData, repetitions: e.target.value })}
                min="1"
                placeholder="z.B. 10"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hinweise</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
              placeholder="Spezielle Anweisungen für den Patienten"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Video-Datei * (max. 50 MB)
            </label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-teal-500 transition-colors">
              <div className="space-y-1 text-center">
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600">
                  <label className="relative cursor-pointer bg-white rounded-md font-medium text-teal-600 hover:text-teal-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-teal-500">
                    <span>Datei auswählen</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.size > maxSize) {
                            setError('Die Datei ist zu groß. Maximum: 50 MB');
                            return;
                          }
                          setVideoFile(file);
                          setError('');
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                  <p className="pl-1">oder per Drag & Drop</p>
                </div>
                <p className="text-xs text-gray-500">MP4, MOV, AVI bis zu 50 MB</p>
                {videoFile && (
                  <p className="text-sm text-teal-600 font-medium mt-2">
                    Ausgewählt: {videoFile.name}
                  </p>
                )}
              </div>
            </div>
          </div>

          {uploading && (
            <div className="bg-teal-50 border border-teal-200 rounded-lg p-4">
              <p className="text-sm text-teal-700 mb-2">Video wird hochgeladen...</p>
              <div className="w-full bg-teal-200 rounded-full h-2">
                <div
                  className="bg-teal-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium disabled:opacity-50"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="flex-1 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {uploading ? 'Wird hochgeladen...' : 'Video hochladen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RecordsTab({
  records,
  onAddRecord,
}: {
  records: PatientRecord[];
  onAddRecord: () => void;
  onRecordAdded: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h3 className="text-base sm:text-lg font-semibold text-gray-900">Befunde & Behandlungspläne</h3>
        <button
          onClick={onAddRecord}
          className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg font-medium transition-colors w-full sm:w-auto"
        >
          <Plus size={16} />
          <span className="text-sm sm:text-base">Neuer Befund</span>
        </button>
      </div>

      {records.length === 0 ? (
        <div className="text-center py-8 sm:py-12 text-sm sm:text-base text-gray-500">
          Noch keine Befunde vorhanden
        </div>
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {records.map((record) => (
            <RecordCard key={record.id} record={record} />
          ))}
        </div>
      )}
    </div>
  );
}

function RecordCard({ record }: { record: PatientRecord }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:border-teal-500 transition-all">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 mb-2 flex-wrap">
            <h4 className="text-base sm:text-lg font-semibold text-gray-900">{record.diagnosis}</h4>
            <span
              className={`px-2 py-1 text-xs font-medium rounded-full flex-shrink-0 ${
                record.status === 'active'
                  ? 'bg-green-100 text-green-700'
                  : record.status === 'completed'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-gray-100 text-gray-700'
              }`}
            >
              {record.status === 'active' ? 'Aktiv' : record.status === 'completed' ? 'Abgeschlossen' : 'Pausiert'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mb-3">
            Erstellt am {new Date(record.created_at).toLocaleDateString('de-DE')}
          </p>

          {expanded && (
            <div className="space-y-3 mt-4">
              {record.symptoms.length > 0 && (
                <div>
                  <h5 className="font-medium text-gray-900 mb-1">Symptome:</h5>
                  <ul className="list-disc list-inside space-y-1">
                    {record.symptoms.map((symptom, idx) => (
                      <li key={idx} className="text-gray-700">{symptom}</li>
                    ))}
                  </ul>
                </div>
              )}

              {record.treatment_goals.length > 0 && (
                <div>
                  <h5 className="font-medium text-gray-900 mb-1">Behandlungsziele:</h5>
                  <ul className="list-disc list-inside space-y-1">
                    {record.treatment_goals.map((goal, idx) => (
                      <li key={idx} className="text-gray-700">{goal}</li>
                    ))}
                  </ul>
                </div>
              )}

              {record.medical_history && (
                <div>
                  <h5 className="font-medium text-gray-900 mb-1">Krankengeschichte:</h5>
                  <p className="text-gray-700">{record.medical_history}</p>
                </div>
              )}

              {record.current_medication && (
                <div>
                  <h5 className="font-medium text-gray-900 mb-1">Aktuelle Medikation:</h5>
                  <p className="text-gray-700">{record.current_medication}</p>
                </div>
              )}

              {record.notes && (
                <div>
                  <h5 className="font-medium text-gray-900 mb-1">Notizen:</h5>
                  <p className="text-gray-700">{record.notes}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <button
        onClick={() => setExpanded(!expanded)}
        className="mt-3 text-xs sm:text-sm text-teal-600 hover:text-teal-700 font-medium"
      >
        {expanded ? 'Weniger anzeigen' : 'Mehr anzeigen'}
      </button>
    </div>
  );
}

function AppointmentsTab({ appointments, onAddAppointment }: { appointments: Appointment[]; onAddAppointment: () => void }) {
  const upcomingAppointments = appointments.filter(
    (apt) => new Date(apt.appointment_date) >= new Date() && apt.status === 'scheduled'
  );
  const pastAppointments = appointments.filter(
    (apt) => new Date(apt.appointment_date) < new Date() || apt.status !== 'scheduled'
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4">
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Clock size={18} className="text-teal-600" />
          Kommende Termine
        </h3>
        <button
          onClick={onAddAppointment}
          className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 flex items-center justify-center gap-2 transition-colors w-full sm:w-auto"
        >
          <Plus size={16} />
          <span className="text-sm sm:text-base">Terminplan öffnen</span>
        </button>
      </div>
      <div>
        {upcomingAppointments.length === 0 ? (
          <p className="text-sm sm:text-base text-gray-500 text-center py-6 sm:py-8">Keine kommenden Termine</p>
        ) : (
          <div className="space-y-2 sm:space-y-3">
            {upcomingAppointments.map((apt) => (
              <AppointmentCard key={apt.id} appointment={apt} />
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2">
          <Activity size={18} className="text-gray-600" />
          Vergangene Termine
        </h3>
        {pastAppointments.length === 0 ? (
          <p className="text-sm sm:text-base text-gray-500 text-center py-6 sm:py-8">Keine vergangenen Termine</p>
        ) : (
          <div className="space-y-2 sm:space-y-3">
            {pastAppointments.map((apt) => (
              <AppointmentCard key={apt.id} appointment={apt} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const appointmentDate = new Date(appointment.appointment_date);
  const isPast = appointmentDate < new Date();

  return (
    <div className={`border rounded-lg p-3 sm:p-4 ${isPast ? 'border-gray-200 bg-gray-50' : 'border-teal-200 bg-teal-50'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Calendar size={14} className="text-teal-600 flex-shrink-0" />
            <span className="text-sm sm:text-base font-semibold text-gray-900">
              {appointmentDate.toLocaleDateString('de-DE', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </span>
          </div>
          <div className="flex items-center gap-2 text-gray-700 mb-2">
            <Clock size={14} className="flex-shrink-0" />
            <span className="text-xs sm:text-sm">
              {appointmentDate.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr
              {' '} ({appointment.duration_minutes} Min.)
            </span>
          </div>
          {appointment.service_type && (
            <p className="text-xs sm:text-sm text-gray-600 mt-2">Art: {appointment.service_type}</p>
          )}
          {appointment.notes && (
            <p className="text-xs sm:text-sm text-gray-600 mt-2 line-clamp-2">Notizen: {appointment.notes}</p>
          )}
        </div>
        <div className="flex-shrink-0">
          {appointment.status === 'completed' && (
            <CheckCircle size={20} className="text-green-600" />
          )}
          {appointment.status === 'cancelled' && (
            <XCircle size={20} className="text-red-600" />
          )}
        </div>
      </div>
    </div>
  );
}

function RecordForm({
  patientId,
  onClose,
  onSuccess
}: {
  patientId: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [formData, setFormData] = useState({
    diagnosis: '',
    symptoms: '',
    treatment_goals: '',
    medical_history: '',
    current_medication: '',
    notes: '',
    status: 'active' as 'active' | 'completed' | 'paused',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('Nicht angemeldet');
      setLoading(false);
      return;
    }

    const symptomsArray = formData.symptoms
      .split('\n')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const goalsArray = formData.treatment_goals
      .split('\n')
      .map(g => g.trim())
      .filter(g => g.length > 0);

    const { error: insertError } = await supabase.from('patient_records').insert({
      patient_id: patientId,
      therapist_id: user.id,
      diagnosis: formData.diagnosis,
      symptoms: symptomsArray,
      treatment_goals: goalsArray,
      medical_history: formData.medical_history,
      current_medication: formData.current_medication,
      notes: formData.notes,
      status: formData.status,
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    onSuccess();
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col">
        <div className="px-6 pt-6 pb-4 border-b border-gray-200">
          <h3 className="text-xl font-bold text-gray-900">Neuer Befund erstellen</h3>
        </div>

        <form id="record-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Diagnose / Befund *</label>
            <input
              type="text"
              value={formData.diagnosis}
              onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
              required
              placeholder="z.B. Lumbalgie, HWS-Syndrom"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Symptome (eine pro Zeile)
            </label>
            <textarea
              value={formData.symptoms}
              onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
              rows={3}
              placeholder="Schmerzen im unteren Rücken&#10;Bewegungseinschränkung&#10;Verspannungen"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Behandlungsziele (eine pro Zeile)
            </label>
            <textarea
              value={formData.treatment_goals}
              onChange={(e) => setFormData({ ...formData, treatment_goals: e.target.value })}
              rows={3}
              placeholder="Schmerzreduktion&#10;Verbesserung der Beweglichkeit&#10;Stärkung der Rückenmuskulatur"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Krankengeschichte</label>
            <textarea
              value={formData.medical_history}
              onChange={(e) => setFormData({ ...formData, medical_history: e.target.value })}
              rows={2}
              placeholder="Relevante Vorerkrankungen, Operationen, etc."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Aktuelle Medikation</label>
            <textarea
              value={formData.current_medication}
              onChange={(e) => setFormData({ ...formData, current_medication: e.target.value })}
              rows={2}
              placeholder="Medikamente, die der Patient aktuell einnimmt"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notizen</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
              placeholder="Zusätzliche Anmerkungen"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'completed' | 'paused' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              <option value="active">Aktiv</option>
              <option value="paused">Pausiert</option>
              <option value="completed">Abgeschlossen</option>
            </select>
          </div>
        </form>

        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium bg-white"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              form="record-form"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {loading ? 'Wird erstellt...' : 'Befund erstellen'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function QRCodeModal({ patientName, loginLink, onClose }: { patientName: string; loginLink: string; onClose: () => void }) {
  const lines = loginLink.split('\n');
  const url = lines.find(l => l.startsWith('URL:'))?.replace('URL: ', '') || '';
  const email = lines.find(l => l.startsWith('Email:'))?.replace('Email: ', '') || '';
  const password = lines.find(l => l.startsWith('Passwort:'))?.replace('Passwort: ', '') || '';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-4 sm:p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-4 gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg sm:text-xl font-bold text-gray-900">QR-Code für Patienten-Login</h3>
            <p className="text-sm sm:text-base text-gray-600 mt-1 truncate">{patientName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 flex-shrink-0"
          >
            <XCircle size={20} className="sm:w-6 sm:h-6" />
          </button>
        </div>

        <div className="flex flex-col items-center space-y-3 sm:space-y-4">
          <div className="bg-white p-4 sm:p-6 rounded-lg border-2 sm:border-4 border-teal-600">
            <QRCodeSVG
              value={loginLink}
              size={200}
              level="H"
              includeMargin={true}
              className="w-full h-auto max-w-[256px]"
            />
          </div>

          <div className="w-full bg-gray-50 rounded-lg p-3 sm:p-4">
            <p className="text-xs sm:text-sm font-medium text-gray-900 mb-3">Login-Daten für den Patienten:</p>
            <div className="space-y-2 text-xs sm:text-sm">
              <div>
                <span className="text-gray-600">Webseite:</span>
                <div className="font-mono text-xs bg-white px-2 py-1 rounded mt-1 break-all">{url}</div>
              </div>
              <div>
                <span className="text-gray-600">Email:</span>
                <div className="font-mono text-xs bg-white px-2 py-1 rounded mt-1 truncate">{email}</div>
              </div>
              <div>
                <span className="text-gray-600">Passwort:</span>
                <div className="font-mono text-xs bg-white px-2 py-1 rounded mt-1">{password}</div>
              </div>
            </div>
          </div>

          <div className="w-full bg-gray-50 rounded-lg p-3 sm:p-4">
            <p className="text-xs sm:text-sm font-medium text-gray-900 mb-2">Anleitung für den Patienten:</p>
            <ol className="text-xs sm:text-sm text-gray-700 space-y-1 list-decimal list-inside">
              <li>QR-Code mit Smartphone scannen</li>
              <li>Login-Daten aus QR-Code ablesen</li>
              <li>Auf Webseite anmelden</li>
              <li>Termine und Übungen einsehen</li>
            </ol>
          </div>

          <div className="w-full space-y-2">
            <p className="text-xs text-gray-600 mb-1">QR-Code Daten (zum Kopieren):</p>
            <div className="flex gap-2">
              <textarea
                value={loginLink}
                readOnly
                rows={4}
                className="flex-1 px-2 sm:px-3 py-2 bg-white border border-gray-300 rounded text-xs font-mono resize-none"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(loginLink);
                  alert('Daten kopiert!');
                }}
                className="px-3 sm:px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs sm:text-sm font-medium whitespace-nowrap self-start flex-shrink-0"
              >
                Kopieren
              </button>
            </div>
          </div>

          <div className="w-full bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-xs text-blue-800">
              <strong>Hinweis:</strong> Der QR-Code enthält alle Login-Informationen.
              Die Zugangsdaten gelten dauerhaft.
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-4 sm:mt-6 px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-lg font-medium text-sm sm:text-base"
        >
          Schließen
        </button>
      </div>
    </div>
  );
}
