import { useAuth } from '../../contexts/AuthContext';
import { LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const { profile, signOut } = useAuth();
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
            {onMenuClick && (
              <button
                onClick={onMenuClick}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0"
              >
                <Menu size={20} className="text-gray-700" />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <h1 className="text-sm sm:text-lg lg:text-xl font-bold text-teal-700 truncate">
                Physiotherapie & Training Staub
              </h1>
              <p className="text-xs text-gray-600 hidden sm:block">
                {profile?.role === 'therapist' ? 'Inhaber-Portal' : 'Patienten-Portal'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            <div className="hidden md:block text-right">
              <p className="text-sm font-medium text-gray-900 truncate max-w-[150px] lg:max-w-none">{profile?.full_name}</p>
              <p className="text-xs text-gray-500 truncate max-w-[150px] lg:max-w-none">{profile?.email}</p>
            </div>

            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {showMobileMenu ? <X size={20} /> : <Menu size={20} />}
            </button>

            <button
              onClick={() => signOut()}
              className="hidden md:flex items-center gap-2 px-3 lg:px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-gray-700"
            >
              <LogOut size={18} />
              <span className="text-sm font-medium">Abmelden</span>
            </button>
          </div>
        </div>

        {showMobileMenu && (
          <div className="md:hidden border-t border-gray-200 py-4">
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-900 truncate">{profile?.full_name}</p>
              <p className="text-xs text-gray-500 truncate">{profile?.email}</p>
            </div>
            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-gray-700 w-full"
            >
              <LogOut size={18} />
              <span className="text-sm font-medium">Abmelden</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
