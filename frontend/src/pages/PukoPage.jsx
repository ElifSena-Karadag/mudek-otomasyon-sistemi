import { useState } from "react";
import { Plus, X } from "lucide-react";

const statusOptions = ["Açık", "Devam", "Kapalı"];

const initialProblems = [
  {
    id: 1,
    title: "Ders değerlendirme geri dönüşleri gecikiyor",
    description: "Öğrenci geri bildirimlerinin dönem sonunda toplanması iyileştirme hızını düşürüyor.",
    status: "Açık",
  },
  {
    id: 2,
    title: "PÇ - DÇ eşleştirme kayıtları eksik",
    description: "Bazı derslerde ders çıktıları ile program çıktıları arasındaki ilişki yeterince belgelenmemiş.",
    status: "Devam",
  },
  {
    id: 3,
    title: "Kanıt dosyaları dağınık tutuluyor",
    description: "Arşiv yapısı standart olmadığı için akreditasyon hazırlığında ek kontrol ihtiyacı doğuyor.",
    status: "Kapalı",
  },
];

const initialActionPlans = [
  {
    id: 1,
    title: "Dönem içi ara geri bildirim formu yayınla",
    owner: "Bölüm Kalite Komisyonu",
    targetDate: "2026-06-10",
    progress: "Planlandı",
  },
  {
    id: 2,
    title: "Eksik PÇ - DÇ eşleştirmelerini tamamla",
    owner: "Ders Koordinatörleri",
    targetDate: "2026-06-20",
    progress: "Devam Ediyor",
  },
  {
    id: 3,
    title: "Kanıt klasör şablonunu standardize et",
    owner: "Bölüm Sekreterliği",
    targetDate: "2026-06-28",
    progress: "Tamamlandı",
  },
];

const emptyForm = {
  title: "",
  description: "",
  status: "Açık",
};

function PukoPage() {
  const [problems, setProblems] = useState(initialProblems);
  const [actionPlans] = useState(initialActionPlans);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  const openModal = () => {
    setFormData(emptyForm);
    setErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setFormData(emptyForm);
    setErrors({});
    setShowModal(false);
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) newErrors.title = true;
    if (!formData.description.trim()) newErrors.description = true;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validateForm()) return;

    setProblems((prev) => [
      ...prev,
      {
        id: Date.now(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        status: formData.status,
      },
    ]);

    closeModal();
  };

  const handleStatusChange = (id, status) => {
    setProblems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  };

  return (
    <div className="page">
      <div className="page-header-row">
        <div>
          <h1>Sürekli İyileştirme</h1>
          <p>
            Problem listesi ve aksiyon planları mock veri ile yönetilir. Durum
            güncellemeleri anında tabloya yansır.
          </p>
        </div>

        <button className="primary-btn" onClick={openModal}>
          <Plus size={18} />
          Yeni Problem Ekle
        </button>
      </div>

      <div className="table-card" style={{ marginBottom: "24px" }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Problem</th>
              <th>Açıklama / Alan</th>
              <th>Durum</th>
            </tr>
          </thead>

          <tbody>
            {problems.map((item) => (
              <tr key={item.id}>
                <td>{item.title}</td>
                <td>{item.description}</td>
                <td>
                  <select
                    value={item.status}
                    onChange={(event) =>
                      handleStatusChange(item.id, event.target.value)
                    }
                    style={{ minWidth: "120px" }}
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-card">
        <div className="modal-header">
          <div>
            <h2>Aksiyon Planları</h2>
            <p className="form-hint">
              Sürekli iyileştirme kapsamında tanımlanan örnek aksiyon planları.
            </p>
          </div>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Aksiyon</th>
              <th>Sorumlu</th>
              <th>Hedef Tarih</th>
              <th>İlerleme</th>
            </tr>
          </thead>

          <tbody>
            {actionPlans.map((item) => (
              <tr key={item.id}>
                <td>{item.title}</td>
                <td>{item.owner}</td>
                <td>{item.targetDate}</td>
                <td>{item.progress}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="form-modal">
            <div className="modal-header">
              <h2>Yeni Problem</h2>

              <button className="close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <div className="form-grid">
              <div className="form-group full">
                <label>
                  Problem Başlığı
                  {errors.title && <span className="required-mark">!</span>}
                </label>
                <input
                  type="text"
                  placeholder="Problem başlığını yazın..."
                  value={formData.title}
                  onChange={(event) =>
                    setFormData({ ...formData, title: event.target.value })
                  }
                  className={errors.title ? "input-error" : ""}
                />
              </div>

              <div className="form-group full">
                <label>
                  Açıklama
                  {errors.description && (
                    <span className="required-mark">!</span>
                  )}
                </label>
                <textarea
                  rows="5"
                  placeholder="Problem açıklamasını yazın..."
                  value={formData.description}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      description: event.target.value,
                    })
                  }
                  className={errors.description ? "input-error" : ""}
                />
              </div>

              <div className="form-group">
                <label>Durum</label>
                <select
                  value={formData.status}
                  onChange={(event) =>
                    setFormData({ ...formData, status: event.target.value })
                  }
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="modal-actions">
              <button className="secondary-btn" onClick={closeModal}>
                İptal
              </button>

              <button className="primary-btn" onClick={handleSave}>
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PukoPage;
