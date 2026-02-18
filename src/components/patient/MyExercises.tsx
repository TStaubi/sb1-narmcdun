import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Video, Info, Play, XCircle } from 'lucide-react';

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

interface MyExercisesProps {
  compact?: boolean;
}

export function MyExercises({ compact = false }: MyExercisesProps) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

  useEffect(() => {
    loadExercises();
  }, []);

  async function loadExercises() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: records } = await supabase
      .from('patient_records')
      .select('id')
      .eq('patient_id', user.id);

    if (!records || records.length === 0) {
      setLoading(false);
      return;
    }

    const recordIds = records.map(r => r.id);
    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .in('patient_record_id', recordIds)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setExercises(data);
    }
    setLoading(false);
  }

  if (compact) {
    const recentExercises = exercises.slice(0, 3);

    return (
      <>
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-teal-600 border-t-transparent"></div>
            </div>
          ) : recentExercises.length === 0 ? (
            <div className="text-center py-8">
              <Video className="mx-auto text-gray-300 mb-2" size={48} />
              <p className="text-gray-500">Noch keine Übungen zugewiesen</p>
            </div>
          ) : (
            <>
              {recentExercises.map((exercise) => (
                <CompactExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  onClick={() => setSelectedExercise(exercise)}
                />
              ))}
            </>
          )}
        </div>
        {selectedExercise && (
          <ExerciseDetailModal
            exercise={selectedExercise}
            onClose={() => setSelectedExercise(null)}
          />
        )}
      </>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Video className="text-teal-600" size={28} />
          Meine Übungen
        </h2>
        <p className="text-gray-600 mt-1">Von Ihrem Therapeuten zugewiesene Übungsvideos</p>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-teal-600 border-t-transparent"></div>
        </div>
      ) : exercises.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Video className="mx-auto text-gray-400 mb-4" size={64} />
          <p className="text-gray-500 text-lg">Noch keine Übungen zugewiesen</p>
          <p className="text-gray-400 text-sm mt-2">
            Ihr Therapeut wird Ihnen passende Übungsvideos in Ihrer Patientenakte hinterlegen
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {exercises.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              onClick={() => setSelectedExercise(exercise)}
            />
          ))}
        </div>
      )}

      {selectedExercise && (
        <ExerciseDetailModal
          exercise={selectedExercise}
          onClose={() => setSelectedExercise(null)}
        />
      )}
    </div>
  );
}

function CompactExerciseCard({
  exercise,
  onClick,
}: {
  exercise: Exercise;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-blue-300 transition-all cursor-pointer group"
    >
      <div className="flex items-center gap-3">
        <div className="bg-blue-100 rounded-lg p-2 group-hover:bg-blue-200 transition-colors">
          <Video className="text-blue-600" size={20} />
        </div>
        <div className="flex-1">
          <div className="font-semibold text-gray-900">{exercise.title}</div>
          <div className="text-sm text-gray-600 line-clamp-1">{exercise.description}</div>
        </div>
        <div className="bg-blue-600 rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Play size={16} className="text-white" />
        </div>
      </div>
    </div>
  );
}

function ExerciseCard({
  exercise,
  onClick,
}: {
  exercise: Exercise;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="bg-white border-2 border-gray-200 rounded-xl overflow-hidden hover:border-teal-500 hover:shadow-lg transition-all cursor-pointer"
    >
      <div className="aspect-video bg-gray-100 flex items-center justify-center relative group">
        <Video className="text-gray-400" size={64} />
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center">
          <Play size={64} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-bold text-gray-900 text-lg mb-2">{exercise.title}</h3>
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">{exercise.description}</p>

        {(exercise.sets || exercise.repetitions) && (
          <div className="flex gap-4 text-sm mb-3">
            {exercise.sets && (
              <span className="text-gray-700">
                <strong>Sätze:</strong> {exercise.sets}
              </span>
            )}
            {exercise.repetitions && (
              <span className="text-gray-700">
                <strong>Wdh:</strong> {exercise.repetitions}
              </span>
            )}
          </div>
        )}

        {exercise.notes && (
          <div className="bg-teal-50 border border-teal-200 rounded-lg p-3 mb-3">
            <p className="text-sm text-teal-900">
              <strong>Hinweise:</strong> {exercise.notes}
            </p>
          </div>
        )}

        <button className="w-full px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2">
          <Play size={18} />
          Video abspielen
        </button>
      </div>
    </div>
  );
}

function ExerciseDetailModal({
  exercise,
  onClose,
}: {
  exercise: Exercise;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white rounded-t-xl p-6 border-b border-gray-200">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{exercise.title}</h2>
              <p className="text-gray-600 mt-1">{exercise.description}</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <XCircle size={28} />
            </button>
          </div>
        </div>

        <div className="bg-black">
          <video
            controls
            className="w-full"
            src={exercise.video_url}
            autoPlay
          >
            Ihr Browser unterstützt keine Videos.
          </video>
        </div>

        <div className="p-6">
          {(exercise.sets || exercise.repetitions) && (
            <div className="bg-gray-50 rounded-lg p-6 mb-6">
              <h3 className="font-semibold text-gray-900 mb-4 text-lg">Trainingsplan</h3>
              <div className="grid grid-cols-2 gap-6">
                {exercise.sets && (
                  <div className="text-center">
                    <div className="text-4xl font-bold text-teal-600 mb-1">
                      {exercise.sets}
                    </div>
                    <div className="text-sm text-gray-600 uppercase tracking-wide">Sätze</div>
                  </div>
                )}
                {exercise.repetitions && (
                  <div className="text-center">
                    <div className="text-4xl font-bold text-teal-600 mb-1">
                      {exercise.repetitions}
                    </div>
                    <div className="text-sm text-gray-600 uppercase tracking-wide">Wiederholungen</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {exercise.notes && (
            <div className="bg-teal-50 border-2 border-teal-200 rounded-lg p-5 mb-6">
              <h3 className="font-semibold text-teal-900 mb-2 text-lg flex items-center gap-2">
                <Info size={20} />
                Besondere Hinweise
              </h3>
              <p className="text-teal-800 leading-relaxed">{exercise.notes}</p>
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-semibold transition-colors"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}
