# Kozmos Mobile

Expo Go için hazırlanmış mobil uygulama. Web projesindeki Express API ile aynı verileri kullanır.

## Expo Go ile çalıştırma

1. Bilgisayar ve telefon aynı Wi-Fi ağına bağlı olsun.
2. Bilgisayarın yerel IP adresini bulun (`ipconfig`).
3. `mobile/.env` dosyasını oluşturup IP adresini yazın:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.100:3001/api
```

4. API ve Expo sunucusunu ayrı terminallerde başlatın:

```bash
# frontend klasöründe
npm run api

# mobile klasöründe
npm install
npm start
```

5. Terminaldeki QR kodu Expo Go ile okutun. Windows güvenlik duvarı 3001 portuna izin vermelidir.

Telefon yerine Android emülatörü kullanıyorsanız API adresi için `http://10.0.2.2:3001/api` kullanın.

## Kontrol edilen çıktı

Android Metro bundle başarıyla üretildi:

```bash
npx expo export --platform android --output-dir .expo-export
```
