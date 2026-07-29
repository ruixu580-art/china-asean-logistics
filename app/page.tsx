'use client';

import { useState } from 'react';
import { CUSTOMS_REQUIREMENTS } from './data/customsRequirements';

// ============================================================
// 1. 类型定义 & 常量数据
// ============================================================

const DEST_COUNTRIES = [
  { code: 'MY', name: '马来西亚' },
  { code: 'SG', name: '新加坡' },
  { code: 'VN', name: '越南' },
  { code: 'TH', name: '泰国' },
  { code: 'PH', name: '菲律宾' },
] as const;

type DestCode = typeof DEST_COUNTRIES[number]['code'];

const TRANSPORT_METHODS = ['海运', '陆运', '空运'] as const;
type TransportMethod = typeof TRANSPORT_METHODS[number];

const BILLING_METHODS = ['按Kg', '按CBM'] as const;
type BillingMethod = typeof BILLING_METHODS[number];

const CARGO_TYPES = ['普货', '商检货', '特货'] as const;
type CargoType = typeof CARGO_TYPES[number];

type VolumeMode = '长宽高' | '抛比系数';

interface LogisticsQuote {
  carrierName: string;
  price: number;
  priceDisplay: string;
  time: string;
  chargeWeight: number;
  chargeUnit: string;
  chargeDisplay: string;
  rating: number;
  minWeightNote?: string;
  isMock?: boolean;
  officialUrl?: string;
}

interface LogisticsResult {
  quotes: LogisticsQuote[];
  source?: string;
  note?: string;
  isMock?: boolean;
}

// ============================================================
// 2. 辅助组件
// ============================================================

function StarRating({ rating }: { rating: number }) {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating - fullStars >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  return (
    <div className="flex items-center gap-1">
      <span className="flex items-center text-amber-400">
        {Array.from({ length: fullStars }, (_, i) => (
          <span key={`full-${i}`}>★</span>
        ))}
        {hasHalfStar && <span className="text-amber-400">★</span>}
        {Array.from({ length: emptyStars }, (_, i) => (
          <span key={`empty-${i}`} className="text-gray-300">★</span>
        ))}
      </span>
      <span className="ml-1 text-sm font-medium text-gray-600">{rating.toFixed(1)}</span>
    </div>
  );
}

function StepHeading({ step, title }: { step: number; title: string }) {
  return (
    <h2 className="flex items-center gap-3 text-xl font-semibold text-blue-700">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm text-white">
        {step}
      </span>
      {title}
    </h2>
  );
}

function ModeToggle({
  mode,
  setMode,
  label,
}: {
  mode: string;
  setMode: (mode: any) => void;
  label: { left: string; right: string };
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-500">{label.left}</span>
      <button
        type="button"
        onClick={() => setMode('长宽高')}
        className={`px-3 py-1 text-sm rounded-l-md border transition ${
          mode === '长宽高'
            ? 'bg-blue-600 text-white border-blue-600'
            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
        }`}
      >
        长宽高
      </button>
      <button
        type="button"
        onClick={() => setMode('抛比系数')}
        className={`px-3 py-1 text-sm rounded-r-md border transition ${
          mode === '抛比系数'
            ? 'bg-blue-600 text-white border-blue-600'
            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
        }`}
      >
        抛比系数
      </button>
      <span className="text-sm text-gray-500">{label.right}</span>
    </div>
  );
}

const inputClassName =
  'w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition';

const selectClassName =
  'w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-500';

// ============================================================
// 3. 主页面组件
// ============================================================

export default function HomePage() {
  const [destCountry, setDestCountry] = useState<DestCode>('TH');
  const [transportMethod, setTransportMethod] = useState<TransportMethod>('海运');
  const [billingMethod, setBillingMethod] = useState<BillingMethod>('按CBM');
  const [cargoType, setCargoType] = useState<CargoType>('普货');

  const [weightKg, setWeightKg] = useState('1');

  const [lengthCm, setLengthCm] = useState('100');
  const [widthCm, setWidthCm] = useState('100');
  const [heightCm, setHeightCm] = useState('100');

  const [volumeMode, setVolumeMode] = useState<VolumeMode>('长宽高');
  const [throwRatio, setThrowRatio] = useState('2.0');

  const [logisticsLoading, setLogisticsLoading] = useState(false);
  const [logisticsResult, setLogisticsResult] = useState<LogisticsResult | null>(null);

  const [hsCode, setHsCode] = useState('');
  const [hsResult, setHsResult] = useState<any>(null);
  const [hsLoading, setHsLoading] = useState(false);

  const handleTransportChange = (value: TransportMethod) => {
    setTransportMethod(value);
    if (value === '空运') {
      setBillingMethod('按Kg');
    } else if (value === '海运') {
      setBillingMethod('按CBM');
    }
  };

  const isBillingDisabled = transportMethod === '空运' || transportMethod === '海运';
  const isCbmInput = transportMethod === '海运' || billingMethod === '按CBM';
  const showDimensions = !isCbmInput && volumeMode === '长宽高';
  const showThrowRatio = !isCbmInput && volumeMode === '抛比系数';

  const getButtonText = () => {
    const countryName = DEST_COUNTRIES.find((c) => c.code === destCountry)?.name || '';
    return `查询${transportMethod}·${billingMethod}·${cargoType}至${countryName}`;
  };

  const handleSearchQuote = async () => {
    setLogisticsLoading(true);
    setLogisticsResult(null);

    try {
      const requestBody: any = {
        destCountry,
        transportMethod,
        billingMethod,
        cargoType,
        weightKg: parseFloat(weightKg) || 0,
        lengthCm: parseFloat(lengthCm) || 100,
        widthCm: parseFloat(widthCm) || 100,
        heightCm: parseFloat(heightCm) || 100,
        volumeMode,
        throwRatio: parseFloat(throwRatio) || 1.0,
      };

      const response = await fetch('/api/logistics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (data.success) {
        setLogisticsResult({
          quotes: data.quotes || [],
          source: data.source,
          note: data.note,
          isMock: data.isMock || false,
        });
      } else {
        alert(data.message || '查询失败，请稍后重试');
        if (data.quotes && data.quotes.length > 0) {
          setLogisticsResult({ quotes: data.quotes, note: '数据可能不完整' });
        }
      }
    } catch (error) {
      console.error('查询失败:', error);
      alert('网络异常，请检查连接后重试');
    } finally {
      setLogisticsLoading(false);
    }
  };

  const handleHsSearch = () => {
    if (!hsCode.trim()) {
      alert('请输入HS编码');
      return;
    }

    setHsLoading(true);
    setHsResult(null);

    setTimeout(() => {
      const code = hsCode.trim();
      const matched = CUSTOMS_REQUIREMENTS.find(
        (item) => code.startsWith(item.hsCodePrefix.split('-')[0]) ||
                  item.hsCodePrefix.includes(code)
      );

      if (matched) {
        setHsResult(matched);
      } else {
        setHsResult({
          notFound: true,
          message: '未找到该HS编码的报关要求，建议前往目的国海关官网查询',
        });
      }
      setHsLoading(false);
    }, 500);
  };

  return (
    <div className="mx-auto max-w-[90rem] px-4 py-10 md:px-6 md:py-14">
      {/* ====== 页头 ====== */}
      <header className="mb-10 text-center md:mb-12">
        <h1 className="text-3xl font-bold tracking-tight text-blue-800 md:text-4xl">
          🌏 东盟跨境物流智能报价
        </h1>
        <p className="mt-2 text-sm text-gray-600 md:text-base">
          中国 → 东盟五国 · 海运 · 陆运 · 空运 · 官方报价对比
        </p>
      </header>

      {/* ====== 第一步：查询表单 ====== */}
      <section className="mb-10 rounded-2xl border border-blue-100 bg-white p-6 shadow-lg md:p-8">
        <StepHeading step={1} title="填写货物信息" />
        <p className="mb-6 mt-1 text-sm text-gray-500">
          请选择目的国、运输方式与货物类型，并输入{isCbmInput ? '货量' : '重量与体积信息'}
        </p>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <label className="block text-sm font-medium text-gray-700">发货国家</label>
            <input type="text" value="中国" disabled className={`${inputClassName} bg-gray-100 text-gray-500 cursor-not-allowed`} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">目的国家</label>
            <select value={destCountry} onChange={(e) => setDestCountry(e.target.value as DestCode)} className={selectClassName}>
              {DEST_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>{c.name}（{c.code}）</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">运输方式</label>
            <select value={transportMethod} onChange={(e) => handleTransportChange(e.target.value as TransportMethod)} className={selectClassName}>
              {TRANSPORT_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">计费方式</label>
            <select value={billingMethod} onChange={(e) => setBillingMethod(e.target.value as BillingMethod)} disabled={isBillingDisabled} className={selectClassName}>
              {BILLING_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            {isBillingDisabled && (
              <p className="mt-1 text-xs text-gray-400">
                {transportMethod === '空运' ? '空运固定按Kg计费' : '海运固定按CBM计费'}
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">货物类型</label>
            <select value={cargoType} onChange={(e) => setCargoType(e.target.value as CargoType)} className={selectClassName}>
              {CARGO_TYPES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4">
          {isCbmInput ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">货量（CBM）</label>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  min="0.1"
                  step="0.1"
                  placeholder="请输入立方米数"
                  className={inputClassName}
                />
              </div>
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700">货物重量（kg）</label>
                  <input
                    type="number"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    min="0.1"
                    step="0.1"
                    placeholder="请输入重量"
                    className={inputClassName}
                  />
                </div>
              </div>

              <div className="mt-4">
                <ModeToggle
                  mode={volumeMode}
                  setMode={setVolumeMode}
                  label={{ left: '体积计算方式：', right: '' }}
                />
              </div>

              {showDimensions && (
                <div className="mt-3 grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">长（cm）</label>
                    <input
                      type="number"
                      value={lengthCm}
                      onChange={(e) => setLengthCm(e.target.value)}
                      min="1"
                      step="1"
                      placeholder="长"
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">宽（cm）</label>
                    <input
                      type="number"
                      value={widthCm}
                      onChange={(e) => setWidthCm(e.target.value)}
                      min="1"
                      step="1"
                      placeholder="宽"
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">高（cm）</label>
                    <input
                      type="number"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      min="1"
                      step="1"
                      placeholder="高"
                      className={inputClassName}
                    />
                  </div>
                </div>
              )}

              {showThrowRatio && (
                <div className="mt-3">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">抛比系数（体积重 ÷ 实重）</label>
                      <input
                        type="number"
                        value={throwRatio}
                        onChange={(e) => setThrowRatio(e.target.value)}
                        min="0.1"
                        step="0.1"
                        placeholder="如 2.0 表示体积重是实重的2倍"
                        className={inputClassName}
                      />
                      <p className="mt-1 text-xs text-gray-400">
                        💡 抛比系数 = 体积重 ÷ 实重。例如：体积重20kg，实重10kg，抛比=2.0
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <button onClick={handleSearchQuote} disabled={logisticsLoading} className="mt-6 w-full rounded-lg bg-blue-600 py-3 text-lg font-medium text-white shadow-md transition hover:bg-blue-700 hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed">
          {logisticsLoading ? '⏳ 查询中...' : `🔍 ${getButtonText()}`}
        </button>
      </section>

      {/* ====== 第二步：报价结果 ====== */}
      <section className="mb-10">
        <StepHeading step={2} title="物流商报价对比" />
        <p className="mb-4 mt-1 text-sm text-gray-500">
          {isCbmInput
            ? '按CBM计费，1CBM起收'
            : volumeMode === '长宽高'
              ? '计费重量按实重与体积重（长×宽×高÷6000）取较大值'
              : `计费重量 = 实重 × 抛比系数（${throwRatio}倍）`}
        </p>

        {logisticsLoading && (
          <div className="flex items-center justify-center rounded-xl border border-blue-100 bg-blue-50/50 py-16">
            <div className="flex items-center gap-3 text-blue-600">
              <svg className="h-8 w-8 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span className="text-lg font-medium">正在获取各家报价...</span>
            </div>
          </div>
        )}

        {!logisticsLoading && logisticsResult && (
          <div>
            {logisticsResult.isMock && (
              <div className="mb-4 rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-600 border border-blue-200">
                📊 当前为模拟数据，仅供参考
              </div>
            )}

            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7">
              {logisticsResult.quotes.map((q, idx) => (
                <li key={`${q.carrierName}-${idx}`} className="flex min-w-0 flex-col rounded-xl border border-slate-100 bg-gradient-to-b from-white to-blue-100/20 p-4 shadow-sm transition hover:shadow-md sm:p-5">
                  <h3 className="text-base font-bold leading-snug text-blue-900 sm:text-lg">
                    {q.carrierName}
                  </h3>
                  <p className="mt-3 text-2xl font-semibold text-blue-700">
                    {q.priceDisplay}
                  </p>
                  <p className="text-xs text-gray-500">预估运费（人民币）</p>

                  <div className="mt-3 flex items-center gap-1">
                    <StarRating rating={q.rating} />
                  </div>

                  <p className="mt-2 text-sm font-medium text-green-600">{q.time}</p>
                  <p className="text-xs text-gray-500">预估时效</p>

                  <p className="mt-2 text-sm font-medium text-gray-700">
                    {q.chargeDisplay}
                  </p>
                  <p className="text-xs text-gray-500">计费{q.chargeUnit === 'CBM' ? '体积' : '重量'}</p>

                  {q.minWeightNote && (
                    <p className={`mt-2 text-xs ${
                      q.minWeightNote.includes('⚠️')
                        ? 'text-orange-500'
                        : q.minWeightNote.includes('✅')
                        ? 'text-green-600'
                        : 'text-gray-500'
                    }`}>
                      {q.minWeightNote}
                    </p>
                  )}

                  {q.officialUrl && q.officialUrl !== '#' && (
                    <a
                      href={q.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 text-center text-xs text-blue-600 hover:text-blue-800 hover:underline transition"
                    >
                      🔗 官方查询 →
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {!logisticsLoading && !logisticsResult && (
          <div className="rounded-xl border border-dashed border-blue-100 bg-blue-100/30 px-6 py-12 text-center text-gray-600">
            请在上方填写信息并点击查询，系统将展示 DHL、顺丰国际、极兔国际、中国邮政
            EMS、闪电达、嘉里物流、百世国际、喜运达、韵达国际、寄海外、立邦物流 共 11 家承运商参考报价。
          </div>
        )}
      </section>

      {/* ====== 第三步：HS Code 报关查询 ====== */}
      <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-lg md:p-8">
        <StepHeading step={3} title="HS Code 报关要求查询" />
        <p className="mb-4 mt-1 text-sm text-gray-500">
          输入HS编码查询商品归类信息，或点击下方链接前往目的国海关官网查询
        </p>

        <div className="flex flex-col gap-4 sm:flex-row">
          <input
            type="text"
            value={hsCode}
            onChange={(e) => setHsCode(e.target.value)}
            placeholder="输入HS编码（如：8517）"
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
            onKeyDown={(e) => e.key === 'Enter' && handleHsSearch()}
          />
          <button
            onClick={handleHsSearch}
            disabled={hsLoading}
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-white font-medium hover:bg-blue-700 transition whitespace-nowrap disabled:opacity-70"
          >
            {hsLoading ? '⏳ 查询中...' : '🔍 查询'}
          </button>
        </div>

        {hsResult && (
          <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/50 p-4">
            {hsResult.notFound ? (
              <p className="text-sm text-gray-500">{hsResult.message}</p>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                    {hsResult.hsCodePrefix}
                  </span>
                  <span className="font-medium text-gray-800">{hsResult.category}</span>
                  <span className="text-gray-500 text-xs">{hsResult.description}</span>
                </div>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 text-xs">
                  <div>
                    <span className="text-gray-500">📋 必需文件：</span>
                    <span className="text-gray-700">{hsResult.requiredDocs?.join('、') || '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">💰 基础关税：</span>
                    <span className="text-gray-700">{hsResult.baseTariff || '—'}</span>
                  </div>
                  {hsResult.rcepTariff && (
                    <div>
                      <span className="text-gray-500">📉 RCEP关税：</span>
                      <span className="text-green-600">{hsResult.rcepTariff}</span>
                    </div>
                  )}
                  {hsResult.specialLicense && (
                    <div>
                      <span className="text-gray-500">📜 特殊许可：</span>
                      <span className="text-orange-600">{hsResult.specialLicense}</span>
                    </div>
                  )}
                </div>
                {hsResult.countryNotes && hsResult.countryNotes.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-blue-200">
                    <p className="text-xs font-medium text-gray-700">📍 各国特殊要求：</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {hsResult.countryNotes.map((note: any, i: number) => (
                        <span key={i} className="text-xs bg-white px-2 py-0.5 rounded border border-blue-100">
                          {note.country}：{note.note}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {hsResult.notes && (
                  <p className="text-xs text-gray-400 mt-1">💡 {hsResult.notes}</p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-4">
          <p className="text-xs font-medium text-gray-500 mb-2">📋 内置参考类目（持续更新中）</p>
          <div className="flex flex-wrap gap-1.5">
            {CUSTOMS_REQUIREMENTS.slice(0, 6).map((item, idx) => (
              <span
                key={idx}
                className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded cursor-pointer hover:bg-blue-100 hover:text-blue-700 transition"
                onClick={() => {
                  setHsCode(item.hsCodePrefix.split('-')[0]);
                  setHsResult(item);
                }}
              >
                {item.hsCodePrefix} {item.category}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-blue-100">
          <p className="text-sm font-medium text-gray-700 mb-3">🔗 前往目的国海关官网查询（官方数据源）</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
            <a
              href="https://www.customs.go.th/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2 text-center text-sm text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition"
            >
              🇹🇭 泰国
            </a>
            <a
              href="http://www.customs.gov.my/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2 text-center text-sm text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition"
            >
              🇲🇾 马来西亚
            </a>
            <a
              href="https://www.customs.gov.sg/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2 text-center text-sm text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition"
            >
              🇸🇬 新加坡
            </a>
            <a
              href="http://www.customs.gov.vn/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2 text-center text-sm text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition"
            >
              🇻🇳 越南
            </a>
            <a
              href="https://customs.gov.ph/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2 text-center text-sm text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition"
            >
              🇵🇭 菲律宾
            </a>
          </div>
          <p className="mt-2 text-xs text-gray-400">
            💡 点击国家名称跳转至该国海关官网，输入HS编码即可查询官方税率与申报要求
          </p>
        </div>
      </section>

      {/* ====== 第四步：各国清关政策速览 ====== */}
      <section className="mt-10 rounded-2xl border border-blue-100 bg-white p-6 shadow-lg md:p-8">
        <StepHeading step={4} title="各国清关政策速览" />
        <p className="mb-4 mt-1 text-sm text-gray-500">
          东盟各国最新清关政策变化汇总，持续更新中
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* 泰国 */}
          <div className="rounded-xl border-l-4 border-red-500 bg-red-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800">🇹🇭 泰国</h3>
              <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-medium text-white">⚠️ 重要变更</span>
            </div>
            <p className="mt-2 text-sm font-medium text-red-700">取消1500泰铢以下免税政策</p>
            <p className="mt-1 text-xs text-gray-600">
              2026年1月1日起，所有进口商品征收 <span className="font-semibold">≥17%</span> 税费（关税10%+增值税7%）
            </p>
            <div className="mt-2 rounded bg-white/80 p-2 text-xs">
              <p className="text-gray-500">📌 示例：100泰铢商品 → 需缴17泰铢税费</p>
            </div>
          </div>

          {/* 越南 */}
          <div className="rounded-xl border-l-4 border-orange-500 bg-orange-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800">🇻🇳 越南</h3>
              <span className="rounded-full bg-orange-500 px-2 py-0.5 text-xs font-medium text-white">🔍 严查中</span>
            </div>
            <p className="mt-2 text-sm font-medium text-orange-700">严查原产地欺诈与非法转运</p>
            <p className="mt-1 text-xs text-gray-600">
              第17552号公函，重点监管 <span className="font-semibold">18类</span> 高风险商品（电子、纺织、机械等）
            </p>
            <div className="mt-2 rounded bg-white/80 p-2 text-xs">
              <p className="text-gray-500">💡 经越南转口需提供完整原产地证明及追溯文件</p>
            </div>
          </div>

          {/* 马来西亚 */}
          <div className="rounded-xl border-l-4 border-green-500 bg-green-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800">🇲🇾 马来西亚</h3>
              <span className="rounded-full bg-green-500 px-2 py-0.5 text-xs font-medium text-white">✅ 利好</span>
            </div>
            <p className="mt-2 text-sm font-medium text-green-700">原产地电子信息联网运行</p>
            <p className="mt-1 text-xs text-gray-600">
              2026年6月1日起，RCEP和中国-东盟自贸协定项下证书 <span className="font-semibold">实时传输</span>
            </p>
            <div className="mt-2 rounded bg-white/80 p-2 text-xs">
              <p className="text-gray-500">📄 申报时免于上传电子数据，系统自动比对</p>
            </div>
          </div>

          {/* 新加坡 */}
          <div className="rounded-xl border-l-4 border-blue-500 bg-blue-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800">🇸🇬 新加坡</h3>
              <span className="rounded-full bg-blue-500 px-2 py-0.5 text-xs font-medium text-white">✅ 稳定</span>
            </div>
            <p className="mt-2 text-sm font-medium text-blue-700">清关程序稳定，强调合规</p>
            <p className="mt-1 text-xs text-gray-600">
              低价值（≤400新币）非管制空运货物享GST减免
            </p>
            <div className="mt-2 rounded bg-white/80 p-2 text-xs">
              <p className="text-gray-500">⚠️ 错误申报最高罚款1万新币或监禁</p>
            </div>
          </div>

          {/* 菲律宾 */}
          <div className="rounded-xl border-l-4 border-purple-500 bg-purple-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800">🇵🇭 菲律宾</h3>
              <span className="rounded-full bg-purple-500 px-2 py-0.5 text-xs font-medium text-white">✅ 利好</span>
            </div>
            <p className="mt-2 text-sm font-medium text-purple-700">进口商资质有效期延长</p>
            <p className="mt-1 text-xs text-gray-600">
              进口商和报关行资质有效期从 <span className="font-semibold">1年延长至3年</span>
            </p>
            <div className="mt-2 rounded bg-white/80 p-2 text-xs">
              <p className="text-gray-500">📋 降低行政负担，清关环境更稳定</p>
            </div>
          </div>

          {/* 区域趋势总结 */}
          <div className="rounded-xl border-l-4 border-gray-700 bg-gray-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800">📊 区域动态</h3>
              <span className="rounded-full bg-gray-700 px-2 py-0.5 text-xs font-medium text-white">趋势</span>
            </div>
            <p className="mt-2 text-sm font-medium text-gray-700">两大核心趋势</p>
            <div className="mt-2 space-y-1.5 text-xs text-gray-600">
              <div className="flex items-start gap-1.5">
                <span className="text-red-500">🔺</span>
                <span><span className="font-semibold">取消免税：</span>泰国已取消，其他国家可能跟进</span>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="text-orange-500">🔍</span>
                <span><span className="font-semibold">严查原产地：</span>越南带头，区域审查升级</span>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="text-green-500">✅</span>
                <span><span className="font-semibold">数字化通关：</span>中马联网，效率提升</span>
              </div>
            </div>
            <p className="mt-2 text-xs text-gray-400">* 政策持续更新中，建议定期查看</p>
          </div>
        </div>
      </section>

      {/* ====== 页脚 ====== */}
      <footer className="mt-12 border-t border-gray-200 pt-6 text-center text-xs text-gray-400">
        <p>报价数据仅供参考，实际价格以下单为准。</p>
        <p className="mt-1">© 2026 东盟跨境物流智能报价</p>
      </footer>
    </div>
  );
}