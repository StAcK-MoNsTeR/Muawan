// بيانات الدعم الفني / Support details
const SUPPORT = { email: 'karkishejo@gmail.com', phone: '+962 7 8866 5344' };

const EN = {
  'معوان': 'Muawan', 'نظام إدارة مكتب المحاماة': 'Law Office Management System',
  'الرئيسية': 'Home', 'الموكلون': 'Clients', 'القضايا': 'Cases', 'الأتعاب': 'Fees',
  'تسجيل الخروج': 'Log out', 'تغيير كلمة المرور': 'Change password', 'تبديل الحساب': 'Switch account', 'القائمة': 'Menu',
  'تسجيل الدخول': 'Sign in', 'دخول': 'Sign in', 'إنشاء حساب': 'Create account', 'إنشاء الحساب': 'Create account', 'إنشاء حساب جديد': 'Create a new account',
  'لديك حساب؟ تسجيل الدخول': 'Have an account? Sign in', 'اسم المستخدم': 'Username', 'كلمة المرور': 'Password', 'تأكيد كلمة المرور': 'Confirm password',
  'رمز التحقق': 'Verification code', 'تحديث': 'Refresh', 'الحسابات المستخدمة سابقًا على هذا الجهاز': 'Accounts previously used on this device',
  'كلمتا المرور غير متطابقتين': 'Passwords do not match',
  'الدعم الفني': 'Technical support', 'البريد الإلكتروني': 'Email', 'الهاتف': 'Phone',
  'القضايا الجارية': 'Active cases', 'إجمالي الأتعاب': 'Total fees', 'المقبوض': 'Collected', 'المتبقي': 'Remaining',
  'الجلسات القادمة': 'Upcoming sessions', 'أتعاب غير مسددة': 'Unpaid fees', 'لا توجد جلسات قادمة': 'No upcoming sessions', 'لا توجد أتعاب متبقية': 'No outstanding fees',
  'التاريخ': 'Date', 'رقم القضية': 'Case no.', 'الموضوع': 'Subject', 'الموكل': 'Client', 'المحكمة': 'Court', 'الحالة': 'Status', 'الجلسة القادمة': 'Next session',
  'الاسم': 'Name', 'الرقم الوطني': 'National ID', 'عدد القضايا': 'Cases', 'المبلغ': 'Amount', 'ملاحظات': 'Notes', 'القضية': 'Case',
  'الأتعاب والدفعات': 'Fees & payments', 'موكل': 'client', 'قضية': 'case', 'دفعة': 'payment',
  'الاسم الكامل': 'Full name', 'العنوان': 'Address', 'موضوع القضية': 'Case subject', 'الخصم': 'Opponent', 'موعد الجلسة القادمة': 'Next session date',
  'الأتعاب المتفق عليها (د.أ)': 'Agreed fee (JOD)', 'المبلغ (د.أ)': 'Amount (JOD)', 'تاريخ الدفعة': 'Payment date', 'د.أ': 'JOD', 'الأتعاب المتفق عليها': 'Agreed fee',
  'محكمة الصلح': 'Magistrate Court', 'محكمة البداية': 'Court of First Instance', 'محكمة الاستئناف': 'Court of Appeal', 'محكمة التمييز': 'Court of Cassation',
  'المحكمة الإدارية': 'Administrative Court', 'المحكمة الشرعية': 'Sharia Court',
  'جارية': 'Active', 'مؤجلة': 'Postponed', 'محكومة': 'Judged', 'مغلقة': 'Closed',
  'بحث': 'Search', 'كل الحالات': 'All statuses', 'إضافة': 'Add', 'تعديل': 'Edit', 'حذف': 'Delete', 'الملف': 'File', 'حفظ': 'Save', 'إلغاء': 'Cancel',
  'لا توجد سجلات': 'No records', 'هل أنت متأكد من الحذف؟': 'Are you sure you want to delete?',
  'رجوع': 'Back', 'طباعة': 'Print', 'ملف القضية': 'Case file', 'الدفعات': 'Payments', 'تسجيل دفعة': 'Record payment', 'لا توجد دفعات مسجلة': 'No payments recorded',
  'كلمة المرور الحالية': 'Current password', 'كلمة المرور الجديدة (8 أحرف على الأقل)': 'New password (at least 8 characters)', 'تم تغيير كلمة المرور': 'Password changed',
  'يرجى تسجيل الدخول': 'Please sign in', 'رمز التحقق غير صحيح': 'Incorrect verification code', 'اسم المستخدم أو كلمة المرور غير صحيحة': 'Incorrect username or password',
  'محاولات كثيرة. حاول مرة أخرى بعد 15 دقيقة': 'Too many attempts. Try again in 15 minutes', 'اسم المستخدم مستخدم مسبقًا': 'Username already taken',
  'اسم المستخدم 3-30 حرفًا (إنجليزية وأرقام) وكلمة المرور 8 أحرف على الأقل': 'Username: 3-30 English letters/numbers; password: at least 8 characters',
  'لا يمكن الحذف: السجل مرتبط ببيانات أخرى': 'Cannot delete: record is linked to other data', 'تعذّر حفظ البيانات': 'Could not save data',
  'كلمة المرور الحالية غير صحيحة': 'Current password is incorrect', 'كلمة المرور الجديدة 8 أحرف على الأقل': 'New password must be at least 8 characters',
  'الخادم غير متصل. شغّل npm start ثم افتح http://localhost:3000': 'Server not reachable. Run npm start, then open http://localhost:3000'
};
let lang = localStorage.getItem('lang') || 'ar';
const t = s => (lang === 'en' && EN[s]) || s;

function applyLang() {
  const h = document.documentElement; h.lang = lang; h.dir = lang === 'en' ? 'ltr' : 'rtl';
  document.title = t('معوان') + ' | ' + t('نظام إدارة مكتب المحاماة');
  document.querySelectorAll('[data-i]').forEach(x => { x.dataset.ar ??= x.textContent; x.textContent = t(x.dataset.ar); });
  const b = document.getElementById('lg'); if (b) b.textContent = lang === 'ar' ? 'English' : 'العربية';
  document.querySelector('footer')?.remove();
  document.body.insertAdjacentHTML('beforeend',
    `<footer><strong>${t('الدعم الفني')}</strong><span>${t('البريد الإلكتروني')}: <a href="mailto:${SUPPORT.email}">${SUPPORT.email}</a></span><span>${t('الهاتف')}: <a href="tel:${SUPPORT.phone.replace(/\s/g, '')}" dir="ltr">${SUPPORT.phone}</a></span></footer>`);
}
function setLang() {
  lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('lang', lang); applyLang();
  if (window.relang) relang();
}
applyLang();
