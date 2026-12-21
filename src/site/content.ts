/** Everything on the public website that the teacher can edit. */
export interface Photo { src: string; alt: string; cap: string }
export interface Item { title: string; text: string }
export interface ExamGroup { group: string; exams: string[] }

export const CONTENT_VERSION = 3

export type UiKey =
  | 'brand' | 'brandHi' | 'navAbout' | 'navLearning' | 'navGallery' | 'navWhy' | 'navReviews' | 'navContact'
  | 'book' | 'onGoogle' | 'reviewsWord' | 'whatsapp' | 'whatsappShort' | 'call'
  | 'stat1n' | 'stat1l' | 'stat2n' | 'stat2l' | 'stat3n' | 'stat3l'
  | 'letters' | 'aboutFig' | 'aboutCaption' | 'levelWord' | 'whyRating' | 'readGoogle'
  | 'lblPhone' | 'lblLandline' | 'lblAddress' | 'lblWhatsapp' | 'sendMsg' | 'callNow' | 'callLandline' | 'directions'
  | 'footerName' | 'footerPlace' | 'copyright' | 'bigWord'

export interface SiteContent {
  v: number
  hero: {
    instituteName: string
    subtitle: string
    rating: string
    reviews: string
    line1: string
    line2: string
    intro: string
    tagline: string
    photo: string
    photoNote: string
  }
  about: {
    eyebrow: string
    title: string
    subtitle: string
    body: string
    points: string[]
    photo: string
  }
  reviews: { eyebrow: string; title: string; intro: string }
  founder: {
    eyebrow: string; name: string; role: string; place: string; photo: string
    intro: string[]
    qualifications: string[]
    sections: { title: string; paragraphs: string[] }[]
    quote: string[]
  }
  safety: {
    eyebrow: string
    title: string
    subtitle: string
    items: string[]
  }
  learning: {
    eyebrow: string
    title: string
    intro: string
    dbhps: {
      title: string
      subtitle: string
      lead: string
      groups: ExamGroup[]
    }
    spoken: {
      title: string
      subtitle: string
      lead: string
      items: string[]
    }
    school: {
      title: string
      subtitle: string
      body: string
    }
    modes: {
      title: string
      lead: string
      items: string[]
    }
  }
  gallery: { eyebrow: string; title: string; photos: Photo[] }
  why: { eyebrow: string; title: string; intro: string; items: Item[] }
  band: { eyebrow: string; english: string; subline: string; motto: string }
  cta: { eyebrow: string; title: string; intro: string }
  contact: { eyebrow: string; title: string; intro: string; phone: string; landline: string; address: string }
  /** every small label, button text and number on the page */
  ui: Record<UiKey, string>
  /** which ready-made colour theme the website uses */
  theme: { palette: string }
}

export const defaultContent: SiteContent = {
  v: CONTENT_VERSION,
  hero: {
    instituteName: 'DASAGRIVA HINDI INSTITUTE',
    subtitle: 'Exclusive Hindi Learning Centre',
    rating: '4.9',
    reviews: '18',
    line1: 'We Are Here',
    line2: 'for Your Dream!',
    intro: 'Hindi tuition and coaching classes in Old Washermanpet, Chennai — opposite to Washermenpet Metro. 16 years of experience and 30 batches sent for Dakshin Bharat Hindi Prachar Sabha (DBHPS) examinations.',
    tagline: 'Learn Hindi. Speak Hindi.',
    photo: '/photos/classroom-wide.jpg',
    photoNote: 'No overcrowded batches. Individual attention and deep understanding for every student.',
  },
  about: {
    eyebrow: 'Hindi Is for Everyone!',
    title: 'No Gender Bias – Hindi Is for Everyone!',
    subtitle: 'We welcome boys and girls, men and women with equal respect and encouragement.',
    body: 'Hindi learning has no gender barriers. All you need is interest, consistency and dedication.',
    points: [
      'There is no age limit and no special qualification required to learn Hindi.',
      'Our students range from 5 years to 60 years and above.',
    ],
    photo: '/photos/tutor.jpg',
  },
  reviews: {
    eyebrow: 'Reviews',
    title: 'What Students & Parents Say',
    intro: 'Read what our students and parents say about Dasagriva Hindi Institute, and share your own experience.',
  },
  founder: {
    eyebrow: 'About the Founder',
    name: 'Chamundeeswari',
    role: 'Founder & Hindi Educator',
    place: 'Dasagriva Hindi Institute, Chennai',
    photo: '/photos/founder.jpg',
    intro: [
      'Chamundeeswari is the founder of Dasagriva Hindi Institute, Chennai. She holds a Master’s Degree in History and has completed Praveen from Dakshina Bharat Hindi Prachar Sabha.',
      'She is passionate about making Hindi learning simple, structured and effective for students of all ages.',
      'Through Dasagriva Hindi Institute, her aim is to make Hindi education accessible to everyone and help learners develop confidence in learning and using the Hindi language.',
    ],
    qualifications: ['Master’s Degree in History', 'Praveen – Dakshina Bharat Hindi Prachar Sabha'],
    sections: [
      {
        title: 'Personal Values & Social Vision',
        paragraphs: [
          'Beyond her passion for teaching, Chamundeeswari is an enthusiastic nature lover who strongly believes in environmental protection and the preservation of nature for future generations.',
          'She is deeply interested in social reform and believes in rational thinking, equality, scientific temper and education. Inspired by the ideals of Thanthai Periyar, she encourages people to question superstitions, irrational beliefs and outdated social practices.',
          'She believes that education should not merely provide knowledge but should also create awareness, promote independent thinking and contribute to building a rational, compassionate and progressive society.',
        ],
      },
      {
        title: 'Mission & Vision',
        paragraphs: [
          'Her mission is to make education meaningful by encouraging confidence, awareness and independent thinking.',
          'Beyond language education, she believes in nurturing respect for nature, social responsibility, equality and a progressive outlook.',
        ],
      },
    ],
    quote: [
      'Education should create awareness, not just provide knowledge.',
      'A better society begins with rational thinking, respect for nature and the courage to question outdated beliefs.',
    ],
  },
  safety: {
    eyebrow: 'Safety & Comfort',
    title: 'A Safe and Secure Learning Space',
    subtitle: 'Your child’s safety and comfort are our priority.',
    items: [
      'CCTV monitoring',
      'Biometric system to monitor students’ entry and exit timings',
    ],
  },
  learning: {
    eyebrow: 'Courses Offered',
    title: 'Courses Offered',
    intro: 'Comprehensive Hindi coaching centre in Chennai for Dakshin Bharat Hindi Prachar Sabha (DBHPS) Central Government Certificate Examinations, Spoken Hindi and School Hindi.',
    dbhps: {
      title: '1. Dakshin Bharat Hindi Prachar Sabha Examinations',
      subtitle: 'Central Government Certificate Examinations',
      lead: 'We provide coaching for the following examinations:',
      groups: [
        { group: 'Basic Examination', exams: ['Parichaya'] },
        { group: 'Lower Examinations', exams: ['Prathmic', 'Madhyama', 'Rashtrabhasha'] },
        { group: 'Higher Examinations', exams: ['Praveshika', 'Visharad Poorvardh', 'Visharad Uttarardh', 'Praveen Poorvardh', 'Praveen Uttarardh'] },
      ],
    },
    spoken: {
      title: '2. Spoken Hindi – 6-Month Course',
      subtitle: 'Read • Write • Speak',
      lead: 'Learn Hindi with confidence through:',
      items: [
        'Reading and writing',
        'Everyday conversation',
        'Vocabulary building',
        'Grammar and pronunciation',
        'Practical speaking activities',
        'Regular practice for fluency',
      ],
    },
    school: {
      title: '3. School Hindi',
      subtitle: 'All Syllabuses • All Classes • All Grades',
      body: 'Hindi coaching for school students following different syllabuses, including CBSE, Matric and other school curriculum.',
    },
    modes: {
      title: 'Learning Modes',
      lead: 'We offer flexible learning options to suit your convenience:',
      items: [
        'Offline Classes',
        'Online Classes',
        'On-Call Classes',
        'Audio Classes',
      ],
    },
  },
  gallery: {
    eyebrow: 'Life at Dasagriva',
    title: 'Moments from our classroom',
    photos: [
      { src: '/photos/classroom-wide.jpg', alt: 'Hindi tuition class in progress at Dasagriva Hindi Institute in Old Washermanpet, Chennai', cap: 'In the classroom' },
      { src: '/photos/logo-girl.jpg', alt: 'Students holding the Dasagriva Hindi Institute logo in Chennai', cap: 'Our students' },
      { src: '/photos/exam-day.jpg', alt: 'Hindi exam day with students and parents at Dasagriva Hindi Institute', cap: 'Exam day' },
      { src: '/photos/classroom-lights.jpg', alt: 'Students studying Hindi in the classroom at Dasagriva Hindi Institute', cap: 'Focused learning' },
      { src: '/photos/logo-group.jpg', alt: 'Students with the Dasagriva Hindi Institute logo in Old Washermanpet', cap: 'Proud learners' },
      { src: '/photos/exam-group.jpg', alt: 'Students group photo at the DBHPS Hindi examination centre', cap: 'Together at the exam centre' },
    ],
  },
  why: {
    eyebrow: 'Why Choose Us',
    title: 'Why Choose Dasagriva Hindi Institute?',
    intro: 'Learning Hindi is easier than you think. For 16 years we have helped students of every age start with simple words and grow into confident speakers, with individual attention in a friendly, encouraging space.',
    items: [
      { title: '16 Years of Experience', text: '16 Years of Experience in teaching Hindi with dedication and commitment.' },
      { title: '30 DBHPS Batches', text: 'Successfully sent 30 batches of students for Dakshin Bharat Hindi Prachar Sabha (DBHPS) examinations.' },
      { title: 'Welcoming Ambience', text: 'A pleasant, cool and welcoming ambience — not the monotonous atmosphere of a regular classroom.' },
      { title: 'Individual Attention', text: 'No overcrowded batches. We believe in giving individual attention and deep understanding to every student.' },
      { title: 'Friendly & Encouraging', text: 'A friendly and encouraging learning environment where every student feels comfortable and confident.' },
    ],
  },
  band: {
    eyebrow: 'Your Dream, Our Commitment',
    english: 'Just come here and share your dream with us. Take back your dream as a reality!',
    subline: 'Learn today, use it throughout your life.',
    motto: 'DASAGRIVA HINDI INSTITUTE · Learn Hindi. Speak Hindi.',
  },
  cta: {
    eyebrow: 'Your Dream, Our Commitment',
    title: 'Let your Hindi learning journey begin with us.',
    intro: 'It’s never too late to learn a new language. Start with simple words and gradually build your confidence.',
  },
  contact: {
    eyebrow: 'Contact Us',
    title: 'Visit Dasagriva Hindi Institute',
    intro: 'Visit our Hindi learning centre in Old Washermanpet, Chennai — opposite to Washermenpet Metro — or reach us by mobile, landline or WhatsApp.',
    phone: '9003299122',
    landline: '044 46409904',
    address: '3A, Kathbada 2nd Lane, Basin Bridge Road, Kathbada Road, Opposite to Washermenpet Metro, near Government Mint ITI, Old Washermanpet, Chennai, Tamil Nadu 600021',
  },
  ui: {
    brand: 'Dasagriva',
    brandHi: 'Hindi Institute',
    navAbout: 'About',
    navLearning: 'Courses',
    navGallery: 'Gallery',
    navWhy: 'Why Us',
    navReviews: 'Reviews',
    navContact: 'Contact',
    book: 'Enquire now',
    onGoogle: 'on Google',
    reviewsWord: 'reviews',
    whatsapp: 'Chat on WhatsApp',
    whatsappShort: 'WhatsApp',
    call: 'Call',
    stat1n: '16',
    stat1l: 'Years experience',
    stat2n: '30',
    stat2l: 'DBHPS batches',
    stat3n: '5–60+',
    stat3l: 'Age range (yrs)',
    letters: 'अ आ इ ई उ ऊ ए ऐ ओ औ क ख ग घ च छ ज झ ट ठ ड ढ त थ द ध न प फ ब भ म य र ल व श ष स ह',
    aboutFig: 'Fig. 01',
    aboutCaption: 'Dasagriva Hindi Institute — Hindi Learning Centre in Old Washermanpet, Chennai',
    levelWord: 'Level',
    whyRating: 'Google rating',
    readGoogle: 'Read them on Google',
    lblPhone: 'Mobile',
    lblLandline: 'Landline',
    lblAddress: 'Address',
    lblWhatsapp: 'WhatsApp',
    sendMsg: 'Send us a message',
    callNow: 'Call mobile',
    callLandline: 'Call landline',
    directions: 'Get directions',
    footerName: 'Dasagriva Hindi Institute',
    footerPlace: 'Exclusive Hindi Learning Centre · Opposite to Washermenpet Metro, Old Washermanpet, Chennai',
    copyright: 'Dasagriva Hindi Institute',
    bigWord: 'Dasagriva',
  },
  theme: { palette: 'midnight' },
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Fills anything missing with the defaults, so a half-saved or empty record never breaks the site. */
function merge<T>(def: T, over: unknown): T {
  if (Array.isArray(def)) return (Array.isArray(over) ? over : def) as T
  if (isObj(def)) {
    const o = isObj(over) ? over : {}
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(def)) out[k] = merge((def as Record<string, unknown>)[k], o[k])
    return out as T
  }
  return (typeof over === typeof def && over !== null ? over : def) as T
}

const LEGACY_PHOTOS = new Set([
  '/photos/classroom-wide.jpg',
  '/photos/tutor.jpg',
])

/**
 * Merges saved site edits with `defaultContent`.
 * Legacy v1 snapshots (from the earlier Tuition draft) keep only the chosen colour theme
 * and any custom uploaded photos, while upgrading all institute copy, courses, contacts and address to v2.
 */
export function mergeContent(over?: unknown): SiteContent {
  if (!isObj(over)) return defaultContent
  if (over.v !== CONTENT_VERSION) {
    const legacyTheme = isObj(over.theme) ? over.theme : undefined
    const legacyHero = isObj(over.hero) ? over.hero : undefined
    const legacyAbout = isObj(over.about) ? over.about : undefined
    const legacyGallery = isObj(over.gallery) ? over.gallery : undefined
    const photos = Array.isArray(legacyGallery?.photos)
      ? (legacyGallery.photos as Photo[]).map((p) => ({
          ...p,
          alt: (p.alt || '').replace(/Dasagriva Hindi Tuition/gi, 'Dasagriva Hindi Institute'),
        }))
      : defaultContent.gallery.photos

    return {
      ...defaultContent,
      hero: {
        ...defaultContent.hero,
        ...(typeof legacyHero?.photo === 'string' && !LEGACY_PHOTOS.has(legacyHero.photo) ? { photo: legacyHero.photo } : {}),
      },
      about: {
        ...defaultContent.about,
        ...(typeof legacyAbout?.photo === 'string' && !LEGACY_PHOTOS.has(legacyAbout.photo) ? { photo: legacyAbout.photo } : {}),
      },
      gallery: {
        ...defaultContent.gallery,
        photos,
      },
      theme: merge(defaultContent.theme, legacyTheme),
    }
  }
  return merge(defaultContent, over)
}

export const phoneDigits = (p: string) => {
  const d = p.replace(/\D/g, '')
  if (d.length === 10) return '91' + d
  if (d.startsWith('0') && d.length === 11) return '91' + d.slice(1)
  return d
}
