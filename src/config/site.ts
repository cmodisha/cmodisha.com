export interface CredentialItem {
  title: string;
  place: string;
}

export interface PortalItem {
  nameEn: string;
  nameOr: string;
  domain: string;
  url: string;
  descEn: string;
  descOr: string;
  badge: string;
  verifiedEn: string;
  verifiedOr: string;
}

export interface HelplineItem {
  num: string;
  en: string;
  or: string;
  subEn: string;
  subOr: string;
  tag: string;
  urgent: boolean;
}

export interface GoldenHourStep {
  id: string;
  en: string;
  or: string;
}

export const SITE = {
  name: 'Common Man Odisha',
  shortName: 'CM Odisha',
  domain: 'cmodisha.com',
  url: 'https://cmodisha.com',
  ogImage: 'https://cmodisha.com/og-image.png',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  themeColor: '#0f4c5c',
  taglineEn: 'Voices of Everyday Odisha — Societal Reflections & Civic Clarity',
  taglineOr: 'ସାଧାରଣ ମଣିଷର କଥା · ଓଡ଼ିଶା ନାଗରିକ ସଚେତନତା ଓ ସୃଜନଶୀଳ ବ୍ଲଗ୍',
  description:
    'An independent bilingual (English & Odia) citizen awareness and creative writing blog by Mr. Ramesh Biswal—highlighting societal issues of Odisha alongside verified public-service guides, 1930 cyber fraud checklists, and official portals.',
  rssTitle: 'Common Man Odisha RSS',
  rssPath: '/rss.xml',
  /**
   * Submission link for /contribute/.
   * Replace with a Tally or Google Form URL whenever ready.
   */
  contributeUrl:
    'mailto:editor@cmodisha.com?subject=Story%20or%20Citizen%20Issue%20Submission%20-%20Common%20Man%20Odisha&body=District%20%2F%20Block%3A%0ATopic%20%2F%20Issue%3A%0ALanguage%20(English%20%2F%20Odia)%3A%0ABrief%20Summary%20(Do%20not%20include%20Aadhaar%2C%20OTP%2C%20or%20bank%20details)%3A%0A',
  contributeCtaEn: 'Submit via Email / Form',
  contributeCtaOr: 'ଇମେଲ୍ / ଫର୍ମ ମାଧ୍ୟମରେ ପଠାନ୍ତୁ',
  /**
   * Optional newsletter link. Leave empty string to show the built-in Email Subscribe & RSS slots cleanly.
   */
  newsletterUrl: '',
  /**
   * Public Web Push VAPID key (safe for frontend browser PushManager subscription).
   * Private VAPID key is stored strictly in Cloudflare Worker Secrets (VAPID_PRIVATE_KEY).
   */
  vapidPublicKey:
    'BNvWSerb3MWs_RYwOG67Mc3MZxqVP13Bvphg-mOEK-5Ha2nI8W32jmsrZmJjbRiReAIfyjfBGfVWBiQPlmw6dmw',
} as const;

/**
 * Centralized official social & broadcast channels for Common Man Odisha.
 * Leave any URL as an empty string ("") to keep that channel hidden until ready.
 */
export const socialChannels = {
  /** Official WhatsApp Channel invite link, e.g. "https://whatsapp.com/channel/..." */
  whatsappChannel: '',
  /** Official Telegram channel/group URL, e.g. "https://t.me/..." */
  telegram: '',
  /** Official YouTube channel URL, e.g. "https://www.youtube.com/@..." */
  youtube: '',
  /** Official Facebook Page URL, e.g. "https://www.facebook.com/..." */
  facebook: '',
  /** Official Instagram profile URL, e.g. "https://www.instagram.com/..." */
  instagram: '',
  /** Official X (Twitter) profile URL, e.g. "https://x.com/..." */
  x: '',
} as const;

export interface ReaderCategory {
  id: string;
  en: string;
  or: string;
}

export const READER_CATEGORIES: ReaderCategory[] = [
  {
    id: 'schemes-welfare',
    en: 'Government Schemes & Welfare',
    or: 'ସରକାରୀ ଯୋଜନା ଓ କଲ୍ୟାଣ',
  },
  {
    id: 'students-exams',
    en: 'Students / Scholarships & Exams (BSE, CHSE, OPSC, OSSC, OSSSC, UGC-NET)',
    or: 'ଛାତ୍ରଛାତ୍ରୀ, ବୃତ୍ତି ଓ ପରୀକ୍ଷା (BSE, CHSE, OPSC, OSSC, OSSSC, UGC-NET)',
  },
  {
    id: 'agriculture-livelihoods',
    en: 'Agriculture & Livelihoods',
    or: 'କୃଷି ଓ ଜୀବିକା',
  },
  {
    id: 'forms-citizen-services',
    en: 'Forms & Citizen Services',
    or: 'ଫର୍ମ ଓ ନାଗରିକ ସେବା',
  },
  {
    id: 'culture-heritage',
    en: 'Odisha Culture & Heritage',
    or: 'ଓଡ଼ିଶା ସଂସ୍କୃତି ଓ ଐତିହ୍ୟ',
  },
  {
    id: 'literature-study',
    en: 'Literature & General Study',
    or: 'ସାହିତ୍ୟ ଓ ସାଧାରଣ ଅଧ୍ୟୟନ',
  },
];

export const AUTHOR = {
  name: 'Mr. Ramesh Biswal',
  role: 'Founder · Author · Administrator — Common Man Odisha',
  initials: 'RB',
  portraitPath: '/images/ramesh-biswal.webp',
  tags: [
    '✒️ Creative Content Writer',
    '💻 Tech Enthusiast',
    '🎓 Educator & Academic',
    '🌿 Literary Voice for Social Awareness',
  ] as const,
  credentials: [
    { title: 'M.A. in English', place: 'Ravenshaw University, Cuttack' },
    { title: 'Dual UGC-NET Qualified', place: 'English & Education' },
    { title: 'B.Ed.', place: 'UGCTE, Baripada' },
  ] satisfies CredentialItem[],
  bioEn:
    'Bringing together the craft of literature, the clarity of pedagogy, and modern web technology, Mr. Ramesh Biswal founded Common Man Odisha (cmodisha.com) as an independent bilingual platform. Expressive creative writing brings forward everyday societal realities of Odisha, while complex public systems, citizen rights, and cyber safety are simplified into actionable English and Odia guides for every household.',
  bioOr:
    'ସାହିତ୍ୟର ସମ୍ବେଦନଶୀଳତା, ଶିକ୍ଷାଦାନର ସ୍ପଷ୍ଟତା ଏବଂ ଆଧୁନିକ ୱେବ୍ ପ୍ରଯୁକ୍ତିବିଦ୍ୟାର ସମନ୍ୱୟରେ ଶ୍ରୀ ରମେଶ ବିଶ୍ୱାଳଙ୍କ ଦ୍ୱାରା ପ୍ରତିଷ୍ଠିତ Common Man Odisha (cmodisha.com) ଏକ ସ୍ୱାଧୀନ ଦ୍ୱିଭାଷୀ ମଞ୍ଚ। ଓଡ଼ିଶାର ସାଧାରଣ ମଣିଷର ସାମାଜିକ ବାସ୍ତବତାକୁ ସୃଜନଶୀଳ ଲେଖା ମାଧ୍ୟମରେ ଉପସ୍ଥାପନ କରିବା ସହ ସରକାରୀ ସେବା, ନାଗରିକ ଅଧିକାର ଓ ସାଇବର ସୁରକ୍ଷାକୁ ସରଳ ଓଡ଼ିଆ ଓ ଇଂରାଜୀରେ ପହଞ୍ଚାଇବା ଏହାର ମୂଳ ଲକ୍ଷ୍ୟ।',
  shortBioEn:
    'Educator, creative writer, and tech enthusiast crafting bilingual societal reflections and clear citizen guides for everyday Odisha.',
  shortBioOr:
    'ଶିକ୍ଷାବିତ୍, ସୃଜନଶୀଳ ଲେଖକ ଓ ପ୍ରଯୁକ୍ତିପ୍ରେମୀ — ଓଡ଼ିଶାର ସାମାଜିକ ବାସ୍ତବତା ଓ ନାଗରିକ ସଚେତନତା ପାଇଁ ଦ୍ୱିଭାଷୀ ଲେଖା।',
} as const;

export const CATEGORY_LABELS: Record<string, { en: string; or: string }> = {
  'welfare-schemes': { en: 'Welfare Schemes', or: 'କଲ୍ୟାଣକାରୀ ଯୋଜନା' },
  'cyber-safety': { en: 'Cyber Safety', or: 'ସାଇବର ସୁରକ୍ଷା' },
  'health-alerts': { en: 'Health Alerts', or: 'ସ୍ୱାସ୍ଥ୍ୟ ସତର୍କତା' },
  'citizen-services': { en: 'Citizen Services', or: 'ନାଗରିକ ସେବା' },
  'disaster-prep': { en: 'Disaster Preparedness', or: 'ବିପର୍ଯ୍ୟୟ ପ୍ରସ୍ତୁତି' },
  'culture-heritage': { en: 'Culture & Heritage', or: 'ସଂସ୍କୃତି ଓ ଐତିହ୍ୟ' },
  education: { en: 'Education', or: 'ଶିକ୍ଷା' },
};

export const GOLDEN_HOUR_STEPS: GoldenHourStep[] = [
  {
    id: 'gh-1',
    en: 'Dial 1930 immediately (within the first 1–2 hours to freeze funds).',
    or: 'ତୁରନ୍ତ 1930 ଡାଏଲ୍ କରନ୍ତୁ (ଟଙ୍କା ଫ୍ରିଜ୍ କରିବା ପାଇଁ ପ୍ରଥମ ୧–୨ ଘଣ୍ଟା ମଧ୍ୟରେ)।',
  },
  {
    id: 'gh-2',
    en: "Block compromised UPI / card via your bank's helpline or mobile app.",
    or: 'ବ୍ୟାଙ୍କ ହେଲ୍ପଲାଇନ୍ କିମ୍ବା ମୋବାଇଲ୍ ଆପ୍ ମାଧ୍ୟମରେ UPI / କାର୍ଡ ତୁରନ୍ତ ବ୍ଲକ୍ କରନ୍ତୁ।',
  },
  {
    id: 'gh-3',
    en: "Save UTR/Transaction ID, screenshots, scammer's phone number, and UPI ID.",
    or: 'UTR / ଟ୍ରାଞ୍ଜାକ୍ସନ୍ ID, ସ୍କ୍ରିନସଟ୍, ଠକର ଫୋନ୍ ନମ୍ବର ଏବଂ UPI ID ସୁରକ୍ଷିତ ରଖନ୍ତୁ।',
  },
  {
    id: 'gh-4',
    en: 'File the official complaint at cybercrime.gov.in and note the Acknowledgement Number.',
    or: 'cybercrime.gov.in ରେ ସରକାରୀ ଅଭିଯୋଗ ଦାଖଲ କରି Acknowledgement Number ଟିପି ରଖନ୍ତୁ।',
  },
  {
    id: 'gh-5',
    en: 'Check unauthorized SIM cards linked to your Aadhaar on sancharsaathi.gov.in.',
    or: 'sancharsaathi.gov.in ରେ ଆପଣଙ୍କ ଆଧାର ସହ ଯୋଡ଼ି ହୋଇଥିବା ଅଜଣା SIM କାର୍ଡ ଯାଞ୍ଚ କରନ୍ତୁ।',
  },
];

export const OFFICIAL_PORTALS: PortalItem[] = [
  {
    nameEn: 'Jana Sunani Odisha',
    nameOr: 'ଜନ ଶୁଣାଣି ଓଡ଼ିଶା',
    domain: 'janasunani.odisha.gov.in',
    url: 'https://janasunani.odisha.gov.in/',
    descEn: 'File and track state public grievances directly with departments or District Collectors.',
    descOr: 'ଜିଲ୍ଲାପାଳ କିମ୍ବା ସରକାରୀ ବିଭାଗକୁ ସିଧାସଳଖ ଅଭିଯୋଗ ଦାଖଲ ଓ ଟ୍ରାକ୍ କରନ୍ତୁ।',
    badge: 'Grievance',
    verifiedEn: 'Verified: Nov 2026',
    verifiedOr: 'ଯାଞ୍ଚିତ: ନଭେମ୍ବର ୨୦୨୬',
  },
  {
    nameEn: 'Bhulekh Odisha',
    nameOr: 'ଭୂଲେଖ ଓଡ଼ିଶା',
    domain: 'bhulekh.ori.nic.in',
    url: 'https://bhulekh.ori.nic.in/',
    descEn: 'View and download official Record of Rights (ROR / Land Patta) and plot maps online.',
    descOr: 'ଜମି ପଟ୍ଟା (ROR) ଏବଂ ମୌଜା ନକ୍ସା ଅନଲାଇନ୍‌ରେ ଦେଖନ୍ତୁ ଓ ଡାଉନଲୋଡ୍ କରନ୍ତୁ।',
    badge: 'Land Records',
    verifiedEn: 'Verified: Nov 2026',
    verifiedOr: 'ଯାଞ୍ଚିତ: ନଭେମ୍ବର ୨୦୨୬',
  },
  {
    nameEn: 'National Cyber Crime Portal',
    nameOr: 'ଜାତୀୟ ସାଇବର କ୍ରାଇମ୍ ପୋର୍ଟାଲ୍',
    domain: 'cybercrime.gov.in',
    url: 'https://cybercrime.gov.in/',
    descEn: 'Register online financial, UPI, banking, and social media cyber fraud complaints.',
    descOr: 'UPI, ବ୍ୟାଙ୍କିଂ ଏବଂ ଅନଲାଇନ୍ ସାଇବର ଠକେଇ ବିରୁଦ୍ଧରେ ସରକାରୀ ଅଭିଯୋଗ କରନ୍ତୁ।',
    badge: 'Cyber Safety',
    verifiedEn: 'Verified: Nov 2026',
    verifiedOr: 'ଯାଞ୍ଚିତ: ନଭେମ୍ବର ୨୦୨୬',
  },
  {
    nameEn: 'Sanchar Saathi',
    nameOr: 'ସଞ୍ଚାର ସାଥୀ',
    domain: 'sancharsaathi.gov.in',
    url: 'https://sancharsaathi.gov.in/',
    descEn: 'Block lost/stolen mobile phones (CEIR) and check unauthorized SIMs issued on your ID.',
    descOr: 'ହଜିଯାଇଥିବା ମୋବାଇଲ୍ ବ୍ଲକ୍ କରନ୍ତୁ ଏବଂ ନିଜ ନାଁରେ ଥିବା ଅଜଣା SIM ଯାଞ୍ଚ କରନ୍ତୁ।',
    badge: 'Telecom ID',
    verifiedEn: 'Verified: Nov 2026',
    verifiedOr: 'ଯାଞ୍ଚିତ: ନଭେମ୍ବର ୨୦୨୬',
  },
  {
    nameEn: 'e-District Odisha',
    nameOr: 'ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ ଓଡ଼ିଶା',
    domain: 'edistrict.odisha.gov.in',
    url: 'https://edistrict.odisha.gov.in/',
    descEn: 'Apply online for caste, income, resident, solvency, and legal heir certificates.',
    descOr: 'ଜାତି, ଆୟ, ବାସିନ୍ଦା ଏବଂ ଉତ୍ତରାଧିକାରୀ ପ୍ରମାଣପତ୍ର ଅନଲାଇନ୍‌ରେ ଆବେଦନ କରନ୍ତୁ।',
    badge: 'Certificates',
    verifiedEn: 'Verified: Nov 2026',
    verifiedOr: 'ଯାଞ୍ଚିତ: ନଭେମ୍ବର ୨୦୨୬',
  },
  {
    nameEn: 'RTI Odisha Portal',
    nameOr: 'ଆରଟିଆଇ (RTI) ଓଡ଼ିଶା ପୋର୍ଟାଲ୍',
    domain: 'rtiodisha.gov.in',
    url: 'https://rtiodisha.gov.in/',
    descEn: 'Submit Right to Information applications and first appeals to Odisha public authorities.',
    descOr: 'ଓଡ଼ିଶାର ସରକାରୀ କାର୍ଯ୍ୟାଳୟରୁ ସୂଚନା ଅଧିକାର (RTI) ଆଇନରେ ତଥ୍ୟ ମାଗନ୍ତୁ।',
    badge: 'Transparency',
    verifiedEn: 'Verified: Nov 2026',
    verifiedOr: 'ଯାଞ୍ଚିତ: ନଭେମ୍ବର ୨୦୨୬',
  },
];

export const HELPLINES: HelplineItem[] = [
  {
    num: '1930',
    en: 'Cyber & UPI Fraud',
    or: 'ସାଇବର ଓ UPI ଠକେଇ',
    subEn: 'Report within Golden Hour to freeze funds',
    subOr: 'ଟଙ୍କା ଫ୍ରିଜ୍ ପାଇଁ ତୁରନ୍ତ କଲ୍ କରନ୍ତୁ',
    tag: 'Urgent · 24×7',
    urgent: true,
  },
  {
    num: '155335',
    en: 'CM Grievance / Jana Sunani',
    or: 'ଜନ ଶୁଣାଣି (ସଂଯୋଗ)',
    subEn: 'Odisha State Public Grievance Helpline',
    subOr: 'ଓଡ଼ିଶା ସରକାରୀ ଅଭିଯୋଗ ହେଲ୍ପଲାଇନ୍',
    tag: 'Odisha State',
    urgent: false,
  },
  {
    num: '112',
    en: 'Police, Fire & Emergency',
    or: 'ପୋଲିସ୍, ଅଗ୍ନିଶମ ଓ ଜରୁରୀକାଳୀନ',
    subEn: 'Single unified emergency response',
    subOr: 'ସମସ୍ତ ଜରୁରୀକାଳୀନ ସହାୟତା',
    tag: '24×7',
    urgent: false,
  },
  {
    num: '108',
    en: 'Free Ambulance Service',
    or: 'ମାଗଣା ଆମ୍ବୁଲାନ୍ସ ସେବା',
    subEn: 'Emergency medical transport across Odisha',
    subOr: 'ଜରୁରୀକାଳୀନ ଚିକିତ୍ସା ପରିବହନ',
    tag: 'Medical · 24×7',
    urgent: false,
  },
  {
    num: '181',
    en: 'Women Helpline Odisha',
    or: 'ମହିଳା ହେଲ୍ପଲାଇନ୍ ଓଡ଼ିଶା',
    subEn: 'Immediate protection, rescue & counseling',
    subOr: 'ମହିଳା ସୁରକ୍ଷା ଓ ତୁରନ୍ତ ସହାୟତା',
    tag: '24×7',
    urgent: false,
  },
  {
    num: '1098',
    en: 'Childline Emergency Support',
    or: 'ଚାଇଲ୍ଡଲାଇନ୍ ଶିଶୁ ସୁରକ୍ଷା',
    subEn: 'Protection & care for children in distress',
    subOr: 'ବିପଦରେ ଥିବା ଶିଶୁଙ୍କ ପାଇଁ ସହାୟତା',
    tag: '24×7',
    urgent: false,
  },
  {
    num: '1912',
    en: 'Electricity Complaint Helpline',
    or: 'ବିଦ୍ୟୁତ୍ ଅଭିଯୋଗ ହେଲ୍ପଲାଇନ୍',
    subEn: 'TPCODL / TPNODL / TPSODL / TPWODL',
    subOr: 'ବିଦ୍ୟୁତ୍ ସରବରାହ ଓ ତ୍ରୁଟି ଅଭିଯୋଗ',
    tag: 'Power',
    urgent: false,
  },
  {
    num: '1967',
    en: 'Food Security & Ration Card',
    or: 'ଖାଦ୍ୟ ସୁରକ୍ଷା ଓ ରାସନ କାର୍ଡ',
    subEn: 'PDS, ration card & grain supply issues',
    subOr: 'ରାସନ କାର୍ଡ ଓ ଯୋଗାଣ ସମ୍ବନ୍ଧୀୟ ଅଭିଯୋଗ',
    tag: 'Civil Supplies',
    urgent: false,
  },
];
