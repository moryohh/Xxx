# تطبيق حل معي — React Native

هذا مجلد تطبيق هاتف حقيقي باستخدام React Native وExpo. واجهات التطبيق والقوائم والأزرار والسبورة Native؛ لا يفتح الموقع داخل WebView ولا يعتمد على PWA.

## التشغيل
```bash
cd mobile
npm install
npx expo install --fix
npx expo-doctor
npx expo start
```

## بناء Android
```bash
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform android --profile production
```

- preview ينتج APK للتجربة.
- production ينتج AAB للنشر على Google Play.

قبل النشر: اربط المشروع بحساب Expo، راجع معرّف الحزمة، أنشئ أيقونة وشاشة بداية وسياسة خصوصية وصفحة دعم، واختبر جميع المواد على أجهزة فعلية.
