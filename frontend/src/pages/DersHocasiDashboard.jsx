import {
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  FolderArchive,
  BarChart3,
  Target,
  PenLine,
  GitCompare,
  Upload,
  FileText,
  Eye,
  Clock,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";
import { getCourseAssessments, getStudentQuestionScores } from "../services/api";

function DersHocasiDashboard() {
  const navigate = useNavigate();
  const { courses, logs, currentUser } = useMudek();
  const [liveQuestions, setLiveQuestions] = useState([]);

  const teacherCourses = useMemo(() => {
    if (currentUser?.rol === "Ders Hocası") {
      return courses.filter((course) => course.hoca === currentUser?.adSoyad);
    }
    return courses.filter((course) => course.hoca && course.hoca.trim() !== "");
  }, [courses, currentUser]);

  // Taze veri: CourseAssessments + StudentQuestionScores → PÇ başarısı hesapla
  useEffect(() => {
    if (teacherCourses.length === 0) return;

    async function loadLiveData() {
      const allQuestions = [];

      for (const course of teacherCourses) {
        try {
          const assessments = await getCourseAssessments(course.id) || [];

          for (const assessment of assessments) {
            const questionList = await getStudentQuestionScores(assessment.id) || [];
            const scoresByCourse = {};
            questionList.forEach((s) => {
              const qid = String(s.questionPcMappingId);
              if (!scoresByCourse[qid]) scoresByCourse[qid] = [];
              scoresByCourse[qid].push(Number(s.score));
            });

            (assessment.sorular || []).forEach((question) => {
              const scores = scoresByCourse[String(question.id)] || [];
              const averagePoint = scores.length > 0
                ? scores.reduce((a, b) => a + b, 0) / scores.length
                : Number(question.ortalama) || 0;
              const successRate = question.maxPuan > 0
                ? (averagePoint / question.maxPuan) * 100
                : 0;

              allQuestions.push({ ...question, successRate });
            });
          }
        } catch (_) {}
      }

      setLiveQuestions(allQuestions);
    }

    loadLiveData();
  }, [teacherCourses.map((c) => c.id).join(",")]);

  const getQuestions = (course) => {
    return (course.degerlendirmeler || []).flatMap(
      (evaluation) => evaluation.sorular || []
    );
  };

  const getCourseAverage = (course) => {
    const averages = getQuestions(course)
      .map((question) => Number(question.ortalama))
      .filter((value) => !Number.isNaN(value));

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
        const total = (question.pcKatkilari || []).reduce(
          (sum, pc) => sum + Number(pc.yuzde || 0),
          0
        );
        return total === 100;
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

    const evidenceFiles = evaluations.flatMap(
      (evaluation) => evaluation.kanitDosyalari || []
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

    if (!hasGrades || !hasQuestionPc || evidenceFiles.length === 0) {
      status = "Kritik";
    }

    if (average > 0 && average < 60) {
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
      evidenceFiles,
      average,
      status,
      completionRate,
    };
  };

  const processedCourses = teacherCourses.map((course) => ({
    ...course,
    process: getCourseProcess(course),
  }));

  const completedProcesses = processedCourses.reduce((sum, course) => {
    return (
      sum +
      [
        course.process.hasGrades,
        course.process.hasQuestionPc,
        course.process.hasEvidence,
        course.process.hasAnalysis,
      ].filter(Boolean).length
    );
  }, 0);

  const missingProcesses = processedCourses.reduce((sum, course) => {
    return (
      sum +
      [
        !course.process.hasGrades,
        !course.process.hasQuestionPc,
        !course.process.hasEvidence,
        !course.process.hasAnalysis,
      ].filter(Boolean).length
    );
  }, 0);

  const allEvidenceFiles = processedCourses.flatMap(
    (course) => course.process.evidenceFiles
  );

  const averageCourseSuccess =
    processedCourses.length === 0
      ? 0
      : Math.round(
          processedCourses.reduce(
            (sum, course) => sum + course.process.average,
            0
          ) / processedCourses.length
        );

  const pcAnalysis = programCiktilari.map((pc) => {
    // Canlı veriden (notlar tabanlı) hesapla
    const relatedLive = liveQuestions.filter((q) =>
      (q.pcKatkilari || []).some((p) => p.kod === pc.kod)
    );

    if (relatedLive.length > 0) {
      const avg = Math.round(
        relatedLive.reduce((s, q) => s + (q.successRate || 0), 0) / relatedLive.length
      );
      return { kod: pc.kod, ozet: pc.ozet, basari: avg };
    }

    // Yedek: context'teki ortalama değerleri
    const relatedQuestions = teacherCourses.flatMap((course) =>
      getQuestions(course).filter((question) =>
        (question.pcKatkilari || []).some((item) => item.kod === pc.kod)
      )
    );
    const averages = relatedQuestions
      .map((question) => Number(question.ortalama))
      .filter((value) => !Number.isNaN(value) && value > 0);

    return {
      kod: pc.kod,
      ozet: pc.ozet,
      basari: averages.length > 0
        ? Math.round(averages.reduce((s, v) => s + v, 0) / averages.length)
        : 0,
    };
  });

  const riskyPcs = pcAnalysis.filter((pc) => pc.basari > 0 && pc.basari < 60);

  const warningItems = [
    ...processedCourses
      .filter((course) => !course.process.hasGrades)
      .map((course) => ({
        type: "Kritik",
        title: `${course.dersKodu} not girişi eksik`,
        path: "/ders-hocasi/not-girisi",
      })),

    ...processedCourses
      .filter((course) => !course.process.hasQuestionPc)
      .map((course) => ({
        type: "Kritik",
        title: `${course.dersKodu} Soru-PÇ eşleştirmesi eksik`,
        path: "/ders-hocasi/soru-pc",
      })),

    ...processedCourses
      .filter((course) => !course.process.hasEvidence)
      .map((course) => ({
        type: "Orta",
        title: `${course.dersKodu} kanıt dosyası eksik`,
        path: "/ders-hocasi/kanit-dosyalari",
      })),

    ...processedCourses
      .filter((course) => !course.process.hasAnalysis)
      .map((course) => ({
        type: "Orta",
        title: `${course.dersKodu} analiz raporu bekliyor`,
        path: "/ders-hocasi/ders-basari-analizi",
      })),

    ...riskyPcs.map((pc) => ({
      type: "Kritik",
      title: `${pc.kod} başarı hedefinin altında`,
      path: "/ders-hocasi/ders-basari-analizi",
    })),
  ].slice(0, 6);

  const periodReady =
    processedCourses.length === 0
      ? 0
      : Math.round(
          processedCourses.reduce(
            (sum, course) => sum + course.process.completionRate,
            0
          ) / processedCourses.length
        );

  const teacherLogs = logs
    .filter((log) => log.yapanKisi === currentUser?.adSoyad)
    .slice()
    .reverse()
    .slice(0, 6);

  const quickActions = [
    {
      title: "Not Girişi",
      icon: PenLine,
      path: "/ders-hocasi/not-girisi",
    },
    {
      title: "Soru ↔ PÇ",
      icon: GitCompare,
      path: "/ders-hocasi/soru-pc",
    },
    {
      title: "Kanıt Yükle",
      icon: Upload,
      path: "/ders-hocasi/kanit-dosyalari",
    },
    {
      title: "Analiz Gör",
      icon: BarChart3,
      path: "/ders-hocasi/ders-basari-analizi",
    },
    {
      title: "Ölçme Planı",
      icon: Target,
      path: "/ders-hocasi/olcme-degerlendirme",
    },
    {
      title: "Derslerim",
      icon: BookOpen,
      path: "/ders-hocasi/derslerim",
    },
  ];

  const getStatusClass = (status) => {
    if (status === "Tamamlandı") return "teacher-dashboard-status success";
    if (status === "Kritik") return "teacher-dashboard-status danger";
    return "teacher-dashboard-status warning";
  };

  return (
    <div className="page teacher-dashboard-page">
      <div className="teacher-dashboard-hero">
  <div>
    <h1>Hoş Geldiniz, {currentUser?.adSoyad || "Ders Hocası"}</h1>

    <p>
      Derslerinize ait ölçme-değerlendirme, program çıktısı ve kanıt
      süreçlerini bu panel üzerinden takip edebilirsiniz.
    </p>
  </div>

  <div className="teacher-hero-status-box">
    <div>
      <span>Aktif Dönem</span>
      <strong>2025-2026 Bahar</strong>
    </div>

    <div>
      <span>Aktif Ders Sayısı</span>
      <strong>{processedCourses.length}</strong>
    </div>

    <div>
      <span>Son Giriş</span>
      <strong>{new Date().toLocaleString("tr-TR")}</strong>
    </div>

    <div>
      <span>Sistem Durumu</span>
      <strong className="green-text">● Aktif</strong>
    </div>
  </div>
</div>

      <div className="teacher-dashboard-summary">
        <div className="teacher-dashboard-card">
          <BookOpen size={26} />
          <span>Aktif Dersler</span>
          <strong>{processedCourses.length}</strong>
          <small>Sorumlu olduğunuz aktif dersler</small>
        </div>

        <div className="teacher-dashboard-card success">
          <CheckCircle2 size={26} />
          <span>Tamamlanan Süreçler</span>
          <strong>{completedProcesses}</strong>
          <small>Tamamlanan akademik işlemler</small>
        </div>

        <div className="teacher-dashboard-card warning">
          <AlertTriangle size={26} />
          <span>Eksik Süreçler</span>
          <strong>{missingProcesses}</strong>
          <small>Tamamlanması gereken işlemler</small>
        </div>

        <div className="teacher-dashboard-card">
          <FolderArchive size={26} />
          <span>Yüklenen Kanıt Dosyası</span>
          <strong>{allEvidenceFiles.length}</strong>
          <small>Rubrik, cevap anahtarı ve analizler</small>
        </div>

        <div className="teacher-dashboard-card">
          <BarChart3 size={26} />
          <span>Ortalama Ders Başarısı</span>
          <strong>%{averageCourseSuccess}</strong>
          <small>Derslerinizin genel başarı ortalaması</small>
        </div>

        <div className="teacher-dashboard-card danger">
          <AlertTriangle size={26} />
          <span>Riskli PÇ</span>
          <strong>{riskyPcs.length}</strong>
          <small>Başarı hedefinin altında kalan çıktılar</small>
        </div>
      </div>

      <div className="teacher-quick-actions">
        <h2>Hızlı İşlemler</h2>

        <div className="teacher-quick-grid">
          {quickActions.map((item) => {
            const Icon = item.icon;

            return (
              <button key={item.title} onClick={() => navigate(item.path)}>
                <Icon size={20} />
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="teacher-dashboard-main">
        <div className="teacher-panel">
          <div className="panel-title">
            <h2>Ders Süreç Durumu</h2>
            <span>Derslerinizin akademik süreç tamamlama durumları</span>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Ders</th>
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
              {processedCourses.length === 0 ? (
                <tr>
                  <td colSpan="8" className="empty-table">
                    Henüz size atanmış ders bulunmuyor.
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

                    <td>{course.process.hasGrades ? "Tamam" : "Eksik"}</td>
                    <td>
                      {course.process.hasQuestionPc ? "%100 tamam" : "Eksik"}
                    </td>
                    <td>{course.process.hasEvidence ? "Tamam" : "Eksik"}</td>
                    <td>
                      {course.process.hasAnalysis ? "Oluşturuldu" : "Bekliyor"}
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
                      <div className="teacher-dashboard-actions">
                        <button onClick={() => navigate("/ders-hocasi/derslerim")}>
                          <Eye size={14} />
                          Detay
                        </button>

                        <button
                          onClick={() =>
                            navigate("/ders-hocasi/ders-basari-analizi")
                          }
                        >
                          Analiz
                        </button>

                        <button
                          onClick={() => navigate("/ders-hocasi/kanit-dosyalari")}
                        >
                          Kanıt
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="teacher-panel">
          <div className="panel-title">
            <h2>Akademik Uyarılar</h2>
            <span>Size ait eksik ve kritik süreçler</span>
          </div>

          <div className="teacher-warning-list">
            {warningItems.length === 0 ? (
              <p className="dashboard-empty-text">Aktif uyarı bulunmuyor.</p>
            ) : (
              warningItems.map((warning, index) => (
                <div
                  key={index}
                  className={
                    warning.type === "Kritik"
                      ? "teacher-warning-item critical"
                      : "teacher-warning-item"
                  }
                >
                  <strong>{warning.type}</strong>
                  <p>{warning.title}</p>
                  <button onClick={() => navigate(warning.path)}>İncele</button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="teacher-dashboard-bottom">
        <div className="teacher-panel">
          <div className="panel-title">
            <h2>Program Çıktısı Başarı Durumu</h2>
          </div>

          <div className="teacher-pc-bars">
            {pcAnalysis.map((pc) => (
              <div key={pc.kod}>
                <div>
                  <span>{pc.kod}</span>
                  <strong>%{pc.basari}</strong>
                </div>

                <div className="pc-bar-track">
                  <i
                    className={
                      pc.basari >= 80
                        ? "success"
                        : pc.basari >= 60
                        ? "warning"
                        : "danger"
                    }
                    style={{ width: `${pc.basari}%` }}
                  ></i>
                </div>
              </div>
            ))}
          </div>

          <div className="teacher-system-note">
            {riskyPcs.length > 0
              ? `${riskyPcs.map((pc) => pc.kod).join(", ")} başarı hedefinin altında kalmıştır.`
              : "Riskli program çıktısı bulunmamaktadır."}
          </div>
        </div>

        <div className="teacher-panel">
          <div className="panel-title">
            <h2>Kanıt Dosyası Durumu</h2>
          </div>

          <div className="teacher-evidence-grid">
            <div>
              <span>Toplam Kanıt</span>
              <strong>{allEvidenceFiles.length}</strong>
            </div>

            <div>
              <span>Rubrik</span>
              <strong>
                {
                  allEvidenceFiles.filter((file) => file.dosyaTuru === "Rubrik")
                    .length
                }
              </strong>
            </div>

            <div>
              <span>Cevap Anahtarı</span>
              <strong>
                {
                  allEvidenceFiles.filter(
                    (file) => file.dosyaTuru === "Cevap Anahtarı"
                  ).length
                }
              </strong>
            </div>

            <div>
              <span>Eksik Ders</span>
              <strong>
                {
                  processedCourses.filter((course) => !course.process.hasEvidence)
                    .length
                }
              </strong>
            </div>
          </div>
        </div>

        <div className="teacher-panel">
          <div className="panel-title">
            <h2>Dönem Hazırlık Durumu</h2>
          </div>

          <div className="teacher-period-box">
            <strong>%{periodReady}</strong>
            <span>Hazır</span>
            <p>
              {missingProcesses} süreç tamamlanmadan dönem süreci kapanmış
              sayılmaz.
            </p>
          </div>
        </div>
      </div>

      <div className="teacher-panel">
        <div className="panel-title">
          <h2>Son İşlemler</h2>
          <span>Sistemde yaptığınız son akademik işlemler</span>
        </div>

        <div className="activity-timeline">
          {teacherLogs.length === 0 ? (
            <p className="dashboard-empty-text">Henüz işlem kaydı bulunmuyor.</p>
          ) : (
            teacherLogs.map((log) => (
              <div className="timeline-item" key={log.id}>
                <Clock size={16} />
                <div>
                  <strong>{log.islemTuru}</strong>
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

export default DersHocasiDashboard;