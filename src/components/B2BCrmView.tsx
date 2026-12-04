import { useMemo, useState } from 'react';
import {
  Calendar,
  Download,
  HardHat,
  Plus,
  Search,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  B2BContact,
  B2BMeeting,
  B2BPipelineStage,
  B2BStakeholderRole,
  DemandRequest,
  EquipmentListing,
  MeetingStatus,
} from '../types/market.ts';
import {
  CATEGORY_LABELS_MN,
  MEETING_FORMAT_LABELS_MN,
  MEETING_STATUS_LABELS_MN,
  REGIONS_MN,
  ROLE_LABELS_MN,
  STAGE_LABELS_MN,
} from '../types/market.ts';
import { downloadCsv, downloadMeetingIcs } from '../utils/formatters.ts';

interface B2BCrmViewProps {
  contacts: B2BContact[];
  meetings: B2BMeeting[];
  listings: EquipmentListing[];
  demands: DemandRequest[];
  onOpenCreateContact: () => void;
  onOpenScheduleMeeting: (contact?: B2BContact) => void;
  onInspectContact: (contact: B2BContact) => void;
  onUpdateContactStage: (contactId: string, stage: B2BPipelineStage) => Promise<void>;
  onUpdateMeetingStatus: (meetingId: string, status: MeetingStatus) => Promise<void>;
}

const ROLE_CARDS: Array<{
  role: B2BStakeholderRole;
  title: string;
  subtitle: string;
  icon: typeof Users;
}> = [
  {
    role: 'procurement_manager',
    title: 'Худалдан авалтын менежер',
    subtitle: 'Тендер, гэрээ, үнийн хэлэлцээр',
    icon: UserCheck,
  },
  {
    role: 'chief_engineer',
    title: 'Ерөнхий / Механик инженер',
    subtitle: 'Техникийн сонголт, хүчин чадал',
    icon: HardHat,
  },
  {
    role: 'maintenance_head',
    title: 'Засвар үйлчилгээний удирдлага',
    subtitle: 'Сэлбэг, паркийн бэлэн байдал',
    icon: Wrench,
  },
  {
    role: 'contractor',
    title: 'Гүйцэтгэгч / Туслан гүйцэтгэгч',
    subtitle: 'Түрээс, хөрс хуулалт, тээвэр',
    icon: Users,
  },
];

export function B2BCrmView({
  contacts,
  meetings,
  listings,
  demands,
  onOpenCreateContact,
  onOpenScheduleMeeting,
  onInspectContact,
  onUpdateContactStage,
  onUpdateMeetingStatus,
}: B2BCrmViewProps) {
  const [subTab, setSubTab] = useState<'contacts' | 'meetings'>('contacts');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<B2BStakeholderRole | 'all'>('all');
  const [stageFilter, setStageFilter] = useState<B2BPipelineStage | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [meetingStatusFilter, setMeetingStatusFilter] = useState<MeetingStatus | 'all'>('all');

  const roleCounts = useMemo(() => {
    const counts: Record<B2BStakeholderRole, number> = {
      procurement_manager: 0,
      chief_engineer: 0,
      maintenance_head: 0,
      contractor: 0,
    };
    for (const c of contacts) {
      counts[c.roleType] += 1;
    }
    return counts;
  }, [contacts]);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contacts.filter((c) => {
      if (roleFilter !== 'all' && c.roleType !== roleFilter) return false;
      if (stageFilter !== 'all' && c.stage !== stageFilter) return false;
      if (regionFilter !== 'all' && c.region !== regionFilter) return false;
      if (q) {
        const hay = `${c.fullName} ${c.companyName} ${c.jobTitle} ${c.region} ${c.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contacts, roleFilter, stageFilter, regionFilter, searchQuery]);

  const filteredMeetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return meetings.filter((m) => {
      if (meetingStatusFilter !== 'all' && m.status !== meetingStatusFilter) return false;
      if (roleFilter !== 'all' && m.roleType !== roleFilter) return false;
      if (q) {
        const hay = `${m.contactName} ${m.companyName} ${m.agenda} ${m.linkedItemTitle ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [meetings, meetingStatusFilter, roleFilter, searchQuery]);

  const getMatchCounts = (contact: B2BContact) => {
    const supplyMatches = listings.filter(
      (l) => contact.interestedCategories.includes(l.category) || l.region === contact.region
    ).length;
    const demandMatches = demands.filter(
      (d) => contact.interestedCategories.includes(d.category) || d.region === contact.region
    ).length;
    return { supplyMatches, demandMatches };
  };

  const handleExportContactsCsv = () => {
    const rows: Array<Array<string | number>> = [
      ['ID', 'Нэр', 'Албан тушаал', 'Бүлэг', 'Компани', 'Бүс нутаг', 'Утас', 'Имэйл', 'Сонирхох ангилал', 'Төлөв'],
      ...filteredContacts.map((c) => [
        c.id,
        c.fullName,
        c.jobTitle,
        ROLE_LABELS_MN[c.roleType],
        c.companyName,
        c.region,
        c.phone,
        c.email,
        c.interestedCategories.map((cat) => CATEGORY_LABELS_MN[cat]).join('; '),
        STAGE_LABELS_MN[c.stage],
      ]),
    ];
    downloadCsv('mining-b2b-contacts.csv', rows);
  };

  return (
    <div className="space-y-6">
      {/* 4 Stakeholder Role KPI Strip (Interactive Filter Cards) */}
      <section aria-label="B2B харилцагчийн үндсэн бүлгүүд">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const isSelected = roleFilter === card.role;
            return (
              <button
                key={card.role}
                type="button"
                onClick={() => setRoleFilter(isSelected ? 'all' : card.role)}
                className={`text-left p-5 rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-medium ${isSelected ? 'text-amber-300' : 'text-slate-500'}`}>
                    {card.title}
                  </span>
                  <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-amber-400' : 'text-slate-400'}`} />
                </div>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums">
                  {roleCounts[card.role]} харилцагч
                </p>
                <p className={`mt-1 text-xs ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                  {card.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Toolbar: Sub-tabs + Search + Actions */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-md self-start">
            <button
              type="button"
              onClick={() => setSubTab('contacts')}
              className={`px-4 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'contacts'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Харилцагчийн бааз ({contacts.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('meetings')}
              className={`px-4 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'meetings'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Товлосон уулзалтууд ({meetings.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportContactsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Бааз татах (CSV)</span>
            </button>
            <button
              type="button"
              onClick={onOpenCreateContact}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Харилцагч нэмэх</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenScheduleMeeting()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Уулзалт товлох</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Нэр, уурхайн компани, албан тушаалаар хайх..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-amber-600 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {roleFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                className="px-2.5 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md cursor-pointer"
              >
                Бүлэг: {ROLE_LABELS_MN[roleFilter]} ×
              </button>
            )}

            {subTab === 'contacts' ? (
              <>
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  aria-label="Бүс нутаг шүүх"
                  className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-amber-600"
                >
                  <option value="all">Бүх бүс нутаг</option>
                  {REGIONS_MN.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>

                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value as B2BPipelineStage | 'all')}
                  aria-label="Төлөв шүүх"
                  className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-amber-600"
                >
                  <option value="all">Бүх үе шат</option>
                  {(Object.keys(STAGE_LABELS_MN) as B2BPipelineStage[]).map((st) => (
                    <option key={st} value={st}>
                      {STAGE_LABELS_MN[st]}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <select
                value={meetingStatusFilter}
                onChange={(e) => setMeetingStatusFilter(e.target.value as MeetingStatus | 'all')}
                aria-label="Уулзалтын төлөв шүүх"
                className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-amber-600"
              >
                <option value="all">Бүх уулзалт</option>
                {(Object.keys(MEETING_STATUS_LABELS_MN) as MeetingStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {MEETING_STATUS_LABELS_MN[st]}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </section>

      {/* Sub-view 1: Contacts Directory with Smart Supply-Demand Matching */}
      {subTab === 'contacts' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {filteredContacts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-slate-900">Шүүлтүүрт тохирох харилцагч олдсонгүй</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRoleFilter('all');
                  setStageFilter('all');
                  setRegionFilter('all');
                }}
                className="mt-3 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Шүүлтүүр цэвэрлэх
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-5">Харилцагч / Компани</th>
                    <th className="py-3 px-4">Үүрэг ба Бүс нутаг</th>
                    <th className="py-3 px-4">Сонирхох техник</th>
                    <th className="py-3 px-4">Эрэлт-Нийлүүлэлтийн тохироо</th>
                    <th className="py-3 px-4">Үе шат</th>
                    <th className="py-3 px-5 text-right">Үйлдэл</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredContacts.map((contact) => {
                    const { supplyMatches, demandMatches } = getMatchCounts(contact);
                    return (
                      <tr key={contact.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5">
                          <button
                            type="button"
                            onClick={() => onInspectContact(contact)}
                            className="text-left group cursor-pointer"
                          >
                            <p className="font-semibold text-slate-900 group-hover:text-amber-800">
                              {contact.fullName}
                            </p>
                            <p className="text-xs text-slate-600">{contact.companyName}</p>
                            <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                              {contact.phone}
                            </p>
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <p className="font-medium text-slate-800">{ROLE_LABELS_MN[contact.roleType]}</p>
                          <p className="text-slate-500 mt-0.5">
                            {contact.jobTitle} · {contact.region}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700">
                          <p>{contact.interestedCategories.map((c) => CATEGORY_LABELS_MN[c]).join(' · ')}</p>
                          <p className="text-slate-500 mt-0.5">{contact.fleetSizeLabel}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <button
                            type="button"
                            onClick={() => onInspectContact(contact)}
                            className="text-left hover:underline text-amber-800 font-medium cursor-pointer font-mono tabular-nums"
                          >
                            {supplyMatches} нийлүүлэлт · {demandMatches} эрэлт тохирч байна
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={contact.stage}
                            onChange={(e) =>
                              void onUpdateContactStage(contact.id, e.target.value as B2BPipelineStage)
                            }
                            aria-label={`${contact.fullName} төлөв`}
                            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-amber-600"
                          >
                            {(Object.keys(STAGE_LABELS_MN) as B2BPipelineStage[]).map((st) => (
                              <option key={st} value={st}>
                                {STAGE_LABELS_MN[st]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenScheduleMeeting(contact)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Уулзалт товлох</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Sub-view 2: Scheduled Meetings */}
      {subTab === 'meetings' && (
        <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {filteredMeetings.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-slate-900">Товлосон уулзалт олдсонгүй</p>
              <button
                type="button"
                onClick={() => onOpenScheduleMeeting()}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-amber-700 cursor-pointer"
              >
                + Шинэ уулзалт товлох
              </button>
            </div>
          ) : (
            filteredMeetings.map((mtg) => (
              <div
                key={mtg.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {mtg.scheduledAt.replace('T', ' ')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{MEETING_FORMAT_LABELS_MN[mtg.format]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ROLE_LABELS_MN[mtg.roleType]}</span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">
                    {mtg.contactName} — {mtg.companyName}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed">{mtg.agenda}</p>

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                    <span>Байршил: {mtg.locationOrLink}</span>
                    {mtg.linkedItemTitle && (
                      <span className="text-amber-800 font-medium">
                        Холбосон ажил: {mtg.linkedItemTitle}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <select
                    value={mtg.status}
                    onChange={(e) =>
                      void onUpdateMeetingStatus(mtg.id, e.target.value as MeetingStatus)
                    }
                    aria-label="Уулзалтын төлөв"
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-amber-600"
                  >
                    {(Object.keys(MEETING_STATUS_LABELS_MN) as MeetingStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {MEETING_STATUS_LABELS_MN[st]}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      downloadMeetingIcs({
                        id: mtg.id,
                        title: `Уул уурхайн бирж B2B уулзалт: ${mtg.companyName}`,
                        description: mtg.agenda,
                        location: mtg.locationOrLink,
                        scheduledAt: mtg.scheduledAt,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>.ics татах</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
