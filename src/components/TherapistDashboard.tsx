import { useState } from 'react';
import { Header } from './layout/Header';
import { ServicesOverview } from './services/ServicesOverview';
import { PatientManagement } from './therapist/PatientManagement';
import { AppointmentManagement } from './therapist/AppointmentManagement';
import { Users, Calendar, Activity } from 'lucide-react';

type View = 'services' | 'patients' | 'appointments';

export function TherapistDashboard() {
  const [currentView, setCurrentView] = useState<View>('services');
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
              icon={<Activity size={20} />}
              label="Leistungen"
              active={currentView === 'services'}
              onClick={() => {
                setCurrentView('services');
                setShowMobileMenu(false);
              }}
            />
            <NavButton
              icon={<Users size={20} />}
              label="Patienten"
              active={currentView === 'patients'}
              onClick={() => {
                setCurrentView('patients');
                setShowMobileMenu(false);
              }}
            />
            <NavButton
              icon={<Calendar size={20} />}
              label="Termine"
              active={currentView === 'appointments'}
              onClick={() => {
                setCurrentView('appointments');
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
            {currentView === 'services' && <ServicesOverview />}
            {currentView === 'patients' && <PatientManagement />}
            {currentView === 'appointments' && <AppointmentManagement />}
          </div>
        </main>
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
