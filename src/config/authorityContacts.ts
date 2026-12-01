export type AuthorityKey = 'MBPP' | 'MBSP' | 'PBA' | 'TNB' | 'JKR';

export interface AuthorityContact {
  name: string;
  whatsapp: string;
  email: string;
  phone: string;
  portal: string;
}

export const AUTHORITY_CONTACTS: Record<AuthorityKey, AuthorityContact> = {
  MBPP: {
    name: 'Majlis Bandaraya Pulau Pinang (MBPP)',
    whatsapp: '60162004082',
    email: '',
    phone: '042637637',
    portal: 'https://aduan.mbpp.gov.my',
  },
  MBSP: {
    name: 'Majlis Bandaraya Seberang Perai (MBSP)',
    whatsapp: '',
    email: 'aduan@mbsp.gov.my',
    phone: '1800886777',
    portal: '',
  },
  PBA: {
    name: 'Perbadanan Bekalan Air Pulau Pinang (PBAPP)',
    whatsapp: '6042558255',
    email: 'customer@pba.com.my',
    phone: '042558255',
    portal: '',
  },
  TNB: {
    name: 'TNB CareLine',
    whatsapp: '',
    email: 'CareLine@myTNB.my',
    phone: '15454',
    portal: '',
  },
  JKR: {
    name: 'Jabatan Kerja Raya (JKR)',
    whatsapp: '',
    email: '',
    phone: '',
    portal: '',
  },
};

const ELECTRICAL_KEYWORDS_REGEX =
  /\b(electrical|electric|power\s*line|power\s*lines|cable|cables|transformer|streetlight|street\s*light|lamp\s*post|power\s*outage|blackout|live\s*wire|exposed\s*wire|utility\s*pole|feeder\s*pillar|tnb)\b/i;

const WATER_KEYWORDS_REGEX =
  /\b(water\s*pipe|burst\s*pipe|pipe\s*leak|leaking\s*pipe|water\s*main|water\s*leak|pba|pbapp)\b/i;

export function isElectricalIssue(
  issueType?: string,
  responsibleAuthority?: string,
  isElectricalFlag?: boolean
): boolean {
  if (isElectricalFlag) return true;
  if (responsibleAuthority && responsibleAuthority.toUpperCase().includes('TNB')) {
    return true;
  }
  if (issueType && ELECTRICAL_KEYWORDS_REGEX.test(issueType)) {
    return true;
  }
  return false;
}

export function isWaterPipeIssue(
  issueType?: string,
  responsibleAuthority?: string
): boolean {
  if (responsibleAuthority && responsibleAuthority.toUpperCase().includes('PBA')) {
    return true;
  }
  if (issueType && WATER_KEYWORDS_REGEX.test(issueType)) {
    return true;
  }
  return false;
}

export function resolveAuthorityKey(
  responsibleAuthority?: string,
  isElectrical?: boolean,
  issueType?: string
): AuthorityKey | null {
  if (isElectrical || isElectricalIssue(issueType, responsibleAuthority)) {
    return 'TNB';
  }
  if (isWaterPipeIssue(issueType, responsibleAuthority)) {
    return 'PBA';
  }
  const upper = (responsibleAuthority || '').toUpperCase();
  if (upper.includes('MBPP') && upper.includes('MBSP')) return null;
  if (upper.includes('MBPP')) return 'MBPP';
  if (upper.includes('MBSP')) return 'MBSP';
  if (upper.includes('JKR')) return 'JKR';
  return null;
}
