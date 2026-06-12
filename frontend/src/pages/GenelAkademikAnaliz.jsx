import { useEffect, useMemo, useState } from "react";
import {
  TrendingUp,
  Target,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  Eye,
  Clock,
} from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";

// DB "PÇ1" ↔ frontend "PÇ-1" normalize
const normPc = (code) => (code || "").replace("-", "").trim();

function GenelAkademikAnaliz() {
  const { courses, logs, refreshAllData } = useMudek();
  const [selectedPc, setSelectedPc] = useState(null);

  // Sayfa açılışında güncel veriyi çek
  useEffect(() => {
    refreshAllData();
  }, []);

  const getQuestions = (course) => {
    return (course.degerlendirmeler || []).flatMap((evaluation) =>
      (evaluation.sorular || []).map((question) => ({
        ...question,
        evaluationName: evaluation.ad,
        evaluationId: evaluation.id,
      }))
    );
  };

  const getCourseAverage = (course) => {
    const percentages = getQuestions(course)
      .filter(
        (q) =>
          Number(q.maxPuan) > 0 &&
          q.ortalama != null &&
          !Number.isNaN(Number(q.ortalama))
      )
      .map((q) => (Number(q.ortalama) / Number(q.maxPuan)) * 100);

    if (percentages.length === 0) return 0;

    return Number(
      (percentages.reduce((sum, v) => sum + v, 0) / percentages.length).toFixed(2)
    );
  };

  const getCourseRiskyPc = (course) => {
    return programCiktilari
      .map((pc) => {
        const relatedQuestions = getQuestions(course)
          .filter((q) =>
            (q.pcKatkilari || []).some((item) => normPc(item.kod) === normPc(pc.kod))
          )
          .filter(
            (q) =>
              Number(q.maxPuan) > 0 &&
              q.ortalama != null &&
              !Number.isNaN(Number(q.ortalama))
          );

        if (relatedQuestions.length === 0) return null;

        const average = Math.round(
          relatedQuestions.reduce(
            (sum, q) => sum + (Number(q.ortalama) / Number(q.maxPuan)) * 100,
            0
          ) / relatedQuestions.length
        );

        return average < 60 ? { kod: pc.kod, ozet: pc.ozet, basari: average } : null;
      })
      .filter(Boolean);
  };

  const processedCourses = useMemo(() => {
    return courses.map((course) => {
      const average = getCourseAverage(course);
      const riskyPcs = getCourseRiskyPc(course);

      let status = "Başarılı";
      if (average === 0) status = "Ölçülmedi";
      else if (average < 60) status = "Riskli";
      else if (average < 75) status = "Orta";

      return { ...course, average, riskyPcs, status };
    });
  }, [courses]);

  const departments = useMemo(
    () => [...new Set(courses.map((c) => c.bolum).filter(Boolean))],
    [courses]
  );

  const departmentAnalysis = useMemo(() =>
    departments.map((department) => {
      const dCourses = processedCourses.filter(
        (c) => c.bolum === department && c.average > 0
      );
      const success =
        dCourses.length === 0
          ? 0
          : Math.round(dCourses.reduce((s, c) => s + c.average, 0) / dCourses.length);
      return { department, success };
    }),
  [departments, processedCourses]);

  const pcAnalysis = useMemo(() => programCiktilari.map((pc) => {
    const relatedCourseDetails = courses
      .map((course) => {
        const relatedQuestions = getQuestions(course)
          .filter((q) =>
            (q.pcKatkilari || []).some((item) => normPc(item.kod) === normPc(pc.kod))
          )
          .filter(
            (q) =>
              Number(q.maxPuan) > 0 &&
              q.ortalama != null &&
              !Number.isNaN(Number(q.ortalama))
          );

        if (relatedQuestions.length === 0) return null;

        const success = Math.round(
          relatedQuestions.reduce(
            (sum, q) => sum + (Number(q.ortalama) / Number(q.maxPuan)) * 100,
            0
          ) / relatedQuestions.length
        );

        const contribution = Math.round(
          relatedQuestions.reduce((sum, q) => {
            const foundPc = (q.pcKatkilari || []).find(
              (item) => normPc(item.kod) === normPc(pc.kod)
            );
            return sum + Number(foundPc?.yuzde || 0);
          }, 0) / relatedQuestions.length
        );

        return {
          dersKodu: course.dersKodu,
          dersAdi: course.dersAdi,
          hoca: course.hoca,
          katkı: contribution,
          basari: success,
        };
      })
      .filter(Boolean);

    const successValues = relatedCourseDetails.map((item) => item.basari);
    const clientSuccess =
      successValues.length === 0
        ? 0
        : Math.round(
            successValues.reduce((sum, value) => sum + value, 0) /
              successValues.length
          );

    return {
      kod: pc.kod,
      ozet: pc.ozet,
      basari: clientSuccess,
      hedef: 60,
      durum: clientSuccess === 0 ? "Ölçülmedi" : clientSuccess >= 60 ? "Başarılı" : "Riskli",
      katkıVerenDersSayısı: relatedCourseDetails.length,
      katkıVerenDersler: relatedCourseDetails,
    };
  }), [courses]);

  const measuredCourseCount = processedCourses.filter((c) => c.average > 0).length;

  const generalAverage =
    measuredCourseCount === 0
      ? 0
      : Math.round(
          processedCourses
            .filter((c) => c.average > 0)
            .reduce((s, c) => s + c.average, 0) / measuredCourseCount
        );

  const measuredPc = pcAnalysis.filter((pc) => pc.basari > 0);

  const averagePcSuccess =
    measuredPc.length === 0
      ? 0
      : Math.round(measuredPc.reduce((s, pc) => s + pc.basari, 0) / measuredPc.length);

  const riskyPcs = pcAnalysis.filter((pc) => pc.basari > 0 && pc.basari < 60);

  const reachedTargetCourses = processedCourses.filter((c) => c.average >= 60);
  const analysedCourses = processedCourses.filter((c) => c.average > 0);
  const lowestPc = measuredPc.slice().sort((a, b) => a.basari - b.basari)[0];

  const riskDistribution = [
    { label: "Riskli PÇ",     value: riskyPcs.length },
    { label: "Eksik Analiz",  value: processedCourses.filter((c) => c.average === 0).length },
    { label: "Başarılı Ders", value: processedCourses.filter((c) => c.average >= 75).length },
    { label: "Kritik Ders",   value: processedCourses.filter((c) => c.average > 0 && c.average < 60).length },
  ];

  const selectedPcData = selectedPc || riskyPcs[0] || measuredPc[0] || pcAnalysis[0];

  const academicRisks = [
    ...riskyPcs.map((pc) => ({
      id: pc.kod,
      title: `${pc.kod} başarı hedefinin altında`,
      detail: `${pc.ozet} - %${pc.basari}`,
      type: "Riskli PÇ",
    })),
    ...processedCourses
      .filter((c) => c.average > 0 && c.average < 60)
      .map((c) => ({
        id: c.id,
        title: `${c.dersKodu} ders başarısı düşük`,
        detail: `${c.dersAdi} - %${c.average}`,
        type: "Riskli Ders",
      })),
    ...processedCourses
      .filter((c) => c.average === 0)
      .map((c) => ({
        id: `analiz-${c.id}`,
        title: `${c.dersKodu} analiz verisi eksik`,
        detail: c.dersAdi,
        type: "Eksik Analiz",
      })),
  ].slice(0, 6);

  const recentAnalysisLogs = logs
    .filter(
      (log) =>
        log.islem?.toLowerCase().includes("analiz") ||
        log.islem?.toLowerCase().includes("rapor") ||
        log.islem?.toLowerCase().includes("not") ||
        log.islem?.toLowerCase().includes("soru")
    )
    .slice()
    .reverse()
    .slice(0, 6);

  const getStatusClass = (status) => {
    if (status === "Başarılı") return "analysis-status success";
    if (status === "Orta") return "analysis-status medium";
    if (status === "Riskli") return "analysis-status danger";
    return "analysis-status empty";
  };

  return (
    <div className="page general-analysis-page">
      <div className="general-analysis-hero">
        <div className="page-header alert-title-reset">
          <div className="page-header-line"></div>

          <div className="page-header-content">
            <h1>Genel Akademik Analiz</h1>
            <p>
              Ders, bölüm, program çıktısı ve ölçme-değerlendirme verileri
              analiz edilerek akademik başarı durumu değerlendirilir.
            </p>
          </div>
        </div>

        
      </div>

      <div className="general-analysis-summary">
        <div className="analysis-kpi-card">
          <TrendingUp size={26} />
          <span>Genel Başarı Ortalaması</span>
          <strong>%{generalAverage}</strong>
          <small>Ölçülen dersler üzerinden</small>
        </div>

        <div className="analysis-kpi-card">
          <Target size={26} />
          <span>Ortalama PÇ Başarısı</span>
          <strong>%{averagePcSuccess}</strong>
          <small>11 program çıktısı üzerinden</small>
        </div>

        <div className="analysis-kpi-card danger">
          <AlertTriangle size={26} />
          <span>Riskli Program Çıktıları</span>
          <strong>{riskyPcs.length}</strong>
          <small>Başarı hedefinin altında</small>
        </div>

        <div className="analysis-kpi-card success">
          <CheckCircle2 size={26} />
          <span>Hedefe Ulaşan Dersler</span>
          <strong>{reachedTargetCourses.length}</strong>
          <small>Başarı hedefini geçen dersler</small>
        </div>

        <div className="analysis-kpi-card">
          <BarChart3 size={26} />
          <span>Analizi Tamamlanan Dersler</span>
          <strong>{analysedCourses.length}</strong>
          <small>Ortalama verisi oluşan dersler</small>
        </div>
      </div>

      <div className="general-analysis-grid">
        <div className="analysis-chart-panel pc-wide">
          <div className="panel-title">
            <h2>Program Çıktısı Başarı Analizi</h2>
            <span>
              {lowestPc
                ? `En düşük başarı oranı ${lowestPc.kod} (%${lowestPc.basari})`
                : "Henüz ölçülen PÇ yok"}
            </span>
          </div>

          <div className="pc-bar-chart academic-pc-bars">
            {pcAnalysis.map((pc) => (
              <button
                key={pc.kod}
                className="pc-bar-item pc-analysis-click"
                onClick={() => setSelectedPc(pc)}
              >
                <span>{pc.kod}</span>

                <div className="pc-bar-track">
                  <div
                    className={
                      pc.basari >= 80
                        ? "pc-bar-fill success"
                        : pc.basari >= 60
                        ? "pc-bar-fill warning"
                        : "pc-bar-fill danger"
                    }
                    style={{ width: `${pc.basari}%` }}
                  ></div>
                </div>

                <strong>%{pc.basari}</strong>
              </button>
            ))}
          </div>
        </div>

        <div className="analysis-chart-panel">
          <div className="panel-title">
            <h2>Bölüm Bazlı Başarı</h2>
          </div>

          <div className="department-bars">
            {departmentAnalysis.length === 0 ? (
              <p className="dashboard-empty-text">Henüz bölüm verisi yok.</p>
            ) : (
              departmentAnalysis.map((item) => (
                <div className="department-bar-item" key={item.department}>
                  <div>
                    <span>{item.department}</span>
                    <strong>%{item.success}</strong>
                  </div>

                  <div className="pc-bar-track">
                    <div
                      className={
                        item.success >= 75
                          ? "pc-bar-fill success"
                          : item.success >= 60
                          ? "pc-bar-fill warning"
                          : "pc-bar-fill danger"
                      }
                      style={{ width: `${item.success}%` }}
                    ></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="analysis-chart-panel">
          <div className="panel-title">
            <h2>Eksik / Riskli Süreç Analizi</h2>
          </div>

          <div className="risk-distribution-grid">
            {riskDistribution.map((item) => (
              <div key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="academic-main-layout">
        <div className="course-analysis-panel">
          <div className="panel-title">
            <div>
              <h2>Ders Başarı Analizi</h2>
              <span>
                Derslerin değerlendirme, başarı ve program çıktısı analizleri
                listelenmektedir.
              </span>
            </div>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Ders</th>
                <th>Hoca</th>
                <th>Öğrenci</th>
                <th>Genel Başarı</th>
                <th>Ortalama</th>
                <th>Riskli PÇ</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>

            <tbody>
              {processedCourses.length === 0 ? (
                <tr>
                  <td colSpan="8" className="empty-table">
                    Filtreye uygun analiz kaydı bulunmuyor.
                  </td>
                </tr>
              ) : (
                processedCourses.map((course) => (
                  <tr key={course.id}>
                    <td>
                      <strong>{course.dersKodu}</strong>
                      <br />
                      <small>{course.dersAdi}</small>
                    </td>
                    <td>{course.hoca || "Atanmadı"}</td>
                    <td>{course.ogrenciler?.length || 0} öğrenci</td>
                    <td>
                      <div className="mini-progress-cell">
                        <span>%{course.average}</span>
                        <div>
                          <i style={{ width: `${course.average}%` }}></i>
                        </div>
                      </div>
                    </td>
                    <td>{course.average}</td>
                    <td>
                      <div className="risky-pc-chip-row">
                        {course.riskyPcs.length === 0 ? (
                          <span className="risk-chip success">Yok</span>
                        ) : (
                          course.riskyPcs.map((pc) => (
                            <span className="risk-chip danger" key={pc.kod}>
                              {pc.kod}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={getStatusClass(course.status)}>
                        {course.status}
                      </span>
                    </td>
                    <td>
                      <div className="analysis-action-row">
                        <button>
                          <Eye size={15} />
                          Detaylı Analiz
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="academic-side-panel">
          <div className="pc-detail-panel">
            <h2>Program Çıktısı Analizi</h2>

            {selectedPcData ? (
              <>
                <div className="pc-detail-main">
                  <strong>{selectedPcData.kod}</strong>
                  <p>{selectedPcData.ozet}</p>

                  <div className="pc-detail-stats">
                    <div>
                      <span>Başarı</span>
                      <b>%{selectedPcData.basari}</b>
                    </div>

                    <div>
                      <span>Hedef</span>
                      <b>%{selectedPcData.hedef}</b>
                    </div>

                    <div>
                      <span>Durum</span>
                      <b>{selectedPcData.durum}</b>
                    </div>

                    <div>
                      <span>Katkı Veren Ders</span>
                      <b>{selectedPcData.katkıVerenDersSayısı}</b>
                    </div>
                  </div>
                </div>

                <div className="pc-contribution-list">
                  <h3>Katkı Veren Dersler</h3>

                  {selectedPcData.katkıVerenDersler.length === 0 ? (
                    <p className="dashboard-empty-text">
                      Bu PÇ için ölçüm verisi yok.
                    </p>
                  ) : (
                    selectedPcData.katkıVerenDersler.map((item) => (
                      <div key={`${item.dersKodu}-${item.basari}`}>
                        <span>{item.dersKodu}</span>
                        <strong>%{item.basari}</strong>
                        <em>Katkı %{item.katkı}</em>
                      </div>
                    ))
                  )}
                </div>

                <div className="system-comment-box">
                  <h3>Sistem Yorumu</h3>
                  <p>
                    {selectedPcData.basari > 0 && selectedPcData.basari < 60
                      ? `${selectedPcData.kod} başarı oranının belirlenen hedefin altındadır. Bu çıktıya katkı veren derslerde iyileştirme planı önerilir.`
                      : selectedPcData.basari >= 60
                      ? `${selectedPcData.kod} başarı oranı hedef seviyenin üzerindedir. Mevcut uygulamalar sürdürülebilir görünmektedir.`
                      : `${selectedPcData.kod} için henüz ölçülebilir başarı verisi oluşmamıştır.`}
                  </p>
                </div>
              </>
            ) : (
              <p className="dashboard-empty-text">PÇ verisi bulunmuyor.</p>
            )}
          </div>

          <div className="academic-risk-panel">
            <h2>Akademik Riskler</h2>

            {academicRisks.length === 0 ? (
              <p className="dashboard-empty-text">Aktif akademik risk yok.</p>
            ) : (
              academicRisks.map((risk) => (
                <div className="academic-risk-item" key={risk.id}>
                  <AlertTriangle size={16} />
                  <div>
                    <strong>{risk.title}</strong>
                    <span>{risk.detail}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="comparison-panel">
        <div className="panel-title">
          <h2>Karşılaştırma Modülü</h2>
          <span>Ders, dönem veya bölüm bazlı karşılaştırma için altyapı alanı</span>
        </div>

        <div className="comparison-grid">
          <div>
            <strong>Ders Karşılaştırması</strong>
            <p>BL309 vs ABC210 gibi ders başarılarını karşılaştırmak için kullanılır.</p>
          </div>

          <div>
            <strong>Dönem Karşılaştırması</strong>
            <p>2024 Güz ve 2025 Bahar dönem başarı farklarını analiz eder.</p>
          </div>

          <div>
            <strong>Bölüm Karşılaştırması</strong>
            <p>Bölümlerin PÇ ve ders başarı ortalamalarını kıyaslar.</p>
          </div>
        </div>
      </div>

      <div className="dashboard-panel">
        <div className="panel-title">
          <h2>Son Analiz İşlemleri</h2>
          <span>Sistemdeki son analiz, not ve rapor hareketleri</span>
        </div>

        <div className="activity-timeline">
          {recentAnalysisLogs.length === 0 ? (
            <p className="dashboard-empty-text">
              Henüz analiz hareketi bulunmuyor.
            </p>
          ) : (
            recentAnalysisLogs.map((log) => (
              <div className="timeline-item" key={log.id}>
                <Clock size={16} />
                <div>
                  <strong>{log.yapanKisi}</strong>
                  <p>{log.islem}</p>
                  <span>{log.tarihSaat}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default GenelAkademikAnaliz;
