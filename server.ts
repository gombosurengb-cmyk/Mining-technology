import fs from 'fs';
import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  EQUIPMENT_IMAGES,
  INITIAL_B2B_CONTACTS,
  INITIAL_B2B_MEETINGS,
  INITIAL_DEMANDS,
  INITIAL_LISTINGS,
  INITIAL_MARKET_OVERVIEW,
  INITIAL_MONGOLIA_FEED,
  INITIAL_RFQS,
} from './src/data/marketSeed.ts';
import type {
  B2BContact,
  B2BMeeting,
  B2BPipelineStage,
  B2BStakeholderRole,
  CurrencyRatePoint,
  DemandRequest,
  EquipmentCategory,
  EquipmentListing,
  MacroIndicatorPoint,
  MarketOverviewPayload,
  MeetingStatus,
  MineWeatherPoint,
  MongoliaLiveFeed,
  RfqInquiry,
} from './src/types/market.ts';

interface PlatformStore {
  overview: MarketOverviewPayload;
  listings: EquipmentListing[];
  demands: DemandRequest[];
  rfqs: RfqInquiry[];
  contacts: B2BContact[];
  meetings: B2BMeeting[];
}

const DATA_FILE = '/tmp/huderindex_market_store.json';

function createInitialStore(): PlatformStore {
  return {
    overview: structuredClone(INITIAL_MARKET_OVERVIEW),
    listings: structuredClone(INITIAL_LISTINGS),
    demands: structuredClone(INITIAL_DEMANDS),
    rfqs: structuredClone(INITIAL_RFQS),
    contacts: structuredClone(INITIAL_B2B_CONTACTS),
    meetings: structuredClone(INITIAL_B2B_MEETINGS),
  };
}

function loadStore(): PlatformStore {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PlatformStore>;
      if (parsed && Array.isArray(parsed.listings) && Array.isArray(parsed.demands)) {
        return {
          overview: parsed.overview ?? structuredClone(INITIAL_MARKET_OVERVIEW),
          listings: parsed.listings,
          demands: parsed.demands,
          rfqs: Array.isArray(parsed.rfqs) ? parsed.rfqs : structuredClone(INITIAL_RFQS),
          contacts: Array.isArray(parsed.contacts)
            ? parsed.contacts
            : structuredClone(INITIAL_B2B_CONTACTS),
          meetings: Array.isArray(parsed.meetings)
            ? parsed.meetings
            : structuredClone(INITIAL_B2B_MEETINGS),
        };
      }
    }
  } catch {
    // Fall back to fresh seed store if temp file is unreadable
  }
  return createInitialStore();
}

function saveStore(store: PlatformStore): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch {
    // Ignore disk write failure in read-only sandboxes
  }
}

const VALID_CATEGORIES = new Set<EquipmentCategory>([
  'excavator',
  'haul_truck',
  'bulldozer',
  'drill_rig',
  'wheel_loader',
  'crusher',
]);

const VALID_ROLES = new Set<B2BStakeholderRole>([
  'procurement_manager',
  'chief_engineer',
  'maintenance_head',
  'contractor',
]);

const VALID_STAGES = new Set<B2BPipelineStage>([
  'new',
  'contacted',
  'meeting_scheduled',
  'proposal_sent',
  'negotiating',
]);

const VALID_MEETING_STATUSES = new Set<MeetingStatus>([
  'scheduled',
  'completed',
  'cancelled',
]);

const MINE_WEATHER_COORDS: Array<{
  siteName: string;
  region: string;
  lat: number;
  lon: number;
}> = [
  { siteName: 'Тавантолгой', region: 'Өмнөговь', lat: 43.65, lon: 105.48 },
  { siteName: 'Оюутолгой', region: 'Өмнөговь', lat: 43.01, lon: 106.84 },
  { siteName: 'Эрдэнэт', region: 'Орхон', lat: 49.03, lon: 104.04 },
  { siteName: 'Багануур', region: 'Төв / УБ', lat: 47.78, lon: 108.35 },
];

const WB_INDICATORS: Array<{ code: string; labelMn: string }> = [
  { code: 'NY.GDP.MKTP.KD.ZG', labelMn: 'Монгол Улсын ДНБ-ий өсөлт' },
  { code: 'NY.GDP.MINR.RT.ZS', labelMn: 'Эрдэс баялгийн орлого / ДНБ' },
  { code: 'NV.IND.TOTL.ZS', labelMn: 'Аж үйлдвэрийн салбар / ДНБ' },
  { code: 'NE.IMP.GNFS.ZS', labelMn: 'Нийт импорт / ДНБ-ий харьцаа' },
];

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchMongoliaLiveFeed(current: MongoliaLiveFeed): Promise<MongoliaLiveFeed> {
  let updatedAny = false;
  let currencies: CurrencyRatePoint[] = [...current.currencies];
  let macroIndicators: MacroIndicatorPoint[] = [...current.macroIndicators];
  let mineWeather: MineWeatherPoint[] = [...current.mineWeather];

  // 1. Fetch Mongolbank official rates via monxansh API
  interface MonxanshItem {
    code: string;
    rate_date?: string;
    rate_float?: number;
  }
  const monxanshData = await fetchJsonWithTimeout<MonxanshItem[]>(
    'https://monxansh.appspot.com/xansh.json?currency=USD|CNY|EUR',
    5500
  );

  if (Array.isArray(monxanshData) && monxanshData.length > 0) {
    const mapName: Record<'USD' | 'CNY' | 'EUR', string> = {
      USD: 'АНУ-ын доллар',
      CNY: 'БНХАУ-ын юань',
      EUR: 'Евро',
    };
    const nextCurrencies: CurrencyRatePoint[] = [];
    for (const code of ['USD', 'CNY', 'EUR'] as const) {
      const found = monxanshData.find((item) => item.code === code && typeof item.rate_float === 'number');
      if (found && found.rate_float) {
        nextCurrencies.push({
          code,
          nameMn: mapName[code],
          rateMnt: Number(found.rate_float.toFixed(2)),
          rateDate: found.rate_date ?? new Date().toISOString().slice(0, 10),
        });
      }
    }
    if (nextCurrencies.length > 0) {
      currencies = nextCurrencies;
      updatedAny = true;
    }
  } else {
    // Fallback to open.er-api.com if monxansh is unreachable
    interface ErApiRes {
      rates?: Record<string, number>;
    }
    const erData = await fetchJsonWithTimeout<ErApiRes>('https://open.er-api.com/v6/latest/USD', 5500);
    if (erData?.rates?.MNT) {
      const usdToMnt = erData.rates.MNT;
      const usdToCny = erData.rates.CNY || 7.2;
      const usdToEur = erData.rates.EUR || 0.92;
      const today = new Date().toISOString().slice(0, 10);
      currencies = [
        { code: 'USD', nameMn: 'АНУ-ын доллар', rateMnt: Number(usdToMnt.toFixed(2)), rateDate: today },
        { code: 'CNY', nameMn: 'БНХАУ-ын юань', rateMnt: Number((usdToMnt / usdToCny).toFixed(2)), rateDate: today },
        { code: 'EUR', nameMn: 'Евро', rateMnt: Number((usdToMnt / usdToEur).toFixed(2)), rateDate: today },
      ];
      updatedAny = true;
    }
  }

  // 2. Fetch World Bank Mongolia macro indicators
  type WbResponse = [unknown, Array<{ date: string; value: number | null }>];
  const wbResults = await Promise.all(
    WB_INDICATORS.map(async (ind) => {
      const data = await fetchJsonWithTimeout<WbResponse>(
        `https://api.worldbank.org/v2/country/MNG/indicator/${ind.code}?format=json&per_page=5`,
        6500
      );
      if (Array.isArray(data) && Array.isArray(data[1])) {
        const latest = data[1].find((row) => typeof row.value === 'number');
        if (latest && typeof latest.value === 'number') {
          return {
            code: ind.code,
            labelMn: ind.labelMn,
            value: Number(latest.value.toFixed(1)),
            unit: '%',
            year: latest.date,
            source: 'Дэлхийн Банк',
          } satisfies MacroIndicatorPoint;
        }
      }
      return null;
    })
  );
  const validWb = wbResults.filter((item): item is MacroIndicatorPoint => item !== null);
  if (validWb.length > 0) {
    macroIndicators = validWb;
    updatedAny = true;
  }

  // 3. Fetch real-time weather across Mongolian mining hubs via Open-Meteo
  interface OpenMeteoRes {
    current?: {
      temperature_2m?: number;
      wind_speed_10m?: number;
    };
  }
  const weatherResults = await Promise.all(
    MINE_WEATHER_COORDS.map(async (site) => {
      const data = await fetchJsonWithTimeout<OpenMeteoRes>(
        `https://api.open-meteo.com/v1/forecast?latitude=${site.lat}&longitude=${site.lon}&current=temperature_2m,wind_speed_10m`,
        5500
      );
      if (data?.current && typeof data.current.temperature_2m === 'number') {
        const temp = Number(data.current.temperature_2m.toFixed(1));
        const wind = Number((data.current.wind_speed_10m ?? 0).toFixed(1));
        return {
          siteName: site.siteName,
          region: site.region,
          temperatureC: temp,
          windSpeedKmh: wind,
          coldPackageAlert: temp <= -20,
        } satisfies MineWeatherPoint;
      }
      return null;
    })
  );
  const validWeather = weatherResults.filter((w): w is MineWeatherPoint => w !== null);
  if (validWeather.length > 0) {
    mineWeather = validWeather;
    updatedAny = true;
  }

  return {
    lastSyncedAt: new Date().toISOString(),
    nextSyncMinutes: 15,
    sources: ['Монголбанк (Ханш)', 'Дэлхийн Банк (MNG макро)', 'Open-Meteo (Уурхайн цаг агаар)'],
    currencies,
    macroIndicators,
    mineWeather,
    syncStatus: updatedAny ? 'live' : 'cached',
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  let store = loadStore();
  let mongoliaFeed: MongoliaLiveFeed = structuredClone(INITIAL_MONGOLIA_FEED);

  // Initial background fetch + continuous 15-minute refresh for Mongolia live data
  void fetchMongoliaLiveFeed(mongoliaFeed).then((fresh) => {
    mongoliaFeed = fresh;
  });
  setInterval(() => {
    void fetchMongoliaLiveFeed(mongoliaFeed).then((fresh) => {
      mongoliaFeed = fresh;
    });
  }, 15 * 60 * 1000);

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/mongolia-feed', (_req, res) => {
    res.json(mongoliaFeed);
  });

  app.post('/api/mongolia-feed/sync', async (_req, res) => {
    mongoliaFeed = await fetchMongoliaLiveFeed(mongoliaFeed);
    res.json(mongoliaFeed);
  });

  app.get('/api/market-overview', (_req, res) => {
    const dynamicCategories = store.overview.categoryMetrics.map((metric) => {
      const extraListings = store.listings
        .filter((item) => item.category === metric.category)
        .slice(INITIAL_LISTINGS.filter((i) => i.category === metric.category).length);
      const extraDemands = store.demands
        .filter((item) => item.category === metric.category)
        .slice(INITIAL_DEMANDS.filter((i) => i.category === metric.category).length);

      const addedSupply = extraListings.reduce((sum, item) => sum + item.quantityAvailable, 0);
      const addedDemand = extraDemands.reduce((sum, item) => sum + item.quantityNeeded, 0);

      return {
        ...metric,
        supplyUnits: metric.supplyUnits + addedSupply,
        demandUnits: metric.demandUnits + addedDemand,
      };
    });

    res.json({
      ...store.overview,
      categoryMetrics: dynamicCategories,
    });
  });

  app.get('/api/listings', (_req, res) => {
    res.json(store.listings);
  });

  app.post('/api/listings', (req, res) => {
    const body = req.body as Partial<EquipmentListing>;
    if (
      !body.title?.trim() ||
      !body.brand?.trim() ||
      !body.category ||
      !VALID_CATEGORIES.has(body.category) ||
      !body.region?.trim() ||
      !body.supplierName?.trim() ||
      typeof body.priceUsd !== 'number' ||
      body.priceUsd <= 0
    ) {
      res.status(400).json({ error: 'Тоног төхөөрөмжийн үндсэн мэдээлэл дутуу эсвэл буруу байна.' });
      return;
    }

    const newListing: EquipmentListing = {
      id: `eq-${Date.now().toString(36)}`,
      title: body.title.trim(),
      brand: body.brand.trim(),
      model: (body.model ?? 'Стандарт загвар').trim(),
      category: body.category,
      transactionType:
        body.transactionType === 'lease' || body.transactionType === 'order' ? body.transactionType : 'sale',
      condition: body.condition === 'used' || body.condition === 'refurbished' ? body.condition : 'new',
      year: Number(body.year) || 2026,
      hoursUsed: Math.max(0, Number(body.hoursUsed) || 0),
      priceUsd: Math.round(body.priceUsd),
      leaseMonthlyUsd: body.leaseMonthlyUsd ? Math.round(Number(body.leaseMonthlyUsd)) : undefined,
      marketBenchmarkUsd: Math.round(body.priceUsd * 1.04),
      region: body.region.trim(),
      leadTimeDays: Math.max(1, Number(body.leadTimeDays) || 14),
      quantityAvailable: Math.max(1, Number(body.quantityAvailable) || 1),
      supplierName: body.supplierName.trim(),
      supplierVerified: Boolean(body.supplierVerified),
      specs: {
        enginePowerKw: Number(body.specs?.enginePowerKw) || 450,
        operatingWeightTons: Number(body.specs?.operatingWeightTons) || 65,
        capacityLabel: body.specs?.capacityLabel?.trim() || 'Стандарт багтаамж',
        fuelSystem: body.specs?.fuelSystem?.trim() || 'Дизель Tier 3/4',
      },
      imageUrl: EQUIPMENT_IMAGES[body.category] ?? '',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    store.listings = [newListing, ...store.listings];
    saveStore(store);
    res.status(201).json(newListing);
  });

  app.get('/api/demands', (_req, res) => {
    res.json(store.demands);
  });

  app.post('/api/demands', (req, res) => {
    const body = req.body as Partial<DemandRequest>;
    if (
      !body.title?.trim() ||
      !body.category ||
      !VALID_CATEGORIES.has(body.category) ||
      !body.region?.trim() ||
      !body.requesterCompany?.trim() ||
      typeof body.budgetMaxUsd !== 'number' ||
      body.budgetMaxUsd <= 0
    ) {
      res.status(400).json({ error: 'Эрэлтийн зарын мэдээлэл дутуу эсвэл буруу байна.' });
      return;
    }

    const newDemand: DemandRequest = {
      id: `dm-${Date.now().toString(36)}`,
      title: body.title.trim(),
      category: body.category,
      transactionType: body.transactionType === 'lease' ? 'lease' : 'sale',
      quantityNeeded: Math.max(1, Number(body.quantityNeeded) || 1),
      budgetMaxUsd: Math.round(body.budgetMaxUsd),
      region: body.region.trim(),
      mineType: body.mineType?.trim() || 'Нүүрсний ил уурхай',
      urgency: body.urgency === 'urgent' ? 'urgent' : 'planned',
      targetDeliveryDate: body.targetDeliveryDate?.trim() || '2027-02-28',
      requesterCompany: body.requesterCompany.trim(),
      preferredBrands:
        Array.isArray(body.preferredBrands) && body.preferredBrands.length > 0
          ? body.preferredBrands
          : ['Хязгаарлахгүй'],
      notes: body.notes?.trim() || 'Техникийн бүрэн үзүүлэлт болон баталгаат хугацааны санал ирүүлнэ үү.',
      proposalsCount: 0,
      status: 'open',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    store.demands = [newDemand, ...store.demands];
    saveStore(store);
    res.status(201).json(newDemand);
  });

  app.get('/api/rfqs', (_req, res) => {
    res.json(store.rfqs);
  });

  app.post('/api/rfqs', (req, res) => {
    const body = req.body as Partial<RfqInquiry>;
    if (
      !body.targetId?.trim() ||
      !body.targetTitle?.trim() ||
      !body.companyName?.trim() ||
      !body.contactPerson?.trim() ||
      !body.phoneOrEmail?.trim()
    ) {
      res.status(400).json({ error: 'Холбоо барих болон байгууллагын мэдээллээ бүрэн оруулна уу.' });
      return;
    }

    const newRfq: RfqInquiry = {
      id: `rfq-${Date.now().toString(36)}`,
      targetType: body.targetType === 'demand' ? 'demand' : 'listing',
      targetId: body.targetId.trim(),
      targetTitle: body.targetTitle.trim(),
      companyName: body.companyName.trim(),
      contactPerson: body.contactPerson.trim(),
      phoneOrEmail: body.phoneOrEmail.trim(),
      quantity: Math.max(1, Number(body.quantity) || 1),
      proposedPriceUsd: body.proposedPriceUsd ? Math.round(Number(body.proposedPriceUsd)) : undefined,
      message: body.message?.trim() || '',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    if (newRfq.targetType === 'demand') {
      store.demands = store.demands.map((demand) =>
        demand.id === newRfq.targetId
          ? { ...demand, proposalsCount: demand.proposalsCount + 1 }
          : demand
      );
    }

    store.rfqs = [newRfq, ...store.rfqs];
    saveStore(store);
    res.status(201).json(newRfq);
  });

  // B2B CRM Contacts Routes
  app.get('/api/contacts', (_req, res) => {
    res.json(store.contacts);
  });

  app.post('/api/contacts', (req, res) => {
    const body = req.body as Partial<B2BContact>;
    if (
      !body.fullName?.trim() ||
      !body.companyName?.trim() ||
      !body.roleType ||
      !VALID_ROLES.has(body.roleType) ||
      !body.phone?.trim()
    ) {
      res.status(400).json({ error: 'Харилцагчийн нэр, байгууллага, албан тушаалын ангилал болон утас заавал оруулна уу.' });
      return;
    }

    const categories = Array.isArray(body.interestedCategories)
      ? body.interestedCategories.filter((c) => VALID_CATEGORIES.has(c))
      : [];

    const newContact: B2BContact = {
      id: `crm-${Date.now().toString(36)}`,
      fullName: body.fullName.trim(),
      jobTitle: body.jobTitle?.trim() || 'Хариуцсан мэргэжилтэн',
      roleType: body.roleType,
      companyName: body.companyName.trim(),
      region: body.region?.trim() || 'Өмнөговь',
      phone: body.phone.trim(),
      email: body.email?.trim() || '',
      interestedCategories: categories.length > 0 ? categories : ['excavator'],
      preferredDirection:
        body.preferredDirection === 'lease' ||
        body.preferredDirection === 'supply' ||
        body.preferredDirection === 'service'
          ? body.preferredDirection
          : 'buy',
      fleetSizeLabel: body.fleetSizeLabel?.trim() || 'Тодорхойлоогүй',
      stage: body.stage && VALID_STAGES.has(body.stage) ? body.stage : 'new',
      notes: body.notes?.trim() || '',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    store.contacts = [newContact, ...store.contacts];
    saveStore(store);
    res.status(201).json(newContact);
  });

  app.patch('/api/contacts/:id', (req, res) => {
    const { id } = req.params;
    const body = req.body as { stage?: B2BPipelineStage; notes?: string };
    const existing = store.contacts.find((c) => c.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Харилцагч олдсонгүй.' });
      return;
    }

    const updated: B2BContact = {
      ...existing,
      stage: body.stage && VALID_STAGES.has(body.stage) ? body.stage : existing.stage,
      notes: typeof body.notes === 'string' ? body.notes : existing.notes,
    };

    store.contacts = store.contacts.map((c) => (c.id === id ? updated : c));
    saveStore(store);
    res.json(updated);
  });

  // B2B Meetings Routes
  app.get('/api/meetings', (_req, res) => {
    res.json(store.meetings);
  });

  app.post('/api/meetings', (req, res) => {
    const body = req.body as Partial<B2BMeeting> & {
      newContact?: Partial<B2BContact>;
    };

    let targetContact = body.contactId
      ? store.contacts.find((c) => c.id === body.contactId)
      : undefined;

    if (!targetContact && body.newContact) {
      const nc = body.newContact;
      if (
        !nc.fullName?.trim() ||
        !nc.companyName?.trim() ||
        !nc.roleType ||
        !VALID_ROLES.has(nc.roleType) ||
        !nc.phone?.trim()
      ) {
        res.status(400).json({ error: 'Шинэ харилцагчийн нэр, компани, үүрэг болон утас дутуу байна.' });
        return;
      }

      const categories = Array.isArray(nc.interestedCategories)
        ? nc.interestedCategories.filter((c) => VALID_CATEGORIES.has(c))
        : [];

      targetContact = {
        id: `crm-${Date.now().toString(36)}`,
        fullName: nc.fullName.trim(),
        jobTitle: nc.jobTitle?.trim() || 'Хариуцсан удирдлага',
        roleType: nc.roleType,
        companyName: nc.companyName.trim(),
        region: nc.region?.trim() || 'Өмнөговь',
        phone: nc.phone.trim(),
        email: nc.email?.trim() || '',
        interestedCategories: categories.length > 0 ? categories : ['haul_truck'],
        preferredDirection:
          nc.preferredDirection === 'lease' ||
          nc.preferredDirection === 'supply' ||
          nc.preferredDirection === 'service'
            ? nc.preferredDirection
            : 'buy',
        fleetSizeLabel: nc.fleetSizeLabel?.trim() || 'Шинэ харилцагч',
        stage: 'meeting_scheduled',
        notes: nc.notes?.trim() || '',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      store.contacts = [targetContact, ...store.contacts];
    }

    if (!targetContact || !body.scheduledAt?.trim() || !body.agenda?.trim()) {
      res.status(400).json({ error: 'Уулзалтын харилцагч, огноо цаг болон хэлэлцэх асуудлыг оруулна уу.' });
      return;
    }

    const newMeeting: B2BMeeting = {
      id: `mtg-${Date.now().toString(36)}`,
      contactId: targetContact.id,
      contactName: targetContact.fullName,
      companyName: targetContact.companyName,
      roleType: targetContact.roleType,
      scheduledAt: body.scheduledAt.trim(),
      format:
        body.format === 'site_visit' || body.format === 'office' ? body.format : 'video',
      locationOrLink: body.locationOrLink?.trim() || 'Онлайн уулзалт',
      linkedItemType:
        body.linkedItemType === 'listing' || body.linkedItemType === 'demand'
          ? body.linkedItemType
          : undefined,
      linkedItemId: body.linkedItemId?.trim() || undefined,
      linkedItemTitle: body.linkedItemTitle?.trim() || undefined,
      agenda: body.agenda.trim(),
      status: 'scheduled',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    // Automatically advance contact pipeline stage when a meeting is booked
    store.contacts = store.contacts.map((c) =>
      c.id === targetContact!.id && (c.stage === 'new' || c.stage === 'contacted')
        ? { ...c, stage: 'meeting_scheduled' }
        : c
    );

    store.meetings = [newMeeting, ...store.meetings];
    saveStore(store);
    res.status(201).json({ meeting: newMeeting, contact: targetContact });
  });

  app.patch('/api/meetings/:id', (req, res) => {
    const { id } = req.params;
    const body = req.body as { status?: MeetingStatus };
    const existing = store.meetings.find((m) => m.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Уулзалт олдсонгүй.' });
      return;
    }

    const updated: B2BMeeting = {
      ...existing,
      status: body.status && VALID_MEETING_STATUSES.has(body.status) ? body.status : existing.status,
    };

    store.meetings = store.meetings.map((m) => (m.id === id ? updated : m));
    saveStore(store);
    res.json(updated);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
