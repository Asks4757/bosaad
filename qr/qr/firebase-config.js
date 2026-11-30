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

// بريد المدير، ليُعرض له رابط صفحة الإدارة (الصلاحية الفعلية تحددها قواعد الأمان)
export const ADMIN_EMAILS = [];

// اسم المدرسة كما يظهر في الصفحات
export const SCHOOL_NAME = "";
