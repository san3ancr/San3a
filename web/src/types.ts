export type UserRole = 'craftsman' | 'customer';

export interface UserProfile {
  uid: string;
  name: string;
  phone: string;
  whatsapp: string;
  phoneKey?: string;
  whatsappKey?: string;
  role: UserRole;
  craft: string;
  region: string;
  available: boolean;
  createdAt: number;
  ratingSum: number;
  ratingCount: number;
  experienceYears?: number;
  latitude: number;
  longitude: number;
  bio?: string;
}

export interface Review {
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export interface CraftItem {
  name: string;
  icon: string;
}

export const CRAFT_ITEMS: CraftItem[] = [
  { name: 'سبّاك', icon: '🔧' },
  { name: 'كهربائي', icon: '⚡' },
  { name: 'نجّار', icon: '🪚' },
  { name: 'حدّاد', icon: '⚒️' },
  { name: 'بنّاء', icon: '🧱' },
  { name: 'دهّان', icon: '🎨' },
  { name: 'فني تكييف وتبريد', icon: '❄️' },
  { name: 'ميكانيكي سيارات', icon: '🚗' },
  { name: 'فني أجهزة كهربائية', icon: '🔌' },
  { name: 'جبس وديكور', icon: '🏛️' },
  { name: 'تركيب كاميرات مراقبة', icon: '📷' },
  { name: 'فني كمبيوتر وشبكات', icon: '💻' },
  { name: 'نقل أثاث', icon: '🚚' },
  { name: 'تنظيف منازل', icon: '🧹' },
  { name: 'خيّاط', icon: '🧵' },
  { name: 'حلاق', icon: '✂️' },
];

export const CRAFTS = CRAFT_ITEMS.map((c) => c.name);

export interface Wilaya {
  code: string;
  name: string;
}

export const WILAYAS: Wilaya[] = [
  { code: '01', name: 'أدرار' },
  { code: '02', name: 'الشلف' },
  { code: '03', name: 'الأغواط' },
  { code: '04', name: 'أم البواقي' },
  { code: '05', name: 'باتنة' },
  { code: '06', name: 'بجاية' },
  { code: '07', name: 'بسكرة' },
  { code: '08', name: 'بشار' },
  { code: '09', name: 'البليدة' },
  { code: '10', name: 'البويرة' },
  { code: '11', name: 'تمنراست' },
  { code: '12', name: 'تبسة' },
  { code: '13', name: 'تلمسان' },
  { code: '14', name: 'تيارت' },
  { code: '15', name: 'تيزي وزو' },
  { code: '16', name: 'الجزائر' },
  { code: '17', name: 'الجلفة' },
  { code: '18', name: 'جيجل' },
  { code: '19', name: 'سطيف' },
  { code: '20', name: 'سعيدة' },
  { code: '21', name: 'سكيكدة' },
  { code: '22', name: 'سيدي بلعباس' },
  { code: '23', name: 'عنابة' },
  { code: '24', name: 'قالمة' },
  { code: '25', name: 'قسنطينة' },
  { code: '26', name: 'المدية' },
  { code: '27', name: 'مستغانم' },
  { code: '28', name: 'المسيلة' },
  { code: '29', name: 'معسكر' },
  { code: '30', name: 'ورقلة' },
  { code: '31', name: 'وهران' },
  { code: '32', name: 'البيض' },
  { code: '33', name: 'إليزي' },
  { code: '34', name: 'برج بوعريريج' },
  { code: '35', name: 'بومرداس' },
  { code: '36', name: 'الطارف' },
  { code: '37', name: 'تندوف' },
  { code: '38', name: 'تيسمسيلت' },
  { code: '39', name: 'الوادي' },
  { code: '40', name: 'خنشلة' },
  { code: '41', name: 'سوق أهراس' },
  { code: '42', name: 'تيبازة' },
  { code: '43', name: 'ميلة' },
  { code: '44', name: 'عين الدفلى' },
  { code: '45', name: 'النعامة' },
  { code: '46', name: 'عين تموشنت' },
  { code: '47', name: 'غرداية' },
  { code: '48', name: 'غليزان' },
  { code: '49', name: 'تيميمون' },
  { code: '50', name: 'برج باجي مختار' },
  { code: '51', name: 'أولاد جلال' },
  { code: '52', name: 'بني عباس' },
  { code: '53', name: 'عين صالح' },
  { code: '54', name: 'عين قزام' },
  { code: '55', name: 'تقرت' },
  { code: '56', name: 'جانت' },
  { code: '57', name: 'المغير' },
  { code: '58', name: 'المنيعة' },
];

export const REGIONS = WILAYAS.map((w) => w.name);

export const EXPERIENCE_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: 'أقل من سنة' },
  { value: 1, label: 'سنة واحدة' },
  { value: 2, label: 'سنتان' },
  ...Array.from({ length: 18 }, (_, i) => {
    const value = i + 3;
    return { value, label: `${value} سنوات` };
  }),
  { value: 21, label: 'أكثر من 20 سنة' },
];

export function formatExperienceLabel(years?: number): string {
  const value = typeof years === 'number' && years >= 0 ? years : 0;
  return EXPERIENCE_OPTIONS.find((option) => option.value === value)?.label || `${value} سنة`;
}

export function normalizePhoneKey(raw: string): string {
  let digits = (raw || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('00213')) digits = digits.slice(2);
  else if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith('0')) digits = `213${digits.slice(1)}`;
  if (digits.length === 9 && /^[567]/.test(digits)) digits = `213${digits}`;
  // Algerian mobile numbers normalize to 213 + 9 digits.
  if (/^213[567]\d{8}$/.test(digits)) return digits;
  // Fallback: accept plausible international numbers.
  if (digits.length >= 8 && digits.length <= 15) return digits;
  return '';
}

export function formatWhatsappUrl(raw: string): string {
  const digits = normalizePhoneKey(raw);
  if (!digits) return '';
  return `https://wa.me/${digits}`;
}

export function formatWilayaLabel(region: string): string {
  const found = WILAYAS.find((w) => w.name === region);
  return found ? `${found.code} - ${found.name}` : region;
}
