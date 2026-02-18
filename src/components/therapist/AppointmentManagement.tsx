import { useEffect, useState } from 'react';
import { supabase, Appointment, Profile } from '../../lib/supabase';
import { Calendar, Plus, Clock, User } from 'lucide-react';

interface Service {
  id: string;
  title: string;
  category: string;
}

export function AppointmentManagement() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadAppointments();
  }, [selectedDate]);

  async function loadAppointments() {
    const startDate = new Date(selectedDate);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(selectedDate);
    endDate.setHours(23, 59, 59, 999);

    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        patient:profiles!appointments_patient_id_fkey(id, full_name, email),
        therapist:profiles!appointments_therapist_id_fkey(id, full_name)
      `)
      .gte('appointment_date', startDate.toISOString())
      .lte('appointment_date', endDate.toISOString())
      .order('appointment_date');

    if (!error && data) {
      setAppointments(data as any);
    }
    setLoading(false);
  }

  const groupedAppointments = appointments.reduce((acc, apt) => {
    const hour = new Date(apt.appointment_date).getHours();
    if (!acc[hour]) acc[hour] = [];
    acc[hour].push(apt);
    return acc;
  }, {} as Record<number, Appointment[]>);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Calendar className="text-teal-600" size={28} />
            Terminplanung
          </h2>
          <p className="text-gray-600 mt-1">Verwalten Sie Termine für Ihre Patienten</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors shadow-md"
        >
          <Plus size={20} />
          Neuer Termin
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Datum auswählen</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-teal-600 border-t-transparent"></div>
          </div>
        ) : appointments.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Keine Termine für diesen Tag
          </div>
        ) : (
          <div className="space-y-2">
            {Array.from({ length: 15 }, (_, i) => i + 7).map((hour) => (
              <TimeSlot
                key={hour}
                hour={hour}
                appointments={groupedAppointments[hour] || []}
                onUpdate={loadAppointments}
              />
            ))}
          </div>
        )}
      </div>

      {showAddForm && (
        <AddAppointmentModal
          onClose={() => setShowAddForm(false)}
          onSuccess={loadAppointments}
          defaultDate={selectedDate}
        />
      )}
    </div>
  );
}

function TimeSlot({
  hour,
  appointments,
  onUpdate,
}: {
  hour: number;
  appointments: Appointment[];
  onUpdate: () => void;
}) {
  const timeString = `${hour.toString().padStart(2, '0')}:00`;

  return (
    <div className="flex gap-4 items-start py-3 border-b border-gray-100">
      <div className="w-20 flex-shrink-0 font-medium text-gray-700">{timeString}</div>
      <div className="flex-1 space-y-2">
        {appointments.length === 0 ? (
          <div className="text-sm text-gray-400 italic">Frei</div>
        ) : (
          appointments.map((apt) => (
            <AppointmentCard key={apt.id} appointment={apt} onUpdate={onUpdate} />
          ))
        )}
      </div>
    </div>
  );
}

function AppointmentCard({
  appointment,
  onUpdate,
}: {
  appointment: Appointment;
  onUpdate: () => void;
}) {
  const statusColors = {
    scheduled: 'bg-blue-100 text-blue-700 border-blue-200',
    completed: 'bg-green-100 text-green-700 border-green-200',
    cancelled: 'bg-gray-100 text-gray-700 border-gray-200',
  };

  const statusLabels = {
    scheduled: 'Geplant',
    completed: 'Abgeschlossen',
    cancelled: 'Abgesagt',
  };

  const time = new Date(appointment.appointment_date).toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  });

  async function updateStatus(status: 'completed' | 'cancelled') {
    await supabase
      .from('appointments')
      .update({ status })
      .eq('id', appointment.id);
    onUpdate();
  }

  return (
    <div className={`border-2 rounded-lg p-3 ${statusColors[appointment.status]}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <User size={16} />
            <span className="font-semibold">{appointment.patient?.full_name}</span>
          </div>
          <div className="flex items-center gap-2 text-sm mb-1">
            <Clock size={14} />
            <span>
              {time} (20 Min.)
            </span>
          </div>
          {appointment.service_type && (
            <div className="text-sm">
              <strong>Behandlung:</strong> {appointment.service_type}
            </div>
          )}
          {appointment.notes && (
            <div className="text-sm mt-1">
              <strong>Notizen:</strong> {appointment.notes}
            </div>
          )}
        </div>
        {appointment.status === 'scheduled' && (
          <div className="flex gap-1">
            <button
              onClick={() => updateStatus('completed')}
              className="px-2 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-medium"
            >
              Erledigt
            </button>
            <button
              onClick={() => updateStatus('cancelled')}
              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-medium"
            >
              Absagen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function AddAppointmentModal({
  onClose,
  onSuccess,
  defaultDate,
}: {
  onClose: () => void;
  onSuccess: () => void;
  defaultDate: string;
}) {
  const [patients, setPatients] = useState<Profile[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [formData, setFormData] = useState({
    patient_id: '',
    date: defaultDate,
    time: '09:00',
    service_type: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadPatients();
    loadServices();
  }, []);

  async function loadPatients() {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'patient')
      .order('full_name');

    if (data) setPatients(data);
  }

  async function loadServices() {
    const { data } = await supabase
      .from('services')
      .select('id, title, category')
      .order('title');

    if (data) setServices(data);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();

    const appointmentDate = new Date(`${formData.date}T${formData.time}`);

    const [hours, minutes] = formData.time.split(':').map(Number);
    const endMinutes = minutes + 20;
    const endHours = hours + Math.floor(endMinutes / 60);
    const endTime = `${String(endHours).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`;

    const { error: insertError } = await supabase.from('appointments').insert({
      patient_id: formData.patient_id,
      therapist_id: user?.id,
      appointment_date: appointmentDate.toISOString(),
      start_time: formData.time,
      end_time: endTime,
      duration_minutes: 20,
      service_type: formData.service_type || null,
      notes: formData.notes || null,
      status: 'scheduled',
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    onSuccess();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Neuer Termin</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
            <select
              value={formData.patient_id}
              onChange={(e) => setFormData({ ...formData, patient_id: e.target.value })}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              <option value="">Patient auswählen...</option>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.full_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Datum *</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Uhrzeit *</label>
              <input
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-gray-700">
              <strong>Dauer:</strong> 20 Minuten (festgelegt)
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Behandlungsart</label>
            <select
              value={formData.service_type}
              onChange={(e) => setFormData({ ...formData, service_type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              <option value="">Bitte wählen...</option>
              <optgroup label="Physiotherapie">
                {services
                  .filter((s) => s.category === 'physiotherapy')
                  .map((service) => (
                    <option key={service.id} value={service.title}>
                      {service.title}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Personal Training">
                {services
                  .filter((s) => s.category === 'personal_training')
                  .map((service) => (
                    <option key={service.id} value={service.title}>
                      {service.title}
                    </option>
                  ))}
              </optgroup>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notizen</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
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
              {loading ? 'Wird erstellt...' : 'Termin erstellen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
