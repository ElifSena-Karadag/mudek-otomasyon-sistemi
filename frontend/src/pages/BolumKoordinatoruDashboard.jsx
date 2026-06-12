import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Users,
  CheckCircle2,
  AlertTriangle,
  Target,
  FolderArchive,
  Activity,
  BarChart3,
  FileText,
  Clock,
  ExternalLink,
} from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";
import { getCourseAssessments, getStudentQuestionScores } from "../services/api";

function BolumKoordinatoruDashboard() {
  const navigate = useNavigate();
  const { courses, users, logs, currentUser } = useMudek();

  const bolumCourses = useMemo(() => {
    return courses.filter((course) => course.bolum === currentUser?.bolum);
  }, [courses, currentUser]);

  const [liveQuestions, setLiveQuestions] = useState([]);

  useEffect(() => {
    if (bolumCourses.length === 0) return;
    async function loadLive() {
      const all = [];
      for (const course of bolumCourses) {
        try {
          const assessments = await getCourseAssessments(course.id) || [];
          for (const a of assessments) {
            const scores = await getStudentQuestionScores(a.id) || [];
            const byQ = {};
            scores.forEach((s) => {
              const qid = String(s.questionPcMappingId);
              if (!byQ[qid]) byQ[qid] = [];
              byQ[qid].push(Number(s.score));
            });
            (a.sorular || []).forEach((q) => {
              const qs = byQ[String(q.id)] || [];
              const avg = qs.length > 0 ? qs.reduce((a,b) => a+b, 0) / qs.length : Number(q.ortalama) || 0;
              const sr = q.maxPuan > 0 ? (avg / q.maxPuan) * 100 : 0;
              all.push({ ...q, successRate: sr });
            });
          }
        } catch (_) {}
      }
      setLiveQuestions(all);
    }
    loadLive();
  }, [bolumCourses.map(c => c.id).join(",")]);

  const bolumTeachers = useMemo(() => {
    const teacherNames = [
      ...new Set(bolumCourses.map((course) => course.hoca).filter(Boolean)),
    ];

    return users.filter(
      (user) =>
        user.rol === "Ders Hocası" &&
        user.durum === "Aktif" &&
        user.bolum === currentUser?.bolum &&
        teacherNames.includes(user.adSoyad)
    );
  }, [users, bolumCourses, currentUser]);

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

    const hasEvaluation =
      evaluations.length > 0 &&
      evaluations.reduce((sum, item) => sum + Number(item.yuzde || 0), 0) === 100;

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

    if (!hasQuestionPc || !hasGrades || (average > 0 && average < 60)) {
      status = "Kritik";
    }

    const completionRate = Math.round(
      ([hasGrades, hasQuestionPc, hasEvidence, hasAnalysis, hasEvaluation].filter(
        Boolean
      ).length /
        5) *
        100
    );

    return {
      hasEvaluation,
      hasQuestionPc,
      hasGrades,
      hasEvidence,
      hasAnalysis,
      average,
      status,
      completionRate,
    };
  };

  const processedCourses = bolumCourses.map((course) => ({
    ...course,
    process: getCourseProcess(course),
  }));

  const completedCourses = processedCourses.filter(
    (course) => course.process.status === "Tamamlandı"
  );

  const criticalCourses = processedCourses.filter(
    (course) => course.process.status === "Kritik"
  );

  const missingEvidenceCount = processedCourses.filter(
    (course) => !course.process.hasEvidence
  ).length;

  const averagePcAnalysis = programCiktilari.map((pc) => {
    // Önce live data (notlar tabanlı)
    const live = liveQuestions.filter((q) =>
      (q.pcKatkilari || []).some((p) => p.kod === pc.kod)
    );
    if (live.length > 0) {
      return {
        kod: pc.kod,
        ozet: pc.ozet,
        basari: Math.round(live.reduce((s, q) => s + (q.successRate || 0), 0) / live.length),
      };
    }
    // Yedek: context ortalama
    const relatedQuestions = bolumCourses.flatMap((course) =>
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
        ? Math.round(averages.reduce((sum, v) => sum + v, 0) / averages.length)
        : 0,
    };
  });

  const measuredPc = averagePcAnalysis.filter((pc) => pc.basari > 0);

  const averagePcSuccess =
    measuredPc.length === 0
      ? 0
      : Math.round(
          measuredPc.reduce((sum, pc) => sum + pc.basari, 0) /
            measuredPc.length
        );

  const riskyPcs = averagePcAnalysis.filter(
    (pc) => pc.basari > 0 && pc.basari < 60
  );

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
    olcut3:
      averagePcSuccess > 0 ? averagePcSuccess : 0,
    donemRaporu:
      processedCourses.length === 0
        ? 0
        : Math.round(
            (completedCourses.length / processedCourses.length) * 100
          ),
  };

  const warningItems = [
    ...processedCourses
      .filter((course) => !course.process.hasEvidence)
      .map((course) => ({
        level: "Kritik",
        title: `${course.dersKodu} kanıt dosyası eksik`,
        desc: course.dersAdi,
      })),
    ...processedCourses
      .filter((course) => !course.process.hasGrades)
      .map((course) => ({
        level: "Kritik",
        title: `${course.dersKodu} not girişi tamamlanmadı`,
        desc: course.dersAdi,
      })),
    ...riskyPcs.map((pc) => ({
      level: "Orta",
      title: `${pc.kod} başarı hedefinin altında`,
      desc: `${pc.ozet} - %${pc.basari}`,
    })),
    ...processedCourses
      .filter((course) => !course.process.hasAnalysis)
      .map((course) => ({
        level: "Bilgi",
        title: `${course.dersKodu} analiz raporu oluşturulmadı`,
        desc: course.dersAdi,
      })),
  ].slice(0, 6);

  const teacherProcessRows = bolumTeachers.map((teacher) => {
    const teacherCourses = processedCourses.filter(
      (course) => course.hoca === teacher.adSoyad
    );

    const hasGrades = teacherCourses.every((course) => course.process.hasGrades);
    const hasEvidence = teacherCourses.every((course) => course.process.hasEvidence);
    const hasAnalysis = teacherCourses.every((course) => course.process.hasAnalysis);

    let status = "Tamamlandı";
    if (!hasGrades || !hasEvidence || !hasAnalysis) status = "Eksik Süreç";
    if (teacherCourses.some((course) => course.process.status === "Kritik")) {
      status = "Kritik";
    }

    return {
      teacher,
      courseCount: teacherCourses.length,
      hasGrades,
      hasEvidence,
      hasAnalysis,
      status,
    };
  });

  const riskyCourses = processedCourses
    .filter(
      (course) =>
        course.process.status !== "Tamamlandı" ||
        (course.process.average > 0 && course.process.average < 60)
    )
    .slice(0, 6);

  const totalEvidenceFiles = bolumCourses.flatMap((course) =>
    (course.degerlendirmeler || []).flatMap(
      (evaluation) => evaluation.kanitDosyalari || []
    )
  ).length;

  const periodReadiness =
    processedCourses.length === 0
      ? 0
      : Math.round(
          processedCourses.reduce(
            (sum, course) => sum + course.process.completionRate,
            0
          ) / processedCourses.length
        );

  const bolumLogs = logs
    .filter((log) => log.bolum === currentUser?.bolum)
    .slice()
    .reverse()
    .slice(0, 7);

  const quickLinks = [
    {
      title: "Ders Atama",
      path: "/bolum-koordinatoru/dersler",
      icon: BookOpen,
    },
    {
      title: "Akademik İzleme",
      path: "/bolum-koordinatoru/akademik-izleme",
      icon: Activity,
    },
    {
      title: "Kanıt Arşivi",
      path: "/bolum-koordinatoru/kanit-arsivi",
      icon: FolderArchive,
    },
    {
      title: "PÇ Analizi",
      path: "/bolum-koordinatoru/pc-basari-analizi",
      icon: Target,
    },
    {
      title: "Dönem Sonu Raporu",
      path: "/bolum-koordinatoru/donem-sonu-raporu",
      icon: FileText,
    },
    {
      title: "Ölçüt-3 Raporu",
      path: "/bolum-koordinatoru/olcut-3-raporu",
      icon: BarChart3,
    },
  ];

  const getStatusClass = (status) => {
    if (status === "Tamamlandı") return "analysis-status success";
    if (status === "Kritik") return "analysis-status danger";
    return "analysis-status medium";
  };

  return (
    <div className="page bolum-dashboard-page">
      <div className="bolum-dashboard-hero">
        <div>
          <h1>Bölüm Koordinatörü Dashboard</h1>
          <p>
            Bölümünüzdeki ders, öğretim elemanı, program çıktısı ve kanıt
            süreçlerinin genel durumu bu panelden takip edilir.
          </p>
        </div>

        <div className="bolum-hero-info">
          <div>
            <span>Bölüm</span>
            <strong>{currentUser?.bolum || "-"}</strong>
          </div>

          <div>
            <span>Aktif Dönem</span>
            <strong>2025-2026 Bahar</strong>
          </div>

          <div>
            <span>Son Güncelleme</span>
            <strong>{new Date().toLocaleString("tr-TR")}</strong>
          </div>

          <div>
            <span>Sistem Durumu</span>
            <strong className="green-text">● Aktif</strong>
          </div>
        </div>
      </div>

      <div className="bolum-quick-row">
        {quickLinks.map((item) => {
          const Icon = item.icon;

          return (
            <button key={item.title} onClick={() => navigate(item.path)}>
              <Icon size={18} />
              <span>{item.title}</span>
            </button>
          );
        })}
      </div>

      <div className="bolum-summary-grid">
        <div className="bolum-summary-card">
          <BookOpen size={26} />
          <span>Toplam Ders</span>
          <strong>{bolumCourses.length}</strong>
          <small>Aktif dönemde bölümünüze bağlı dersler</small>
        </div>

        <div className="bolum-summary-card">
          <Users size={26} />
          <span>Aktif Öğretim Elemanı</span>
          <strong>{bolumTeachers.length}</strong>
          <small>Bu dönem ders yürüten hocalar</small>
        </div>

        <div className="bolum-summary-card success">
          <CheckCircle2 size={26} />
          <span>Tamamlanan Ders Süreci</span>
          <strong>{completedCourses.length}</strong>
          <small>Not, kanıt, analiz ve Soru-PÇ tamam</small>
        </div>

        <div className="bolum-summary-card danger">
          <AlertTriangle size={26} />
          <span>Kritik Eksik</span>
          <strong>{criticalCourses.length}</strong>
          <small>Acil kontrol edilmesi gereken eksikler</small>
        </div>

        <div className="bolum-summary-card">
          <Target size={26} />
          <span>Ortalama PÇ Başarısı</span>
          <strong>%{averagePcSuccess}</strong>
          <small>Program çıktılarının genel ortalaması</small>
        </div>

        <div className="bolum-summary-card warning">
          <FolderArchive size={26} />
          <span>Eksik Kanıt Dosyası</span>
          <strong>{missingEvidenceCount}</strong>
          <small>Yüklenmemiş veya eksik kanıtlar</small>
        </div>
      </div>

      <div className="bolum-dashboard-grid">
        <div className="bolum-panel pc-panel-wide">
          <div className="panel-title">
            <h2>Program Çıktısı Başarı Durumu</h2>
            <span>
              {riskyPcs.length > 0
                ? `${riskyPcs.map((pc) => pc.kod).join(", ")} başarı hedefinin altında`
                : "Riskli PÇ bulunmuyor"}
            </span>
          </div>

          <div className="pc-bar-chart">
            {averagePcAnalysis.map((pc) => (
              <div className="pc-bar-item" key={pc.kod}>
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
              </div>
            ))}
          </div>
        </div>

        <div className="bolum-panel warning-panel">
          <div className="panel-title">
            <h2>Kritik Akademik Uyarılar</h2>
          </div>

          <div className="warning-list">
            {warningItems.length === 0 ? (
              <p className="dashboard-empty-text">Aktif uyarı bulunmuyor.</p>
            ) : (
              warningItems.map((warning, index) => (
                <div
                  key={index}
                  className={
                    warning.level === "Kritik"
                      ? "warning-card critical"
                      : warning.level === "Orta"
                      ? "warning-card medium"
                      : "warning-card info"
                  }
                >
                  <strong>{warning.level}</strong>
                  <p>{warning.title}</p>
                  <span>{warning.desc}</span>
                  <button onClick={() => navigate("/bolum-koordinatoru/akademik-uyarilar")}>
                    İncele
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bolum-panel process-panel">
          <div className="panel-title">
            <h2>Bölüm Akademik Süreç Durumu</h2>
            <span>Not, Soru-PÇ, kanıt ve rapor süreçleri</span>
          </div>

          <div className="process-bars">
            <div>
              <span>Not Girişi</span>
              <strong>%{processRates.not}</strong>
              <div>
                <i style={{ width: `${processRates.not}%` }}></i>
              </div>
            </div>

            <div>
              <span>Soru-PÇ Eşleştirme</span>
              <strong>%{processRates.soruPc}</strong>
              <div>
                <i style={{ width: `${processRates.soruPc}%` }}></i>
              </div>
            </div>

            <div>
              <span>Kanıt Dosyaları</span>
              <strong>%{processRates.kanit}</strong>
              <div>
                <i style={{ width: `${processRates.kanit}%` }}></i>
              </div>
            </div>

            <div>
              <span>Ders Başarı Analizi</span>
              <strong>%{processRates.analiz}</strong>
              <div>
                <i style={{ width: `${processRates.analiz}%` }}></i>
              </div>
            </div>

            <div>
              <span>Ölçüt-3 Raporu</span>
              <strong>%{processRates.olcut3}</strong>
              <div>
                <i style={{ width: `${processRates.olcut3}%` }}></i>
              </div>
            </div>

            <div>
              <span>Dönem Sonu Raporu</span>
              <strong>%{processRates.donemRaporu}</strong>
              <div>
                <i style={{ width: `${processRates.donemRaporu}%` }}></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bolum-dashboard-two-column">
        <div className="bolum-panel">
          <div className="panel-title">
            <h2>Öğretim Elemanı Süreç Takibi</h2>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Hoca</th>
                <th>Ders Sayısı</th>
                <th>Not</th>
                <th>Kanıt</th>
                <th>Analiz</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>

            <tbody>
              {teacherProcessRows.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-table">
                    Henüz öğretim elemanı süreç kaydı bulunmuyor.
                  </td>
                </tr>
              ) : (
                teacherProcessRows.map((row) => (
                  <tr key={row.teacher.id}>
                    <td>{row.teacher.adSoyad}</td>
                    <td>{row.courseCount}</td>
                    <td>{row.hasGrades ? "Tamam" : "Eksik"}</td>
                    <td>{row.hasEvidence ? "Tamam" : "Eksik"}</td>
                    <td>{row.hasAnalysis ? "Tamam" : "Bekliyor"}</td>
                    <td>
                      <span className={getStatusClass(row.status)}>
                        {row.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="report-action-btn view"
                        onClick={() =>
                          navigate("/bolum-koordinatoru/ogretim-elemani-surec")
                        }
                      >
                        <ExternalLink size={15} />
                        Hoca Detayı
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="bolum-panel">
          <div className="panel-title">
            <h2>Riskli Dersler</h2>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Ders</th>
                <th>Problem</th>
                <th>Başarı</th>
                <th>Durum</th>
              </tr>
            </thead>

            <tbody>
              {riskyCourses.length === 0 ? (
                <tr>
                  <td colSpan="4" className="empty-table">
                    Riskli ders bulunmuyor.
                  </td>
                </tr>
              ) : (
                riskyCourses.map((course) => (
                  <tr key={course.id}>
                    <td>
                      <strong>{course.dersKodu}</strong>
                      <br />
                      <small>{course.dersAdi}</small>
                    </td>
                    <td>
                      {!course.process.hasEvidence
                        ? "Kanıt eksik"
                        : !course.process.hasGrades
                        ? "Not eksik"
                        : !course.process.hasAnalysis
                        ? "Analiz yok"
                        : "Başarı düşük"}
                    </td>
                    <td>
                      {course.process.average > 0
                        ? `%${course.process.average}`
                        : "-"}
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
      </div>

      <div className="bolum-dashboard-two-column">
        <div className="bolum-panel">
          <div className="panel-title">
            <h2>Kanıt Dosyası Durumu</h2>
          </div>

          <div className="evidence-mini-grid">
            <div>
              <span>Toplam Kanıt</span>
              <strong>{totalEvidenceFiles}</strong>
            </div>

            <div>
              <span>Eksik Kanıt</span>
              <strong>{missingEvidenceCount}</strong>
            </div>

            <div>
              <span>Tamamlanan Ders</span>
              <strong>{completedCourses.length}</strong>
            </div>
          </div>

          <div className="missing-report-list">
            {processedCourses
              .filter((course) => !course.process.hasEvidence)
              .slice(0, 4)
              .map((course) => (
                <div key={course.id}>
                  <AlertTriangle size={15} />
                  {course.dersKodu}: Kanıt süreci eksik
                </div>
              ))}
          </div>
        </div>

        <div className="bolum-panel">
          <div className="panel-title">
            <h2>Dönem Kapanış Hazırlığı</h2>
          </div>

          <div className="period-readiness-box">
            <strong>%{periodReadiness}</strong>
            <span>Hazır</span>
            <p>
              {processedCourses.length - completedCourses.length} ders süreci
              tamamlanmadan dönem kapatılamaz.
            </p>
          </div>
        </div>
      </div>

      <div className="bolum-panel">
        <div className="panel-title">
          <h2>Son Akademik İşlemler</h2>
          <span>Bölümünüzde gerçekleşen son sistem aktiviteleri</span>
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
    </div>
  );
}

export default BolumKoordinatoruDashboard;