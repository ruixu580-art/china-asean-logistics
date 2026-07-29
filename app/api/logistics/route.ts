import { NextResponse } from 'next/server';
import crypto from 'crypto';

// ============================================================
// 1. 类型定义
// ============================================================

interface LogisticsRequest {
  destCountry: string;
  transportMethod: '海运' | '陆运' | '空运';
  cargoType: '普货' | '商检货' | '特货';
  billingMethod: '按Kg' | '按CBM';
  weightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  volumeMode?: '长宽高' | '抛比系数';  // 新增
  throwRatio?: number;                // 新增：抛比系数
}

interface LogisticsQuote {
  carrierName: string;
  price: number;
  priceDisplay: string;
  time: string;
  chargeWeight: number;
  chargeUnit: 'kg' | 'CBM';
  chargeDisplay: string;
  rating: number;
  minWeight: number;
  minWeightNote: string;
  actualWeight: number;
  isMock: boolean;
  officialUrl?: string;
}

// ============================================================
// 2. 物流商主数据（11家）
// ============================================================

const CARRIERS = [
  // === 原有7家 ===
  {
    name: 'DHL',
    priceFactor: 1.3,
    rating: 4.8,
    minWeight: 1,
    officialUrl: 'https://www.dhl.com/global-en/home/tracking.html',
    time: { 空运: '3-5天', 陆运: '7-10天', 海运: '18-28天' },
  },
  {
    name: '顺丰国际',
    priceFactor: 1.15,
    rating: 4.6,
    minWeight: 1,
    officialUrl: 'https://www.sf-express.com/we/ow/chn/price/',
    time: { 空运: '4-6天', 陆运: '8-12天', 海运: '20-30天' },
  },
  {
    name: '极兔国际',
    priceFactor: 0.85,
    rating: 4.2,
    minWeight: 10,
    officialUrl: 'https://www.jtexpress.com/',
    time: { 空运: '5-7天', 陆运: '10-14天', 海运: '22-32天' },
  },
  {
    name: '中国邮政EMS',
    priceFactor: 1.0,
    rating: 4.4,
    minWeight: 1,
    officialUrl: 'https://www.ems.com.cn/queryList',
    time: { 空运: '5-8天', 陆运: '12-16天', 海运: '25-35天' },
  },
  {
    name: '闪电达（Flash）',
    priceFactor: 1.1,
    rating: 4.7,
    minWeight: 1,
    officialUrl: 'https://www.flashexpress.com/',
    time: { 空运: '3-5天', 陆运: '7-10天', 海运: '18-26天' },
  },
  {
    name: '嘉里物流（Kerry）',
    priceFactor: 0.95,
    rating: 4.5,
    minWeight: 10,
    officialUrl: 'https://www.kerrylogistics.com/',
    time: { 空运: '4-6天', 陆运: '9-13天', 海运: '20-28天' },
  },
  {
    name: '百世国际（Best）',
    priceFactor: 0.75,
    rating: 4.1,
    minWeight: 10,
    officialUrl: 'https://www.best-inc.com/',
    time: { 空运: '6-8天', 陆运: '12-16天', 海运: '25-35天' },
  },
  // === 新增4家 ===
  {
    name: '喜运达',
    priceFactor: 0.88,
    rating: 4.3,
    minWeight: 1,
    officialUrl: 'https://www.xiyunda.com/',
    time: { 空运: '4-6天', 陆运: '8-12天', 海运: '20-28天' },
  },
  {
    name: '韵达国际',
    priceFactor: 0.78,
    rating: 4.0,
    minWeight: 1,
    officialUrl: 'https://www.yundaex.com/',
    time: { 空运: '5-7天', 陆运: '10-14天', 海运: '22-30天' },
  },
  {
    name: '寄海外',
    priceFactor: 0.92,
    rating: 4.2,
    minWeight: 1,
    officialUrl: '#',
    time: { 空运: '3-5天', 陆运: '7-10天', 海运: '18-26天' },
  },
  {
    name: '立邦物流',
    priceFactor: 0.82,
    rating: 4.4,
    minWeight: 1,
    officialUrl: '#',
    time: { 空运: '4-6天', 陆运: '9-13天', 海运: '20-28天' },
  },
];

// ============================================================
// 3. 核心计费逻辑
// ============================================================

/**
 * 计算计费重量/体积
 * 支持两种模式：长宽高模式 和 抛比系数模式
 */
function calculateCharge(
  weightKg: number,
  lengthCm: number,
  widthCm: number,
  heightCm: number,
  transportMethod: '海运' | '陆运' | '空运',
  billingMethod: '按Kg' | '按CBM',
  volumeMode?: '长宽高' | '抛比系数',
  throwRatio?: number
): { chargeValue: number; unit: 'kg' | 'CBM' } {
  // 计算体积重 (kg)
  const volumeWeight = (lengthCm * widthCm * heightCm) / 6000;
  // 计算体积 (CBM)
  const volumeCbm = (lengthCm * widthCm * heightCm) / 1_000_000;

  // ---- 空运：固定按Kg ----
  if (transportMethod === '空运') {
    let charge: number;
    // 检查是否使用抛比系数模式
    if (volumeMode === '抛比系数' && throwRatio && throwRatio > 0) {
      // 抛比系数模式：计费重量 = 实重 × 抛比系数
      charge = weightKg * throwRatio;
    } else {
      // 长宽高模式：取实重和体积重的较大值
      charge = Math.max(weightKg, volumeWeight);
    }
    return { chargeValue: Math.round(charge * 100) / 100, unit: 'kg' };
  }

  // ---- 海运：固定按CBM ----
  if (transportMethod === '海运') {
    let charge = Math.max(volumeCbm, 1.0);
    return { chargeValue: Math.round(charge * 100) / 100, unit: 'CBM' };
  }

  // ---- 陆运：根据用户选择的计费方式 ----
  if (transportMethod === '陆运') {
    if (billingMethod === '按Kg') {
      let charge: number;
      // 检查是否使用抛比系数模式
      if (volumeMode === '抛比系数' && throwRatio && throwRatio > 0) {
        // 抛比系数模式：计费重量 = 实重 × 抛比系数
        charge = weightKg * throwRatio;
      } else {
        // 长宽高模式：取实重和体积重的较大值
        charge = Math.max(weightKg, volumeWeight);
      }
      return { chargeValue: Math.round(charge * 100) / 100, unit: 'kg' };
    } else {
      // 按CBM：直接用长宽高算CBM
      let charge = Math.max(volumeCbm, 1.0);
      return { chargeValue: Math.round(charge * 100) / 100, unit: 'CBM' };
    }
  }

  return { chargeValue: weightKg, unit: 'kg' };
}

function calculateQuote(
  carrier: typeof CARRIERS[0],
  chargeValue: number,
  unit: 'kg' | 'CBM',
  transportMethod: '海运' | '陆运' | '空运',
  cargoType: '普货' | '商检货' | '特货',
  isMock: boolean = false
): LogisticsQuote {
  let basePricePerUnit = 0;

  if (transportMethod === '空运') {
    basePricePerUnit = 40;
  } else if (transportMethod === '陆运') {
    if (unit === 'kg') {
      basePricePerUnit = 25;
    } else {
      basePricePerUnit = 350;
    }
  } else if (transportMethod === '海运') {
    basePricePerUnit = 380;
  }

  let cargoFactor = 1.0;
  if (cargoType === '商检货') cargoFactor = 1.12;
  else if (cargoType === '特货') cargoFactor = 1.25;

  let finalCharge = chargeValue;
  let minWeightNote = '';

  if (transportMethod === '陆运' && unit === 'kg') {
    if (chargeValue < carrier.minWeight) {
      finalCharge = carrier.minWeight;
      if (carrier.minWeight === 1) {
        minWeightNote = '✅ 1kg起收，无最低限制';
      } else {
        minWeightNote = `⚠️ 最低${carrier.minWeight}kg起收，不足按${carrier.minWeight}kg计费`;
      }
    } else {
      if (carrier.minWeight === 1) {
        minWeightNote = '✅ 1kg起收，无最低限制';
      } else {
        minWeightNote = `✅ 已超${carrier.minWeight}kg起收标准`;
      }
    }
  } else {
    if (unit === 'CBM') {
      minWeightNote = '📦 按体积计费，1CBM起收';
    } else if (transportMethod === '空运') {
      minWeightNote = '✈️ 按重量计费，1kg起收';
    }
  }

  let price = finalCharge * basePricePerUnit * carrier.priceFactor * cargoFactor;
  price = Math.round(price * 100) / 100;

  const time = carrier.time[transportMethod] || '3-7天';
  const chargeDisplay = `${finalCharge.toFixed(2)} ${unit}`;

  const priceDisplay = isMock ? `¥${price.toFixed(2)}（预估）` : `¥${price.toFixed(2)}`;

  return {
    carrierName: carrier.name,
    price,
    priceDisplay,
    time,
    chargeWeight: finalCharge,
    chargeUnit: unit,
    chargeDisplay,
    rating: carrier.rating,
    minWeight: carrier.minWeight,
    minWeightNote,
    actualWeight: chargeValue,
    isMock,
    officialUrl: carrier.officialUrl,
  };
}

// ============================================================
// 4. 模拟数据生成
// ============================================================

function getMockQuotes(
  transportMethod: '海运' | '陆运' | '空运',
  cargoType: '普货' | '商检货' | '特货',
  billingMethod: '按Kg' | '按CBM',
  weightKg: number,
  lengthCm: number,
  widthCm: number,
  heightCm: number,
  volumeMode?: '长宽高' | '抛比系数',
  throwRatio?: number
): LogisticsQuote[] {
  const { chargeValue, unit } = calculateCharge(
    weightKg,
    lengthCm,
    widthCm,
    heightCm,
    transportMethod,
    billingMethod,
    volumeMode,
    throwRatio
  );

  return CARRIERS.map((carrier) =>
    calculateQuote(carrier, chargeValue, unit, transportMethod, cargoType, true)
  );
}

// ============================================================
// 5. POST 处理
// ============================================================

export async function POST(request: Request) {
  try {
    const body: LogisticsRequest = await request.json();

    const { 
      destCountry, 
      transportMethod, 
      cargoType, 
      billingMethod, 
      weightKg, 
      lengthCm, 
      widthCm, 
      heightCm,
      volumeMode,
      throwRatio 
    } = body;

    if (!destCountry || !transportMethod || !cargoType || !billingMethod) {
      return NextResponse.json(
        { success: false, message: '缺少必要参数', quotes: [] },
        { status: 400 }
      );
    }

    console.log('[Logistics] 请求参数:', {
      destCountry,
      transportMethod,
      cargoType,
      billingMethod,
      weightKg,
      lengthCm,
      widthCm,
      heightCm,
      volumeMode,
      throwRatio,
    });

    // 尝试调用快递鸟
    const apiResult = await callKdNiao(body);

    if (apiResult.success && apiResult.quotes && apiResult.quotes.length > 0) {
      const quotesWithMockFlag = apiResult.quotes.map(q => ({ ...q, isMock: false }));
      return NextResponse.json({
        success: true,
        quotes: quotesWithMockFlag,
        source: 'kdniao',
        isMock: false,
      });
    }

    console.log('[Logistics] 快递鸟调用失败，降级为模拟数据');
    const mockQuotes = getMockQuotes(
      transportMethod,
      cargoType,
      billingMethod,
      weightKg,
      lengthCm,
      widthCm,
      heightCm,
      volumeMode,
      throwRatio
    );

    return NextResponse.json({
      success: true,
      quotes: mockQuotes,
      source: 'mock',
      isMock: true,
      note: '当前为模拟数据，仅供参考',
    });
  } catch (error) {
    console.error('[Logistics] 服务器错误:', error);
    return NextResponse.json(
      {
        success: false,
        message: '服务器处理异常',
        quotes: [],
      },
      { status: 500 }
    );
  }
}

// ============================================================
// 6. 快递鸟API对接
// ============================================================

async function callKdNiao(params: LogisticsRequest): Promise<{ success: boolean; quotes?: LogisticsQuote[] }> {
  const EBusinessID = process.env.KDNIAO_EBUSINESS_ID || '';
  const APIKey = process.env.KDNIAO_API_KEY || '';
  const APIUrl = process.env.KDNIAO_API_URL || 'https://api.kdniao.com/api/dist';

  if (!EBusinessID || !APIKey) {
    console.log('[KDNiao] 环境变量未配置，跳过调用');
    return { success: false };
  }

  try {
    const logisticTypeMap: Record<string, string> = {
      空运: '1',
      陆运: '2',
      海运: '3',
    };

    const cargoTypeMap: Record<string, string> = {
      普货: '1',
      商检货: '2',
      特货: '3',
    };

    // 计算体积重用于快递鸟请求
    const volumeWeight = (params.lengthCm * params.widthCm * params.heightCm) / 6000;
    let effectiveWeight = params.weightKg;

    // 如果是抛比系数模式，直接用 weightKg * throwRatio 作为有效重量
    if (params.volumeMode === '抛比系数' && params.throwRatio && params.throwRatio > 0) {
      effectiveWeight = params.weightKg * params.throwRatio;
    } else {
      // 长宽高模式：取实重和体积重的较大值（但快递鸟会自己算，我们传实重和体积让它算）
      // 这里保持传实重，快递鸟自己会算体积重
      effectiveWeight = params.weightKg;
    }

    const requestData = {
      ShipperCode: 'ALL',
      LogisticCode: '',
      Weight: effectiveWeight,
      Volume: (params.lengthCm * params.widthCm * params.heightCm) / 1000,
      FromCode: 'CN',
      ToCode: params.destCountry,
      LogisticsType: logisticTypeMap[params.transportMethod] || '1',
      CargoType: cargoTypeMap[params.cargoType] || '1',
    };

    const requestDataString = JSON.stringify(requestData);
    const sign = crypto.createHash('md5').update(requestDataString + APIKey).digest('base64');

    const formData = new URLSearchParams();
    formData.append('RequestData', requestDataString);
    formData.append('EBusinessID', EBusinessID);
    formData.append('RequestType', '1007');
    formData.append('DataSign', sign);
    formData.append('DataType', '2');

    console.log('[KDNiao] 开始调用...');

    const response = await fetch(APIUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      },
      body: formData,
    });

    const result = await response.json();
    console.log('[KDNiao] 响应摘要:', {
      Success: result.Success,
      Reason: result.Reason,
      DataCount: result.Data?.length || 0,
    });

    if (result.Success && result.Data && result.Data.length > 0) {
      const quotes: LogisticsQuote[] = result.Data.map((item: any) => {
        let rating = 4.0;
        const matchedCarrier = CARRIERS.find((c) => item.ShipperName?.includes(c.name.slice(0, 4)));
        if (matchedCarrier) rating = matchedCarrier.rating;

        const carrierInfo = CARRIERS.find((c) => c.name === item.ShipperName);
        const time = carrierInfo?.time[params.transportMethod] || '3-7天';
        const minWeight = carrierInfo?.minWeight || 1;
        const officialUrl = carrierInfo?.officialUrl || '#';

        const unit = params.billingMethod === '按CBM' ? 'CBM' : 'kg';
        const chargeValue = parseFloat(item.Weight) || params.weightKg;

        let finalCharge = chargeValue;
        let minWeightNote = '';
        if (params.transportMethod === '陆运' && unit === 'kg') {
          if (chargeValue < minWeight) {
            finalCharge = minWeight;
            if (minWeight === 1) {
              minWeightNote = '✅ 1kg起收，无最低限制';
            } else {
              minWeightNote = `⚠️ 最低${minWeight}kg起收，不足按${minWeight}kg计费`;
            }
          } else {
            if (minWeight === 1) {
              minWeightNote = '✅ 1kg起收，无最低限制';
            } else {
              minWeightNote = `✅ 已超${minWeight}kg起收标准`;
            }
          }
        } else {
          if (unit === 'CBM') {
            minWeightNote = '📦 按体积计费，1CBM起收';
          } else {
            minWeightNote = '✈️ 按重量计费，1kg起收';
          }
        }

        return {
          carrierName: item.ShipperName || '未知物流商',
          price: parseFloat(item.Price) || 0,
          priceDisplay: `¥${(parseFloat(item.Price) || 0).toFixed(2)}`,
          time,
          chargeWeight: finalCharge,
          chargeUnit: unit as 'kg' | 'CBM',
          chargeDisplay: `${finalCharge.toFixed(2)} ${unit}`,
          rating,
          minWeight,
          minWeightNote,
          actualWeight: chargeValue,
          isMock: false,
          officialUrl,
        };
      });

      return { success: true, quotes };
    }

    return { success: false };
  } catch (error) {
    console.error('[KDNiao] 调用异常:', error);
    return { success: false };
  }
}