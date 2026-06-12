import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { updateCourse } from "../services/api";
import { programCiktilari } from "../data/programCiktilari";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const chartColors = ["#2563eb", "#0ea5e9", "#22c55e", "#f59e0b", "#8b5cf6", "#ef4444", "#ec4899", "#14b8a6", "#f97316", "#a855f7", "#84cc16"];

const chartCardStyle = { marginBottom: "24px" };
const chartHeaderStyle = { padding: "18px 22px", borderBottom: "1px solid #e5e7eb" };
const chartBodyStyle = { width: "100%", height: "340px", padding: "18px 12px 12px" };
const metricGridStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px", marginBottom: "24px" };
const metricCardStyle = { background: "white", border: "1px solid #e5e7eb", borderRadius: "14px", boxShadow: "0 8px 20px rgba(15, 23, 42, 0.08)", padding: "22px" };
const metricLabelStyle = { color: "#64748b", fontSize: "13px", textTransform: "uppercase", letterSpacing: "0.04em" };
const metricValueStyle = { marginTop: "10px", color: "#111827", fontSize: "28px", fontWeight: 800 };

function OlcmeDegerlendirme() {
  const { courses, setCourses, addLog } = useMudek();

  const [selectedCourse, setSelectedCourse] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [errors, setErrors] = useState({});

  const assignedCourses = useMemo(() => {
    return courses.filter((course) => course.hoca && course.hoca.trim() !== "");
  }, [courses]);

  // Gerçek PÇ başarı oranları — tüm derslerin sorular.ortalama değerlerinden hesaplanır
  const pcSuccessRates = useMemo(() => {
    return programCiktilari
      .map((pc) => {
        const relatedQuestions = assignedCourses.flatMap((course) =>
          (course.degerlendirmeler || []).flatMap((ev) =>
            (ev.sorular || []).filter((q) =>
              (q.pcKatkilari || []).some((p) => p.kod === pc.kod)
            )
          )
        );

        const averages = relatedQuestions
          .map((q) => Number(q.ortalama))
          .filter((v) => !isNaN(v) && v > 0);

        if (averages.length === 0) return null;

        const successRate = Math.round(
          averages.reduce((s, v) => s + v, 0) / averages.length
        );

        return { code: pc.kod, successRate, area: pc.ozet };
      })
      .filter(Boolean);
  }, [assignedCourses]);

  const targetThreshold = 60;
  const averageSuccessRate = pcSuccessRates.length > 0
    ? Math.round(pcSuccessRates.reduce((s, p) => s + p.successRate, 0) / pcSuccessRates.length)
    : 0;
  const targetReachedCount = pcSuccessRates.filter((p) => p.successRate >= targetThreshold).length;
  const lowestOutcome = pcSuccessRates.length > 0
    ? pcSuccessRates.reduce((a, b) => (b.successRate < a.successRate ? b : a))
    : null;

  const openEvaluationModal = (course) => {
    setSelectedCourse({
      ...course,
      degerlendirmeler: course.degerlendirmeler || [],
      ogrenciler: course.ogrenciler || [],
    });
    setEvaluations(course.degerlendirmeler || []);
    setErrors({});
  };

  const closeModal = () => {
    setSelectedCourse(null);
    setEvaluations([]);
    setErrors({});
  };

  const addEvaluationRow = () => {
    setEvaluations((prev) => [
      ...prev,
      {
        id: Date.now(),
        ad: "",
        yuzde: "",
        sorular: [],
        notlar: {},
      },
    ]);
  };

  const updateEvaluationRow = (id, field, value) => {
    setEvaluations((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: value,
            }
          : item
      )
    );
  };

  const deleteEvaluationRow = (id) => {
    const confirmDelete = window.confirm(
      "Bu değerlendirmeyi silmek istediğinize emin misiniz?"
    );

    if (!confirmDelete) return;

    setEvaluations((prev) => prev.filter((item) => item.id !== id));
  };

  const getTotalPercentage = () => {
    return evaluations.reduce(
      (total, item) => total + Number(item.yuzde || 0),
      0
    );
  };

  const validateEvaluations = () => {
    const newErrors = {};
    let total = 0;

    if (evaluations.length === 0) {
      alert("En az bir değerlendirme eklemelisiniz.");
      return false;
    }

    evaluations.forEach((item) => {
      const percentage = Number(item.yuzde);

      if (!item.ad.trim()) {
        newErrors[`ad-${item.id}`] = true;
      }

      if (!item.yuzde || percentage <= 0 || percentage > 100) {
        newErrors[`yuzde-${item.id}`] = true;
      }

      total += Number(item.yuzde || 0);
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return false;
    }

    if (total !== 100) {
      alert(
        `Değerlendirme yüzdeleri toplamı %100 olmalıdır. Şu an toplam: %${total}`
      );
      return false;
    }

    setErrors({});
    return true;
  };

  const handleSave = async () => {
    if (!validateEvaluations()) return;

    const preparedEvaluations = evaluations.map((item, index) => ({
      ...item,
      sira: index + 1,
      ad: item.ad.trim(),
      yuzde: Number(item.yuzde),
      sorular: item.sorular || [],
      notlar: item.notlar || {},
    }));

    const updatedCourseData = {
      ...selectedCourse,
      degerlendirmeler: preparedEvaluations,
      ogrenciler: selectedCourse.ogrenciler || [],
    };

    try {
      const updatedCourse = await updateCourse(selectedCourse.id, updatedCourseData);

      setCourses((prev) =>
        prev.map((course) =>
          course.id === selectedCourse.id ? updatedCourse : course
        )
      );

      await addLog({
        scope: "hoca",
        islem: `${selectedCourse.dersKodu} - ${selectedCourse.dersAdi} dersi için ölçme ve değerlendirme bilgileri güncellendi.`,
        islemTuru: "Ölçme ve Değerlendirme",
        yapanKisi: selectedCourse.hoca,
        rol: "Ders Hocası",
        bolum: selectedCourse.bolum,
        dersKodu: selectedCourse.dersKodu,
        dersAdi: selectedCourse.dersAdi,
      });

      closeModal();
    } catch (error) {
      console.error(error);
      alert("Değerlendirmeler kaydedilemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Ölçme ve Değerlendirme</h1>
        <p>
          Size atanmış derslerin değerlendirme türleri ve ağırlıkları bu
          sayfadan yönetilir.
        </p>
      </div>

      <section style={metricGridStyle}>
        <article style={metricCardStyle}>
          <div style={metricLabelStyle}>Ortalama Başarı</div>
          <div style={metricValueStyle}>
            {pcSuccessRates.length > 0 ? `${averageSuccessRate}%` : "Hesaplanacak"}
          </div>
        </article>

        <article style={metricCardStyle}>
          <div style={metricLabelStyle}>Hedefi Geçen PÇ (%{targetThreshold}+)</div>
          <div style={metricValueStyle}>
            {pcSuccessRates.length > 0 ? `${targetReachedCount}/${pcSuccessRates.length}` : "-"}
          </div>
        </article>

        <article style={metricCardStyle}>
          <div style={metricLabelStyle}>Öncelikli İyileştirme</div>
          <div style={metricValueStyle}>{lowestOutcome ? lowestOutcome.code : "-"}</div>
          <p className="form-hint" style={{ marginTop: "8px" }}>
            {lowestOutcome ? lowestOutcome.area : "Veri yok"}
          </p>
        </article>
      </section>

      <section className="table-card" style={chartCardStyle}>
        <div style={chartHeaderStyle}>
          <h2 style={{ margin: 0, color: "#111827", fontSize: "22px" }}>
            PÇ Başarı Oranları
          </h2>
          <p className="form-hint" style={{ marginTop: "8px" }}>
            Soru-PÇ eşleştirmesi ve not girişi tamamlanan derslerin program çıktısı başarı oranları.
          </p>
        </div>

        <div style={chartBodyStyle}>
          {pcSuccessRates.length === 0 ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#64748b" }}>
              Henüz soru-PÇ eşleştirmesi ve not girişi tamamlanmamış.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={pcSuccessRates}
                margin={{ top: 16, right: 16, left: -10, bottom: 8 }}
              >
                <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="code" stroke="#64748b" tickLine={false} axisLine={false} />
                <YAxis
                  domain={[0, 100]}
                  stroke="#64748b"
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${value}%`}
                />
                <Tooltip
                  cursor={{ fill: "rgba(37, 99, 235, 0.06)" }}
                  formatter={(value) => [`${value}%`, "Başarı Oranı"]}
                  labelFormatter={(label) => `${label} başarı görünümü`}
                />
                <Bar dataKey="successRate" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {pcSuccessRates.map((entry, index) => (
                    <Cell key={entry.code} fill={chartColors[index % chartColors.length]} />
                  ))}
                  <LabelList
                    dataKey="successRate"
                    position="top"
                    formatter={(value) => `${value}%`}
                    fill="#111827"
                    fontSize={12}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>No</th>
              <th>Ders Kodu</th>
              <th>Ders Adı</th>
              <th>Dönem</th>
              <th>Kredi</th>
              <th>AKTS</th>
              <th>Aksiyonlar</th>
            </tr>
          </thead>

          <tbody>
            {assignedCourses.length === 0 ? (
              <tr>
                <td colSpan="7" className="empty-table">
                  Henüz size atanmış ders bulunmuyor.
                </td>
              </tr>
            ) : (
              assignedCourses.map((course, index) => (
                <tr key={course.id}>
                  <td>{index + 1}</td>
                  <td>{course.dersKodu}</td>
                  <td>{course.dersAdi}</td>
                  <td>{course.donem}</td>
                  <td>{course.kredi}</td>
                  <td>{course.akts}</td>
                  <td>
                    <button
                      className="report-action-btn view"
                      onClick={() => openEvaluationModal(course)}
                    >
                      <Plus size={16} />
                      Değerlendirme Ekle / Düzenle
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedCourse && (
        <div className="modal-backdrop">
          <div className="evaluation-modal">
            <div className="modal-header">
              <div>
                <h2>Değerlendirme Bilgileri</h2>
                <p className="modal-subtitle">
                  {selectedCourse.dersKodu} - {selectedCourse.dersAdi} •{" "}
                  {selectedCourse.donem} • Kredi: {selectedCourse.kredi} / AKTS:{" "}
                  {selectedCourse.akts}
                </p>
              </div>

              <button className="close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <div className="evaluation-body">
              <div className="evaluation-course-box">
                <strong>Ders Bilgileri</strong>
                <div>
                  <span>Ders Kodu: {selectedCourse.dersKodu}</span>
                  <span>Ders Adı: {selectedCourse.dersAdi}</span>
                  <span>Dönem: {selectedCourse.donem}</span>
                  <span>
                    Kredi / AKTS: {selectedCourse.kredi} / {selectedCourse.akts}
                  </span>
                </div>
              </div>

              <div className="evaluation-toolbar">
                <button className="primary-btn" onClick={addEvaluationRow}>
                  <Plus size={17} />
                  Değerlendirme Ekle
                </button>

                <div
                  className={
                    getTotalPercentage() === 100
                      ? "percentage-total success"
                      : "percentage-total warning"
                  }
                >
                  Toplam: %{getTotalPercentage()}
                </div>
              </div>

              {evaluations.length === 0 ? (
                <div className="empty-state-card small">
                  <h3>Henüz değerlendirme eklenmedi.</h3>
                  <p>
                    Örneğin vize, final, quiz veya proje gibi değerlendirmeler
                    ekleyebilirsiniz.
                  </p>
                </div>
              ) : (
                <div className="evaluation-list">
                  {evaluations.map((item, index) => (
                    <div className="evaluation-row" key={item.id}>
                      <div className="evaluation-number">
                        {index + 1}. Değerlendirme
                      </div>

                      <div className="form-group">
                        <label>
                          Değerlendirme İsmi
                          {errors[`ad-${item.id}`] && (
                            <span className="required-mark">!</span>
                          )}
                        </label>
                        <input
                          type="text"
                          placeholder="Örn: Vize, Final, Quiz"
                          value={item.ad}
                          onChange={(e) =>
                            updateEvaluationRow(item.id, "ad", e.target.value)
                          }
                          className={
                            errors[`ad-${item.id}`] ? "input-error" : ""
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>
                          Yüzde
                          {errors[`yuzde-${item.id}`] && (
                            <span className="required-mark">!</span>
                          )}
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          placeholder="%"
                          value={item.yuzde}
                          onChange={(e) =>
                            updateEvaluationRow(item.id, "yuzde", e.target.value)
                          }
                          className={
                            errors[`yuzde-${item.id}`] ? "input-error" : ""
                          }
                        />
                      </div>

                      <button
                        className="icon-btn delete evaluation-delete"
                        onClick={() => deleteEvaluationRow(item.id)}
                        title="Sil"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button className="secondary-btn" onClick={closeModal}>
                İptal
              </button>

              <button className="primary-btn" onClick={handleSave}>
                <Pencil size={17} />
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OlcmeDegerlendirme;
