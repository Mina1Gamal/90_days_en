// ===== إعدادات Firebase (اختيارية) =====
// املأ القيم دي من: Firebase Console > Project settings > Your apps > Web app > SDK setup and configuration.
// ملحوظة: إعدادات الـ Web App في Firebase مش أسرار (الحماية بتتم عن طريق Firestore Rules)، فمسموح تترفع على GitHub.
// لو سبتها فاضية: الموقع يشتغل في وضع Local (التقدم محفوظ على الجهاز فقط).
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
// مفتاح VAPID العام للإشعارات (Firebase Console > Project settings > Cloud Messaging > Web Push certificates). اختياري.
export const VAPID_KEY = '';
