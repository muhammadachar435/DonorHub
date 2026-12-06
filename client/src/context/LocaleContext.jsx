import React, { createContext, useState, useCallback, useMemo } from 'react';

export const LocaleContext = createContext(null);

const TRANSLATIONS = {
  en: {
    'common.skipToContent': 'Skip to main content',
    'common.langLabel': 'اردو',
    'common.langTitle': 'Switch labels to Urdu',
    'nav.home': 'Home',
    'nav.emergencyBoard': 'Emergency Board',
    'nav.becomeDonor': 'Become a Donor',
    'nav.hospitalPortal': 'Hospital Portal',
    'nav.login': 'Login',
    'nav.logout': 'Logout',
    'hero.titleLead': 'Every Second Counts in',
    'hero.titleHighlight': 'Saving Lives',
    'hero.subtitle':
      'DonorNexa connects verified Pakistani healthcare facilities with eligible blood donors in real time during critical emergencies while upholding patient confidentiality and donor fairness.',
    'hero.ctaEmergency': 'Live Emergency Board',
    'hero.ctaDonor': 'Register as Blood Donor',
    'hero.ctaHospital': 'Hospital Registration',
    'stats.activeRequests': 'Active Emergency Requisitions',
    'stats.registeredDonors': 'Registered Voluntary Donors',
    'stats.unitsFulfilled': 'Blood Units Fulfilled',
    'stats.verifiedHospitals': 'Verified Partner Hospitals',
    'emergencies.heading': 'Active Emergency Broadcasts',
    'emergencies.subheading':
      'Live emergency blood requests from verified medical institutions across Pakistan.',
    'auth.loginTitle': 'Portal Login',
    'auth.loginSubtitle': 'Access your Donor, Hospital, or Admin portal',
    'auth.emailLabel': 'Email Address',
    'auth.passwordLabel': 'Password',
    'auth.rememberMe': 'Remember me on this device (30 days)',
    'auth.signInBtn': 'Sign In to Portal',
    'auth.emailRequired': 'Email is required',
    'auth.emailInvalid': 'Enter a valid email address',
    'auth.passwordRequired': 'Password is required'
  },
  ur: {
    'common.skipToContent': 'مرکزی مواد پر جائیں',
    'common.langLabel': 'EN',
    'common.langTitle': 'Switch labels to English',
    'nav.home': 'صفحہ اول',
    'nav.emergencyBoard': 'ایمرجنسی بورڈ',
    'nav.becomeDonor': 'خون کا عطیہ دیں',
    'nav.hospitalPortal': 'ہسپتال پورٹل',
    'nav.login': 'لاگ ان',
    'nav.logout': 'لاگ آؤٹ',
    'hero.titleLead': 'ہر سیکنڈ قیمتی ہے',
    'hero.titleHighlight': 'زندگیاں بچانے میں',
    'hero.subtitle':
      'ڈونر نیکسہ پاکستان کے تصدیق شدہ ہسپتالوں کو ہنگامی حالات میں اہل خون عطیہ دہندگان سے فوری جوڑتا ہے، رازداری اور منصفانہ باری کے اصولوں کے ساتھ۔',
    'hero.ctaEmergency': 'لائیو ایمرجنسی بورڈ',
    'hero.ctaDonor': 'بطور ڈونر رجسٹر ہوں',
    'hero.ctaHospital': 'ہسپتال رجسٹریشن',
    'stats.activeRequests': 'فعال ہنگامی درخواستیں',
    'stats.registeredDonors': 'رجسٹرڈ رضاکار ڈونرز',
    'stats.unitsFulfilled': 'مکمل شدہ بلڈ یونٹس',
    'stats.verifiedHospitals': 'تصدیق شدہ پارٹنر ہسپتال',
    'emergencies.heading': 'فعال ہنگامی اعلانات',
    'emergencies.subheading': 'پاکستان بھر کے تصدیق شدہ طبی مراکز کی براہِ راست خون کی درخواستیں۔',
    'auth.loginTitle': 'پورٹل لاگ ان',
    'auth.loginSubtitle': 'اپنے ڈونر، ہسپتال یا ایڈمن پورٹل میں داخل ہوں',
    'auth.emailLabel': 'ای میل ایڈریس',
    'auth.passwordLabel': 'پاس ورڈ',
    'auth.rememberMe': 'اس ڈیوائس پر یاد رکھیں (30 دن)',
    'auth.signInBtn': 'سائن ان کریں',
    'auth.emailRequired': 'ای میل درج کرنا ضروری ہے',
    'auth.emailInvalid': 'درست ای میل ایڈریس درج کریں',
    'auth.passwordRequired': 'پاس ورڈ درج کرنا ضروری ہے'
  }
};

export function LocaleProvider({ children, initialLocale = 'en' }) {
  const [locale, setLocale] = useState(initialLocale);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => (prev === 'en' ? 'ur' : 'en'));
  }, []);

  const t = useCallback(
    (key, fallback) => {
      const table = TRANSLATIONS[locale] || TRANSLATIONS.en;
      return table[key] || TRANSLATIONS.en[key] || fallback || key;
    },
    [locale]
  );

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t,
      isRtl: locale === 'ur'
    }),
    [locale, toggleLocale, t]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export default LocaleProvider;
