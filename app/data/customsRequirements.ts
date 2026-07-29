export interface CustomsRequirement {
  category: string;
  hsCodePrefix: string;
  description: string;
  requiredDocs: string[];
  specialLicense?: string;
  baseTariff: string;
  rcepTariff?: string;
  countryNotes: {
    country: string;
    note: string;
    prohibited?: boolean;
  }[];
  notes?: string;
}

export const CUSTOMS_REQUIREMENTS: CustomsRequirement[] = [
  {
    category: '电子设备',
    hsCodePrefix: '84-85',
    description: '电子产品、通信设备、家电等',
    requiredDocs: ['商业发票', '装箱单', '提单', '原产地证'],
    specialLicense: '部分国家（如泰国）需要进口许可证',
    baseTariff: '5-15%',
    rcepTariff: '0-5%（符合原产地规则）',
    countryNotes: [
      { country: '泰国', note: '手机需额外申请NTC认证' },
      { country: '马来西亚', note: 'SIRIM认证要求' },
      { country: '新加坡', note: '无需特殊认证，清关较快' },
    ],
    notes: '建议确认目的国电子产品认证要求（如CCC、UL、CE等）',
  },
  {
    category: '食品',
    hsCodePrefix: '16-23',
    description: '加工食品、饮料、调味品等',
    requiredDocs: ['商业发票', '装箱单', '提单', '卫生检疫证', '原产地证'],
    specialLicense: '需提前在目的国注册进口商资质',
    baseTariff: '10-30%',
    rcepTariff: '5-15%',
    countryNotes: [
      { country: '泰国', note: 'FDA注册要求，部分产品需检测报告' },
      { country: '马来西亚', note: 'MOH认证，清真认证（如适用）' },
      { country: '新加坡', note: 'SFA认证，要求严格' },
    ],
    notes: '食品类清关最严格，建议提前确认目的国食品标准',
  },
  {
    category: '纺织品/服装',
    hsCodePrefix: '50-63',
    description: '服装、面料、家纺等',
    requiredDocs: ['商业发票', '装箱单', '提单', '原产地证'],
    baseTariff: '10-20%',
    rcepTariff: '0-5%',
    countryNotes: [
      { country: '泰国', note: '需提供成分标签（泰文）' },
      { country: '越南', note: '需提供产地证明，部分品类需配额' },
      { country: '菲律宾', note: '需提供产品成分说明' },
    ],
    notes: 'RCEP项下纺织品关税优惠明显，建议办理原产地证',
  },
  {
    category: '家具/木制品',
    hsCodePrefix: '94',
    description: '家具、木制工艺品等',
    requiredDocs: ['商业发票', '装箱单', '提单', '原产地证'],
    specialLicense: '实木需熏蒸证明，人造板需免熏蒸声明',
    baseTariff: '5-15%',
    rcepTariff: '0-8%',
    countryNotes: [
      { country: '泰国', note: '实木家具需熏蒸处理' },
      { country: '新加坡', note: '需提供木材来源证明' },
      { country: '越南', note: '需提供植物检疫证书' },
    ],
    notes: '实木制品建议提前办理熏蒸证明',
  },
  {
    category: '化妆品/日化品',
    hsCodePrefix: '33',
    description: '化妆品、护肤品、洗护用品等',
    requiredDocs: ['商业发票', '装箱单', '提单', '产品成分表', '自由销售证明'],
    specialLicense: '部分国家要求产品注册或备案',
    baseTariff: '5-25%',
    rcepTariff: '3-15%',
    countryNotes: [
      { country: '泰国', note: 'FDA注册，需提供产品检测报告' },
      { country: '马来西亚', note: 'NPRA注册，清真认证（如适用）' },
      { country: '新加坡', note: 'HSA认证，需提供产品安全数据' },
    ],
    notes: '化妆品出口前建议完成目的国注册',
  },
  {
    category: '玩具/儿童用品',
    hsCodePrefix: '95',
    description: '玩具、游戏用品、儿童用品等',
    requiredDocs: ['商业发票', '装箱单', '提单', '产品安全证书'],
    baseTariff: '5-20%',
    rcepTariff: '0-10%',
    countryNotes: [
      { country: '泰国', note: '需符合TIS标准' },
      { country: '马来西亚', note: '需提供安全测试报告' },
      { country: '新加坡', note: '需符合EN71或ASTM标准' },
    ],
    notes: '建议提前确认目的国玩具安全标准（EN71、ASTM等）',
  },
  {
    category: '汽车零部件',
    hsCodePrefix: '87',
    description: '汽车零部件、配件等',
    requiredDocs: ['商业发票', '装箱单', '提单', '原产地证'],
    specialLicense: '部分国家需要产品认证（如泰国TIS）',
    baseTariff: '5-20%',
    rcepTariff: '0-10%',
    countryNotes: [
      { country: '泰国', note: '需TIS认证' },
      { country: '马来西亚', note: '需SIRIM认证' },
      { country: '印度尼西亚', note: '需SNI认证' },
    ],
    notes: '汽车零部件认证要求复杂，建议提前确认',
  },
  {
    category: '化学品/塑料制品',
    hsCodePrefix: '39',
    description: '塑料制品、化工产品等',
    requiredDocs: ['商业发票', '装箱单', '提单', 'MSDS（化学品安全说明书）'],
    specialLicense: '危险品需额外运输许可证',
    baseTariff: '5-15%',
    rcepTariff: '0-8%',
    countryNotes: [
      { country: '泰国', note: '需提供MSDS，部分化学品需进口许可证' },
      { country: '新加坡', note: '需符合SCDF安全要求' },
      { country: '马来西亚', note: '需DOSH认证' },
    ],
    notes: '化学品出口需提供MSDS和运输安全说明',
  },
];