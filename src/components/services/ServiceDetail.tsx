import { Service } from '../../lib/supabase';
import { X, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { getServiceIcon } from '../../lib/serviceIcons';

interface ServiceDetailProps {
  service: Service;
  onClose: () => void;
}

export function ServiceDetail({ service, onClose }: ServiceDetailProps) {
  const IconComponent = getServiceIcon(service.slug);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <h2 className="text-2xl font-bold text-gray-900">{service.title}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Schließen"
          >
            <X size={24} className="text-gray-600" />
          </button>
        </div>

        <div className="p-6 space-y-8">
          <div className="w-full bg-gradient-to-br from-teal-100 to-blue-100 rounded-xl p-12 flex items-center justify-center">
            <IconComponent size={80} className="text-teal-600" strokeWidth={1.5} />
          </div>

          {service.typical_duration && (
            <div className="flex items-center gap-2 text-teal-600 font-medium">
              <Clock size={20} />
              <span>Typische Dauer: {service.typical_duration}</span>
            </div>
          )}

          {service.detailed_description && (
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Beschreibung</h3>
              <p className="text-gray-700 leading-relaxed">{service.detailed_description}</p>
            </div>
          )}

          {service.benefits && service.benefits.length > 0 && (
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircle className="text-teal-600" size={24} />
                Vorteile
              </h3>
              <ul className="space-y-3">
                {service.benefits.map((benefit, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-1">
                      <div className="w-2 h-2 rounded-full bg-teal-600"></div>
                    </div>
                    <span className="text-gray-700">{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {service.indications && service.indications.length > 0 && (
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <AlertCircle className="text-blue-600" size={24} />
                Anwendungsgebiete
              </h3>
              <div className="flex flex-wrap gap-2">
                {service.indications.map((indication, index) => (
                  <span
                    key={index}
                    className="px-4 py-2 bg-blue-50 text-blue-700 rounded-full text-sm font-medium"
                  >
                    {indication}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="pt-6 border-t border-gray-200">
            <p className="text-gray-600 text-center mb-4">
              Interessiert? Kontaktieren Sie uns für einen Termin!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="https://wa.me/4906404622300"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-teal-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-teal-700 transition-colors"
              >
                WhatsApp: 06404-62300
              </a>
              <a
                href="tel:+4906404622300"
                className="inline-flex items-center justify-center gap-2 bg-gray-100 text-gray-900 px-6 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
              >
                Anrufen: 06404-62300
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
