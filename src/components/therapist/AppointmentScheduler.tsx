import { useState, useEffect } from 'react';
import { Calendar, Clock, X, ChevronLeft, ChevronRight, Repeat, Lock } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AppointmentSchedulerProps {
  patientId: string;
  patientName: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface Service {
  id: string;
  title: string;
  category: string;
}

interface TimeSlot {
  time: string;
  available: boolean;
  appointmentId?: string;
  patientName?: string;
  notes?: string;
  isRecurring?: boolean;
}

interface DaySchedule {
  day: string;
  date: Date;
  slots: TimeSlot[];
}

const SCHEDULE_CONFIG = {
  1: [{ start: '12:00', end: '21:00' }],
  2: [
    { start: '07:00', end: '12:00' },
    { start: '14:00', end: '21:00' },
  ],
  4: [
    { start: '07:00', end: '12:00' },
    { start: '14:00', end: '21:00' },
  ],
};

const SLOT_DURATION = 20;

export function AppointmentScheduler({ patientId, patientName, onClose, onSuccess }: AppointmentSchedulerProps) {
  const [weekStart, setWeekStart] = useState<Date>(getMonday(new Date()));
  const [schedule, setSchedule] = useState<DaySchedule[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState<{ date: Date; time: string } | null>(null);
  const [bookingNote, setBookingNote] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceEndDate, setRecurrenceEndDate] = useState('');

  useEffect(() => {
    loadSchedule();
    loadServices();
  }, [weekStart, patientId]);

  function getMonday(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  async function loadServices() {
    const { data } = await supabase
      .from('services')
      .select('id, title, category')
      .order('title');

    if (data) setServices(data);
  }

  function generateTimeSlots(startTime: string, endTime: string): string[] {
    const slots: string[] = [];
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    let currentHour = startHour;
    let currentMin = startMin;

    while (currentHour < endHour || (currentHour === endHour && currentMin < endMin)) {
      slots.push(`${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`);
      currentMin += SLOT_DURATION;
      if (currentMin >= 60) {
        currentHour += Math.floor(currentMin / 60);
        currentMin = currentMin % 60;
      }
    }

    return slots;
  }

  async function loadSchedule() {
    setLoading(true);
    const scheduleData: DaySchedule[] = [];
    const now = new Date();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const { data: existingAppointments, error } = await supabase
      .from('appointments')
      .select(`
        *,
        patient:profiles!appointments_patient_id_fkey(full_name)
      `)
      .gte('appointment_date', weekStart.toISOString().split('T')[0])
      .lt('appointment_date', weekEnd.toISOString().split('T')[0]);

    console.log('Loading appointments for week:', weekStart.toISOString(), 'to', weekEnd.toISOString());
    console.log('Existing appointments:', existingAppointments);
    console.log('Query error:', error);

    const appointmentMap = new Map<string, any>();
    existingAppointments?.forEach((apt) => {
      const date = new Date(apt.appointment_date).toISOString().split('T')[0];
      const startTime = apt.start_time.substring(0, 5);
      const key = `${date}_${startTime}`;
      console.log('Adding appointment to map:', key, apt);
      appointmentMap.set(key, apt);
    });

    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + i);
      const dayOfWeek = date.getDay();

      const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const todayOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const isPastDay = dateOnly < todayOnly;

      if (isPastDay) {
        continue;
      }

      if (SCHEDULE_CONFIG[dayOfWeek as keyof typeof SCHEDULE_CONFIG]) {
        const daySlots: TimeSlot[] = [];
        const config = SCHEDULE_CONFIG[dayOfWeek as keyof typeof SCHEDULE_CONFIG];
        const isToday = dateOnly.getTime() === todayOnly.getTime();

        config.forEach((period) => {
          const times = generateTimeSlots(period.start, period.end);
          times.forEach((time) => {
            if (isToday) {
              const [hours, minutes] = time.split(':').map(Number);
              const slotTime = new Date(now);
              slotTime.setHours(hours, minutes, 0, 0);
              if (slotTime <= now) {
                return;
              }
            }

            const dateStr = date.toISOString().split('T')[0];
            const key = `${dateStr}_${time}`;
            const existingApt = appointmentMap.get(key);
            console.log('Checking slot:', key, 'existing:', !!existingApt);

            daySlots.push({
              time,
              available: !existingApt,
              appointmentId: existingApt?.id,
              patientName: existingApt?.patient?.full_name,
              notes: existingApt?.notes,
              isRecurring: existingApt?.is_recurring || false,
            });
          });
        });

        if (daySlots.length > 0) {
          scheduleData.push({
            day: date.toLocaleDateString('de-DE', { weekday: 'short' }),
            date,
            slots: daySlots,
          });
        }
      }
    }

    setSchedule(scheduleData);
    setLoading(false);
  }

  async function handleBookSlot(daySchedule: DaySchedule, slot: TimeSlot) {
    if (!slot.available) {
      return;
    }
    setSelectedSlot({ date: daySchedule.date, time: slot.time });
  }

  async function confirmBooking() {
    if (!selectedSlot) return;

    setSubmitting(true);
    const { data: userData } = await supabase.auth.getUser();

    const [hours, minutes] = selectedSlot.time.split(':').map(Number);
    const endMinutes = minutes + SLOT_DURATION;
    const endHours = hours + Math.floor(endMinutes / 60);
    const endTime = `${String(endHours).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`;

    const appointmentDate = new Date(selectedSlot.date);
    appointmentDate.setHours(hours, minutes, 0, 0);

    if (isRecurring && recurrenceEndDate) {
      const endDate = new Date(recurrenceEndDate);
      const appointments = [];
      let currentDate = new Date(appointmentDate);

      const { data: existingAppointments } = await supabase
        .from('appointments')
        .select('appointment_date, start_time')
        .gte('appointment_date', appointmentDate.toISOString())
        .lte('appointment_date', endDate.toISOString());

      const existingSlots = new Set(
        existingAppointments?.map((apt) => {
          const date = new Date(apt.appointment_date).toISOString().split('T')[0];
          return `${date}_${apt.start_time}`;
        }) || []
      );

      const skippedDates = [];

      while (currentDate <= endDate) {
        const dateStr = new Date(currentDate).toISOString().split('T')[0];
        const key = `${dateStr}_${selectedSlot.time}`;

        if (!existingSlots.has(key)) {
          const appointment = {
            patient_id: patientId,
            therapist_id: userData.user?.id,
            appointment_date: new Date(currentDate).toISOString(),
            start_time: selectedSlot.time,
            end_time: endTime,
            duration_minutes: SLOT_DURATION,
            status: 'scheduled',
            service_type: serviceType || null,
            notes: bookingNote,
            is_recurring: true,
            recurrence_pattern: 'weekly',
            recurrence_end_date: endDate.toISOString(),
          };
          appointments.push(appointment);
        } else {
          skippedDates.push(currentDate.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }));
        }
        currentDate.setDate(currentDate.getDate() + 7);
      }

      if (appointments.length === 0) {
        alert('Alle gewählten Termine sind bereits vergeben.');
        setSubmitting(false);
        return;
      }

      const { error } = await supabase.from('appointments').insert(appointments);

      if (error) {
        alert('Fehler beim Buchen der wiederkehrenden Termine');
        setSubmitting(false);
        return;
      }

      if (skippedDates.length > 0) {
        alert(`Termine gebucht. Folgende Termine wurden übersprungen (bereits vergeben): ${skippedDates.join(', ')}`);
      }
    } else {
      const dateStr = appointmentDate.toISOString().split('T')[0];

      const { data: existingAppointment } = await supabase
        .from('appointments')
        .select('id')
        .eq('appointment_date', appointmentDate.toISOString().split('T')[0])
        .eq('start_time', selectedSlot.time)
        .maybeSingle();

      if (existingAppointment) {
        alert('Dieser Termin wurde bereits vergeben. Bitte wählen Sie einen anderen Zeitslot.');
        setSubmitting(false);
        setSelectedSlot(null);
        loadSchedule();
        return;
      }

      const { error } = await supabase.from('appointments').insert({
        patient_id: patientId,
        therapist_id: userData.user?.id,
        appointment_date: appointmentDate.toISOString(),
        start_time: selectedSlot.time,
        end_time: endTime,
        duration_minutes: SLOT_DURATION,
        status: 'scheduled',
        service_type: serviceType || null,
        notes: bookingNote,
      });

      if (error) {
        alert('Fehler beim Buchen des Termins');
        setSubmitting(false);
        return;
      }
    }

    setSubmitting(false);
    setSelectedSlot(null);
    setBookingNote('');
    setServiceType('');
    setIsRecurring(false);
    setRecurrenceEndDate('');
    loadSchedule();
    onSuccess();
  }

  function previousWeek() {
    const newDate = new Date(weekStart);
    newDate.setDate(newDate.getDate() - 7);
    const today = getMonday(new Date());
    if (newDate >= today) {
      setWeekStart(newDate);
    }
  }

  function nextWeek() {
    const newDate = new Date(weekStart);
    newDate.setDate(newDate.getDate() + 7);
    setWeekStart(newDate);
  }

  function currentWeek() {
    setWeekStart(getMonday(new Date()));
  }

  function getWeekLabel(): string {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const startDay = weekStart.getDate();
    const startMonth = weekStart.toLocaleDateString('de-DE', { month: 'short' });
    const endDay = weekEnd.getDate();
    const endMonth = weekEnd.toLocaleDateString('de-DE', { month: 'short' });

    if (startMonth === endMonth) {
      return `${startDay}. - ${endDay}. ${startMonth}`;
    }
    return `${startDay}. ${startMonth} - ${endDay}. ${endMonth}`;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-6xl max-h-[90vh] flex flex-col">
        <div className="px-6 pt-6 pb-4 border-b border-gray-200 flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-gray-900">Terminplanung</h3>
            <p className="text-sm text-gray-600 mt-1">Patient: {patientName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="mb-6 bg-gradient-to-r from-teal-50 to-blue-50 rounded-xl p-4 border border-teal-100">
            <div className="flex items-center justify-between mb-3">
              <button
                onClick={previousWeek}
                disabled={weekStart <= getMonday(new Date())}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="text-sm font-medium">Zurück</span>
              </button>

              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-teal-600" />
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">{getWeekLabel()}</div>
                  <div className="text-xs text-gray-600">{weekStart.getFullYear()}</div>
                </div>
              </div>

              <button
                onClick={nextWeek}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-all"
              >
                <span className="text-sm font-medium">Weiter</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={currentWeek}
              className="w-full px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors"
            >
              Zur aktuellen Woche
            </button>
          </div>

          <div className="mb-4 bg-gray-50 rounded-lg p-3 border border-gray-200">
            <div className="flex items-center justify-center gap-6 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-green-50 border border-green-200 rounded"></div>
                <span className="font-medium text-gray-700">Verfügbar</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-100 border-2 border-red-300 rounded"></div>
                <span className="font-medium text-gray-700">Belegt</span>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {schedule.map((daySchedule, idx) => (
                <div key={idx} className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-teal-500 to-teal-600 text-white px-4 py-3">
                    <div className="font-bold">{daySchedule.day}</div>
                    <div className="text-sm opacity-90">
                      {daySchedule.date.toLocaleDateString('de-DE', {
                        day: '2-digit',
                        month: '2-digit',
                      })}
                    </div>
                  </div>
                  <div className="p-2 max-h-96 overflow-y-auto">
                    <div className="space-y-1">
                      {daySchedule.slots.map((slot, slotIdx) => (
                        <button
                          key={slotIdx}
                          onClick={() => handleBookSlot(daySchedule, slot)}
                          disabled={!slot.available}
                          className={`w-full px-3 py-2 rounded text-sm font-medium transition-all ${
                            slot.available
                              ? 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 cursor-pointer hover:shadow-md'
                              : 'bg-red-100 text-red-800 border-2 border-red-300 cursor-not-allowed relative'
                          }`}
                        >
                          <div className="flex flex-col items-start gap-1">
                            <div className="flex items-center justify-between w-full">
                              <span className="flex items-center gap-1.5">
                                <Clock className="w-3 h-3" />
                                <span className="font-bold">{slot.time}</span>
                                {slot.isRecurring && (
                                  <Repeat className="w-3 h-3 ml-1" />
                                )}
                              </span>
                              {!slot.available && (
                                <span className="flex items-center gap-1 bg-red-200 px-2 py-0.5 rounded-full">
                                  <Lock className="w-3 h-3" />
                                  <span className="text-xs font-bold uppercase">Belegt</span>
                                </span>
                              )}
                            </div>
                            {!slot.available && slot.patientName && (
                              <div className="text-xs font-semibold truncate w-full text-left mt-1 bg-red-50 px-2 py-1 rounded border border-red-200">
                                Patient: {slot.patientName}
                              </div>
                            )}
                            {!slot.available && slot.notes && (
                              <div className="text-xs truncate w-full text-left bg-red-50 px-2 py-1 rounded border border-red-200">
                                {slot.notes}
                              </div>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedSlot && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <Calendar className="w-6 h-6 text-teal-600" />
              <div>
                <h4 className="font-bold text-gray-900">Termin bestätigen</h4>
                <p className="text-sm text-gray-600">
                  {selectedSlot.date.toLocaleDateString('de-DE', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'long',
                  })}{' '}
                  um {selectedSlot.time} Uhr
                </p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Behandlungsart
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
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

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notiz (optional)
              </label>
              <textarea
                value={bookingNote}
                onChange={(e) => setBookingNote(e.target.value)}
                rows={3}
                placeholder="Zusätzliche Informationen zum Termin..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>

            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="w-4 h-4 text-teal-600 border-gray-300 rounded focus:ring-teal-500"
                />
                <Repeat className="w-4 h-4 text-teal-600" />
                <span className="text-sm font-medium text-gray-900">
                  Wöchentlich wiederholen
                </span>
              </label>

              {isRecurring && (
                <div className="mt-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Enddatum der Wiederholung
                  </label>
                  <input
                    type="date"
                    value={recurrenceEndDate}
                    onChange={(e) => setRecurrenceEndDate(e.target.value)}
                    min={selectedSlot?.date.toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    required={isRecurring}
                  />
                  <p className="mt-1 text-xs text-gray-600">
                    Der Termin wird jeden{' '}
                    {selectedSlot?.date.toLocaleDateString('de-DE', { weekday: 'long' })} zur
                    gleichen Uhrzeit wiederholt
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setSelectedSlot(null)}
                disabled={submitting}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Abbrechen
              </button>
              <button
                onClick={confirmBooking}
                disabled={submitting || (isRecurring && !recurrenceEndDate)}
                className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
              >
                {submitting ? 'Wird gebucht...' : isRecurring ? 'Serie buchen' : 'Termin buchen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
