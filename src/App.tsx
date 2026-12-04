import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  ClipboardList,
  FileText,
  Layers,
  Menu,
  Plus,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type {
  B2BContact,
  B2BMeeting,
  B2BPipelineStage,
  DemandRequest,
  EquipmentCategory,
  EquipmentListing,
  MarketOverviewPayload,
  MeetingStatus,
  MongoliaLiveFeed,
  RfqInquiry,
} from './types/market.ts';
import { INITIAL_MONGOLIA_FEED } from './data/marketSeed.ts';
import { MarketOverviewView } from './components/MarketOverviewView.tsx';
import { SupplyMarketplaceView } from './components/SupplyMarketplaceView.tsx';
import { DemandBoardView } from './components/DemandBoardView.tsx';
import { AnalyticsView } from './components/AnalyticsView.tsx';
import { B2BCrmView } from './components/B2BCrmView.tsx';
import {
  CreateDemandModal,
  CreateListingModal,
  ListingDetailModal,
  RfqHistoryModal,
  SubmitProposalModal,
} from './components/Modals.tsx';
import {
  formatMongoliaDateTime,
} from './utils/formatters.ts';
import {
  ContactMatchDrawer,
  CreateContactModal,
  ScheduleMeetingModal,
} from './components/CrmModals.tsx';

type ActiveTab = 'overview' | 'supply' | 'demand' | 'crm' | 'analytics';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Зах зээлийн тойм', icon: BarChart3 },
  { id: 'supply', label: 'Нийлүүлэлтийн бирж', icon: Layers },
  { id: 'demand', label: 'Эрэлт ба Тендер', icon: ClipboardList },
  { id: 'crm', label: 'B2B Харилцагчийн бааз', icon: Users },
  { id: 'analytics', label: 'Үнийн индекс ба Тооцоолуур', icon: TrendingUp },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [supplyCategoryFilter, setSupplyCategoryFilter] = useState<EquipmentCategory | 'all'>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [overview, setOverview] = useState<MarketOverviewPayload | null>(null);
  const [mongoliaFeed, setMongoliaFeed] = useState<MongoliaLiveFeed>(INITIAL_MONGOLIA_FEED);
  const [feedSyncing, setFeedSyncing] = useState(false);

  const [listings, setListings] = useState<EquipmentListing[]>([]);
  const [demands, setDemands] = useState<DemandRequest[]>([]);
  const [rfqs, setRfqs] = useState<RfqInquiry[]>([]);
  const [contacts, setContacts] = useState<B2BContact[]>([]);
  const [meetings, setMeetings] = useState<B2BMeeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Modal states
  const [selectedListing, setSelectedListing] = useState<EquipmentListing | null>(null);
  const [selectedDemand, setSelectedDemand] = useState<DemandRequest | null>(null);
  const [showCreateListing, setShowCreateListing] = useState(false);
  const [showCreateDemand, setShowCreateDemand] = useState(false);
  const [showRfqHistory, setShowRfqHistory] = useState(false);

  // CRM Modal states
  const [showCreateContact, setShowCreateContact] = useState(false);
  const [inspectedContact, setInspectedContact] = useState<B2BContact | null>(null);
  const [meetingModalState, setMeetingModalState] = useState<{
    open: boolean;
    contact?: B2BContact | null;
    linkedItem?: { type: 'listing' | 'demand'; id: string; title: string } | null;
  }>({ open: false });

  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3500);
  }, []);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [ovRes, feedRes, listRes, demRes, rfqRes, crmRes, mtgRes] = await Promise.all([
        fetch('/api/market-overview'),
        fetch('/api/mongolia-feed'),
        fetch('/api/listings'),
        fetch('/api/demands'),
        fetch('/api/rfqs'),
        fetch('/api/contacts'),
        fetch('/api/meetings'),
      ]);

      if (!ovRes.ok || !listRes.ok || !demRes.ok || !rfqRes.ok || !crmRes.ok || !mtgRes.ok) {
        throw new Error('Зах зээлийн мэдээлэл татахад алдаа гарлаа.');
      }

      const [ovData, listData, demData, rfqData, crmData, mtgData] = await Promise.all([
        ovRes.json() as Promise<MarketOverviewPayload>,
        listRes.json() as Promise<EquipmentListing[]>,
        demRes.json() as Promise<DemandRequest[]>,
        rfqRes.json() as Promise<RfqInquiry[]>,
        crmRes.json() as Promise<B2BContact[]>,
        mtgRes.json() as Promise<B2BMeeting[]>,
      ]);

      if (feedRes.ok) {
        const feedData = (await feedRes.json()) as MongoliaLiveFeed;
        setMongoliaFeed(feedData);
      }

      setOverview(ovData);
      setListings(listData);
      setDemands(demData);
      setRfqs(rfqData);
      setContacts(crmData);
      setMeetings(mtgData);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Сервертэй холбогдож чадсангүй.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAllData();

    // Auto-poll Mongolia live feed every 5 minutes in browser
    const interval = setInterval(() => {
      void fetch('/api/mongolia-feed')
        .then((res) => (res.ok ? (res.json() as Promise<MongoliaLiveFeed>) : null))
        .then((data) => {
          if (data) setMongoliaFeed(data);
        })
        .catch(() => {});
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [fetchAllData]);

  const handleSyncMongoliaFeed = async () => {
    setFeedSyncing(true);
    try {
      const res = await fetch('/api/mongolia-feed/sync', { method: 'POST' });
      if (res.ok) {
        const fresh = (await res.json()) as MongoliaLiveFeed;
        setMongoliaFeed(fresh);
        showToast('Монгол Улсын ханш, макро болон цаг агаарын дата шинэчлэгдлээ.');
      }
    } finally {
      setFeedSyncing(false);
    }
  };

  const handleCreateListing = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/listings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Нийлүүлэлт нэмэхэд алдаа гарлаа.');
    }
    const created = (await res.json()) as EquipmentListing;
    setListings((prev) => [created, ...prev]);
    const ovRes = await fetch('/api/market-overview');
    if (ovRes.ok) {
      setOverview((await ovRes.json()) as MarketOverviewPayload);
    }
    setActiveTab('supply');
    showToast('Шинэ нийлүүлэлтийн зар амжилттай бүртгэгдлээ.');
  };

  const handleCreateDemand = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/demands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Эрэлтийн зар нэмэхэд алдаа гарлаа.');
    }
    const created = (await res.json()) as DemandRequest;
    setDemands((prev) => [created, ...prev]);
    const ovRes = await fetch('/api/market-overview');
    if (ovRes.ok) {
      setOverview((await ovRes.json()) as MarketOverviewPayload);
    }
    setActiveTab('demand');
    showToast('Эрэлтийн зар амжилттай нийтлэгдлээ.');
  };

  const handleSubmitRfq = async (payload: Omit<RfqInquiry, 'id' | 'createdAt'>) => {
    const res = await fetch('/api/rfqs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Хүсэлт илгээхэд алдаа гарлаа.');
    }
    const created = (await res.json()) as RfqInquiry;
    setRfqs((prev) => [created, ...prev]);
    if (created.targetType === 'demand') {
      setDemands((prev) =>
        prev.map((d) =>
          d.id === created.targetId ? { ...d, proposalsCount: d.proposalsCount + 1 } : d
        )
      );
      showToast('Нийлүүлэх санал амжилттай илгээгдлээ.');
    } else {
      showToast('Үнийн санал авах хүсэлт илгээгдлээ.');
    }
  };

  const handleCreateContact = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Харилцагч бүртгэхэд алдаа гарлаа.');
    }
    const created = (await res.json()) as B2BContact;
    setContacts((prev) => [created, ...prev]);
    showToast('Шинэ B2B харилцагч баазад нэмэгдлээ.');
  };

  const handleUpdateContactStage = async (contactId: string, stage: B2BPipelineStage) => {
    const res = await fetch(`/api/contacts/${contactId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage }),
    });
    if (res.ok) {
      const updated = (await res.json()) as B2BContact;
      setContacts((prev) => prev.map((c) => (c.id === contactId ? updated : c)));
      setInspectedContact((prev) => (prev?.id === contactId ? updated : prev));
      showToast('Харилцагчийн үе шат шинэчлэгдлээ.');
    }
  };

  const handleScheduleMeeting = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/meetings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Уулзалт товлоход алдаа гарлаа.');
    }
    const data = (await res.json()) as { meeting: B2BMeeting; contact: B2BContact };
    setMeetings((prev) => [data.meeting, ...prev]);
    setContacts((prev) => {
      const exists = prev.some((c) => c.id === data.contact.id);
      if (!exists) return [data.contact, ...prev];
      return prev.map((c) =>
        c.id === data.contact.id && (c.stage === 'new' || c.stage === 'contacted')
          ? { ...c, stage: 'meeting_scheduled' }
          : c
      );
    });
    setActiveTab('crm');
    showToast('Шинэ уулзалт амжилттай товлогдлоо.');
  };

  const handleUpdateMeetingStatus = async (meetingId: string, status: MeetingStatus) => {
    const res = await fetch(`/api/meetings/${meetingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated = (await res.json()) as B2BMeeting;
      setMeetings((prev) => prev.map((m) => (m.id === meetingId ? updated : m)));
      showToast('Уулзалтын төлөв шинэчлэгдлээ.');
    }
  };

  const usdRateMnt =
    mongoliaFeed.currencies.find((c) => c.code === 'USD')?.rateMnt ?? 3611.5;

  const activeNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-base font-extrabold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0 cursor-pointer"
          >
            Уул уурхайн бирж
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Үндсэн цэс">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-md transition-colors text-left cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2.5">
          <div className="px-1 text-[11px] text-slate-500">
            <span>Шинэчилсэн: </span>
            <span className="font-mono tabular-nums text-slate-700">
              {formatMongoliaDateTime(mongoliaFeed.lastSyncedAt)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowRfqHistory(true)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Илгээсэн саналууд</span>
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">{rfqs.length}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-slate-900/40 flex">
          <div className="w-72 bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-extrabold tracking-tight text-slate-900 font-display">
                Уул уурхайн бирж
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Цэс хаах"
                className="p-2 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-md ${
                      isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowRfqHistory(true);
                }}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md"
              >
                <span>Илгээсэн саналууд</span>
                <span className="font-mono tabular-nums font-semibold">{rfqs.length}</span>
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Цэс нээх"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Уул уурхайн бирж</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{activeNav.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowCreateDemand(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Эрэлт зарлах</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCreateListing(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-700 rounded-md hover:bg-amber-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Нийлүүлэлт бүртгэх</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1360px] w-full mx-auto">
          {loading ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((idx) => (
                  <div key={idx} className="h-28 bg-white border border-slate-200 rounded-lg animate-pulse" />
                ))}
              </div>
              <div className="h-80 bg-white border border-slate-200 rounded-lg animate-pulse" />
              <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
            </div>
          ) : loadError || !overview ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <p className="text-sm font-medium text-red-700">{loadError || 'Өгөгдөл олдсонгүй.'}</p>
              <button
                type="button"
                onClick={() => void fetchAllData()}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
              >
                Дахин оролдох
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <MarketOverviewView
                  overview={overview}
                  mongoliaFeed={mongoliaFeed}
                  feedSyncing={feedSyncing}
                  onSyncFeed={() => void handleSyncMongoliaFeed()}
                  listings={listings}
                  demands={demands}
                  onNavigateToSupply={(cat) => {
                    setSupplyCategoryFilter(cat ?? 'all');
                    setActiveTab('supply');
                  }}
                  onNavigateToDemand={() => setActiveTab('demand')}
                />
              )}

              {activeTab === 'supply' && (
                <SupplyMarketplaceView
                  listings={listings}
                  usdRateMnt={usdRateMnt}
                  initialCategory={supplyCategoryFilter}
                  onCategorySync={setSupplyCategoryFilter}
                  onSelectListing={setSelectedListing}
                  onOpenCreateListing={() => setShowCreateListing(true)}
                />
              )}

              {activeTab === 'demand' && (
                <DemandBoardView
                  demands={demands}
                  onSubmitProposal={setSelectedDemand}
                  onOpenCreateDemand={() => setShowCreateDemand(true)}
                />
              )}

              {activeTab === 'crm' && (
                <B2BCrmView
                  contacts={contacts}
                  meetings={meetings}
                  listings={listings}
                  demands={demands}
                  onOpenCreateContact={() => setShowCreateContact(true)}
                  onOpenScheduleMeeting={(contact) =>
                    setMeetingModalState({ open: true, contact: contact ?? null, linkedItem: null })
                  }
                  onInspectContact={setInspectedContact}
                  onUpdateContactStage={handleUpdateContactStage}
                  onUpdateMeetingStatus={handleUpdateMeetingStatus}
                />
              )}

              {activeTab === 'analytics' && <AnalyticsView overview={overview} />}
            </>
          )}
        </main>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-md shadow-lg">
          {toastMessage}
        </div>
      )}

      {/* Modals */}
      {selectedListing && (
        <ListingDetailModal
          listing={selectedListing}
          onClose={() => setSelectedListing(null)}
          onSubmitRfq={handleSubmitRfq}
        />
      )}

      {selectedDemand && (
        <SubmitProposalModal
          demand={selectedDemand}
          onClose={() => setSelectedDemand(null)}
          onSubmitRfq={handleSubmitRfq}
        />
      )}

      {showCreateListing && (
        <CreateListingModal
          onClose={() => setShowCreateListing(false)}
          onCreate={handleCreateListing}
        />
      )}

      {showCreateDemand && (
        <CreateDemandModal
          onClose={() => setShowCreateDemand(false)}
          onCreate={handleCreateDemand}
        />
      )}

      {showRfqHistory && (
        <RfqHistoryModal rfqs={rfqs} onClose={() => setShowRfqHistory(false)} />
      )}

      {showCreateContact && (
        <CreateContactModal
          onClose={() => setShowCreateContact(false)}
          onCreate={handleCreateContact}
        />
      )}

      {inspectedContact && (
        <ContactMatchDrawer
          contact={inspectedContact}
          listings={listings}
          demands={demands}
          onClose={() => setInspectedContact(null)}
          onUpdateStage={handleUpdateContactStage}
          onScheduleWithMatch={(contact, linkedItem) => {
            setInspectedContact(null);
            setMeetingModalState({ open: true, contact, linkedItem: linkedItem ?? null });
          }}
        />
      )}

      {meetingModalState.open && (
        <ScheduleMeetingModal
          contacts={contacts}
          listings={listings}
          demands={demands}
          preselectedContact={meetingModalState.contact}
          prelinkedItem={meetingModalState.linkedItem}
          onClose={() => setMeetingModalState({ open: false })}
          onSchedule={handleScheduleMeeting}
        />
      )}
    </div>
  );
}
