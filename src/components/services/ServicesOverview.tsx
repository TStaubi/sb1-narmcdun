import { useEffect, useState } from 'react';
import { supabase, Service } from '../../lib/supabase';
import { Activity, Dumbbell, MessageCircle, Edit2, Plus, Trash2, Save, X, ArrowUp, ArrowDown } from 'lucide-react';
import { ServiceDetail } from './ServiceDetail';
import { getServiceIcon } from '../../lib/serviceIcons';
import { useAuth } from '../../contexts/AuthContext';

export function ServicesOverview() {
  const { profile } = useAuth();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'physiotherapy' | 'personal_training'>('all');
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Service>>({});
  const [newService, setNewService] = useState<Partial<Service>>({
    category: 'physiotherapy',
    benefits: [],
    indications: [],
  });

  const isTherapist = profile?.role === 'therapist';

  useEffect(() => {
    loadServices();
  }, []);

  async function loadServices() {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .order('order_index');

    if (!error && data) {
      setServices(data);
    }
    setLoading(false);
  }

  function startEdit(service: Service, e: React.MouseEvent) {
    e.stopPropagation();
    setEditingService(service);
    setEditForm(service);
  }

  function cancelEdit() {
    setEditingService(null);
    setEditForm({});
  }

  async function saveEdit() {
    if (!editingService) return;

    const { error } = await supabase
      .from('services')
      .update({
        title: editForm.title,
        description: editForm.description,
        detailed_description: editForm.detailed_description,
        benefits: editForm.benefits,
        indications: editForm.indications,
        typical_duration: editForm.typical_duration,
        image_url: editForm.image_url,
      })
      .eq('id', editingService.id);

    if (!error) {
      await loadServices();
      cancelEdit();
    } else {
      alert('Fehler beim Speichern');
    }
  }

  async function deleteService(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm('Möchten Sie diese Leistung wirklich löschen?')) return;

    const { error } = await supabase.from('services').delete().eq('id', id);

    if (!error) {
      await loadServices();
    } else {
      alert('Fehler beim Löschen');
    }
  }

  async function addService() {
    const slug = newService.title?.toLowerCase().replace(/\s+/g, '-').replace(/[äöü]/g, (m) => ({ ä: 'ae', ö: 'oe', ü: 'ue' }[m] || m)) || '';

    const { error } = await supabase.from('services').insert({
      title: newService.title,
      slug,
      description: newService.description,
      category: newService.category,
      detailed_description: newService.detailed_description,
      benefits: newService.benefits,
      indications: newService.indications,
      typical_duration: newService.typical_duration,
      image_url: newService.image_url,
      order_index: services.filter(s => s.category === newService.category).length + 1,
    });

    if (!error) {
      await loadServices();
      setShowAddForm(false);
      setNewService({
        category: 'physiotherapy',
        benefits: [],
        indications: [],
      });
    } else {
      alert('Fehler beim Hinzufügen');
    }
  }

  async function moveService(service: Service, direction: 'up' | 'down', e: React.MouseEvent) {
    e.stopPropagation();
    const sameCategoryServices = services.filter(s => s.category === service.category);
    const currentIndex = sameCategoryServices.findIndex(s => s.id === service.id);

    if (
      (direction === 'up' && currentIndex === 0) ||
      (direction === 'down' && currentIndex === sameCategoryServices.length - 1)
    ) {
      return;
    }

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    const targetService = sameCategoryServices[targetIndex];

    await supabase
      .from('services')
      .update({ order_index: targetService.order_index })
      .eq('id', service.id);

    await supabase
      .from('services')
      .update({ order_index: service.order_index })
      .eq('id', targetService.id);

    await loadServices();
  }

  function updateArrayField(field: 'benefits' | 'indications', index: number, value: string, isEditing: boolean) {
    if (isEditing) {
      const array = [...(editForm[field] || [])];
      array[index] = value;
      setEditForm({ ...editForm, [field]: array });
    } else {
      const array = [...(newService[field] || [])];
      array[index] = value;
      setNewService({ ...newService, [field]: array });
    }
  }

  function addArrayItem(field: 'benefits' | 'indications', isEditing: boolean) {
    if (isEditing) {
      setEditForm({ ...editForm, [field]: [...(editForm[field] || []), ''] });
    } else {
      setNewService({ ...newService, [field]: [...(newService[field] || []), ''] });
    }
  }

  function removeArrayItem(field: 'benefits' | 'indications', index: number, isEditing: boolean) {
    if (isEditing) {
      const array = [...(editForm[field] || [])];
      array.splice(index, 1);
      setEditForm({ ...editForm, [field]: array });
    } else {
      const array = [...(newService[field] || [])];
      array.splice(index, 1);
      setNewService({ ...newService, [field]: array });
    }
  }

  const filteredServices = selectedCategory === 'all'
    ? services
    : services.filter(s => s.category === selectedCategory);

  const physiotherapyServices = services.filter(s => s.category === 'physiotherapy');
  const trainingServices = services.filter(s => s.category === 'personal_training');

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="text-center flex-1">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Unsere Leistungen</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Wir bieten ein umfassendes Spektrum an physiotherapeutischen Behandlungen und
            Personal Training für Ihre Gesundheit und Fitness.
          </p>
        </div>
        {isTherapist && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors shadow-md"
          >
            <Plus className="w-5 h-5" />
            Neue Leistung
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-3 justify-center">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${
            selectedCategory === 'all'
              ? 'bg-teal-600 text-white shadow-lg'
              : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
          }`}
        >
          Alle Leistungen
        </button>
        <button
          onClick={() => setSelectedCategory('physiotherapy')}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${
            selectedCategory === 'physiotherapy'
              ? 'bg-teal-600 text-white shadow-lg'
              : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
          }`}
        >
          <Activity className="inline-block mr-2" size={18} />
          Physiotherapie
        </button>
        <button
          onClick={() => setSelectedCategory('personal_training')}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${
            selectedCategory === 'personal_training'
              ? 'bg-teal-600 text-white shadow-lg'
              : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
          }`}
        >
          <Dumbbell className="inline-block mr-2" size={18} />
          Personal Training
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-teal-600 border-t-transparent"></div>
        </div>
      ) : (
        <>
          {(selectedCategory === 'all' || selectedCategory === 'physiotherapy') && (
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Activity className="text-teal-600" size={28} />
                Physiotherapie
              </h3>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {physiotherapyServices.map((service, idx) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    onClick={() => setSelectedService(service)}
                    isTherapist={isTherapist}
                    onEdit={(e) => startEdit(service, e)}
                    onDelete={(e) => deleteService(service.id, e)}
                    onMoveUp={idx > 0 ? (e) => moveService(service, 'up', e) : undefined}
                    onMoveDown={idx < physiotherapyServices.length - 1 ? (e) => moveService(service, 'down', e) : undefined}
                  />
                ))}
              </div>
            </div>
          )}

          {(selectedCategory === 'all' || selectedCategory === 'personal_training') && (
            <div className={selectedCategory === 'all' ? 'mt-12' : ''}>
              <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Dumbbell className="text-teal-600" size={28} />
                Personal Training
              </h3>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {trainingServices.map((service, idx) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    onClick={() => setSelectedService(service)}
                    isTherapist={isTherapist}
                    onEdit={(e) => startEdit(service, e)}
                    onDelete={(e) => deleteService(service.id, e)}
                    onMoveUp={idx > 0 ? (e) => moveService(service, 'up', e) : undefined}
                    onMoveDown={idx < trainingServices.length - 1 ? (e) => moveService(service, 'down', e) : undefined}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <div className="mt-12 bg-gradient-to-r from-teal-600 to-blue-600 rounded-2xl p-8 text-white text-center">
        <h3 className="text-2xl font-bold mb-4">Haben Sie Fragen?</h3>
        <p className="mb-6 text-teal-50">
          Kontaktieren Sie uns direkt über WhatsApp Business
        </p>
        <a
          href="https://wa.me/4906404622300"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-white text-teal-600 px-8 py-4 rounded-lg font-semibold hover:bg-teal-50 transition-colors shadow-lg"
        >
          <MessageCircle size={24} />
          WhatsApp: 06404-62300
        </a>
      </div>

      {selectedService && (
        <ServiceDetail
          service={selectedService}
          onClose={() => setSelectedService(null)}
        />
      )}

      {editingService && (
        <EditServiceModal
          service={editForm}
          onSave={saveEdit}
          onCancel={cancelEdit}
          onChange={setEditForm}
          updateArrayField={updateArrayField}
          addArrayItem={addArrayItem}
          removeArrayItem={removeArrayItem}
        />
      )}

      {showAddForm && (
        <AddServiceModal
          service={newService}
          onAdd={addService}
          onCancel={() => setShowAddForm(false)}
          onChange={setNewService}
          updateArrayField={updateArrayField}
          addArrayItem={addArrayItem}
          removeArrayItem={removeArrayItem}
        />
      )}
    </div>
  );
}

function ServiceCard({
  service,
  onClick,
  isTherapist,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown
}: {
  service: Service;
  onClick: () => void;
  isTherapist: boolean;
  onEdit?: (e: React.MouseEvent) => void;
  onDelete?: (e: React.MouseEvent) => void;
  onMoveUp?: (e: React.MouseEvent) => void;
  onMoveDown?: (e: React.MouseEvent) => void;
}) {
  const IconComponent = getServiceIcon(service.slug);

  return (
    <div className="relative bg-white border-2 border-gray-200 rounded-xl overflow-hidden hover:border-teal-500 hover:shadow-lg transition-all duration-200 group">
      {isTherapist && (
        <div className="absolute top-2 right-2 flex gap-1 z-10">
          {onMoveUp && (
            <button
              onClick={onMoveUp}
              className="p-1.5 bg-white/90 hover:bg-teal-50 rounded shadow-sm border border-gray-200"
            >
              <ArrowUp className="w-4 h-4 text-gray-600" />
            </button>
          )}
          {onMoveDown && (
            <button
              onClick={onMoveDown}
              className="p-1.5 bg-white/90 hover:bg-teal-50 rounded shadow-sm border border-gray-200"
            >
              <ArrowDown className="w-4 h-4 text-gray-600" />
            </button>
          )}
          {onEdit && (
            <button
              onClick={onEdit}
              className="p-1.5 bg-white/90 hover:bg-teal-50 rounded shadow-sm border border-gray-200"
            >
              <Edit2 className="w-4 h-4 text-teal-600" />
            </button>
          )}
          {onDelete && (
            <button
              onClick={onDelete}
              className="p-1.5 bg-white/90 hover:bg-red-50 rounded shadow-sm border border-gray-200"
            >
              <Trash2 className="w-4 h-4 text-red-600" />
            </button>
          )}
        </div>
      )}
      <button
        onClick={onClick}
        className="w-full p-6 text-left cursor-pointer"
      >
        <div className="w-16 h-16 bg-gradient-to-br from-teal-100 to-blue-100 rounded-xl flex items-center justify-center mb-4 group-hover:from-teal-200 group-hover:to-blue-200 transition-all">
          <IconComponent size={32} className="text-teal-600" />
        </div>
        <h4 className="text-lg font-bold text-gray-900 mb-3 group-hover:text-teal-600 transition-colors">
          {service.title}
        </h4>
        <p className="text-gray-600 text-sm leading-relaxed line-clamp-3">{service.description}</p>
        <div className="mt-4 text-teal-600 text-sm font-medium flex items-center gap-1">
          <span>Mehr erfahren</span>
          <span className="group-hover:translate-x-1 transition-transform">→</span>
        </div>
      </button>
    </div>
  );
}

function EditServiceModal({
  service,
  onSave,
  onCancel,
  onChange,
  updateArrayField,
  addArrayItem,
  removeArrayItem,
}: {
  service: Partial<Service>;
  onSave: () => void;
  onCancel: () => void;
  onChange: (service: Partial<Service>) => void;
  updateArrayField: (field: 'benefits' | 'indications', index: number, value: string, isEditing: boolean) => void;
  addArrayItem: (field: 'benefits' | 'indications', isEditing: boolean) => void;
  removeArrayItem: (field: 'benefits' | 'indications', index: number, isEditing: boolean) => void;
}) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
          <h3 className="text-xl font-bold text-gray-900">Leistung bearbeiten</h3>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Titel</label>
            <input
              type="text"
              value={service.title || ''}
              onChange={(e) => onChange({ ...service, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kurzbeschreibung</label>
            <textarea
              value={service.description || ''}
              onChange={(e) => onChange({ ...service, description: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ausführliche Beschreibung</label>
            <textarea
              value={service.detailed_description || ''}
              onChange={(e) => onChange({ ...service, detailed_description: e.target.value })}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Typische Dauer</label>
            <input
              type="text"
              value={service.typical_duration || ''}
              onChange={(e) => onChange({ ...service, typical_duration: e.target.value })}
              placeholder="z.B. 30-45 Minuten"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Vorteile</label>
            {(service.benefits || []).map((benefit, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={benefit}
                  onChange={(e) => updateArrayField('benefits', idx, e.target.value, true)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
                <button
                  onClick={() => removeArrayItem('benefits', idx, true)}
                  className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              onClick={() => addArrayItem('benefits', true)}
              className="text-sm text-teal-600 hover:text-teal-700"
            >
              + Vorteil hinzufügen
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Indikationen</label>
            {(service.indications || []).map((indication, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={indication}
                  onChange={(e) => updateArrayField('indications', idx, e.target.value, true)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
                <button
                  onClick={() => removeArrayItem('indications', idx, true)}
                  className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              onClick={() => addArrayItem('indications', true)}
              className="text-sm text-teal-600 hover:text-teal-700"
            >
              + Indikation hinzufügen
            </button>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={onCancel}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Abbrechen
            </button>
            <button
              onClick={onSave}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
            >
              <Save className="w-4 h-4" />
              Speichern
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AddServiceModal({
  service,
  onAdd,
  onCancel,
  onChange,
  updateArrayField,
  addArrayItem,
  removeArrayItem,
}: {
  service: Partial<Service>;
  onAdd: () => void;
  onCancel: () => void;
  onChange: (service: Partial<Service>) => void;
  updateArrayField: (field: 'benefits' | 'indications', index: number, value: string, isEditing: boolean) => void;
  addArrayItem: (field: 'benefits' | 'indications', isEditing: boolean) => void;
  removeArrayItem: (field: 'benefits' | 'indications', index: number, isEditing: boolean) => void;
}) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
          <h3 className="text-xl font-bold text-gray-900">Neue Leistung hinzufügen</h3>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kategorie</label>
            <select
              value={service.category}
              onChange={(e) => onChange({ ...service, category: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            >
              <option value="physiotherapy">Physiotherapie</option>
              <option value="personal_training">Personal Training</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Titel</label>
            <input
              type="text"
              value={service.title || ''}
              onChange={(e) => onChange({ ...service, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kurzbeschreibung</label>
            <textarea
              value={service.description || ''}
              onChange={(e) => onChange({ ...service, description: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ausführliche Beschreibung</label>
            <textarea
              value={service.detailed_description || ''}
              onChange={(e) => onChange({ ...service, detailed_description: e.target.value })}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Typische Dauer</label>
            <input
              type="text"
              value={service.typical_duration || ''}
              onChange={(e) => onChange({ ...service, typical_duration: e.target.value })}
              placeholder="z.B. 30-45 Minuten"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Vorteile</label>
            {(service.benefits || []).map((benefit, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={benefit}
                  onChange={(e) => updateArrayField('benefits', idx, e.target.value, false)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
                <button
                  onClick={() => removeArrayItem('benefits', idx, false)}
                  className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              onClick={() => addArrayItem('benefits', false)}
              className="text-sm text-teal-600 hover:text-teal-700"
            >
              + Vorteil hinzufügen
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Indikationen</label>
            {(service.indications || []).map((indication, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={indication}
                  onChange={(e) => updateArrayField('indications', idx, e.target.value, false)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
                <button
                  onClick={() => removeArrayItem('indications', idx, false)}
                  className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              onClick={() => addArrayItem('indications', false)}
              className="text-sm text-teal-600 hover:text-teal-700"
            >
              + Indikation hinzufügen
            </button>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={onCancel}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Abbrechen
            </button>
            <button
              onClick={onAdd}
              disabled={!service.title || !service.description}
              className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
            >
              Hinzufügen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
