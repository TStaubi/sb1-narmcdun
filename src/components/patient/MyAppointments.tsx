import { useEffect, useState } from 'react';
import { supabase, Appointment } from '../../lib/supabase';
import { Calendar, Clock, User, MapPin } from 'lucide-react';

interface MyAppointmentsProps {
  compact?: boolean;
}

export function MyAppointments({ compact = false }: MyAppointmentsProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    loadAppointments();
  }, [filter]);

  async function loadAppointments() {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      console.error('No user found');
      setLoading(false);
      return;
    }

    const now = new Date().toISOString();

    let query = supabase
      .from('appointments')
      .select(`
        *,
        therapist:profiles!appointments_therapist_id_fkey(full_name)
      `)
      .eq('patient_id', user.id);

    if (filter === 'upcoming') {
      query = query.gte('appointment_date', now).eq('status', 'scheduled');
    } else {
      query = query.or(`appointment_date.lt.${now},status.neq.scheduled`);
    }

    const { data, error } = await query.order('appointment_date', {
      ascending: filter === 'upcoming',
    });

    console.log('Appointments query result:', { data, error, userId: user.id, filter });

    if (error) {
      console.error('Error loading appointments:', error);
    }

    if (!error && data) {
      setAppointments(data as any);
    }
    setLoading(false);
  }

  if (compact) {
    const upcomingAppointments = appointments.slice(0, 3);

    return (
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-teal-600 border-t-transparent"></div>
          </div>
        ) : upcomingAppointments.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="mx-auto text-gray-300 mb-2" size={48} />
            <p className="text-gray-500">Keine kommenden Termine</p>
          </div>
        ) : (
          <>
            {upcomingAppointments.map((appointment) => (
              <CompactAppointmentCard key={appointment.id} appointment={appointment} />
            ))}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Calendar className="text-teal-600" size={28} />
          Meine Termine
        </h2>
        <p className="text-gray-600 mt-1">Übersicht über Ihre Termine</p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => setFilter('upcoming')}
          className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all ${
            filter === 'upcoming'
              ? 'bg-teal-600 text-white shadow-lg'
              : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
          }`}
        >
          Kommende Termine
        </button>
        <button
          onClick={() => setFilter('past')}
          className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all ${
            filter === 'past'
              ? 'bg-teal-600 text-white shadow-lg'
              : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
          }`}
        >
          Vergangene Termine
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-teal-600 border-t-transparent"></div>
        </div>
      ) : appointments.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Calendar className="mx-auto text-gray-400 mb-4" size={64} />
          <p className="text-gray-500 text-lg">
            {filter === 'upcoming' ? 'Keine kommenden Termine' : 'Keine vergangenen Termine'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appointment) => (
            <AppointmentCard key={appointment.id} appointment={appointment} />
          ))}
        </div>
      )}
    </div>
  );
}

function CompactAppointmentCard({ appointment }: { appointment: Appointment }) {
  const date = new Date(appointment.appointment_date);
  const dateString = date.toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'short',
  });
  const timeString = date.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-teal-300 transition-all">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-teal-100 rounded-lg p-2">
            <Calendar className="text-teal-600" size={20} />
          </div>
          <div>
            <div className="font-semibold text-gray-900">{dateString}</div>
            <div className="text-sm text-gray-600 flex items-center gap-1">
              <Clock size={14} />
              {timeString}
            </div>
          </div>
        </div>
        {appointment.therapist && (
          <div className="text-sm text-gray-600">{appointment.therapist.full_name}</div>
        )}
      </div>
    </div>
  );
}

function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const date = new Date(appointment.appointment_date);
  const dateString = date.toLocaleDateString('de-DE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeString = date.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const statusColors = {
    scheduled: 'border-blue-300 bg-blue-50',
    completed: 'border-green-300 bg-green-50',
    cancelled: 'border-gray-300 bg-gray-50',
  };

  const statusLabels = {
    scheduled: 'Geplant',
    completed: 'Abgeschlossen',
    cancelled: 'Abgesagt',
  };

  const statusBadgeColors = {
    scheduled: 'bg-blue-600 text-white',
    completed: 'bg-green-600 text-white',
    cancelled: 'bg-gray-600 text-white',
  };

  return (
    <div className={`bg-white border-2 rounded-xl p-6 ${statusColors[appointment.status]}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <Calendar className="text-teal-600" size={24} />
            <h3 className="text-xl font-bold text-gray-900">{dateString}</h3>
          </div>
          <div className="flex items-center gap-2 text-gray-700">
            <Clock size={18} />
            <span className="font-medium">
              {timeString} (20 Minuten)
            </span>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusBadgeColors[appointment.status]}`}>
          {statusLabels[appointment.status]}
        </span>
      </div>

      <div className="space-y-3">
        {appointment.therapist && (
          <div className="flex items-center gap-2 text-gray-700">
            <User size={18} />
            <span>
              <strong>Therapeut:</strong> {appointment.therapist.full_name}
            </span>
          </div>
        )}

        {appointment.service_type && (
          <div className="flex items-center gap-2 text-gray-700">
            <MapPin size={18} />
            <span>
              <strong>Behandlung:</strong> {appointment.service_type}
            </span>
          </div>
        )}

        {appointment.notes && (
          <div className="mt-4 bg-white bg-opacity-50 rounded-lg p-3 border border-gray-200">
            <p className="text-sm text-gray-700">
              <strong>Notizen:</strong> {appointment.notes}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
