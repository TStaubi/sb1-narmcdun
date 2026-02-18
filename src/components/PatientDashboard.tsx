import { useState } from 'react';
import { Header } from './layout/Header';
import { ServicesOverview } from './services/ServicesOverview';
import { MyExercises } from './patient/MyExercises';
import { MyAppointments } from './patient/MyAppointments';
import { Video, Calendar, Activity, Home } from 'lucide-react';

type View = 'overview' | 'exercises' | 'appointments' | 'services';

export function PatientDashboard() {
  const [currentView, setCurrentView] = useState<View>('appointments');
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header onMenuClick={() => setShowMobileMenu(!showMobileMenu)} />

      <div className="flex">
        <aside className={`
          fixed lg:sticky top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white border-r border-gray-200 z-40
          transform transition-transform duration-200 ease-in-out
          ${showMobileMenu ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <nav className="p-4 space-y-2">
            <NavButton
              icon={<Home size={20} />}
              label="Übersicht"
              active={currentView === 'overview'}
              onClick={() => {
                setCurrentView('overview');
                setShowMobileMenu(false);
              }}
            />
            <NavButton
              icon={<Video size={20} />}
              label="Meine Übungen"
              active={currentView === 'exercises'}
              onClick={() => {
                setCurrentView('exercises');
                setShowMobileMenu(false);
              }}
            />
            <NavButton
              icon={<Calendar size={20} />}
              label="Meine Termine"
              active={currentView === 'appointments'}
              onClick={() => {
                setCurrentView('appointments');
                setShowMobileMenu(false);
              }}
            />
            <NavButton
              icon={<Activity size={20} />}
              label="Leistungen"
              active={currentView === 'services'}
              onClick={() => {
                setCurrentView('services');
                setShowMobileMenu(false);
              }}
            />
          </nav>
        </aside>

        {showMobileMenu && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
            onClick={() => setShowMobileMenu(false)}
          />
        )}

        <main className="flex-1 p-4 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {currentView === 'overview' && <PatientOverview />}
            {currentView === 'exercises' && <MyExercises />}
            {currentView === 'appointments' && <MyAppointments />}
            {currentView === 'services' && <ServicesOverview />}
          </div>
        </main>
      </div>
    </div>
  );
}

function PatientOverview() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Willkommen zurück</h1>
        <p className="text-gray-600">Hier ist eine Übersicht Ihrer Termine und Übungen</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-teal-100 rounded-lg">
              <Calendar className="text-teal-600" size={24} />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Meine Termine</h2>
          </div>
          <MyAppointments compact />
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Video className="text-blue-600" size={24} />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Meine Übungen</h2>
          </div>
          <MyExercises compact />
        </div>
      </div>
    </div>
  );
}

function NavButton({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all ${
        active
          ? 'bg-teal-600 text-white shadow-md'
          : 'text-gray-700 hover:bg-gray-100'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
