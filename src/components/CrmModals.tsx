import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Mail, MapPin, Phone, X } from 'lucide-react';
import type {
  B2BContact,
  B2BPipelineStage,
  B2BStakeholderRole,
  DemandRequest,
  EquipmentCategory,
  EquipmentListing,
  MeetingFormat,
} from '../types/market.ts';
import {
  CATEGORY_LABELS_MN,
  REGIONS_MN,
  ROLE_LABELS_MN,
  STAGE_LABELS_MN,
} from '../types/market.ts';
import { formatUsd } from '../utils/formatters.ts';

interface CreateContactModalProps {
  onClose: () => void;
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
}

export function CreateContactModal({ onClose, onCreate }: CreateContactModalProps) {
  const [fullName, setFullName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [roleType, setRoleType] = useState<B2BStakeholderRole>('procurement_manager');
  const [companyName, setCompanyName] = useState('');
  const [region, setRegion] = useState<string>('Өмнөговь');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<EquipmentCategory[]>(['haul_truck']);
  const [preferredDirection, setPreferredDirection] = useState<'buy' | 'lease' | 'supply' | 'service'>('buy');
  const [fleetSizeLabel, setFleetSizeLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const toggleCategory = (cat: EquipmentCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? (prev.length > 1 ? prev.filter((c) => c !== cat) : prev) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !companyName.trim() || !phone.trim()) {
      setError('Овог нэр, байгууллага болон холбоо барих утсыг заавал бөглөнө үү.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreate({
        fullName,
        jobTitle,
        roleType,
        companyName,
        region,
        phone,
        email,
        interestedCategories: selectedCategories,
        preferredDirection,
        fleetSizeLabel,
        notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Харилцагч нэмэхэд алдаа гарлаа.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
          <h2 className="text-base font-bold text-slate-900">B2B харилцагчийн баазад бүртгэх</h2>
          <button type="button" onClick={onClose} aria-label="Хаах" className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Овог, нэр</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Жишээ: Б. Баярсайхан"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Уул уурхайн компани / Гүйцэтгэгч</span>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Жишээ: Энержи Ресурс ХХК"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Албан тушаалын бүлэг</span>
              <select
                value={roleType}
                onChange={(e) => setRoleType(e.target.value as B2BStakeholderRole)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                {(Object.keys(ROLE_LABELS_MN) as B2BStakeholderRole[]).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS_MN[role]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Албан тушаал (нарийвчилсан)</span>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Жишээ: Ерөнхий механик инженер"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Утасны дугаар</span>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+976 9911-XXXX"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Имэйл хаяг</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@mining.mn"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Бүс нутаг / Уурхай</span>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                {REGIONS_MN.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Эрэлт / Хамтын ажиллагааны чиглэл</span>
              <select
                value={preferredDirection}
                onChange={(e) => setPreferredDirection(e.target.value as typeof preferredDirection)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                <option value="buy">Техник худалдан авах</option>
                <option value="lease">Техник түрээслэх</option>
                <option value="supply">Туслан гүйцэтгэх / нийлүүлэх</option>
                <option value="service">Засвар, сэлбэгийн үйлчилгээ</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Одоогийн техникийн парк</span>
              <input
                type="text"
                value={fleetSizeLabel}
                onChange={(e) => setFleetSizeLabel(e.target.value)}
                placeholder="Жишээ: 25 нэгж самосвал, экскаватор"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <div>
            <span className="text-xs font-medium text-slate-700 block mb-2">
              Сонирхож буй тоног төхөөрөмжийн ангилал (Эрэлт-нийлүүлэлттэй нийцүүлэх)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CATEGORY_LABELS_MN) as EquipmentCategory[]).map((cat) => {
                const active = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {CATEGORY_LABELS_MN[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Тэмдэглэл, техникийн хэрэгцээ</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Жишээ: 2027 оны эхээр 100т самосвалын парк нэмэгдүүлэх төлөвлөгөөтэй..."
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer">
              Болих
            </button>
            <button type="submit" disabled={submitting} className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-amber-700 disabled:opacity-60 cursor-pointer">
              {submitting ? 'Хадгалж байна...' : 'Баазад бүртгэх'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ScheduleMeetingModalProps {
  contacts: B2BContact[];
  listings: EquipmentListing[];
  demands: DemandRequest[];
  preselectedContact?: B2BContact | null;
  prelinkedItem?: { type: 'listing' | 'demand'; id: string; title: string } | null;
  onClose: () => void;
  onSchedule: (payload: Record<string, unknown>) => Promise<void>;
}

export function ScheduleMeetingModal({
  contacts,
  listings,
  demands,
  preselectedContact,
  prelinkedItem,
  onClose,
  onSchedule,
}: ScheduleMeetingModalProps) {
  const [mode, setMode] = useState<'existing' | 'new'>(preselectedContact || contacts.length > 0 ? 'existing' : 'new');
  const [contactId, setContactId] = useState<string>(preselectedContact?.id ?? contacts[0]?.id ?? '');

  // New client fields if mode === 'new'
  const [newName, setNewName] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newRole, setNewRole] = useState<B2BStakeholderRole>('procurement_manager');
  const [newPhone, setNewPhone] = useState('');
  const [newRegion, setNewRegion] = useState<string>('Өмнөговь');
  const [newCategory, setNewCategory] = useState<EquipmentCategory>('haul_truck');

  const [scheduledAt, setScheduledAt] = useState('2026-12-10T11:00');
  const [format, setFormat] = useState<MeetingFormat>('office');
  const [locationOrLink, setLocationOrLink] = useState('Улаанбаатар хот, СБД оффис');
  const [linkedValue, setLinkedValue] = useState<string>(
    prelinkedItem ? `${prelinkedItem.type}:${prelinkedItem.id}` : ''
  );
  const [agenda, setAgenda] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!scheduledAt || !agenda.trim()) {
      setError('Уулзалтын огноо, цаг болон хэлэлцэх асуудлыг оруулна уу.');
      return;
    }

    let linkedItemType: 'listing' | 'demand' | undefined;
    let linkedItemId: string | undefined;
    let linkedItemTitle: string | undefined;

    if (linkedValue) {
      const [type, id] = linkedValue.split(':');
      if (type === 'listing') {
        const found = listings.find((l) => l.id === id);
        if (found) {
          linkedItemType = 'listing';
          linkedItemId = found.id;
          linkedItemTitle = found.title;
        }
      } else if (type === 'demand') {
        const found = demands.find((d) => d.id === id);
        if (found) {
          linkedItemType = 'demand';
          linkedItemId = found.id;
          linkedItemTitle = found.title;
        }
      }
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        scheduledAt,
        format,
        locationOrLink,
        linkedItemType,
        linkedItemId,
        linkedItemTitle,
        agenda,
      };

      if (mode === 'existing') {
        payload.contactId = contactId;
      } else {
        if (!newName.trim() || !newCompany.trim() || !newPhone.trim()) {
          setError('Шинэ харилцагчийн нэр, байгууллага болон утас оруулна уу.');
          setSubmitting(false);
          return;
        }
        payload.newContact = {
          fullName: newName,
          companyName: newCompany,
          roleType: newRole,
          phone: newPhone,
          region: newRegion,
          interestedCategories: [newCategory],
        };
      }

      await onSchedule(payload);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Уулзалт товлоход алдаа гарлаа.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
          <h2 className="text-base font-bold text-slate-900">Харилцагчтай уулзалт товлох</h2>
          <button type="button" onClick={onClose} aria-label="Хаах" className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!preselectedContact && (
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setMode('existing')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  mode === 'existing' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Бүртгэлтэй харилцагч
              </button>
              <button
                type="button"
                onClick={() => setMode('new')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  mode === 'new' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Шинэ харилцагч бүртгэж товлох
              </button>
            </div>
          )}

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>
          )}

          {mode === 'existing' ? (
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Харилцагч сонгох</span>
              <select
                value={contactId}
                onChange={(e) => setContactId(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} — {c.companyName} ({ROLE_LABELS_MN[c.roleType]})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
              <p className="text-xs font-semibold text-slate-800">Шинэ харилцагчийн мэдээлэл (Баазад автоматаар хадгалагдана)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Харилцагчийн овог, нэр"
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                />
                <input
                  type="text"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="Уурхай / Компанийн нэр"
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as B2BStakeholderRole)}
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                >
                  {(Object.keys(ROLE_LABELS_MN) as B2BStakeholderRole[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS_MN[r]}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Утас (+976 ...)"
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                />
                <select
                  value={newRegion}
                  onChange={(e) => setNewRegion(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                >
                  {REGIONS_MN.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as EquipmentCategory)}
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                >
                  {(Object.keys(CATEGORY_LABELS_MN) as EquipmentCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      Сонирхол: {CATEGORY_LABELS_MN[cat]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Огноо ба цаг</span>
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Уулзалтын хэлбэр</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as MeetingFormat)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                <option value="office">Оффист уулзах</option>
                <option value="site_visit">Уурхайн талбайд очих</option>
                <option value="video">Онлайн видео уулзалт</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Байршил эсвэл уулзалтын холбоос</span>
            <input
              type="text"
              value={locationOrLink}
              onChange={(e) => setLocationOrLink(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Эрэлт / Нийлүүлэлттэй нийцүүлж холбох (Сонголтоор)</span>
            <select
              value={linkedValue}
              onChange={(e) => setLinkedValue(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
            >
              <option value="">Холбоогүй ерөнхий танилцуулга уулзалт</option>
              <optgroup label="Идэвхтэй эрэлт / Тендер">
                {demands.map((d) => (
                  <option key={d.id} value={`demand:${d.id}`}>
                    [Эрэлт] {d.title} ({d.region})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Бэлэн нийлүүлэлт">
                {listings.map((l) => (
                  <option key={l.id} value={`listing:${l.id}`}>
                    [Нийлүүлэлт] {l.title} ({formatUsd(l.priceUsd)})
                  </option>
                ))}
              </optgroup>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Уулзалтаар хэлэлцэх асуудал</span>
            <textarea
              rows={3}
              required
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              placeholder="Техникийн үзүүлэлт, үнийн санал, төлбөрийн нөхцөл болон хүргэлтийн хугацаа тохирох..."
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer">
              Болих
            </button>
            <button type="submit" disabled={submitting} className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-amber-700 disabled:opacity-60 cursor-pointer">
              {submitting ? 'Хадгалж байна...' : 'Уулзалт баталгаажуулах'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ContactMatchDrawerProps {
  contact: B2BContact;
  listings: EquipmentListing[];
  demands: DemandRequest[];
  onClose: () => void;
  onUpdateStage: (contactId: string, stage: B2BPipelineStage) => Promise<void>;
  onScheduleWithMatch: (
    contact: B2BContact,
    linkedItem?: { type: 'listing' | 'demand'; id: string; title: string }
  ) => void;
}

export function ContactMatchDrawer({
  contact,
  listings,
  demands,
  onClose,
  onUpdateStage,
  onScheduleWithMatch,
}: ContactMatchDrawerProps) {
  const matchedListings = useMemo(
    () =>
      listings.filter(
        (l) =>
          contact.interestedCategories.includes(l.category) || l.region === contact.region
      ),
    [listings, contact]
  );

  const matchedDemands = useMemo(
    () =>
      demands.filter(
        (d) =>
          contact.interestedCategories.includes(d.category) || d.region === contact.region
      ),
    [demands, contact]
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex justify-end" role="dialog" aria-modal="true">
      <div className="bg-white border-l border-slate-200 w-full max-w-xl h-full overflow-y-auto shadow-xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div>
            <p className="text-xs text-slate-500">{ROLE_LABELS_MN[contact.roleType]}</p>
            <h2 className="text-lg font-bold text-slate-900">{contact.fullName}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Хаах" className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          <div className="space-y-2 pb-5 border-b border-slate-200">
            <p className="text-sm font-semibold text-slate-900">{contact.companyName}</p>
            <p className="text-xs text-slate-600">{contact.jobTitle} · Парк: {contact.fleetSizeLabel}</p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                {contact.phone}
              </span>
              {contact.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {contact.email}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {contact.region}
              </span>
            </div>

            {contact.notes && (
              <p className="mt-3 text-xs text-slate-600 bg-slate-50 p-3 rounded border border-slate-200 leading-relaxed">
                {contact.notes}
              </p>
            )}

            <div className="pt-3 flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs">
                <span className="text-slate-600 font-medium">Төлөв:</span>
                <select
                  value={contact.stage}
                  onChange={(e) => void onUpdateStage(contact.id, e.target.value as B2BPipelineStage)}
                  className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                >
                  {(Object.keys(STAGE_LABELS_MN) as B2BPipelineStage[]).map((st) => (
                    <option key={st} value={st}>
                      {STAGE_LABELS_MN[st]}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => onScheduleWithMatch(contact)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-amber-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Уулзалт товлох</span>
              </button>
            </div>
          </div>

          {/* Smart Supply Matches */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>Тохирох бэлэн нийлүүлэлт ({matchedListings.length})</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Сонирхож буй ангилал ({contact.interestedCategories.map((c) => CATEGORY_LABELS_MN[c]).join(', ')}) болон {contact.region} бүсэд нийцсэн техник
            </p>

            <div className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-md">
              {matchedListings.length === 0 ? (
                <p className="p-4 text-xs text-slate-500">Тохирох бэлэн нийлүүлэлт одоогоор алга.</p>
              ) : (
                matchedListings.slice(0, 4).map((item) => (
                  <div key={item.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                        {formatUsd(item.priceUsd)} · {item.region} · {item.leadTimeDays} хоног
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onScheduleWithMatch(contact, {
                          type: 'listing',
                          id: item.id,
                          title: item.title,
                        })
                      }
                      className="px-2.5 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Санал болгох
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Smart Demand Matches */}
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Холбогдох эрэлт / Тендерийн зарууд ({matchedDemands.length})
            </h3>
            <div className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-md">
              {matchedDemands.length === 0 ? (
                <p className="p-4 text-xs text-slate-500">Тохирох эрэлтийн зар алга.</p>
              ) : (
                matchedDemands.slice(0, 4).map((d) => (
                  <div key={d.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{d.title}</p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                        Төсөв: {formatUsd(d.budgetMaxUsd)} · {d.region} · {d.quantityNeeded} ш
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onScheduleWithMatch(contact, {
                          type: 'demand',
                          id: d.id,
                          title: d.title,
                        })
                      }
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded hover:bg-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Уулзах
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
