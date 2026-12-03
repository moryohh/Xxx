# سجل التغييرات

## 2026-12-03 — تأسيس تطبيق Native
- إنشاء فرع مستقل native-android-foundation دون تعديل main.
- إضافة هيكل تطبيق React Native/Expo منفصل.
- اعتماد APK للتجربة وAAB للنشر.
- توثيق خطة الحفاظ على الموقع وبياناته دون حذف.
- لم يتم إصدار APK/AAB أو النشر على Google Play بعد.

## 2026-12-03 — إصلاح فحوصات Android الأولية
- نقل إعداد دعم RTL إلى المستوى الصحيح في إعدادات Expo.
- تحديث React Native إلى الإصدار المتوافق 0.88.1 مع Expo SDK 58.
- إعادة تشغيل فحوصات CI مطلوبة قبل اعتبار البناء ناجحاً.

## 2026-12-03 — تصحيح إعدادات Android
- إزالة الخاصية usesCleartextTraffic غير المدعومة من مخطط Expo.
- يعتمد منع HTTP غير المشفر على إعدادات Android الافتراضية مع target API حديث؛ يجب التحقق من manifest الناتج قبل الإصدار النهائي.
- إعادة تشغيل فحص Expo وتصدير Android عبر GitHub Actions.

## 2026-12-03 — بناء APK تلقائياً دون Expo account
- توسيع GitHub Actions لتوليد مشروع Android الأصلي عبر Expo Prebuild.
- إضافة تجميع APK تجريبي Debug باستخدام Gradle على GitHub runner.
- رفع APK كـ workflow artifact لمدة 14 يوماً عند نجاح البناء.
- هذا APK للتجربة وليس إصدار متجر أو نسخة موقعة للنشر.
