import { useState, useEffect } from "react";
import { GraduationCap, CheckCircle2, XCircle, RefreshCw, ChevronDown, ChevronUp, User } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { getCourseKarneleri } from "../services/api";

function OgrenciKarnesi() {
  const { courses, currentUser } = useMudek();

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [karneler, setKarneler] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedKarne, setSelectedKarne] = useState(null);
  const [expandedSections, setExpandedSections] = useState({ pc: true, oc: false, puko: false });

  // Ders hocası ise sadece kendi derslerini göster
  const filteredCourses = currentUser?.rol === "Ders Hocası" || currentUser?.rol === "Instructor"
    ? courses.filter(
        (c) =>
          c.hoca &&
          c.hoca.trim().toLowerCase() === (currentUser?.adSoyad || "").trim().toLowerCase()
      )
    : courses;

  const loadKarne = async (courseId) => {
    if (!courseId) return;
    setLoading(true);
    setKarneler([]);
    setSelectedKarne(null);
    try {
      const data = await getCourseKarneleri(Number(courseId));
      setKarneler(data || []);
    } catch (err) {
      console.error(err);
      alert("Karne verileri alınamadı. Backend çalışıyor mu kontrol edin.");
    } finally {
      setLoading(false);
    }
  };

  const handleCourseChange = (e) => {
    setSelectedCourseId(e.target.value);
    loadKarne(e.target.value);
  };

  const toggleSection = (key) =>
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const oranRengi = (oran) => {
    if (oran == null) return "#9ca3af";
    if (oran >= 75) return "#16a34a";
    if (oran >= 60) return "#ca8a04";
    return "#dc2626";
  };

  const oranBg = (oran) => {
    if (oran == null) return "#f3f4f6";
    if (oran >= 75) return "#dcfce7";
    if (oran >= 60) return "#fef9c3";
    return "#fee2e2";
  };

  const selectedCourse = filteredCourses.find(
    (c) => String(c.id) === String(selectedCourseId)
  );

  // Özet istatistikler
  const stats = {
    toplamOgrenci: karneler.length,
    mezunUygun: karneler.filter((k) => k.mezuniyetUygun).length,
    ortalamaBasari:
      karneler.length > 0
        ? (karneler.reduce((sum, k) => sum + k.genelBasari, 0) / karneler.length).toFixed(1)
        : null,
  };

  return (
    <div className="page">
      <div className="page-header-row">
        <div>
          <h1>Öğrenci Karnesi</h1>
          <p>
            Öğrenci bazlı PÇ tamamlanma oranları, mezuniyet uygunluğu ve PUKO
            döngüsü görüntülenir.
          </p>
        </div>
      </div>

      {/* Ders Seçici */}
      <div className="filter-row">
        <select value={selectedCourseId} onChange={handleCourseChange}>
          <option value="">Ders Seçin</option>
          {filteredCourses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.dersKodu} - {c.dersAdi}
            </option>
          ))}
        </select>
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ textAlign: "center", padding: "2rem", color: "#6b7280" }}>
          <RefreshCw size={24} style={{ animation: "spin 1s linear infinite" }} />
          <p style={{ marginTop: "0.5rem" }}>Karne verileri yükleniyor...</p>
        </div>
      )}

      {/* Seçim yapılmadı */}
      {!loading && !selectedCourseId && (
        <div className="table-card" style={{ textAlign: "center", padding: "3rem", color: "#9ca3af" }}>
          <GraduationCap size={48} style={{ marginBottom: "1rem", opacity: 0.4 }} />
          <p>Karne görüntülemek için bir ders seçin.</p>
        </div>
      )}

      {/* Öğrenci yok */}
      {!loading && selectedCourseId && karneler.length === 0 && (
        <div className="table-card" style={{ textAlign: "center", padding: "3rem", color: "#9ca3af" }}>
          <User size={48} style={{ marginBottom: "1rem", opacity: 0.4 }} />
          <p>Bu derse kayıtlı öğrenci bulunamadı.</p>
        </div>
      )}

      {/* Özet Kartlar */}
      {!loading && karneler.length > 0 && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "1.5rem" }}>
            <div className="table-card" style={{ padding: "1.25rem", textAlign: "center" }}>
              <div style={{ fontSize: "2rem", fontWeight: 700, color: "#2563eb" }}>{stats.toplamOgrenci}</div>
              <div style={{ color: "#6b7280", fontSize: "0.875rem" }}>Toplam Öğrenci</div>
            </div>
            <div className="table-card" style={{ padding: "1.25rem", textAlign: "center" }}>
              <div style={{ fontSize: "2rem", fontWeight: 700, color: "#16a34a" }}>
                {stats.mezunUygun} / {stats.toplamOgrenci}
              </div>
              <div style={{ color: "#6b7280", fontSize: "0.875rem" }}>Mezuniyet Uygun</div>
            </div>
            <div className="table-card" style={{ padding: "1.25rem", textAlign: "center" }}>
              <div style={{ fontSize: "2rem", fontWeight: 700, color: "#ca8a04" }}>
                {stats.ortalamaBasari != null ? `%${stats.ortalamaBasari}` : "-"}
              </div>
              <div style={{ color: "#6b7280", fontSize: "0.875rem" }}>Ortalama PÇ Başarısı</div>
            </div>
          </div>

          {/* Öğrenci Tablosu */}
          <div className="table-card" style={{ marginBottom: "1.5rem" }}>
            <h3 style={{ padding: "1rem 1.25rem", borderBottom: "1px solid #e5e7eb", margin: 0, fontSize: "1rem" }}>
              {selectedCourse?.dersKodu} – {selectedCourse?.dersAdi} &nbsp; Öğrenci Karnel

eri
            </h3>
            <div style={{ overflowX: "auto" }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Öğrenci No</th>
                    <th>Ad Soyad</th>
                    <th>Genel Başarı</th>
                    <th>Tamamlanan PÇ</th>
                    <th>Mezuniyet</th>
                    <th>Detay</th>
                  </tr>
                </thead>
                <tbody>
                  {karneler.map((k) => (
                    <tr
                      key={k.studentId}
                      style={{
                        backgroundColor:
                          selectedKarne?.studentId === k.studentId ? "#eff6ff" : undefined,
                        cursor: "pointer",
                      }}
                      onClick={() =>
                        setSelectedKarne(selectedKarne?.studentId === k.studentId ? null : k)
                      }
                    >
                      <td>{k.ogrenciNo}</td>
                      <td>{k.adSoyad}</td>
                      <td>
                        <span
                          style={{
                            background: oranBg(k.genelBasari),
                            color: oranRengi(k.genelBasari),
                            padding: "0.2rem 0.6rem",
                            borderRadius: "9999px",
                            fontWeight: 600,
                            fontSize: "0.85rem",
                          }}
                        >
                          {k.toplamPcSayisi > 0 ? `%${k.genelBasari}` : "Veri yok"}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600 }}>
                          {k.tamamlananPcSayisi} / {k.toplamPcSayisi}
                        </span>
                      </td>
                      <td>
                        {k.toplamPcSayisi === 0 ? (
                          <span style={{ color: "#9ca3af", fontSize: "0.85rem" }}>Veri yok</span>
                        ) : k.mezuniyetUygun ? (
                          <span style={{ color: "#16a34a", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                            <CheckCircle2 size={16} /> Uygun
                          </span>
                        ) : (
                          <span style={{ color: "#dc2626", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                            <XCircle size={16} /> Uygun Değil
                          </span>
                        )}
                      </td>
                      <td>
                        <button className="icon-btn edit" style={{ padding: "0.25rem 0.5rem" }}>
                          {selectedKarne?.studentId === k.studentId ? "Kapat" : "Aç"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Seçili Öğrenci Detayı */}
          {selectedKarne && (
            <div className="table-card" style={{ marginBottom: "1.5rem", border: "2px solid #2563eb" }}>
              <div
                style={{
                  padding: "1rem 1.25rem",
                  borderBottom: "1px solid #e5e7eb",
                  background: "#eff6ff",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.1rem" }}>
                    {selectedKarne.adSoyad} — {selectedKarne.ogrenciNo}
                  </h3>
                  <span style={{ fontSize: "0.85rem", color: "#6b7280" }}>
                    {selectedKarne.courseCode} · {selectedKarne.bolum}
                  </span>
                </div>
                {selectedKarne.toplamPcSayisi > 0 ? (
                  selectedKarne.mezuniyetUygun ? (
                    <span
                      style={{
                        background: "#dcfce7",
                        color: "#16a34a",
                        padding: "0.4rem 1rem",
                        borderRadius: "9999px",
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        gap: "0.4rem",
                      }}
                    >
                      <GraduationCap size={18} /> Mezuniyete Uygun
                    </span>
                  ) : (
                    <span
                      style={{
                        background: "#fee2e2",
                        color: "#dc2626",
                        padding: "0.4rem 1rem",
                        borderRadius: "9999px",
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        gap: "0.4rem",
                      }}
                    >
                      <XCircle size={18} /> Mezuniyete Uygun Değil
                    </span>
                  )
                ) : (
                  <span style={{ color: "#9ca3af", fontSize: "0.85rem" }}>Not girişi yapılmamış</span>
                )}
              </div>

              <div style={{ padding: "1.25rem" }}>

                {/* PÇ Bölümü */}
                <div style={{ marginBottom: "1rem" }}>
                  <button
                    onClick={() => toggleSection("pc")}
                    style={{
                      width: "100%",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      background: "#f9fafb",
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px",
                      padding: "0.75rem 1rem",
                      cursor: "pointer",
                      fontWeight: 600,
                      fontSize: "0.95rem",
                    }}
                  >
                    <span>Program Çıktıları (PÇ) Tamamlanma Durumu</span>
                    {expandedSections.pc ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>

                  {expandedSections.pc && (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                        gap: "0.75rem",
                        marginTop: "0.75rem",
                      }}
                    >
                      {selectedKarne.pcSonuclari.map((pc) => (
                        <div
                          key={pc.pcKodu}
                          style={{
                            background: pc.oran != null ? oranBg(pc.oran) : "#f9fafb",
                            border: `1px solid ${pc.oran != null ? oranRengi(pc.oran) + "44" : "#e5e7eb"}`,
                            borderRadius: "8px",
                            padding: "0.75rem",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: "0.3rem",
                            }}
                          >
                            <strong style={{ color: oranRengi(pc.oran) }}>{pc.pcKodu}</strong>
                            <span
                              style={{
                                fontWeight: 700,
                                color: oranRengi(pc.oran),
                                fontSize: "1rem",
                              }}
                            >
                              {pc.oran != null ? `%${pc.oran}` : "—"}
                            </span>
                          </div>
                          <p
                            style={{
                              fontSize: "0.78rem",
                              color: "#4b5563",
                              margin: 0,
                              lineHeight: 1.4,
                            }}
                          >
                            {pc.pcAciklama}
                          </p>
                          {pc.oran != null && (
                            <div style={{ marginTop: "0.5rem" }}>
                              <div
                                style={{
                                  height: "6px",
                                  background: "#e5e7eb",
                                  borderRadius: "9999px",
                                  overflow: "hidden",
                                }}
                              >
                                <div
                                  style={{
                                    width: `${Math.min(pc.oran, 100)}%`,
                                    height: "100%",
                                    background: oranRengi(pc.oran),
                                    borderRadius: "9999px",
                                    transition: "width 0.3s",
                                  }}
                                />
                              </div>
                              <div
                                style={{
                                  fontSize: "0.72rem",
                                  color: "#6b7280",
                                  marginTop: "0.2rem",
                                  textAlign: "right",
                                }}
                              >
                                {pc.tamamlandi ? "✓ Tamamlandı (≥%60)" : "✗ Tamamlanmadı (<%60)"}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* DÇ Bölümü */}
                {selectedKarne.ocSonuclari.length > 0 && (
                  <div style={{ marginBottom: "1rem" }}>
                    <button
                      onClick={() => toggleSection("oc")}
                      style={{
                        width: "100%",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        background: "#f9fafb",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        padding: "0.75rem 1rem",
                        cursor: "pointer",
                        fontWeight: 600,
                        fontSize: "0.95rem",
                      }}
                    >
                      <span>Ders Çıktıları (DÇ) – PÇ Eşleştirme</span>
                      {expandedSections.oc ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>

                    {expandedSections.oc && (
                      <div style={{ marginTop: "0.75rem", overflowX: "auto" }}>
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>DÇ Kodu</th>
                              <th>Açıklama</th>
                              <th>İlgili PÇ'ler</th>
                              <th>Oran</th>
                              <th>Durum</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedKarne.ocSonuclari.map((oc) => (
                              <tr key={oc.ocKodu}>
                                <td><strong>{oc.ocKodu}</strong></td>
                                <td style={{ maxWidth: "280px" }}>{oc.ocAciklama}</td>
                                <td>
                                  <div className="pc-chip-row">
                                    {(oc.ilgiliPcler || []).map((p) => (
                                      <span className="pc-chip" key={p}>{p}</span>
                                    ))}
                                    {oc.ilgiliPcler.length === 0 && (
                                      <span style={{ color: "#9ca3af", fontSize: "0.82rem" }}>—</span>
                                    )}
                                  </div>
                                </td>
                                <td>
                                  <span
                                    style={{
                                      background: oranBg(oc.oran),
                                      color: oranRengi(oc.oran),
                                      padding: "0.15rem 0.5rem",
                                      borderRadius: "9999px",
                                      fontWeight: 600,
                                      fontSize: "0.85rem",
                                    }}
                                  >
                                    {oc.oran != null ? `%${oc.oran}` : "—"}
                                  </span>
                                </td>
                                <td>
                                  {oc.oran == null ? (
                                    <span style={{ color: "#9ca3af", fontSize: "0.82rem" }}>Veri yok</span>
                                  ) : oc.tamamlandi ? (
                                    <span style={{ color: "#16a34a", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                                      <CheckCircle2 size={15} /> Tamamlandı
                                    </span>
                                  ) : (
                                    <span style={{ color: "#dc2626", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                                      <XCircle size={15} /> Tamamlanmadı
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* PUKO Döngüsü */}
                {selectedKarne.pukoDongusu.length > 0 && (
                  <div>
                    <button
                      onClick={() => toggleSection("puko")}
                      style={{
                        width: "100%",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        background: "#f9fafb",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        padding: "0.75rem 1rem",
                        cursor: "pointer",
                        fontWeight: 600,
                        fontSize: "0.95rem",
                      }}
                    >
                      <span>PUKO Döngüsü ({selectedKarne.pukoDongusu.length} kayıt)</span>
                      {expandedSections.puko ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>

                    {expandedSections.puko && (
                      <div
                        style={{
                          marginTop: "0.75rem",
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.75rem",
                        }}
                      >
                        {selectedKarne.pukoDongusu.map((p, i) => (
                          <div
                            key={i}
                            style={{
                              background: "#f9fafb",
                              border: "1px solid #e5e7eb",
                              borderLeft: `4px solid ${
                                p.durum === "Tamamlandı"
                                  ? "#16a34a"
                                  : p.durum === "Uygulanıyor"
                                  ? "#2563eb"
                                  : "#ca8a04"
                              }`,
                              borderRadius: "8px",
                              padding: "1rem",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: "0.5rem",
                              }}
                            >
                              <strong style={{ fontSize: "0.9rem" }}>PUKO #{i + 1}</strong>
                              <span
                                style={{
                                  background:
                                    p.durum === "Tamamlandı"
                                      ? "#dcfce7"
                                      : p.durum === "Uygulanıyor"
                                      ? "#dbeafe"
                                      : "#fef9c3",
                                  color:
                                    p.durum === "Tamamlandı"
                                      ? "#16a34a"
                                      : p.durum === "Uygulanıyor"
                                      ? "#2563eb"
                                      : "#ca8a04",
                                  padding: "0.15rem 0.6rem",
                                  borderRadius: "9999px",
                                  fontSize: "0.8rem",
                                  fontWeight: 600,
                                }}
                              >
                                {p.durum}
                              </span>
                            </div>
                            <div style={{ marginBottom: "0.4rem" }}>
                              <span style={{ fontSize: "0.78rem", color: "#6b7280", fontWeight: 600 }}>
                                Problem:
                              </span>
                              <p style={{ margin: "0.15rem 0 0", fontSize: "0.85rem", color: "#374151" }}>
                                {p.problemTanimi}
                              </p>
                            </div>
                            <div>
                              <span style={{ fontSize: "0.78rem", color: "#6b7280", fontWeight: 600 }}>
                                Eylem Planı:
                              </span>
                              <p style={{ margin: "0.15rem 0 0", fontSize: "0.85rem", color: "#374151" }}>
                                {p.eylemPlani}
                              </p>
                            </div>
                            {p.iyilestirmeTarihi && (
                              <p
                                style={{
                                  margin: "0.5rem 0 0",
                                  fontSize: "0.78rem",
                                  color: "#6b7280",
                                }}
                              >
                                İyileştirme Tarihi: {p.iyilestirmeTarihi}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default OgrenciKarnesi;
