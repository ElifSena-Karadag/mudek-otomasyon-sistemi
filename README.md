# 🎓 BIL402 — MÜDEK Akreditasyon Otomasyon Sistemi

## 📌 Proje Hakkında
Bu proje, Bilgisayar Mühendisliği Bölümü'nün **MÜDEK akreditasyon sürecini** dijital ortamda yönetmek amacıyla geliştirilmiş web tabanlı bir sistemdir.

Sistem aşağıdaki süreçleri kapsamaktadır:
- Veri toplama
- Kanıt (evidence) yönetimi
- Ölçme ve değerlendirme
- Sürekli iyileştirme (PUKÖ)

---

## 👥 Grup 3 — Ekip

| İsim | Rol | Branch |
|------|-----|--------|
| **Meryem Betül Çelik** | Takım Lideri, Backend Auth, DevOps | `feature/auth` |
| **Nisa Kevser** | Veritabanı (MySQL) | `feature/database` |
| **Nisa İstemihan** | Test (JMeter, Postman) | `feature/database` |
| **Eslem Yıldız** | Frontend (React) | `feature/frontend` |
| **Elif Sena** | Frontend (React) | `feature/frontend` |
| **Kamuran** | Backend Ölçme-Değerlendirme | `feature/assessment` |
| **Yusuf** | Backend Arşiv Yönetimi | `feature/archive` |

---

## 🛠️ Teknoloji Stack

| Katman | Teknoloji |
|--------|-----------|
| **Backend** | .NET 8 Web API |
| **Veritabanı** | MySQL 8.0 + Entity Framework Core |
| **Frontend** | React (Vite) |
| **Authentication** | JWT Bearer Token |

---

## ⚙️ Kurulum

### 🔧 Gereksinimler
- .NET 8 SDK
- Node.js 18+
- MySQL 8.0
- Docker (opsiyonel)

### 🚀 Backend Kurulumu
```bash
cd MudekOtomasyon.API
dotnet restore
dotnet ef database update
dotnet run
```

### 💻 Frontend Kurulumu
```bash
cd mudek-frontend
npm install
npm run dev
```

### 🐳 Docker ile Çalıştırma
```bash
docker-compose up -d
```

---

## 📦 Proje Modülleri

### 📚 Müfredat Yönetimi
- Program Çıktıları (PÇ)
- Ders Çıktıları (ÖÇ)
- PÇ - ÖÇ matrisi

### 🗂️ Arşiv Yönetimi
- Ders dosyaları
- Öğrenci çalışmaları (en iyi / orta / en zayıf)

### 📊 Ölçme - Değerlendirme
- Anket yönetimi
- Çıktı sağlanma oranları
- Grafiksel raporlar

### 🔄 Sürekli İyileştirme (PUKÖ)
- Problem tespiti
- Aksiyon planları
- İyileştirme takibi

---

## 👥 Paydaş Analizi (Stakeholder Analysis)

MÜDEK akreditasyon süreci, bir mühendislik programının kalitesini sürekli iyileştirmeyi hedefler. Sistemin paydaşları ve rollerini şu şekilde kategorize edebiliriz:

### 1. İç Paydaşlar (Internal Stakeholders)
*   **Öğretim Üyeleri (Instructors):** Ders içeriklerini yönetmek, sınav sorularını program çıktıları (PÇ) ile eşleştirmek ve öğrenci notlarını sisteme girmek.
*   **MÜDEK Komisyonu (MÜDEK Committee):** Tüm bölümün akreditasyon sürecini takip etmek, eksik kanıtları tespit etmek ve PUKÖ döngüsünü yönetmek.
*   **Bölüm Başkanlığı (Department Administration):** Sistemin genel işleyişini denetlemek ve iyileştirme kararlarını onaylamak.
*   **Öğrenciler (Students):** Eğitim sürecinin merkezindeki öznelerdir. Anketler aracılığıyla geri bildirim sağlarlar.

### 2. Dış Paydaşlar (External Stakeholders)
*   **MÜDEK (Değerlendiriciler):** Kurumun eğitim kalitesini denetleyen dış otorite. Kanıtların düzenli ve şeffaf sunulmasını beklerler.
*   **Mezunlar (Alumni):** Program çıktılarının iş hayatındaki karşılığını ölçmek için anketlere katılırlar.
*   **İşverenler (Employers / Industry):** Sektörün ihtiyaç duyduğu yetkinliklere sahip mühendislerin yetiştirilmesi için geri bildirim sağlarlar.

---

## ⚙️ Fonksiyonel Gereksinimler (Functional Requirements)

1.  **Kullanıcı Yönetimi:** Sistem; Yönetici, Öğretim Üyesi ve Komisyon Üyesi rollerini desteklemeli ve JWT tabanlı kimlik doğrulama sağlamalıdır.
2.  **Müfredat Yönetimi:** Program Çıktıları (PÇ) ve Öğrenme Çıktıları (ÖÇ) tanımlanabilmeli, bunlar arasındaki ilişki matrisi (Mapping) yönetilebilmelidir.
3.  **Soru-PÇ Eşleştirme:** Sınav soruları ilgili program çıktılarıyla yüzdesel olarak eşleştirilebilmelidir.
4.  **Not Girişi ve Analiz:** Öğrenci notları sisteme girilebilmeli ve PÇ sağlanma oranları otomatik olarak hesaplanmalıdır.
5.  **Raporlama:** PÇ başarı oranları Dashboard üzerinde grafiksel (Recharts) olarak sunulmalıdır.
6.  **Kanıt Yönetimi:** Derslere ait materyaller (sınavlar, ödevler vb.) dijital arşivde saklanabilmeli ve kategorize edilebilmelidir.
7.  **PUKÖ Takibi:** Sürekli iyileştirme kapsamında aksiyon planları oluşturulabilmeli ve takibi yapılabilmelidir.

---

## 🚀 Fonksiyonel Olmayan Gereksinimler (Non-Functional Requirements)

1.  **Performans:** API yanıt süreleri optimize edilmeli, yüksek veri yükü altında sistem kararlılığını korumalıdır.
2.  **Güvenlik:** Kullanıcı şifreleri güvenli algoritmalarla saklanmalı, yetkisiz API erişimleri JWT ile engellenmelidir.
3.  **Kullanılabilirlik:** Arayüz, modern ve kullanıcı dostu olmalı; karmaşık matris işlemleri sezgisel bir şekilde gerçekleştirilebilmelidir.
4.  **Erişilebilirlik:** Sistem, tüm modern web tarayıcılarıyla uyumlu çalışmalıdır.
5.  **Ölçeklenebilirlik:** Mikroservis mimarisine uygun, Docker konteyner yapısı sayesinde kolayca ölçeklenebilir olmalıdır.
6.  **Veri Bütünlüğü:** Veritabanı seviyesinde ilişkisel bütünlük korunmalı, tutarsız veri girişi engellenmelidir.

---

## 🎭 Kullanım Senaryoları (Use Cases)

### 1. Soru-PÇ Eşleştirme ve Not Girişi
*   **Aktör:** Öğretim Üyesi
*   **Süreç:** Öğretim üyesi dersi seçer, sınav sorularını tanımlar ve her soru için PÇ katkı oranlarını belirler. Öğrenci notları girildikten sonra sistem başarı oranlarını otomatik hesaplar.

### 2. Program Çıktısı Başarı Analizi
*   **Aktör:** MÜDEK Komisyonu / Bölüm Başkanı
*   **Süreç:** Yetkili kullanıcı Dashboard üzerinden programın genel başarı grafiğini inceler ve hedeflerin altında kalan çıktıları analiz eder.

### 3. Kanıt (Evidence) Yönetimi
*   **Aktör:** Öğretim Üyesi
*   **Süreç:** Dönem sonunda ders materyalleri ve kategorize edilmiş (En İyi/Orta/Zayıf) öğrenci çalışmaları dijital arşive yüklenir.

### 4. Sürekli İyileştirme (PUKÖ) Süreci
*   **Aktör:** MÜDEK Komisyonu
*   **Süreç:** Başarısız çıktılar için aksiyon planları oluşturulur, öğretim üyelerine iletilir ve bir sonraki dönemde iyileşme durumu takip edilir.

---

## 📊 Sistem Diyagramları
Projenin teknik mimarisini (Use Case, Class ve Sequence diyagramları) aşağıdaki bağlantıda bulabilirsiniz:

👉 [**Sistem Diyagramları (docs/DIAGRAMS.md)**](docs/DIAGRAMS.md)

---

## 📌 Notlar
Bu proje, akademik amaçlı geliştirilmiş olup MÜDEK akreditasyon süreçlerini kolaylaştırmayı hedeflemektedir.
<<<<<<< HEAD

=======
>>>>>>> dev
