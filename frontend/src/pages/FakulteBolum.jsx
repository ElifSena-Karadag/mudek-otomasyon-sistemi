import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Pencil, Trash2, X } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from "../services/api";

const muhendislikBolumleri = [
  "Bilgisayar Mühendisliği",
  "Yazılım Mühendisliği",
  "Elektrik-Elektronik Mühendisliği",
  "Makine Mühendisliği",
  "İnşaat Mühendisliği",
  "Endüstri Mühendisliği",
  "Kimya Mühendisliği",
  "Gıda Mühendisliği",
  "Çevre Mühendisliği",
  "Mekatronik Mühendisliği",
  "Biyomedikal Mühendisliği",
  "Malzeme Bilimi ve Mühendisliği",
  "Metalurji ve Malzeme Mühendisliği",
  "Harita Mühendisliği",
  "Jeoloji Mühendisliği",
  "Maden Mühendisliği",
  "Enerji Sistemleri Mühendisliği",
  "Otomotiv Mühendisliği",
];

function FakulteBolum() {
  const { departments, setDepartments, addLog } = useMudek();

  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");

  const emptyForm = {
    fakulte: "Mühendislik Fakültesi",
    bolum: "",
    egitimDili: "",
    peo: "",
  };

  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    async function loadDepartments() {
      const data = await getDepartments();
      setDepartments(data);
    }

    loadDepartments();
  }, [setDepartments]);

  const filteredDepartments = useMemo(() => {
    return departments.filter((item) => {
      const searchMatch =
        item.bolum?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.fakulte?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.peo?.toLowerCase().includes(searchTerm.toLowerCase());

      const departmentMatch = departmentFilter
        ? item.bolum === departmentFilter
        : true;

      const languageMatch = languageFilter
        ? item.egitimDili === languageFilter
        : true;

      return searchMatch && departmentMatch && languageMatch;
    });
  }, [departments, searchTerm, departmentFilter, languageFilter]);

  const openAddModal = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setErrors({});
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setFormData({
      fakulte: item.fakulte,
      bolum: item.bolum,
      egitimDili: item.egitimDili,
      peo: item.peo,
    });
    setEditingId(item.id);
    setErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setFormData(emptyForm);
    setEditingId(null);
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.bolum) newErrors.bolum = true;
    if (!formData.egitimDili) newErrors.egitimDili = true;
    if (!formData.peo.trim()) newErrors.peo = true;

    const sameDepartmentExists = departments.some(
      (item) =>
        item.bolum === formData.bolum &&
        item.egitimDili === formData.egitimDili &&
        item.id !== editingId
    );

    if (sameDepartmentExists) {
      newErrors.bolum = true;
      alert("Bu bölüm ve eğitim dili zaten kayıtlı.");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      if (editingId) {
        const updated = await updateDepartment(editingId, formData);
        setDepartments((prev) =>
          prev.map((item) => (item.id === editingId ? updated : item))
        );

        await addLog({
          scope: "admin",
          islem: `${formData.bolum} bölüm bilgileri güncellendi.`,
          islemTuru: "Fakülte/Bölüm Güncelleme",
          yapanKisi: "Süper Admin",
          rol: "Süper Admin",
          bolum: formData.bolum,
        });
      } else {
        const created = await createDepartment(formData);
        setDepartments((prev) => [...prev, created]);

        await addLog({
          scope: "admin",
          islem: `${formData.bolum} bölümü sisteme eklendi.`,
          islemTuru: "Fakülte/Bölüm Ekleme",
          yapanKisi: "Süper Admin",
          rol: "Süper Admin",
          bolum: formData.bolum,
        });
      }

      closeModal();
    } catch (error) {
      console.error(error);
      alert("Bölüm bilgisi kaydedilemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Bu bölüm bilgisini silmek istediğinize emin misiniz?"
    );

    if (!confirmDelete) return;

    const deletedItem = departments.find((item) => item.id === id);

    try {
      await deleteDepartment(id);
      setDepartments((prev) => prev.filter((item) => item.id !== id));

      await addLog({
        scope: "admin",
        islem: `${deletedItem?.bolum || "Bölüm"} sistemden silindi.`,
        islemTuru: "Fakülte/Bölüm Silme",
        yapanKisi: "Süper Admin",
        rol: "Süper Admin",
        bolum: deletedItem?.bolum || "",
      });
    } catch (error) {
      console.error(error);
      alert("Bölüm bilgisi silinemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  return (
    <div className="page">
      <div className="page-header-row">
        <div>
          <h1>Fakülte ve Bölüm Bilgileri - PEO</h1>
          <p>Fakülte, bölüm, eğitim dili ve program genel amacı yönetimi</p>
        </div>

        <button className="primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          Yeni Ekle
        </button>
      </div>

      <div className="filter-row">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Bölüm veya Fakülte Ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
        >
          <option value="">Bölüm Seçin</option>

          {muhendislikBolumleri.map((bolum) => (
            <option key={bolum} value={bolum}>
              {bolum}
            </option>
          ))}
        </select>

        <select
          value={languageFilter}
          onChange={(e) => setLanguageFilter(e.target.value)}
        >
          <option value="">Eğitim Dili Seçin</option>
          <option value="Türkçe">Türkçe</option>
          <option value="İngilizce">İngilizce</option>
        </select>
      </div>

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>No</th>
              <th>Fakülte Adı</th>
              <th>Bölüm Adı</th>
              <th>Eğitim Dili</th>
              <th>Program Genel Amacı</th>
              <th>Aksiyonlar</th>
            </tr>
          </thead>

          <tbody>
            {filteredDepartments.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-table">
                  Henüz bölüm kaydı bulunmuyor.
                </td>
              </tr>
            ) : (
              filteredDepartments.map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>
                  <td>{item.fakulte}</td>
                  <td>{item.bolum}</td>
                  <td>{item.egitimDili}</td>
                  <td className="truncate-cell">{item.peo}</td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="icon-btn edit"
                        onClick={() => openEditModal(item)}
                        title="Düzenle"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        className="icon-btn delete"
                        onClick={() => handleDelete(item.id)}
                        title="Sil"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="form-modal">
            <div className="modal-header">
              <h2>
                {editingId
                  ? "Bölüm Bilgilerini Düzenle"
                  : "Yeni Bölüm Bilgisi Ekle"}
              </h2>

              <button className="close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Fakülte Adı</label>
                <input type="text" value="Mühendislik Fakültesi" disabled />
              </div>

              <div className="form-group">
                <label>
                  Eğitim Dili
                  {errors.egitimDili && <span className="required-mark">!</span>}
                </label>
                <select
                  value={formData.egitimDili}
                  onChange={(e) =>
                    setFormData({ ...formData, egitimDili: e.target.value })
                  }
                  className={errors.egitimDili ? "input-error" : ""}
                >
                  <option value="">Eğitim dili seçin</option>
                  <option value="Türkçe">Türkçe</option>
                  <option value="İngilizce">İngilizce</option>
                </select>
              </div>

              <div className="form-group full">
                <label>
                  Bölüm Adı
                  {errors.bolum && <span className="required-mark">!</span>}
                </label>
                <select
                  value={formData.bolum}
                  onChange={(e) =>
                    setFormData({ ...formData, bolum: e.target.value })
                  }
                  className={errors.bolum ? "input-error" : ""}
                >
                  <option value="">Bölüm seçin</option>

                  {muhendislikBolumleri.map((bolum) => (
                    <option key={bolum} value={bolum}>
                      {bolum}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group full">
                <label>
                  Program Genel Amacı (PEO)
                  {errors.peo && <span className="required-mark">!</span>}
                </label>
                <textarea
                  rows="6"
                  placeholder="Program genel amacını yazın..."
                  value={formData.peo}
                  onChange={(e) =>
                    setFormData({ ...formData, peo: e.target.value })
                  }
                  className={errors.peo ? "input-error" : ""}
                />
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

export default FakulteBolum;