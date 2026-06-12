import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Target,
  FolderArchive,
  BarChart3,
  RefreshCw,
  Eye,
  X,
  ExternalLink,
  Clock,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";
import { getCourseAssessments, getStudentQuestionScores } from "../services/api";

function BolumAkademikIzlemeMerkezi() {
  const navigate = useNavigate();
  const { courses, logs, currentUser } = useMudek();

  const [courseFilter, setCourseFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [processFilter, setProcessFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(null);

  const bolumCourses = useMemo(() => {
    return courses.filter((course) => course.bolum === currentUser?.bolum);
  }, [courses, currentUser]);

  const [liveByCoure, setLiveByCoure] = useState({});
  useEffect(() => {
    if (!bolumCourses.length) return;
    async function load() {
      const map = {};
      for (const course of bolumCourses) {
        try {
          const assessments = await getCourseAssessments(course.id) || [];
          const qs = [];
          for (const a of assessments) {
            const scores = await getStudentQuestionScores(a.id) || [];
            const byQ = {};
            scores.forEach(s => { const k = String(s.questionPcMappingId); if (!byQ[k]) byQ[k] = []; byQ[k].push(Number(s.score)); });
            (a.sorular || []).forEach(q => {
              const sc = byQ[String(q.id)] || [];
              const avg = sc.length ? sc.reduce((a,b)=>a+b,0)/sc.length : Number(q.ortalama)||0;
              qs.push({ ...q, successRate: q.maxPuan>0?(avg/q.maxPuan)*100:0 });
            });
          }
          map[course.id] = qs;
        } catch (_) {}
      }
      setLiveByCoure(map);
    }
    load();
  }, [bolumCourses.map(c=>c.id).join(",")]);

  const teachers = [
    ...new Set(bolumCourses.map((course) => course.hoca).filter(Boolean)),
  ];

  const getQuestions = (course) => {
    return (course.degerlendirmeler || []).flatMap(
      (evaluation) => evaluation.sorular || []
    );
  };

  const getCourseAverage = (course) => {
    const live = liveByCoure[course.id];
    if (live && live.length > 0) {
      return Math.round(live.reduce((s, q) => s + (q.successRate || 0), 0) / live.length);
    }
    const averages = getQuestions(course)
      .map((question) => Number(question.ortalama))
      .filter((value) => !Number.isNaN(value) && value > 0);
    if (averages.length === 0) return 0;
    return Math.round(averages.reduce((sum, value) => sum + value, 0) / averages.length);
  };

  const getCourseRiskyPcs = (course) => {
    return programCiktilari
      .map((pc) => {
        const relatedQuestions = getQuestions(course).filter((question) =>
          (question.pcKatkilari || []).some((item) => item.kod === pc.kod)
        );

        const averages = relatedQuestions
          .map((question) => Number(question.ortalama))
          .filter((value) => !Number.isNaN(value));

        if (averages.length === 0) return null;

        const average = Math.round(
          averages.reduce((sum, value) => sum + value, 0) / averages.length
        );

        return {
          kod: pc.kod,
          ozet: pc.ozet,
          basari: average,
        };
      })
      .filter((pc) => pc && pc.basari < 60);
  };

  const getProcess = (course) => {
    const evaluations = course.degerlendirmeler || [];
    const students = course.ogrenciler || [];
    const questions = getQuestions(course);

    const evaluationPointTotal = questions.reduce(
      (sum, question) => sum + Number(question.maxPuan || 0),
      0
    );

    const hasQuestionPc =
      questions.length > 0 &&
      evaluationPointTotal === 100 &&
      questions.every((question) => {
        const pcTotal = (question.pcKatkilari || []).reduce(
          (sum, pc) => sum + Number(pc.yuzde || 0),
          0
        );

        return pcTotal === 100;
      });

    const hasGrades =
      students.length > 0 &&
      questions.length > 0 &&
      evaluations.some((evaluation) => {
        const notlar = evaluation.notlar || {};

        return students.every((student) =>
          questions.every(
            (question) =>
              notlar?.[student.id]?.[question.id] !== undefined &&
              notlar?.[student.id]?.[question.id] !== ""
          )
        );
      });

    const evidenceCount = evaluations.reduce(
      (sum, evaluation) => sum + (evaluation.kanitDosyalari || []).length,
      0
    );

    const hasEvidence =
      evaluations.length > 0 &&
      evaluations.every(
        (evaluation) => (evaluation.kanitDosyalari || []).length > 0
      );

    const hasAnalysis = questions.some(
      (question) =>
        question.ortalama !== undefined &&
        question.ortalama !== "" &&
        question.ortalama !== "Hesaplanacak"
    );

    const average = getCourseAverage(course);
    const riskyPcs = getCourseRiskyPcs(course);

    let status = "Tamamlandı";

    if (!hasGrades || !hasQuestionPc || !hasEvidence || !hasAnalysis) {
      status = "Eksik Süreç";
    }

    if (!hasQuestionPc || !hasGrades || evidenceCount === 0 || riskyPcs.length > 0) {
      status = "Kritik";
    }

    return {
      hasGrades,
      hasQuestionPc,
      hasEvidence,
      hasAnalysis,
      evidenceCount,
      average,
      riskyPcs,
      status,
      completionRate: Math.round(
        ([hasGrades, hasQuestionPc, hasEvidence, hasAnalysis].filter(Boolean)
          .length /
          4) *
          100
      ),
    };
  };

  const processedCourses = useMemo(() => {
    return bolumCourses.map((course) => ({
      ...course,
      process: getProcess(course),
    }));
  }, [bolumCourses]);

  const filteredCourses = processedCourses.filter((course) => {
    const courseMatch = courseFilter
      ? String(course.id) === String(courseFilter)
      : true;

    const teacherMatch = teacherFilter ? course.hoca === teacherFilter : true;

    const processMatch =
      processFilter === "Not girişi"
        ? !course.process.hasGrades
        : processFilter === "Soru-PÇ eşleştirme"
        ? !course.process.hasQuestionPc
        : processFilter === "Kanıt dosyası"
        ? !course.process.hasEvidence
        : processFilter === "Başarı analizi"
        ? !course.process.hasAnalysis
        : processFilter === "Program çıktısı"
        ? course.process.riskyPcs.length > 0
        : true;

    const statusMatch = statusFilter ? course.process.status === statusFilter : true;

    return courseMatch && teacherMatch && processMatch && statusMatch;
  });

  const completedCourses = processedCourses.filter(
    (course) => course.process.status === "Tamamlandı"
  );

  const criticalCourses = processedCourses.filter(
    (course) => course.process.status === "Kritik"
  );

  const missingEvidenceCount = processedCourses.filter(
    (course) => !course.process.hasEvidence
  ).length;

  const waitingAnalysisCount = processedCourses.filter(
    (course) => !course.process.hasAnalysis
  ).length;

  const pcAnalysis = programCiktilari.map((pc) => {
    const relatedQuestions = bolumCourses.flatMap((course) =>
      getQuestions(course).filter((question) =>
        (question.pcKatkilari || []).some((item) => item.kod === pc.kod)
      )
    );

    const averages = relatedQuestions
      .map((question) => Number(question.ortalama))
      .filter((value) => !Number.isNaN(value));

    if (averages.length === 0) {
      return {
        kod: pc.kod,
        basari: 0,
      };
    }

    return {
      kod: pc.kod,
      basari: Math.round(
        averages.reduce((sum, value) => sum + value, 0) / averages.length
      ),
    };
  });

  const riskyPcs = pcAnalysis.filter((pc) => pc.basari > 0 && pc.basari < 60);

  const processRates = {
    not:
      processedCourses.length === 0
        ? 0
        : Math.round(
            (processedCourses.filter((c) => c.process.hasGrades).length /
              processedCourses.length) *
              100
          ),
    soruPc:
      processedCourses.length === 0
        ? 0
        : Math.round(
            (processedCourses.filter((c) => c.process.hasQuestionPc).length /
              processedCourses.length) *
              100
          ),
    kanit:
      processedCourses.length === 0
        ? 0
        : Math.round(
            (processedCourses.filter((c) => c.process.hasEvidence).length /
              processedCourses.length) *
              100
          ),
    analiz:
      processedCourses.length === 0
        ? 0
        : Math.round(
            (processedCourses.filter((c) => c.process.hasAnalysis).length /
              processedCourses.length) *
              100
          ),
  };

  const criticalItems = [
    ...processedCourses
      .filter((course) => !course.process.hasEvidence)
      .map((course) => ({
        title: `${course.dersKodu} kanıt dosyası eksik`,
        desc: course.dersAdi,
      })),
    ...processedCourses
      .filter((course) => !course.process.hasGrades)
      .map((course) => ({
        title: `${course.dersKodu} not girişi tamamlanmadı`,
        desc: course.dersAdi,
      })),
    ...processedCourses
      .filter((course) => !course.process.hasQuestionPc)
      .map((course) => ({
        title: `${course.dersKodu} Soru-PÇ eşleştirmesi eksik`,
        desc: course.dersAdi,
      })),
    ...riskyPcs.map((pc) => ({
      title: `${pc.kod} başarı hedefinin altında`,
      desc: `%${pc.basari}`,
    })),
  ].slice(0, 7);

  const riskCourses = processedCourses
    .filter(
      (course) =>
        course.process.status === "Kritik" ||
        (course.process.average > 0 && course.process.average < 60)
    )
    .slice(0, 5);

  const bolumLogs = logs
    .filter((log) => log.bolum === currentUser?.bolum)
    .slice()
    .reverse()
    .slice(0, 7);

  const clearFilters = () => {
    setCourseFilter("");
    setTeacherFilter("");
    setProcessFilter("");
    setStatusFilter("");
  };


  const getMiniStatus = (value, completedText = "Tamamlandı") => {
    return value ? completedText : "Eksik";
  };

  const getStatusClass = (status) => {
    if (status === "Tamamlandı") return "analysis-status success";
    if (status === "Kritik") return "analysis-status danger";
    return "analysis-status medium";
  };

  return (
    <div className="page bolum-monitor-page">
      <div className="bolum-monitor-hero">
        <div className="page-header alert-title-reset">
          <div className="page-header-line"></div>

          <div className="page-header-content">
            <h1>Akademik İzleme Merkezi</h1>
            <p>
              Ders, değerlendirme, kanıt, not girişi ve program çıktısı süreçleri
              bölüm bazlı olarak takip edilir.
            </p>
          </div>
        </div>

        
      </div>

      <div className="monitor-summary-grid">
        <div className="monitor-summary-card">
          <BookOpen size={26} />
          <span>Toplam Ders</span>
          <strong>{processedCourses.length}</strong>
          <small>Aktif dönemde izlenen ders sayısı</small>
        </div>

        <div className="monitor-summary-card success">
          <CheckCircle2 size={26} />
          <span>Tamamlanan Süreç</span>
          <strong>{completedCourses.length}</strong>
          <small>Tüm akademik süreçleri tamamlanan dersler</small>
        </div>

        <div className="monitor-summary-card danger">
          <AlertTriangle size={26} />
          <span>Kritik Eksik</span>
          <strong>{criticalCourses.length}</strong>
          <small>Acil müdahale gereken eksikler</small>
        </div>

        <div className="monitor-summary-card warning">
          <Target size={26} />
          <span>Riskli PÇ</span>
          <strong>{riskyPcs.length}</strong>
          <small>Başarı hedefinin altında kalan çıktılar</small>
        </div>

        <div className="monitor-summary-card danger">
          <FolderArchive size={26} />
          <span>Eksik Kanıt</span>
          <strong>{missingEvidenceCount}</strong>
          <small>Yüklenmemiş zorunlu kanıt dosyaları</small>
        </div>

        <div className="monitor-summary-card">
          <BarChart3 size={26} />
          <span>Bekleyen Analiz</span>
          <strong>{waitingAnalysisCount}</strong>
          <small>Başarı analizi oluşturulmamış dersler</small>
        </div>
      </div>

      <div className="monitor-filter-panel">
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">Ders Seç</option>
          {bolumCourses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.dersKodu} - {course.dersAdi}
            </option>
          ))}
        </select>

        <select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
        >
          <option value="">Öğretim Elemanı Seç</option>
          {teachers.map((teacher) => (
            <option key={teacher} value={teacher}>
              {teacher}
            </option>
          ))}
        </select>

        <select
          value={processFilter}
          onChange={(e) => setProcessFilter(e.target.value)}
        >
          <option value="">Süreç Türü Seç</option>
          <option value="Not girişi">Not girişi</option>
          <option value="Soru-PÇ eşleştirme">Soru-PÇ eşleştirme</option>
          <option value="Kanıt dosyası">Kanıt dosyası</option>
          <option value="Başarı analizi">Başarı analizi</option>
          <option value="Program çıktısı">Program çıktısı</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Durum Seç</option>
          <option value="Tamamlandı">Tamamlandı</option>
          <option value="Eksik Süreç">Eksik Süreç</option>
          <option value="Kritik">Kritik</option>
        </select>

        <select disabled>
          <option>2025-2026 Bahar</option>
        </select>

        <button onClick={clearFilters}>
          <RefreshCw size={16} />
          Filtreyi Temizle
        </button>

      </div>

      <div className="monitor-main-grid">
        <div className="monitor-table-panel">
          <div className="panel-title">
            <div>
              <h2>Akademik Süreç Takibi</h2>
              <span>
                Bölüme ait derslerin akademik süreç tamamlama durumları listelenir.
              </span>
            </div>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Ders</th>
                <th>Hoca</th>
                <th>Not</th>
                <th>Soru-PÇ</th>
                <th>Kanıt</th>
                <th>Analiz</th>
                <th>Başarı</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>

            <tbody>
              {filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan="9" className="empty-table">
                    Filtreye uygun akademik süreç kaydı bulunmuyor.
                  </td>
                </tr>
              ) : (
                filteredCourses.map((course) => (
                  <tr key={course.id}>
                    <td>
                      <strong>{course.dersKodu}</strong>
                      <br />
                      <small>{course.dersAdi}</small>
                    </td>

                    <td>{course.hoca || "Atanmadı"}</td>

                    <td>{getMiniStatus(course.process.hasGrades)}</td>

                    <td>
                      {course.process.hasQuestionPc
                        ? "%100 tamam"
                        : "Eksik eşleştirme"}
                    </td>

                    <td>
                      {course.process.hasEvidence
                        ? "Tamam"
                        : course.process.evidenceCount === 0
                        ? "Kanıt yok"
                        : "Eksik"}
                    </td>

                    <td>
                      {getMiniStatus(course.process.hasAnalysis, "Oluşturuldu")}
                    </td>

                    <td>
                      <div className="mini-progress-cell">
                        <span>%{course.process.average}</span>
                        <div>
                          <i
                            style={{
                              width: `${course.process.average}%`,
                            }}
                          ></i>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className={getStatusClass(course.process.status)}>
                        {course.process.status}
                      </span>
                    </td>

                    <td>
                      <div className="monitor-action-row">
                        <button onClick={() => setSelectedCourse(course)}>
                          <Eye size={15} />
                          İncele
                        </button>

                        <button onClick={() => navigate("/bolum-koordinatoru/dersler")}>
                          Detay
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="monitor-critical-panel">
          <h2>Kritik Süreçler</h2>

          {criticalItems.length === 0 ? (
            <p className="dashboard-empty-text">Kritik süreç bulunmuyor.</p>
          ) : (
            criticalItems.map((item, index) => (
              <div className="monitor-critical-item" key={index}>
                <AlertTriangle size={16} />
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.desc}</span>
                </div>
                <button onClick={() => navigate("/bolum-koordinatoru/akademik-uyarilar")}>
                  İncele
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="monitor-chart-grid">
        <div className="bolum-panel">
          <div className="panel-title">
            <h2>Süreç Tamamlanma Durumu</h2>
          </div>

          <div className="process-bars">
            <div>
              <span>Not girişi</span>
              <strong>%{processRates.not}</strong>
              <div>
                <i style={{ width: `${processRates.not}%` }}></i>
              </div>
            </div>

            <div>
              <span>Soru-PÇ</span>
              <strong>%{processRates.soruPc}</strong>
              <div>
                <i style={{ width: `${processRates.soruPc}%` }}></i>
              </div>
            </div>

            <div>
              <span>Kanıt dosyası</span>
              <strong>%{processRates.kanit}</strong>
              <div>
                <i style={{ width: `${processRates.kanit}%` }}></i>
              </div>
            </div>

            <div>
              <span>Analiz</span>
              <strong>%{processRates.analiz}</strong>
              <div>
                <i style={{ width: `${processRates.analiz}%` }}></i>
              </div>
            </div>
          </div>
        </div>

        <div className="bolum-panel">
          <div className="panel-title">
            <h2>Eksik Süreç Dağılımı</h2>
          </div>

          <div className="risk-distribution-grid">
            <div>
              <span>Kanıt Eksik</span>
              <strong>
                {processedCourses.filter((c) => !c.process.hasEvidence).length}
              </strong>
            </div>

            <div>
              <span>Not Eksik</span>
              <strong>
                {processedCourses.filter((c) => !c.process.hasGrades).length}
              </strong>
            </div>

            <div>
              <span>Analiz Eksik</span>
              <strong>
                {processedCourses.filter((c) => !c.process.hasAnalysis).length}
              </strong>
            </div>

            <div>
              <span>Soru-PÇ Eksik</span>
              <strong>
                {processedCourses.filter((c) => !c.process.hasQuestionPc).length}
              </strong>
            </div>
          </div>
        </div>

        <div className="bolum-panel">
          <div className="panel-title">
            <h2>Riskli Dersler</h2>
          </div>

          <div className="department-bars">
            {riskCourses.length === 0 ? (
              <p className="dashboard-empty-text">Riskli ders bulunmuyor.</p>
            ) : (
              riskCourses.map((course) => (
                <div className="department-bar-item" key={course.id}>
                  <div>
                    <span>{course.dersKodu}</span>
                    <strong>%{course.process.average}</strong>
                  </div>

                  <div className="pc-bar-track">
                    <div
                      className="pc-bar-fill danger"
                      style={{ width: `${course.process.average}%` }}
                    ></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bolum-panel">
        <div className="panel-title">
          <h2>Son Akademik İşlemler</h2>
          <span>Bölümünüzde gerçekleşen son akademik hareketler</span>
        </div>

        <div className="activity-timeline">
          {bolumLogs.length === 0 ? (
            <p className="dashboard-empty-text">Henüz işlem kaydı bulunmuyor.</p>
          ) : (
            bolumLogs.map((log) => (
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

      {selectedCourse && (
        <div className="modal-backdrop">
          <div className="monitor-detail-modal">
            <div className="modal-header">
              <div>
                <h2>Ders Süreç Detayı</h2>
                <p className="modal-subtitle">
                  {selectedCourse.dersKodu} - {selectedCourse.dersAdi}
                </p>
              </div>

              <button className="close-btn" onClick={() => setSelectedCourse(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="monitor-detail-body">
              <div className="warning-detail-grid">
                <div>
                  <span>Ders Kodu</span>
                  <strong>{selectedCourse.dersKodu}</strong>
                </div>

                <div>
                  <span>Ders Adı</span>
                  <strong>{selectedCourse.dersAdi}</strong>
                </div>

                <div>
                  <span>Öğretim Elemanı</span>
                  <strong>{selectedCourse.hoca || "Atanmadı"}</strong>
                </div>

                <div>
                  <span>Dönem</span>
                  <strong>{selectedCourse.donem}</strong>
                </div>

                <div>
                  <span>Öğrenci Sayısı</span>
                  <strong>{selectedCourse.ogrenciler?.length || 0}</strong>
                </div>

                <div>
                  <span>Genel Başarı</span>
                  <strong>%{selectedCourse.process.average}</strong>
                </div>

                <div>
                  <span>Durum</span>
                  <strong>{selectedCourse.process.status}</strong>
                </div>

                <div>
                  <span>Riskli PÇ</span>
                  <strong>
                    {selectedCourse.process.riskyPcs.length === 0
                      ? "Yok"
                      : selectedCourse.process.riskyPcs
                          .map((pc) => pc.kod)
                          .join(", ")}
                  </strong>
                </div>
              </div>

              <div className="monitor-check-list">
                <div>
                  <CheckCircle2 size={17} />
                  Not girişi:{" "}
                  {selectedCourse.process.hasGrades ? "Tamamlandı" : "Eksik"}
                </div>

                <div>
                  <CheckCircle2 size={17} />
                  Soru-PÇ:{" "}
                  {selectedCourse.process.hasQuestionPc
                    ? "Tamamlandı"
                    : "Eksik"}
                </div>

                <div>
                  <CheckCircle2 size={17} />
                  Kanıt dosyaları:{" "}
                  {selectedCourse.process.hasEvidence ? "Tamamlandı" : "Eksik"}
                </div>

                <div>
                  <CheckCircle2 size={17} />
                  Başarı analizi:{" "}
                  {selectedCourse.process.hasAnalysis ? "Oluşturuldu" : "Bekliyor"}
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="secondary-btn"
                onClick={() => navigate("/bolum-koordinatoru/dersler")}
              >
                İlgili Derse Git
              </button>

              <button
                className="secondary-btn"
                onClick={() => navigate("/bolum-koordinatoru/kanit-arsivi")}
              >
                Kanıtları Gör
              </button>

              <button
                className="secondary-btn"
                onClick={() => navigate("/bolum-koordinatoru/donem-sonu-raporu")}
              >
                Analiz Raporu Aç
              </button>

              <button className="primary-btn" onClick={() => setSelectedCourse(null)}>
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BolumAkademikIzlemeMerkezi;
