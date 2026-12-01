// إعدادات Firebase الخاصة بالمدرسة
// الصق هنا القيم التي يعطيك إياها Firebase (الخطوة 5 في دليل الإعداد).
// هذه القيم ليست سرية، والحماية الحقيقية في قواعد الأمان firestore.rules.

export const firebaseConfig = {
  apiKey: "AIzaSyBzSmR0kT63fsm6jLZQFVFROUEWQAUP1QU",
  authDomain: "bosaad-f8583.firebaseapp.com",
  projectId: "bosaad-f8583",
  storageBucket: "bosaad-f8583.firebasestorage.app",
  messagingSenderId: "54817034023",
  appId: "1:54817034023:web:085bec69a1e699327be302"
};

// بريد المدير (الصلاحية الفعلية تحددها قواعد الأمان في Firebase)
export const ADMIN_EMAILS = [];
// بريد المدير مشفّراً بـ SHA-256 حتى لا يظهر في المستودع العام
export const ADMIN_EMAIL_HASHES = ["ada741879950312656f6a0db7f8053fe2ce8851467901b6d8dcf81984aaaca7e"];

// اسم المدرسة كما يظهر في الصفحات
export const SCHOOL_NAME = "متوسطة الحارث بن هشام";

// اسم مدير المدرسة والعام الدراسي في استمارة السلوك المتميز
export const PRINCIPAL_NAME = "عبد الله بن سعد السعيد";
export const SCHOOL_YEAR = "1448هـ";
