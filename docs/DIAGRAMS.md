# 📊 Sistem Diyagramları

Bu dosya, MÜDEK Otomasyon Sistemi'nin teknik diyagramlarını içermektedir.

---

## 1. Use Case Diyagramı

```mermaid
graph TD
    Instructor["Öğretim Üyesi"]
    Committee["MÜDEK Komisyonu"]
    Head["Bölüm Başkanı"]

    subgraph System ["MÜDEK Otomasyon Sistemi"]
        UC1(("Kullanıcı Girişi (JWT)"))
        UC2(("Soru-PÇ Eşleştirme"))
        UC3(("Öğrenci Not Girişi"))
        UC4(("Başarı Analizi & Grafikler"))
        UC5(("Kanıt/Arşiv Yükleme"))
        UC6(("PUKÖ Aksiyon Planı Oluşturma"))
    end

    Instructor --> UC1
    Instructor --> UC2
    Instructor --> UC3
    Instructor --> UC5

    Committee --> UC1
    Committee --> UC4
    Committee --> UC6

    Head --> UC1
    Head --> UC4
```

---

## 2. Class Diyagramı (Veri Modeli)

```mermaid
classDiagram
    class User {
        +int Id
        +string Name
        +string Email
        +string Role
    }
    class Course {
        +int Id
        +string CourseCode
        +string CourseName
        +string Semester
    }
    class LearningOutcome {
        +int Id
        +string Code
        +string Description
    }
    class ProgramOutcome {
        +int Id
        +string Code
        +string Description
    }
    class OutcomeMapping {
        +int Id
        +int CorrelationLevel
    }
    class Evaluation {
        +int Id
        +decimal AttainmentRate
        +string RawData
    }
    class EvidenceFile {
        +int Id
        +string FileName
        +string Category
    }

    User "1" -- "*" Course : manages
    Course "1" -- "*" LearningOutcome : contains
    LearningOutcome "1" -- "*" OutcomeMapping : maps to
    ProgramOutcome "1" -- "*" OutcomeMapping : maps from
    LearningOutcome "1" -- "*" Evaluation : results in
    Course "1" -- "*" EvidenceFile : has
```

---

## 3. Sequence Diyagramı (Login Akışı)

```mermaid
sequenceDiagram
    participant User as Kullanıcı
    participant Frontend as React Frontend
    participant API as .NET API
    participant DB as MySQL Database

    User->>Frontend: Giriş Bilgilerini Girer (Email, Şifre)
    Frontend->>API: POST /api/auth/login
    API->>DB: Kullanıcıyı Sorgula
    DB-->>API: Kullanıcı Verisi
    API->>API: Şifre Doğrulama (Hash Check)
    API->>API: JWT Token Oluştur
    API-->>Frontend: 200 OK (JWT Token + User Info)
    Frontend->>Frontend: Token'ı LocalStorage'a Kaydet
    Frontend-->>User: Dashboard'a Yönlendir
```
