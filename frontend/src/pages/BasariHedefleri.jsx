import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { programCiktilari } from "../data/programCiktilari";
import { useMudek } from "../context/MudekContext";
import {
  createBasariHedefi,
  updateBasariHedefi,
  deleteBasariHedefi,
} from "../services/api";

function BasariHedefleri() {
  const { basariHedefleri, setBasariHedefleri, addLog, courses } = useMudek();

  const [pcFilter, setPcFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});

  const emptyForm = {
    kod: "",
    aciklama: "",
    ilgiliPcler: [],
    basari: "Hesaplanacak",
  };

  const [formData, setFormData] = useState(emptyForm);

  const nextBhCode = useMemo(() => {
    return `BH-${basariHedefleri.length + 1}`;
  }, [basariHedefleri]);

  const normPc = (code) => code?.replace("-", "") ?? code;

  const pcBasariMap = useMemo(() => {
    const map = {};
    for (const course of courses || []) {
      for (const evaluation of course.degerlendirmeler || []) {
        for (const question of evaluation.sorular || []) {
          const avg = Number(question.ortalama);
          if (Number.isNaN(avg)) continue;
          for (const pc of question.pcKatkilari || []) {
            const key = normPc(pc.kod);
            if (!map[key]) map[key] = [];
            map[key].push(avg);
          }
        }
      }
    }
    return map;
  }, [courses]);

  const hesaplaBasari = (ilgiliPcler) => {
    const values = [];
    for (const pcKod of ilgiliPcler || []) {
      const key = normPc(pcKod);
      const pcValues = pcBasariMap[key];
      if (pcValues && pcValues.length > 0) {
        const avg = pcValues.reduce((sum, v) => sum + v, 0) / pcValues.length;
        values.push(avg);
      }
    }
    if (values.length === 0) return "Hesaplanacak";
    const total = values.reduce((sum, v) => sum + v, 0);
    return `%${(total / values.length).toFixed(1)}`;
  };

  const filteredBasariHedefleri = useMemo(() => {
    if (!pcFilter) return basariHedefleri;
    const target = normPc(pcFilter);
    return basariHedefleri.filter((item) =>
      (item.ilgiliPcler || []).some((p) => normPc(p) === target)
    );
  }, [basariHedefleri, pcFilter]);

  const openAddModal = () => {
    setFormData({
      kod: nextBhCode,
      aciklama: "",
      ilgiliPcler: [],
      basari: "Hesaplanacak",
    });
    setEditingId(null);
    setErrors({});
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setFormData({
      kod: item.kod,
      aciklama: item.aciklama,
      ilgiliPcler: item.ilgiliPcler || [],
      basari: item.basari || "Hesaplanacak",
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

    if (!formData.aciklama.trim()) newErrors.aciklama = true;
    if (formData.ilgiliPcler.length === 0) newErrors.ilgiliPcler = true;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const togglePcSelection = (pcKod) => {
    const alreadySelected = formData.ilgiliPcler.includes(pcKod);

    if (alreadySelected) {
      setFormData({
        ...formData,
        ilgiliPcler: formData.ilgiliPcler.filter((kod) => kod !== pcKod),
      });
    } else {
      setFormData({
        ...formData,
        ilgiliPcler: [...formData.ilgiliPcler, pcKod],
      });
    }
  };

  const reorderBhCodesInBackend = async (list) => {
    const reordered = list.map((item, index) => ({
      ...item,
      kod: `BH-${index + 1}`,
    }));

    const updatedItems = await Promise.all(
      reordered.map((item) => updateBasariHedefi(item.id, item))
    );

    setBasariHedefleri(updatedItems);
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    const preparedData = {
      ...formData,
      aciklama: formData.aciklama.trim(),
      basari: formData.basari || "Hesaplanacak",
    };

    try {
      if (editingId) {
        const updated = await updateBasariHedefi(editingId, preparedData);

        setBasariHedefleri((prev) =>
          prev.map((item) => (item.id === editingId ? updated : item))
        );

        await addLog({
          scope: "admin",
          islem: `${preparedData.kod} başarı hedefi güncellendi.`,
          islemTuru: "Başarı Hedefi Güncelleme",
          yapanKisi: "Süper Admin",
          rol: "Süper Admin",
        });
      } else {
        const created = await createBasariHedefi(preparedData);

        setBasariHedefleri((prev) => [...prev, created]);

        await addLog({
          scope: "admin",
          islem: `${preparedData.kod} başarı hedefi eklendi.`,
          islemTuru: "Başarı Hedefi Ekleme",
          yapanKisi: "Süper Admin",
          rol: "Süper Admin",
        });
      }

      closeModal();
    } catch (error) {
      console.error(error);
      alert("Başarı hedefi kaydedilemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Bu başarı hedefini silmek istediğinize emin misiniz?"
    );

    if (!confirmDelete) return;

    const deletedItem = basariHedefleri.find((item) => item.id === id);

    try {
      await deleteBasariHedefi(id);

      const remaining = basariHedefleri.filter((item) => item.id !== id);
      await reorderBhCodesInBackend(remaining);

      await addLog({
        scope: "admin",
        islem: `${deletedItem?.kod || "Başarı hedefi"} silindi.`,
        islemTuru: "Başarı Hedefi Silme",
        yapanKisi: "Süper Admin",
        rol: "Süper Admin",
      });
    } catch (error) {
      console.error(error);
      alert("Başarı hedefi silinemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  return (
    <div className="page">
      <div className="page-header-row">
        <div>
          <h1>Başarı Hedefleri</h1>
          <p>
            Program çıktılarına bağlı başarı hedefleri tanımlanır. Başarı
            yüzdesi sistem tarafından hesaplanacaktır.
          </p>
        </div>

        <button className="primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          Yeni Başarı Hedefi Ekle
        </button>
      </div>

      <div className="filter-row">
        <select value={pcFilter} onChange={(e) => setPcFilter(e.target.value)}>
          <option value="">PÇ Bazlı Filtrele</option>

          {programCiktilari.map((pc) => (
            <option key={pc.kod} value={pc.kod}>
              {pc.kod} - {pc.ozet}
            </option>
          ))}
        </select>
      </div>

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>BH Kodu</th>
              <th>Başarı Hedefi Açıklaması</th>
              <th>İlgili PÇ</th>
              <th>Başarı</th>
              <th>Aksiyonlar</th>
            </tr>
          </thead>

          <tbody>
            {filteredBasariHedefleri.length === 0 ? (
              <tr>
                <td colSpan="5" className="empty-table">
                  Henüz başarı hedefi kaydı bulunmuyor.
                </td>
              </tr>
            ) : (
              filteredBasariHedefleri.map((item) => (
                <tr key={item.id}>
                  <td>{item.kod}</td>
                  <td className="truncate-cell">{item.aciklama}</td>
                  <td>
                    <div className="pc-chip-row">
                      {(item.ilgiliPcler || []).map((pcKod) => (
                        <span className="pc-chip" key={pcKod}>
                          {pcKod}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="auto-value">
                    {hesaplaBasari(item.ilgiliPcler)}
                  </td>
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
          <div className="form-modal" style={{ maxHeight: "90vh", overflowY: "auto" }}>
            <div className="modal-header" style={{ position: "sticky", top: 0, background: "#fff", zIndex: 1 }}>
              <h2>
                {editingId
                  ? "Başarı Hedefini Düzenle"
                  : "Yeni Başarı Hedefi Ekle"}
              </h2>

              <button className="close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <div className="form-grid">
              <div className="form-group full">
                <label>BH Kodu</label>
                <input type="text" value={formData.kod} disabled />
              </div>

              <div className="form-group full">
                <label>
                  Başarı Hedefi Açıklaması
                  {errors.aciklama && <span className="required-mark">!</span>}
                </label>

                <textarea
                  rows="5"
                  placeholder="Başarı hedefi açıklamasını yazın..."
                  value={formData.aciklama}
                  onChange={(e) =>
                    setFormData({ ...formData, aciklama: e.target.value })
                  }
                  className={errors.aciklama ? "input-error" : ""}
                />
              </div>

              <div className="form-group full">
                <label>
                  İlgili Program Çıktıları
                  {errors.ilgiliPcler && (
                    <span className="required-mark">!</span>
                  )}
                </label>

                <div
                  className={
                    errors.ilgiliPcler
                      ? "pc-select-grid pc-select-error"
                      : "pc-select-grid"
                  }
                >
                  {programCiktilari.map((pc) => (
                    <button
                      type="button"
                      key={pc.kod}
                      className={
                        formData.ilgiliPcler.includes(pc.kod)
                          ? "pc-select-card selected"
                          : "pc-select-card"
                      }
                      onClick={() => togglePcSelection(pc.kod)}
                    >
                      <strong>{pc.kod}</strong>
                      <span>{pc.ozet}</span>
                    </button>
                  ))}
                </div>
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

export default BasariHedefleri;