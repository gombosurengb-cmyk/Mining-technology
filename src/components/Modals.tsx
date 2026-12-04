import { useState } from 'react';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import type {
  DemandRequest,
  DemandUrgency,
  EquipmentCategory,
  EquipmentCondition,
  EquipmentListing,
  RfqInquiry,
  TransactionType,
} from '../types/market.ts';
import {
  CATEGORY_LABELS_MN,
  CONDITION_LABELS_MN,
  REGIONS_MN,
  TRANSACTION_LABELS_MN,
} from '../types/market.ts';
import { formatNumber, formatUsd } from '../utils/formatters.ts';
import { EquipmentImage } from './EquipmentImage.tsx';

interface ListingDetailModalProps {
  listing: EquipmentListing;
  onClose: () => void;
  onSubmitRfq: (payload: Omit<RfqInquiry, 'id' | 'createdAt'>) => Promise<void>;
}

export function ListingDetailModal({
  listing,
  onClose,
  onSubmitRfq,
}: ListingDetailModalProps) {
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!companyName.trim() || !contactPerson.trim() || !phoneOrEmail.trim()) {
      setError('Компани, холбоо барих хүний нэр болон утас/имэйл оруулна уу.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitRfq({
        targetType: 'listing',
        targetId: listing.id,
        targetTitle: listing.title,
        companyName,
        contactPerson,
        phoneOrEmail,
        quantity,
        proposedPriceUsd: listing.priceUsd,
        message,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Хүсэлт илгээхэд алдаа гарлаа.');
    } finally {
      setSubmitting(false);
    }
  };

  const benchmarkDiff = listing.priceUsd - listing.marketBenchmarkUsd;
  const benchmarkPct = ((benchmarkDiff / listing.marketBenchmarkUsd) * 100).toFixed(1);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={listing.title}
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div>
            <p className="text-xs text-slate-500">
              {listing.brand} · {CATEGORY_LABELS_MN[listing.category]} · {listing.region}
            </p>
            <h2 className="text-lg font-bold text-slate-900">{listing.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Хаах"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-5">
            <div className="aspect-[4/3] bg-slate-100 rounded-md overflow-hidden border border-slate-200">
              <EquipmentImage
                src={listing.imageUrl}
                alt={listing.title}
                category={listing.category}
              />
            </div>

            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Техникийн үндсэн үзүүлэлт</h3>
              <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                <div>
                  <dt className="text-slate-500">Үйлдвэрлэсэн он</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">{listing.year} он</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Ажилласан мото-цаг</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">{formatNumber(listing.hoursUsed)} цаг</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Хөдөлгүүрийн чадал</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">{listing.specs.enginePowerKw} кВт</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Ажлын жин</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">{listing.specs.operatingWeightTons} тонн</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Багтаамж / Даац</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">{listing.specs.capacityLabel}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Түлш / Систем</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">{listing.specs.fuelSystem}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="space-y-6">
            <div className="pb-5 border-b border-slate-200">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">{TRANSACTION_LABELS_MN[listing.transactionType]} · {CONDITION_LABELS_MN[listing.condition]}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {formatUsd(listing.priceUsd)}
                  </p>
                </div>
                {listing.leaseMonthlyUsd && (
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Түрээсийн жишиг</p>
                    <p className="mt-1 text-base font-semibold text-amber-800 font-mono tabular-nums">
                      {formatUsd(listing.leaseMonthlyUsd)} / сар
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3 text-xs text-slate-600 space-y-1">
                <p>
                  Зах зээлийн жишиг үнэ:{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {formatUsd(listing.marketBenchmarkUsd)}
                  </span>{' '}
                  ({benchmarkDiff <= 0 ? `${benchmarkPct}% хямд` : `+${benchmarkPct}%`})
                </p>
                <p className="flex items-center gap-1.5">
                  {listing.supplierVerified && <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />}
                  <span>
                    Нийлүүлэгч: <strong className="text-slate-900">{listing.supplierName}</strong> · Хүргэлт: {listing.leadTimeDays} хоног · Бэлэн: {listing.quantityAvailable} ш
                  </span>
                </p>
              </div>
            </div>

            {submitted ? (
              <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-md space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Үнийн санал авах хүсэлт амжилттай илгээгдлээ</span>
                </div>
                <p className="text-xs text-emerald-900 leading-relaxed">
                  {listing.supplierName} компани таны хүсэлтийг хүлээн авлаа. Илгээсэн саналын түүх хэсгээс статусаа хянах боломжтой.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Албан ёсны үнийн санал авах (RFQ)
                </h3>

                {error && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
                    {error}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Байгууллагын нэр</span>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Жишээ: Монгол Хүдэр ХХК"
                      className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Холбоо барих ажилтан</span>
                    <input
                      type="text"
                      required
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Нэр, албан тушаал"
                      className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Утас эсвэл имэйл</span>
                    <input
                      type="text"
                      required
                      value={phoneOrEmail}
                      onChange={(e) => setPhoneOrEmail(e.target.value)}
                      placeholder="+976 9911-XXXX"
                      className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Сонирхож буй тоо ширхэг</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Нэмэлт шаардлага, хүргэлтийн цэг</span>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Төлбөрийн нөхцөл, уурхайн талбай руу тээвэрлэх шаардлага..."
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 rounded-md hover:bg-amber-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Илгээж байна...' : 'Үнийн санал хүсэх'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface SubmitProposalModalProps {
  demand: DemandRequest;
  onClose: () => void;
  onSubmitRfq: (payload: Omit<RfqInquiry, 'id' | 'createdAt'>) => Promise<void>;
}

export function SubmitProposalModal({
  demand,
  onClose,
  onSubmitRfq,
}: SubmitProposalModalProps) {
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [proposedPriceUsd, setProposedPriceUsd] = useState(demand.budgetMaxUsd);
  const [quantity, setQuantity] = useState(demand.quantityNeeded);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!companyName.trim() || !contactPerson.trim() || !phoneOrEmail.trim()) {
      setError('Нийлүүлэгчийн мэдээллээ бүрэн бөглөнө үү.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitRfq({
        targetType: 'demand',
        targetId: demand.id,
        targetTitle: demand.title,
        companyName,
        contactPerson,
        phoneOrEmail,
        quantity,
        proposedPriceUsd,
        message,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Санал илгээхэд алдаа гарлаа.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-xl shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500">Захиалагч: {demand.requesterCompany}</p>
            <h2 className="text-base font-bold text-slate-900">Нийлүүлэх санал илгээх</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Хаах"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700">
            <strong className="text-slate-900 block mb-1">{demand.title}</strong>
            <span>
              Байршил: {demand.region} · Тоо: {demand.quantityNeeded} ш · Төсөв: {formatUsd(demand.budgetMaxUsd)}
            </span>
          </div>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Нийлүүлэгч компани</span>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Холбоо барих хүн</span>
              <input
                type="text"
                required
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block sm:col-span-1">
              <span className="text-xs font-medium text-slate-700">Тоо ширхэг</span>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Санал болгох үнэ (USD)</span>
              <input
                type="number"
                min={1000}
                step={1000}
                value={proposedPriceUsd}
                onChange={(e) => setProposedPriceUsd(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Утас / Имэйл</span>
            <input
              type="text"
              required
              value={phoneOrEmail}
              onChange={(e) => setPhoneOrEmail(e.target.value)}
              placeholder="+976 9911-XXXX эсвэл sales@company.mn"
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Санал болгож буй загвар, хүргэлтийн нөхцөл</span>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Жишээ: 2026 оны шинэ XCMG XDE130 техник, 20 хоногт Өмнөговьд хүргэнэ..."
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Болих
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Илгээж байна...' : 'Санал илгээх'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CreateListingModalProps {
  onClose: () => void;
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
}

export function CreateListingModal({ onClose, onCreate }: CreateListingModalProps) {
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('Komatsu');
  const [model, setModel] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('excavator');
  const [transactionType, setTransactionType] = useState<TransactionType>('sale');
  const [condition, setCondition] = useState<EquipmentCondition>('new');
  const [year, setYear] = useState(2026);
  const [hoursUsed, setHoursUsed] = useState(0);
  const [priceUsd, setPriceUsd] = useState(850000);
  const [region, setRegion] = useState<string>('Өмнөговь');
  const [leadTimeDays, setLeadTimeDays] = useState(14);
  const [quantityAvailable, setQuantityAvailable] = useState(1);
  const [supplierName, setSupplierName] = useState('');
  const [enginePowerKw, setEnginePowerKw] = useState(520);
  const [operatingWeightTons, setOperatingWeightTons] = useState(95);
  const [capacityLabel, setCapacityLabel] = useState('6.5 м³ шанага');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !supplierName.trim() || priceUsd <= 0) {
      setError('Шаардлагатай бүх талбарыг үнэн зөв бөглөнө үү.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreate({
        title,
        brand,
        model,
        category,
        transactionType,
        condition,
        year,
        hoursUsed,
        priceUsd,
        region,
        leadTimeDays,
        quantityAvailable,
        supplierName,
        supplierVerified: true,
        specs: {
          enginePowerKw,
          operatingWeightTons,
          capacityLabel,
          fuelSystem: 'Дизель Tier 3/4',
        },
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Бүртгэхэд алдаа гарлаа.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
          <h2 className="text-base font-bold text-slate-900">Шинэ тоног төхөөрөмжийн нийлүүлэлт бүртгэх</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Хаах"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
              {error}
            </p>
          )}

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Техникийн нэр, гарчиг</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Жишээ: Hitachi EX1200-7 Уул уурхайн экскаватор"
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Ангилал</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                {(Object.keys(CATEGORY_LABELS_MN) as EquipmentCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS_MN[c]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Брэнд</span>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Загвар</span>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="EX1200-7"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Гүйлгээний төрөл</span>
              <select
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value as TransactionType)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                <option value="sale">Худалдах</option>
                <option value="lease">Түрээслэх</option>
                <option value="order">Захиалгаар нийлүүлэх</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Нөхцөл</span>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as EquipmentCondition)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                <option value="new">Шинэ</option>
                <option value="refurbished">Сэргээн засварласан</option>
                <option value="used">Ашигласан</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Байршил / Бүс нутаг</span>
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

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Үнэ (USD)</span>
              <input
                type="number"
                required
                min={10000}
                step={5000}
                value={priceUsd}
                onChange={(e) => setPriceUsd(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Он</span>
              <input
                type="number"
                min={2010}
                max={2027}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Мото-цаг</span>
              <input
                type="number"
                min={0}
                value={hoursUsed}
                onChange={(e) => setHoursUsed(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Хүргэлт (хоног)</span>
              <input
                type="number"
                min={1}
                value={leadTimeDays}
                onChange={(e) => setLeadTimeDays(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Ажлын жин (тн)</span>
              <input
                type="number"
                min={1}
                value={operatingWeightTons}
                onChange={(e) => setOperatingWeightTons(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Чадал (кВт)</span>
              <input
                type="number"
                min={50}
                value={enginePowerKw}
                onChange={(e) => setEnginePowerKw(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Бэлэн тоо ширхэг</span>
              <input
                type="number"
                min={1}
                value={quantityAvailable}
                onChange={(e) => setQuantityAvailable(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Нийлүүлэгч байгууллагын нэр</span>
              <input
                type="text"
                required
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="Жишээ: Говь Техник Трейд ХХК"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Шанага / Даацын үзүүлэлт</span>
              <input
                type="text"
                value={capacityLabel}
                onChange={(e) => setCapacityLabel(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Болих
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Бүртгэж байна...' : 'Нийлүүлэлт нийтлэх'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CreateDemandModalProps {
  onClose: () => void;
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
}

export function CreateDemandModal({ onClose, onCreate }: CreateDemandModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('haul_truck');
  const [transactionType, setTransactionType] = useState<'sale' | 'lease'>('sale');
  const [quantityNeeded, setQuantityNeeded] = useState(2);
  const [budgetMaxUsd, setBudgetMaxUsd] = useState(2200000);
  const [region, setRegion] = useState<string>('Өмнөговь');
  const [mineType, setMineType] = useState('Нүүрсний ил уурхай');
  const [urgency, setUrgency] = useState<DemandUrgency>('urgent');
  const [targetDeliveryDate, setTargetDeliveryDate] = useState('2027-02-15');
  const [requesterCompany, setRequesterCompany] = useState('');
  const [preferredBrands, setPreferredBrands] = useState('Caterpillar, Komatsu');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !requesterCompany.trim() || budgetMaxUsd <= 0) {
      setError('Эрэлтийн гарчиг, захиалагч компани болон төсвийг бөглөнө үү.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreate({
        title,
        category,
        transactionType,
        quantityNeeded,
        budgetMaxUsd,
        region,
        mineType,
        urgency,
        targetDeliveryDate,
        requesterCompany,
        preferredBrands: preferredBrands
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Зар нийтлэхэд алдаа гарлаа.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
          <h2 className="text-base font-bold text-slate-900">Уурхайн техникийн шинэ эрэлт / тендер зарлах</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Хаах"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
              {error}
            </p>
          )}

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Эрэлтийн гарчиг</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Жишээ: 100 тн даацтай 3 ширхэг самосвал худалдан авах"
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Техникийн ангилал</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                {(Object.keys(CATEGORY_LABELS_MN) as EquipmentCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS_MN[c]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Хэлбэр</span>
              <select
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value as 'sale' | 'lease')}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                <option value="sale">Худалдан авах</option>
                <option value="lease">Түрээслэх</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Яаралтай эсэх</span>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as DemandUrgency)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              >
                <option value="urgent">Яаралтай</option>
                <option value="planned">Төлөвлөгөөт</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Тоо ширхэг</span>
              <input
                type="number"
                min={1}
                value={quantityNeeded}
                onChange={(e) => setQuantityNeeded(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Төсвийн дээд хязгаар (USD)</span>
              <input
                type="number"
                min={5000}
                step={5000}
                value={budgetMaxUsd}
                onChange={(e) => setBudgetMaxUsd(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Хүргэх хугацаа</span>
              <input
                type="date"
                value={targetDeliveryDate}
                onChange={(e) => setTargetDeliveryDate(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Захиалагч уурхай / Компани</span>
              <input
                type="text"
                required
                value={requesterCompany}
                onChange={(e) => setRequesterCompany(e.target.value)}
                placeholder="Жишээ: Монгол Алт Ресурс ХХК"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Бүс нутаг</span>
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
              <span className="text-xs font-medium text-slate-700">Уурхайн төрөл</span>
              <input
                type="text"
                value={mineType}
                onChange={(e) => setMineType(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Сонирхож буй брэндүүд</span>
              <input
                type="text"
                value={preferredBrands}
                onChange={(e) => setPreferredBrands(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Техникийн нэмэлт шаардлага</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Баталгаат хугацаа, сэлбэгийн хангамж, ашиглалтын нөхцөл..."
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Болих
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Нийтэлж байна...' : 'Эрэлтийн зар нийтлэх'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface RfqHistoryModalProps {
  rfqs: RfqInquiry[];
  onClose: () => void;
}

export function RfqHistoryModal({ rfqs, onClose }: RfqHistoryModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-3xl max-h-[85vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
          <h2 className="text-base font-bold text-slate-900">
            Илгээсэн үнийн санал ба хүсэлтүүд ({rfqs.length})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Хаах"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="divide-y divide-slate-200">
          {rfqs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Одоогоор илгээсэн үнийн санал эсвэл нийлүүлэх хүсэлт байхгүй байна.
            </div>
          ) : (
            rfqs.map((item) => (
              <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">
                    {item.targetType === 'listing' ? 'Үнийн санал авах (RFQ)' : 'Тендерт санал илгээсэн'} ·{' '}
                    <span className="font-mono tabular-nums">{item.createdAt}</span>
                  </p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">{item.targetTitle}</p>
                  <p className="text-xs text-slate-600 mt-1">
                    {item.companyName} · {item.contactPerson} ({item.phoneOrEmail})
                  </p>
                  {item.message && (
                    <p className="text-xs text-slate-500 mt-1 italic">{item.message}</p>
                  )}
                </div>
                <div className="sm:text-right shrink-0">
                  <p className="text-xs text-slate-500 font-mono tabular-nums">{item.quantity} ш</p>
                  {item.proposedPriceUsd && (
                    <p className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                      {formatUsd(item.proposedPriceUsd)}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
