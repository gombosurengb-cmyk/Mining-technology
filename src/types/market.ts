export type EquipmentCategory =
  | 'excavator'
  | 'haul_truck'
  | 'bulldozer'
  | 'drill_rig'
  | 'wheel_loader'
  | 'crusher';

export type TransactionType = 'sale' | 'lease' | 'order';
export type EquipmentCondition = 'new' | 'refurbished' | 'used';
export type DemandUrgency = 'urgent' | 'planned';

export interface EquipmentSpecs {
  enginePowerKw: number;
  operatingWeightTons: number;
  capacityLabel: string;
  fuelSystem: string;
}

export interface EquipmentListing {
  id: string;
  title: string;
  brand: string;
  model: string;
  category: EquipmentCategory;
  transactionType: TransactionType;
  condition: EquipmentCondition;
  year: number;
  hoursUsed: number;
  priceUsd: number;
  leaseMonthlyUsd?: number;
  marketBenchmarkUsd: number;
  region: string;
  leadTimeDays: number;
  quantityAvailable: number;
  supplierName: string;
  supplierVerified: boolean;
  specs: EquipmentSpecs;
  imageUrl: string;
  createdAt: string;
}

export interface DemandRequest {
  id: string;
  title: string;
  category: EquipmentCategory;
  transactionType: 'sale' | 'lease';
  quantityNeeded: number;
  budgetMaxUsd: number;
  region: string;
  mineType: string;
  urgency: DemandUrgency;
  targetDeliveryDate: string;
  requesterCompany: string;
  preferredBrands: string[];
  notes: string;
  proposalsCount: number;
  status: 'open' | 'matched';
  createdAt: string;
}

export interface RfqInquiry {
  id: string;
  targetType: 'listing' | 'demand';
  targetId: string;
  targetTitle: string;
  companyName: string;
  contactPerson: string;
  phoneOrEmail: string;
  quantity: number;
  proposedPriceUsd?: number;
  message: string;
  createdAt: string;
}

export interface QuarterlyTrendPoint {
  quarter: string;
  demandUnits: number;
  supplyUnits: number;
  marketValueMUsd: number;
  newPriceIndex: number;
  usedPriceIndex: number;
}

export interface CategoryMarketMetric {
  category: EquipmentCategory;
  labelMn: string;
  demandUnits: number;
  supplyUnits: number;
  avgPriceUsd: number;
  avgLeadTimeDays: number;
  yoyGrowthPct: number;
}

export interface RegionalDemandMetric {
  region: string;
  keyMines: string;
  primaryMineral: string;
  activeDemandUnits: number;
  localSupplyUnits: number;
  importSharePct: number;
  avgTransportDays: number;
}

export interface OriginShareMetric {
  countryMn: string;
  topBrands: string;
  marketSharePct: number;
  avgLeadTimeDays: number;
  pricePosition: string;
}

export interface MarketOverviewPayload {
  quarterlyTrends: QuarterlyTrendPoint[];
  categoryMetrics: CategoryMarketMetric[];
  regionalMetrics: RegionalDemandMetric[];
  originShares: OriginShareMetric[];
}

export const CATEGORY_LABELS_MN: Record<EquipmentCategory, string> = {
  excavator: 'Экскаватор',
  haul_truck: 'Өөрөө буулгагч',
  bulldozer: 'Бульдозер',
  drill_rig: 'Өрөмдлөгийн машин',
  wheel_loader: 'Дугуйт ачигч',
  crusher: 'Бутлуур ба шигшүүр',
};

export const CONDITION_LABELS_MN: Record<EquipmentCondition, string> = {
  new: 'Шинэ',
  refurbished: 'Сэргээн засварласан',
  used: 'Ашигласан',
};

export const TRANSACTION_LABELS_MN: Record<TransactionType, string> = {
  sale: 'Худалдах',
  lease: 'Түрээслэх',
  order: 'Захиалгаар нийлүүлэх',
};

export const REGIONS_MN = [
  'Өмнөговь',
  'Дорноговь',
  'Орхон',
  'Сэлэнгэ',
  'Төв',
  'Багануур',
  'Улаанбаатар',
  'Ховд',
] as const;

export type B2BStakeholderRole =
  | 'procurement_manager'
  | 'chief_engineer'
  | 'maintenance_head'
  | 'contractor';

export type B2BPipelineStage =
  | 'new'
  | 'contacted'
  | 'meeting_scheduled'
  | 'proposal_sent'
  | 'negotiating';

export interface B2BContact {
  id: string;
  fullName: string;
  jobTitle: string;
  roleType: B2BStakeholderRole;
  companyName: string;
  region: string;
  phone: string;
  email: string;
  interestedCategories: EquipmentCategory[];
  preferredDirection: 'buy' | 'lease' | 'supply' | 'service';
  fleetSizeLabel: string;
  stage: B2BPipelineStage;
  notes: string;
  createdAt: string;
}

export type MeetingFormat = 'site_visit' | 'office' | 'video';
export type MeetingStatus = 'scheduled' | 'completed' | 'cancelled';

export interface B2BMeeting {
  id: string;
  contactId: string;
  contactName: string;
  companyName: string;
  roleType: B2BStakeholderRole;
  scheduledAt: string; // ISO local datetime string YYYY-MM-DDTHH:mm
  format: MeetingFormat;
  locationOrLink: string;
  linkedItemType?: 'listing' | 'demand';
  linkedItemId?: string;
  linkedItemTitle?: string;
  agenda: string;
  status: MeetingStatus;
  createdAt: string;
}

export interface CurrencyRatePoint {
  code: 'USD' | 'CNY' | 'EUR';
  nameMn: string;
  rateMnt: number;
  rateDate: string;
}

export interface MacroIndicatorPoint {
  code: string;
  labelMn: string;
  value: number;
  unit: string;
  year: string;
  source: string;
}

export interface MineWeatherPoint {
  siteName: string;
  region: string;
  temperatureC: number;
  windSpeedKmh: number;
  coldPackageAlert: boolean;
}

export interface MongoliaLiveFeed {
  lastSyncedAt: string;
  nextSyncMinutes: number;
  sources: string[];
  currencies: CurrencyRatePoint[];
  macroIndicators: MacroIndicatorPoint[];
  mineWeather: MineWeatherPoint[];
  syncStatus: 'live' | 'cached';
}

export const ROLE_LABELS_MN: Record<B2BStakeholderRole, string> = {
  procurement_manager: 'Худалдан авалтын менежер',
  chief_engineer: 'Ерөнхий / Механик инженер',
  maintenance_head: 'Засвар үйлчилгээний удирдлага',
  contractor: 'Гүйцэтгэгч / Туслан гүйцэтгэгч',
};

export const STAGE_LABELS_MN: Record<B2BPipelineStage, string> = {
  new: 'Шинэ харилцагч',
  contacted: 'Холбоо тогтоосон',
  meeting_scheduled: 'Уулзалт товлосон',
  proposal_sent: 'Санал илгээсэн',
  negotiating: 'Гэрээ хэлэлцээр',
};

export const MEETING_FORMAT_LABELS_MN: Record<MeetingFormat, string> = {
  site_visit: 'Уурхайн талбайд',
  office: 'Оффист уулзах',
  video: 'Онлайн уулзалт',
};

export const MEETING_STATUS_LABELS_MN: Record<MeetingStatus, string> = {
  scheduled: 'Товлосон',
  completed: 'Амжилттай болсон',
  cancelled: 'Цуцалсан',
};

