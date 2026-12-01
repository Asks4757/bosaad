// إعدادات Firebase الخاصة بالمدرسة
// الصق هنا القيم التي يعطيك إياها Firebase (الخطوة 5 في دليل الإعداد).
// هذه القيم ليست سرية، والحماية الحقيقية في قواعد الأمان firestore.rules.

export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

// بريد المدير (الصلاحية الفعلية تحددها قواعد الأمان في Firebase)
export const ADMIN_EMAILS = [];
// بريد المدير مشفّراً بـ SHA-256 حتى لا يظهر في المستودع العام
export const ADMIN_EMAIL_HASHES = ["ada741879950312656f6a0db7f8053fe2ce8851467901b6d8dcf81984aaaca7e"];

// اسم المدرسة كما يظهر في الصفحات
export const SCHOOL_NAME = "";
