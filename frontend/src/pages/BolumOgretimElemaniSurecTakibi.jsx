import {
  Users,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Clock,
  Activity,
  RefreshCw,
  Eye,
  ExternalLink,
  X,
  FolderArchive,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";
import { getCourseAssessments, getStudentQuestionScores } from "../services/api";

function BolumOgretimElemaniSurecTakibi() {
  const navigate = useNavigate();
  const { courses, users, logs, currentUser } = useMudek();

  const [teacherFilter, setTeacherFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [processFilter, setProcessFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState(null);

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

  const bolumTeacherNames = [
    ...new Set(bolumCourses.map((course) => course.hoca).filter(Boolean)),
  ];

  const bolumTeachers = useMemo(() => {
  return users.filter(
    (user) =>
      user.rol === "Ders Hocası" &&
      user.durum === "Aktif" &&
      user.bolum?.trim() === currentUser?.bolum?.trim()
  );
}, [users, currentUser]);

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

    return Math.round(
      averages.reduce((sum, value) => sum + value, 0) / averages.length
    );
  };

  const getCourseProcess = (course) => {
    const evaluations = course.degerlendirmeler || [];
    const students = course.ogrenciler || [];
    const questions = getQuestions(course);

    const hasQuestionPc =
      questions.length > 0 &&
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

    let status = "Tamamlandı";

    if (!hasGrades || !hasQuestionPc || !hasEvidence || !hasAnalysis) {
      status = "Eksik Süreç";
    }

    if (!hasGrades || !hasQuestionPc || evidenceCount === 0 || (average > 0 && average < 60)) {
      status = "Kritik";
    }

    const completionRate = Math.round(
      ([hasGrades, hasQuestionPc, hasEvidence, hasAnalysis].filter(Boolean)
        .length /
        4) *
        100
    );

    return {
      hasGrades,
      hasQuestionPc,
      hasEvidence,
      hasAnalysis,
      evidenceCount,
      average,
      status,
      completionRate,
    };
  };

  const processedCourses = bolumCourses.map((course) => ({
    ...course,
    process: getCourseProcess(course),
  }));

  const getLastTeacherLog = (teacherName) => {
    const teacherLogs = logs
      .filter(
        (log) =>
          log.bolum === currentUser?.bolum &&
          log.yapanKisi === teacherName
      )
      .slice()
      .reverse();

    return teacherLogs[0]?.tarihSaat || "-";
  };

  const teacherRows = bolumTeachers.map((teacher) => {
    const teacherCourses = processedCourses.filter(
      (course) => course.hoca === teacher.adSoyad
    );

    const hasGrades =
      teacherCourses.length > 0 &&
      teacherCourses.every((course) => course.process.hasGrades);

    const hasQuestionPc =
      teacherCourses.length > 0 &&
      teacherCourses.every((course) => course.process.hasQuestionPc);

    const hasEvidence =
      teacherCourses.length > 0 &&
      teacherCourses.every((course) => course.process.hasEvidence);

    const hasAnalysis =
      teacherCourses.length > 0 &&
      teacherCourses.every((course) => course.process.hasAnalysis);

    const averageCompletion =
      teacherCourses.length === 0
        ? 0
        : Math.round(
            teacherCourses.reduce(
              (sum, course) => sum + course.process.completionRate,
              0
            ) / teacherCourses.length
          );

    let status = "Tamamlandı";

    if (!hasGrades || !hasQuestionPc || !hasEvidence || !hasAnalysis) {
      status = "Eksik Süreç";
    }

    if (teacherCourses.some((course) => course.process.status === "Kritik")) {
      status = "Kritik";
    }

    const missingProcesses = [];

    teacherCourses.forEach((course) => {
      if (!course.process.hasGrades) {
        missingProcesses.push(`${course.dersKodu} not girişi eksik`);
      }

      if (!course.process.hasQuestionPc) {
        missingProcesses.push(`${course.dersKodu} Soru-PÇ eksik`);
      }

      if (!course.process.hasEvidence) {
        missingProcesses.push(`${course.dersKodu} kanıt dosyası eksik`);
      }

      if (!course.process.hasAnalysis) {
        missingProcesses.push(`${course.dersKodu} analiz bekliyor`);
      }
    });

    const evidenceFiles = teacherCourses.flatMap((course) =>
      (course.degerlendirmeler || []).flatMap(
        (evaluation) => evaluation.kanitDosyalari || []
      )
    );

    return {
      teacher,
      courses: teacherCourses,
      courseCount: teacherCourses.length,
      hasGrades,
      hasQuestionPc,
      hasEvidence,
      hasAnalysis,
      status,
      averageCompletion,
      lastAction: getLastTeacherLog(teacher.adSoyad),
      missingProcesses,
      evidenceFiles,
    };
  });

  const filteredTeacherRows = teacherRows.filter((row) => {
    const teacherMatch = teacherFilter
      ? row.teacher.adSoyad === teacherFilter
      : true;

    const courseMatch = courseFilter
      ? row.courses.some((course) => String(course.id) === String(courseFilter))
      : true;

    const processMatch =
      processFilter === "Not Girişi"
        ? !row.hasGrades
        : processFilter === "Soru-PÇ"
        ? !row.hasQuestionPc
        : processFilter === "Kanıt Dosyası"
        ? !row.hasEvidence
        : processFilter === "Başarı Analizi"
        ? !row.hasAnalysis
        : processFilter === "Raporlama"
        ? row.status !== "Tamamlandı"
        : true;

    const statusMatch = statusFilter ? row.status === statusFilter : true;

    return teacherMatch && courseMatch && processMatch && statusMatch;
  });

  const completedTeachers = teacherRows.filter(
    (row) => row.status === "Tamamlandı"
  );

  const missingTeachers = teacherRows.filter(
    (row) => row.status !== "Tamamlandı"
  );

  const criticalCourses = processedCourses.filter(
    (course) => course.process.status === "Kritik"
  );

  const averageCompletion =
    teacherRows.length === 0
      ? 0
      : Math.round(
          teacherRows.reduce((sum, row) => sum + row.averageCompletion, 0) /
            teacherRows.length
        );

  const last7DayLogs = logs.filter((log) => log.bolum === currentUser?.bolum);

  const delayedTeachers = teacherRows
    .filter((row) => row.status !== "Tamamlandı")
    .slice(0, 6);

  const activeTeachers = teacherRows
    .slice()
    .sort((a, b) => b.averageCompletion - a.averageCompletion)
    .slice(0, 5);

  const missingProcessStats = [
    {
      label: "Not Eksik",
      value: processedCourses.filter((course) => !course.process.hasGrades).length,
    },
    {
      label: "Soru-PÇ Eksik",
      value: processedCourses.filter((course) => !course.process.hasQuestionPc).length,
    },
    {
      label: "Kanıt Eksik",
      value: processedCourses.filter((course) => !course.process.hasEvidence).length,
    },
    {
      label: "Analiz Eksik",
      value: processedCourses.filter((course) => !course.process.hasAnalysis).length,
    },
  ];

  const riskyCourseRows = processedCourses
    .filter((course) => course.process.status !== "Tamamlandı")
    .slice(0, 6);

  const recentLogs = logs
    .filter((log) => log.bolum === currentUser?.bolum)
    .slice()
    .reverse()
    .slice(0, 7);

  const clearFilters = () => {
    setTeacherFilter("");
    setCourseFilter("");
    setProcessFilter("");
    setStatusFilter("");
  };


  const getStatusClass = (status) => {
    if (status === "Tamamlandı") return "teacher-status success";
    if (status === "Kritik") return "teacher-status danger";
    return "teacher-status warning";
  };

  const getMiniStatus = (value, trueText = "Tamamlandı", falseText = "Eksik") => {
    return value ? trueText : falseText;
  };

  return (
    <div className="page teacher-process-page">
      <div className="teacher-process-hero">
        <div className="page-header alert-title-reset">
          <div className="page-header-line"></div>

          <div className="page-header-content">
            <h1>Öğretim Elemanı Süreç Takibi</h1>
            <p>
              Öğretim elemanlarının ders, değerlendirme, kanıt ve analiz
              süreçleri bölüm bazlı olarak takip edilir.
            </p>
          </div>
        </div>

       
      </div>

      <div className="teacher-summary-grid">
        <div className="teacher-summary-card">
          <Users size={26} />
          <span>Aktif Öğretim Elemanı</span>
          <strong>{teacherRows.length}</strong>
          <small>Aktif dönemde ders veren öğretim elemanları</small>
        </div>

        <div className="teacher-summary-card success">
          <CheckCircle2 size={26} />
          <span>Süreci Tamamlayan Hoca</span>
          <strong>{completedTeachers.length}</strong>
          <small>Tüm akademik süreçleri tamamlayanlar</small>
        </div>

        <div className="teacher-summary-card warning">
          <AlertTriangle size={26} />
          <span>Eksik Süreci Olan</span>
          <strong>{missingTeachers.length}</strong>
          <small>Eksik not, kanıt veya analiz süreci bulunanlar</small>
        </div>

        <div className="teacher-summary-card danger">
          <AlertTriangle size={26} />
          <span>Kritik Ders Süreci</span>
          <strong>{criticalCourses.length}</strong>
          <small>Acil müdahale gereken süreçler</small>
        </div>

        <div className="teacher-summary-card">
          <BarChart3 size={26} />
          <span>Ortalama Süreç Tamamlanma</span>
          <strong>%{averageCompletion}</strong>
          <small>Genel süreç tamamlama oranı</small>
        </div>

        <div className="teacher-summary-card info">
          <Activity size={26} />
          <span>Son 7 Gün İşlem Sayısı</span>
          <strong>{last7DayLogs.length}</strong>
          <small>Sistemde gerçekleştirilen akademik işlemler</small>
        </div>
      </div>

      <div className="teacher-filter-panel">
        <select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
        >
          <option value="">Öğretim Elemanı Seç</option>
          {teacherRows.map((row) => (
            <option key={row.teacher.id} value={row.teacher.adSoyad}>
              {row.teacher.adSoyad}
            </option>
          ))}
        </select>

        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">Ders Seç</option>
          {processedCourses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.dersKodu} - {course.dersAdi}
            </option>
          ))}
        </select>

        <select
          value={processFilter}
          onChange={(e) => setProcessFilter(e.target.value)}
        >
          <option value="">Süreç Türü Seç</option>
          <option value="Not Girişi">Not Girişi</option>
          <option value="Soru-PÇ">Soru-PÇ</option>
          <option value="Kanıt Dosyası">Kanıt Dosyası</option>
          <option value="Başarı Analizi">Başarı Analizi</option>
          <option value="Raporlama">Raporlama</option>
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

      <div className="teacher-main-grid">
        <div className="teacher-table-panel">
          <div className="panel-title">
            <div>
              <h2>Öğretim Elemanı Süreç Durumu</h2>
              <span>
                Öğretim elemanlarının ders bazlı süreç tamamlama durumları listelenmektedir.
              </span>
            </div>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Hoca</th>
                <th>Ders Sayısı</th>
                <th>Not</th>
                <th>Soru-PÇ</th>
                <th>Kanıt</th>
                <th>Analiz</th>
                <th>Son İşlem</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>

            <tbody>
              {filteredTeacherRows.length === 0 ? (
                <tr>
                  <td colSpan="9" className="empty-table">
                    Filtreye uygun öğretim elemanı süreci bulunmuyor.
                  </td>
                </tr>
              ) : (
                filteredTeacherRows.map((row) => (
                  <tr key={row.teacher.id}>
                    <td>
                      <strong>{row.teacher.adSoyad}</strong>
                      <br />
                      <small>{row.courseCount} aktif ders</small>
                    </td>

                    <td>{row.courseCount} ders</td>

                    <td>{getMiniStatus(row.hasGrades)}</td>

                    <td>
                      {getMiniStatus(row.hasQuestionPc, "%100 tamam", "Eksik eşleştirme")}
                    </td>

                    <td>
                      {getMiniStatus(row.hasEvidence, "Tamam", "Eksik")}
                    </td>

                    <td>
                      {getMiniStatus(row.hasAnalysis, "Oluşturuldu", "Bekliyor")}
                    </td>

                    <td>{row.lastAction}</td>

                    <td>
                      <span className={getStatusClass(row.status)}>
                        {row.status}
                      </span>
                    </td>

                    <td>
                      <div className="teacher-action-row">
                        <button onClick={() => setSelectedTeacher(row)}>
                          <Eye size={15} />
                          Detay
                        </button>

                        <button onClick={() => navigate("/bolum-koordinatoru/dersler")}>
                          <ExternalLink size={15} />
                          Dersleri
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="delayed-teacher-panel">
          <h2>Süreci Geciken Öğretim Elemanları</h2>

          {delayedTeachers.length === 0 ? (
            <p className="dashboard-empty-text">Geciken süreç bulunmuyor.</p>
          ) : (
            delayedTeachers.map((row) => (
              <div
                className={
                  row.status === "Kritik"
                    ? "delayed-teacher-item critical"
                    : "delayed-teacher-item"
                }
                key={row.teacher.id}
              >
                <strong>{row.teacher.adSoyad}</strong>
                <p>
                  {row.missingProcesses[0] || "Eksik akademik süreç var"}
                </p>
                <span>{row.courseCount} ders</span>
                <button onClick={() => setSelectedTeacher(row)}>
                  İncele
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="teacher-chart-grid">
        <div className="bolum-panel">
          <div className="panel-title">
            <h2>Hoca Bazlı Süreç Tamamlama</h2>
          </div>

          <div className="department-bars">
            {teacherRows.length === 0 ? (
              <p className="dashboard-empty-text">Henüz hoca verisi yok.</p>
            ) : (
              teacherRows.map((row) => (
                <div className="department-bar-item" key={row.teacher.id}>
                  <div>
                    <span>{row.teacher.adSoyad}</span>
                    <strong>%{row.averageCompletion}</strong>
                  </div>

                  <div className="pc-bar-track">
                    <div
                      className={
                        row.averageCompletion >= 80
                          ? "pc-bar-fill success"
                          : row.averageCompletion >= 60
                          ? "pc-bar-fill warning"
                          : "pc-bar-fill danger"
                      }
                      style={{ width: `${row.averageCompletion}%` }}
                    ></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bolum-panel">
          <div className="panel-title">
            <h2>Eksik Süreç Türleri</h2>
          </div>

          <div className="risk-distribution-grid">
            {missingProcessStats.map((item) => (
              <div key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="bolum-panel">
          <div className="panel-title">
            <h2>En Aktif Hocalar</h2>
          </div>

          <div className="active-teacher-list">
            {activeTeachers.map((row) => (
              <div key={row.teacher.id}>
                <strong>{row.teacher.adSoyad}</strong>
                <span>%{row.averageCompletion} tamamlandı</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="teacher-risk-course-panel">
        <div className="panel-title">
          <h2>Riskli Ders Süreçleri</h2>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Ders</th>
              <th>Hoca</th>
              <th>Problem</th>
              <th>Durum</th>
            </tr>
          </thead>

          <tbody>
            {riskyCourseRows.length === 0 ? (
              <tr>
                <td colSpan="4" className="empty-table">
                  Riskli ders süreci bulunmuyor.
                </td>
              </tr>
            ) : (
              riskyCourseRows.map((course) => (
                <tr key={course.id}>
                  <td>
                    <strong>{course.dersKodu}</strong>
                    <br />
                    <small>{course.dersAdi}</small>
                  </td>
                  <td>{course.hoca || "Atanmadı"}</td>
                  <td>
                    {!course.process.hasGrades
                      ? "Not girişi eksik"
                      : !course.process.hasQuestionPc
                      ? "Soru-PÇ eksik"
                      : !course.process.hasEvidence
                      ? "Kanıt dosyası eksik"
                      : !course.process.hasAnalysis
                      ? "Analiz bekliyor"
                      : "Başarı düşük"}
                  </td>
                  <td>
                    <span className={getStatusClass(course.process.status)}>
                      {course.process.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="bolum-panel">
        <div className="panel-title">
          <h2>Son Akademik İşlemler</h2>
          <span>Bölümünüzdeki son öğretim elemanı hareketleri</span>
        </div>

        <div className="activity-timeline">
          {recentLogs.length === 0 ? (
            <p className="dashboard-empty-text">Henüz işlem kaydı bulunmuyor.</p>
          ) : (
            recentLogs.map((log) => (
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

      {selectedTeacher && (
        <div className="modal-backdrop">
          <div className="teacher-detail-modal">
            <div className="modal-header">
              <div>
                <h2>Öğretim Elemanı Süreç Detayı</h2>
                <p className="modal-subtitle">{selectedTeacher.teacher.adSoyad}</p>
              </div>

              <button
                className="close-btn"
                onClick={() => setSelectedTeacher(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="teacher-detail-body">
              <div className="warning-detail-grid">
                <div>
                  <span>Bölüm</span>
                  <strong>{selectedTeacher.teacher.bolum}</strong>
                </div>

                <div>
                  <span>Aktif Ders Sayısı</span>
                  <strong>{selectedTeacher.courseCount}</strong>
                </div>

                <div>
                  <span>Son İşlem</span>
                  <strong>{selectedTeacher.lastAction}</strong>
                </div>

                <div>
                  <span>Süreç Tamamlanma</span>
                  <strong>%{selectedTeacher.averageCompletion}</strong>
                </div>
              </div>

              <div className="teacher-modal-section">
                <h3>Ders Listesi</h3>

                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Ders</th>
                      <th>Not</th>
                      <th>Kanıt</th>
                      <th>Analiz</th>
                      <th>Başarı</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedTeacher.courses.map((course) => (
                      <tr key={course.id}>
                        <td>
                          {course.dersKodu} - {course.dersAdi}
                        </td>
                        <td>{course.process.hasGrades ? "Tamam" : "Eksik"}</td>
                        <td>{course.process.hasEvidence ? "Tamam" : "Eksik"}</td>
                        <td>
                          {course.process.hasAnalysis ? "Oluşturuldu" : "Bekliyor"}
                        </td>
                        <td>%{course.process.average}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="teacher-modal-section">
                <h3>Eksik Süreçler</h3>

                {selectedTeacher.missingProcesses.length === 0 ? (
                  <p className="dashboard-empty-text">Eksik süreç bulunmuyor.</p>
                ) : (
                  <div className="missing-report-list">
                    {selectedTeacher.missingProcesses.map((item) => (
                      <div key={item}>
                        <AlertTriangle size={15} />
                        {item}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="teacher-modal-section">
                <h3>Yüklenen Kanıtlar</h3>

                <div className="evidence-mini-grid">
                  <div>
                    <FolderArchive size={18} />
                    <span>Toplam Kanıt</span>
                    <strong>{selectedTeacher.evidenceFiles.length}</strong>
                  </div>

                  <div>
                    <span>Rubrik</span>
                    <strong>
                      {
                        selectedTeacher.evidenceFiles.filter(
                          (file) => file.dosyaTuru === "Rubrik"
                        ).length
                      }
                    </strong>
                  </div>

                  <div>
                    <span>Cevap Anahtarı</span>
                    <strong>
                      {
                        selectedTeacher.evidenceFiles.filter(
                          (file) => file.dosyaTuru === "Cevap Anahtarı"
                        ).length
                      }
                    </strong>
                  </div>
                </div>
              </div>

              <div className="warning-system-box">
                <h3>Sistem Yorumu</h3>
                <p>
                  Öğretim elemanının süreç tamamlama oranı %
                  {selectedTeacher.averageCompletion}.{" "}
                  {selectedTeacher.status === "Tamamlandı"
                    ? "Akademik süreçleri tamamlanmış görünmektedir."
                    : "Eksik süreçler koordinatör tarafından takip edilmelidir."}
                </p>
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="secondary-btn"
                onClick={() => navigate("/bolum-koordinatoru/dersler")}
              >
                Derslerine Git
              </button>

              <button
                className="secondary-btn"
                onClick={() => navigate("/bolum-koordinatoru/kanit-arsivi")}
              >
                Kanıtları Gör
              </button>

              <button
                className="primary-btn"
                onClick={() => setSelectedTeacher(null)}
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BolumOgretimElemaniSurecTakibi;
