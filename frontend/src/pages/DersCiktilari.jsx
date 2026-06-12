import { useState, useEffect, useMemo, useCallback } from "react";
import { Plus, Pencil, Trash2, X, BookOpen, Table2 } from "lucide-react";
import { programCiktilari } from "../data/programCiktilari";
import { useMudek } from "../context/MudekContext";
import {
  getLearningOutcomesByCourse,
  createDersCiktisi,
  updateDersCiktisi,
  deleteDersCiktisi,
} from "../services/api";

// PÇ-1 ve PÇ1 formatlarını eşit kabul et
const normPc = (code) => (code || "").replace("-", "").trim();

function DersCiktilari() {
  const { courses, currentUser, addLog } = useMudek();

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [dersCiktilari, setDersCiktilari] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState("liste");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [pcFilter, setPcFilter] = useState("");

  const emptyForm = { kod: "", aciklama: "", ilgiliPcler: [] };
  const [formData, setFormData] = useState(emptyForm);

  // Ders hocası ise sadece kendi dersleri
  const filteredCourses = useMemo(() => {
    const rol = currentUser?.rol || "";
    if (rol === "Ders Hocası" || rol === "Instructor") {
      return courses.filter(
        (c) =>
          c.hoca &&
          c.hoca.trim().toLowerCase() ===
            (currentUser?.adSoyad || "").trim().toLowerCase()
      );
    }
    return courses;
  }, [courses, currentUser]);

  const selectedCourse = filteredCourses.find(
    (c) => String(c.id) === String(selectedCourseId)
  );

  const loadDersCiktilari = async (courseId) => {
    if (!courseId) { setDersCiktilari([]); return; }
    setLoading(true);
    try {
      const data = await getLearningOutcomesByCourse(Number(courseId));
      setDersCiktilari(data || []);
    } catch (err) {
      console.error(err);
      alert("Ders çıktıları alınamadı.");
    } finally {
      setLoading(false);
    }
  };

  const handleCourseChange = (e) => {
    setSelectedCourseId(e.target.value);
    setPcFilter("");
    setDersCiktilari([]);
    loadDersCiktilari(e.target.value);
  };

  // --- Başarı hesaplama (soru ortalaması × ağırlık) ---
  const hesaplaBasari = useCallback((dcItem) => {
    const ilgiliPcler = (dcItem.ilgiliPcler || []).map(normPc);
    if (!ilgiliPcler.length || !selectedCourse?.degerlendirmeler?.length)
      return dcItem.basari || "Hesaplanacak";

    const scores = [];
    for (const d of selectedCourse.degerlendirmeler) {
      for (const soru of d.sorular || []) {
        const soruPcler = (soru.pcKatkilari || []).map((pk) => normPc(pk.kod));
        if (!soruPcler.some((pk) => ilgiliPcler.includes(pk))) continue;
        const avg = Number(soru.ortalama);
        const max = Number(soru.maxPuan);
        if (!isNaN(avg) && !isNaN(max) && max > 0)
          scores.push((avg / max) * 100);
      }
    }

    if (!scores.length) return "Hesaplanacak";
    const ort = scores.reduce((s, v) => s + v, 0) / scores.length;
    return `%${ort.toFixed(1)}`;
  }, [selectedCourse]);

  // --- Filtre (normalize karşılaştırma) ---
  const filteredList = useMemo(() => {
    if (!pcFilter) return dersCiktilari;
    const target = normPc(pcFilter);
    return dersCiktilari.filter((item) =>
      (item.ilgiliPcler || []).some((p) => normPc(p) === target)
    );
  }, [dersCiktilari, pcFilter]);

  // --- Matris verisi ---
  const matrisData = useMemo(() => {
    const pcKodlari = programCiktilari.map((p) => p.kod);
    return dersCiktilari.map((dc) => ({
      ...dc,
      basariHesap: hesaplaBasari(dc),
      pcMap: Object.fromEntries(
        pcKodlari.map((pk) => [
          pk,
          (dc.ilgiliPcler || []).some((ilgili) => normPc(ilgili) === normPc(pk)),
        ])
      ),
    }));
  }, [dersCiktilari, hesaplaBasari]);

  const nextDcCode = `DÇ-${dersCiktilari.length + 1}`;

  // --- Modal ---
  const openAddModal = () => {
    if (!selectedCourseId) { alert("Önce bir ders seçin."); return; }
    setFormData({ kod: nextDcCode, aciklama: "", ilgiliPcler: [] });
    setEditingId(null);
    setErrors({});
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setFormData({
      kod: item.kod,
      aciklama: item.aciklama,
      // normalize ederek sakla
      ilgiliPcler: (item.ilgiliPcler || []).map(normPc),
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

  const togglePc = (kod) => {
    const n = normPc(kod);
    setFormData((prev) => ({
      ...prev,
      ilgiliPcler: prev.ilgiliPcler.some((k) => normPc(k) === n)
        ? prev.ilgiliPcler.filter((k) => normPc(k) !== n)
        : [...prev.ilgiliPcler, n],
    }));
  };

  const validate = () => {
    const e = {};
    if (!formData.aciklama.trim()) e.aciklama = true;
    if (formData.ilgiliPcler.length === 0) e.ilgiliPcler = true;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    try {
      if (editingId) {
        const updated = await updateDersCiktisi(editingId, formData);
        setDersCiktilari((prev) =>
          prev.map((item) => (item.id === editingId ? updated : item))
        );
        await addLog({
          scope: "hoca",
          islem: `${formData.kod} ders çıktısı güncellendi.`,
          islemTuru: "Ders Çıktısı Güncelleme",
          yapanKisi: currentUser?.adSoyad || "Ders Hocası",
          rol: currentUser?.rol || "Ders Hocası",
          dersKodu: selectedCourse?.dersKodu || "",
          dersAdi: selectedCourse?.dersAdi || "",
        });
      } else {
        const created = await createDersCiktisi({
          ...formData,
          courseId: Number(selectedCourseId),
          basari: "Hesaplanacak",
        });
        setDersCiktilari((prev) => [...prev, created]);
        await addLog({
          scope: "hoca",
          islem: `${formData.kod} ders çıktısı eklendi.`,
          islemTuru: "Ders Çıktısı Ekleme",
          yapanKisi: currentUser?.adSoyad || "Ders Hocası",
          rol: currentUser?.rol || "Ders Hocası",
          dersKodu: selectedCourse?.dersKodu || "",
          dersAdi: selectedCourse?.dersAdi || "",
        });
      }
      closeModal();
    } catch (err) {
      console.error(err);
      alert("Ders çıktısı kaydedilemedi.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bu ders çıktısını silmek istediğinize emin misiniz?")) return;
    const deletedItem = dersCiktilari.find((item) => item.id === id);
    try {
      await deleteDersCiktisi(id);
      const remaining = dersCiktilari.filter((item) => item.id !== id);
      const reordered = await Promise.all(
        remaining.map((item, idx) =>
          updateDersCiktisi(item.id, { ...item, kod: `DÇ-${idx + 1}` })
        )
      );
      setDersCiktilari(reordered);
      await addLog({
        scope: "hoca",
        islem: `${deletedItem?.kod || "Ders çıktısı"} silindi.`,
        islemTuru: "Ders Çıktısı Silme",
        yapanKisi: currentUser?.adSoyad || "Ders Hocası",
        rol: currentUser?.rol || "Ders Hocası",
        dersKodu: selectedCourse?.dersKodu || "",
        dersAdi: selectedCourse?.dersAdi || "",
      });
    } catch (err) {
      console.error(err);
      alert("Ders çıktısı silinemedi.");
    }
  };

  return (
    <div className="page">
      {/* Başlık */}
      <div className="page-header-row">
        <div>
          <h1>Ders Çıktıları</h1>
          <p>
            Ders bazında ders çıktıları (DÇ) tanımlanır ve program çıktılarıyla
            (PÇ) ilişkilendirilir.
          </p>
        </div>
        <button
          className="primary-btn"
          onClick={openAddModal}
          disabled={!selectedCourseId}
        >
          <Plus size={18} />
          Ders Çıktısı Ekle
        </button>
      </div>

      {/* Ders Seçici + Filtre + Görünüm */}
      <div className="filter-row" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <select value={selectedCourseId} onChange={handleCourseChange} style={{ flex: "1 1 260px" }}>
          <option value="">-- Ders Seçin --</option>
          {filteredCourses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.dersKodu} – {c.dersAdi}
            </option>
          ))}
        </select>

        {selectedCourseId && (
          <select value={pcFilter} onChange={(e) => setPcFilter(e.target.value)} style={{ flex: "1 1 220px" }}>
            <option value="">PÇ Bazlı Filtrele</option>
            {programCiktilari.map((pc) => (
              <option key={pc.kod} value={pc.kod}>
                {pc.kod} – {pc.ozet}
              </option>
            ))}
          </select>
        )}

        {selectedCourseId && dersCiktilari.length > 0 && (
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              className={viewMode === "liste" ? "primary-btn" : "secondary-btn"}
              onClick={() => setViewMode("liste")}
              style={{ padding: "0.45rem 0.9rem" }}
            >
              <BookOpen size={16} style={{ marginRight: "0.3rem" }} />
              Liste
            </button>
            <button
              className={viewMode === "matris" ? "primary-btn" : "secondary-btn"}
              onClick={() => setViewMode("matris")}
              style={{ padding: "0.45rem 0.9rem" }}
            >
              <Table2 size={16} style={{ marginRight: "0.3rem" }} />
              DÇ-PÇ Matrisi
            </button>
          </div>
        )}
      </div>

      {/* Ders seçilmedi */}
      {!selectedCourseId && (
        <div className="table-card" style={{ textAlign: "center", padding: "3rem", color: "#9ca3af" }}>
          <BookOpen size={48} style={{ marginBottom: "1rem", opacity: 0.4 }} />
          <p>Ders çıktılarını görmek için bir ders seçin.</p>
        </div>
      )}

      {loading && (
        <div className="table-card" style={{ textAlign: "center", padding: "2rem", color: "#6b7280" }}>
          Yükleniyor...
        </div>
      )}

      {!loading && selectedCourseId && dersCiktilari.length === 0 && (
        <div className="table-card" style={{ textAlign: "center", padding: "2.5rem", color: "#9ca3af" }}>
          <p>
            <strong>{selectedCourse?.dersKodu}</strong> dersine ait ders çıktısı bulunamadı.
          </p>
          <p style={{ fontSize: "0.85rem", marginTop: "0.5rem" }}>
            Sağ üstteki <strong>"Ders Çıktısı Ekle"</strong> butonuyla ekleyebilirsiniz.
          </p>
        </div>
      )}

      {/* LİSTE GÖRÜNÜMÜ */}
      {!loading && selectedCourseId && dersCiktilari.length > 0 && viewMode === "liste" && (
        <div className="table-card">
          <table className="admin-table">
            <thead>
              <tr>
                <th>DÇ Kodu</th>
                <th>Ders Çıktısı Açıklaması</th>
                <th>İlgili PÇ'ler</th>
                <th>Başarı</th>
                <th>Aksiyonlar</th>
              </tr>
            </thead>
            <tbody>
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan="5" className="empty-table">
                    Seçili PÇ'ye ait ders çıktısı bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredList.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.kod}</strong></td>
                    <td>{item.aciklama}</td>
                    <td>
                      <div className="pc-chip-row">
                        {(item.ilgiliPcler || []).length === 0 ? (
                          <span style={{ color: "#9ca3af", fontSize: "0.82rem" }}>—</span>
                        ) : (
                          (item.ilgiliPcler || []).map((pk) => (
                            <span className="pc-chip" key={pk}>{pk}</span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="auto-value">{hesaplaBasari(item)}</td>
                    <td>
                      <div className="action-buttons">
                        <button className="icon-btn edit" onClick={() => openEditModal(item)} title="Düzenle">
                          <Pencil size={17} />
                        </button>
                        <button className="icon-btn delete" onClick={() => handleDelete(item.id)} title="Sil">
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
      )}

      {/* MATRİS GÖRÜNÜMÜ */}
      {!loading && selectedCourseId && dersCiktilari.length > 0 && viewMode === "matris" && (
        <div className="table-card" style={{ overflowX: "auto" }}>
          <div style={{ padding: "1rem 1.25rem 0.5rem", borderBottom: "1px solid #e5e7eb" }}>
            <strong>DÇ – PÇ Eşleştirme Matrisi</strong>
            <span style={{ marginLeft: "0.75rem", fontSize: "0.82rem", color: "#6b7280" }}>
              {selectedCourse?.dersKodu} – {selectedCourse?.dersAdi}
            </span>
          </div>
          <table className="admin-table" style={{ minWidth: "900px", fontSize: "0.8rem" }}>
            <thead>
              <tr>
                <th style={{ minWidth: "70px" }}>DÇ</th>
                <th style={{ minWidth: "200px" }}>Açıklama</th>
                <th style={{ minWidth: "90px" }}>Başarı</th>
                {programCiktilari.map((pc) => (
                  <th key={pc.kod} style={{ minWidth: "52px", textAlign: "center", fontSize: "0.75rem" }} title={pc.aciklama}>
                    {pc.kod}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrisData.map((dc) => (
                <tr key={dc.id}>
                  <td><strong>{dc.kod}</strong></td>
                  <td style={{ maxWidth: "200px", whiteSpace: "normal", lineHeight: "1.4" }}>{dc.aciklama}</td>
                  <td className="auto-value" style={{ whiteSpace: "nowrap" }}>{dc.basariHesap}</td>
                  {programCiktilari.map((pc) => (
                    <td key={pc.kod} style={{ textAlign: "center", background: dc.pcMap[pc.kod] ? "#dbeafe" : undefined }}>
                      {dc.pcMap[pc.kod] ? (
                        <span style={{ display: "inline-block", width: "20px", height: "20px", background: "#2563eb", borderRadius: "4px", color: "#fff", fontSize: "0.75rem", lineHeight: "20px", fontWeight: 700 }}>
                          ✓
                        </span>
                      ) : (
                        <span style={{ color: "#d1d5db" }}>–</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              {/* PÇ kapsamı satırı */}
              <tr style={{ background: "#f9fafb", fontWeight: 600 }}>
                <td colSpan="3" style={{ textAlign: "right", paddingRight: "1rem" }}>
                  PÇ Kapsamı
                </td>
                {programCiktilari.map((pc) => {
                  const count = matrisData.filter((d) => d.pcMap[pc.kod]).length;
                  return (
                    <td key={pc.kod} style={{ textAlign: "center", color: count > 0 ? "#2563eb" : "#9ca3af" }}>
                      {count > 0 ? count : "–"}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL */}
      {showModal && (
        <div className="modal-backdrop">
          <div className="form-modal" style={{ maxHeight: "90vh", overflowY: "auto" }}>
            <div className="modal-header" style={{ position: "sticky", top: 0, background: "#fff", zIndex: 1 }}>
              <h2>{editingId ? "Ders Çıktısını Düzenle" : "Yeni Ders Çıktısı Ekle"}</h2>
              <button className="close-btn" onClick={closeModal}><X size={20} /></button>
            </div>

            <div className="form-grid">
              <div className="form-group full">
                <label>Ders</label>
                <input type="text" value={`${selectedCourse?.dersKodu || ""} – ${selectedCourse?.dersAdi || ""}`} disabled />
              </div>

              <div className="form-group full">
                <label>DÇ Kodu</label>
                <input type="text" value={formData.kod} disabled />
              </div>

              <div className="form-group full">
                <label>
                  Ders Çıktısı Açıklaması
                  {errors.aciklama && <span className="required-mark"> !</span>}
                </label>
                <textarea
                  rows={4}
                  placeholder="Öğrencinin bu derste kazanacağı çıktıyı yazın..."
                  value={formData.aciklama}
                  onChange={(e) => setFormData({ ...formData, aciklama: e.target.value })}
                  className={errors.aciklama ? "input-error" : ""}
                />
              </div>

              <div className="form-group full">
                <label>
                  İlgili Program Çıktıları (PÇ)
                  {errors.ilgiliPcler && <span className="required-mark"> !</span>}
                </label>
                <div className={errors.ilgiliPcler ? "pc-select-grid pc-select-error" : "pc-select-grid"}>
                  {programCiktilari.map((pc) => {
                    const secili = formData.ilgiliPcler.some((k) => normPc(k) === normPc(pc.kod));
                    return (
                      <button
                        type="button"
                        key={pc.kod}
                        className={secili ? "pc-select-card selected" : "pc-select-card"}
                        onClick={() => togglePc(pc.kod)}
                      >
                        <strong>{pc.kod}</strong>
                        <span>{pc.ozet}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="secondary-btn" onClick={closeModal}>İptal</button>
              <button className="primary-btn" onClick={handleSave}>Kaydet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DersCiktilari;
