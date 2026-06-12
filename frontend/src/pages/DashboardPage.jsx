import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Users,
  BarChart3,
  AlertTriangle,
  ClipboardList,
  FileWarning,
  CheckCircle2,
  FileText,
  Plus,
  FolderArchive,
  Clock,
  Activity,
} from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";

function DashboardPage() {
  const navigate = useNavigate();
  const { users, courses, logs } = useMudek();

  const activeTeachers = users.filter(
    (user) => user.rol === "Ders Hocası" && user.durum === "Aktif"
  );

  const passiveUsers = users.filter((user) => user.durum === "Pasif");

  const getQuestions = (course) => {
    return (course.degerlendirmeler || []).flatMap(
      (evaluation) => evaluation.sorular || []
    );
  };

  const getCourseStatus = (course) => {
    const evaluations = course.degerlendirmeler || [];
    const students = course.ogrenciler || [];
    const questions = getQuestions(course);

    const hasTeacher = !!course.hoca;
    const hasEvaluation = evaluations.length > 0;
    const hasQuestionPc = questions.length > 0;

    const hasEvidence =
      evaluations.length > 0 &&
      evaluations.every((evaluation) => (evaluation.kanitDosyalari || []).length > 0);

    const hasGrades =
      students.length > 0 &&
      questions.length > 0 &&
      evaluations.some((evaluation) => {
        const notlar = evaluation.notlar || {};
        return students.every((student) =>
          questions.every((question) => notlar?.[student.id]?.[question.id] !== undefined)
        );
      });

    const missing = [];

    if (!hasTeacher) missing.push("Hoca ataması eksik");
    if (!hasEvaluation) missing.push("Değerlendirme eksik");
    if (!hasQuestionPc) missing.push("Soru-PÇ eksik");
    if (!hasGrades) missing.push("Not girişi eksik");
    if (!hasEvidence) missing.push("Kanıt dosyası eksik");

    let status = "Tamamlandı";
    if (missing.length > 0) status = "Eksik";
    if (!hasTeacher || !hasQuestionPc || !hasGrades) status = "Kritik";

    return {
      missing,
      status,
      hasGrades,
      hasEvidence,
      hasQuestionPc,
    };
  };

  const courseStatuses = courses.map((course) => ({
    ...course,
    process: getCourseStatus(course),
  }));

  const completedCourses = courseStatuses.filter(
    (course) => course.process.status === "Tamamlandı"
  );

  const missingGrades = courseStatuses.filter((course) => !course.process.hasGrades);
  const missingEvidence = courseStatuses.filter((course) => !course.process.hasEvidence);
  const missingQuestionPc = courseStatuses.filter(
    (course) => !course.process.hasQuestionPc
  );

  const pcAnalysis = useMemo(() => {
    return programCiktilari.map((pc) => {
      const relatedQuestions = courses.flatMap((course) =>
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
          ozet: pc.ozet,
          basari: 0,
          durum: "Ölçülmedi",
        };
      }

      const total = averages.reduce((sum, value) => sum + value, 0);
      const average = Math.round(total / averages.length);

      return {
        kod: pc.kod,
        ozet: pc.ozet,
        basari: average,
        durum: average >= 80 ? "Başarılı" : average >= 60 ? "Orta" : "Riskli",
      };
    });
  }, [courses]);

  const measuredPc = pcAnalysis.filter((pc) => pc.basari > 0);
  const averagePcSuccess =
    measuredPc.length === 0
      ? 0
      : Math.round(
          measuredPc.reduce((sum, pc) => sum + pc.basari, 0) / measuredPc.length
        );

  const riskyPcCount = pcAnalysis.filter(
    (pc) => pc.basari > 0 && pc.basari < 60
  ).length;

  const lowestPc = pcAnalysis
    .filter((pc) => pc.basari > 0)
    .sort((a, b) => a.basari - b.basari)[0];

  const departmentAnalysis = useMemo(() => {
    const departments = [...new Set(courses.map((course) => course.bolum))];

    return departments.map((department) => {
      const departmentCourses = courses.filter((course) => course.bolum === department);

      const averages = departmentCourses
        .flatMap((course) => getQuestions(course))
        .map((question) => Number(question.ortalama))
        .filter((value) => !Number.isNaN(value));

      const success =
        averages.length === 0
          ? 0
          : Math.round(averages.reduce((sum, value) => sum + value, 0) / averages.length);

      return {
        department,
        success,
      };
    });
  }, [courses]);

  const warningItems = [
    ...pcAnalysis
      .filter((pc) => pc.basari > 0 && pc.basari < 60)
      .map((pc) => ({
        type: "Kritik",
        text: `${pc.kod} başarı oranı hedefin altında.`,
        detail: `${pc.ozet} - %${pc.basari}`,
      })),
    ...missingEvidence.slice(0, 2).map((course) => ({
      type: "Orta",
      text: `${course.dersKodu} dersinde kanıt dosyası eksik.`,
      detail: course.dersAdi,
    })),
    ...missingQuestionPc.slice(0, 2).map((course) => ({
      type: "Kritik",
      text: `${course.dersKodu} dersinde Soru-PÇ eşleştirmesi eksik.`,
      detail: course.dersAdi,
    })),
  ];

  const recentLogs = logs.slice().reverse().slice(0, 6);

  const quickActions = [
    {
      title: "Kullanıcı Ekle",
      desc: "Yeni kullanıcı ve rol tanımla.",
      icon: Users,
      path: "/admin/kullanici-listesi",
    },
    {
      title: "Ders Ata",
      desc: "Dersleri bölümlere ata.",
      icon: Plus,
      path: "/admin/dersler",
    },
    {
      title: "Rapor Oluştur",
      desc: "Rapor merkezine git.",
      icon: FileText,
      path: "/admin/rapor-merkezi",
    },
    {
      title: "Kanıtları Gör",
      desc: "Merkezi kanıt arşivini incele.",
      icon: FolderArchive,
      path: "/admin/merkezi-kanit-dosyalari",
    },
  ];

  return (
    <div className="page admin-dashboard">
      <div className="dashboard-hero">
        <div>
          <h1>Süper Admin Dashboard</h1>
          <p>
            Akademik kalite süreçleri, program çıktıları ve MÜDEK değerlendirme
            verileri bu panel üzerinden yönetilir.
          </p>
        </div>

        <div className="hero-status-box">
          <span className="system-active-dot">● Sistem Aktif</span>
          <strong>2025-2026 Bahar Dönemi</strong>
          <small>Son giriş: Bugün</small>
        </div>
      </div>

      <div className="quick-action-row">
        {quickActions.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.title}
              className="dashboard-quick-btn"
              onClick={() => navigate(item.path)}
            >
              <Icon size={20} />
              <div>
                <strong>{item.title}</strong>
                <span>{item.desc}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="dashboard-main-stats">
        <div className="big-stat-card">
          <BookOpen size={28} />
          <span>Toplam Ders</span>
          <strong>{courses.length}</strong>
          <small>Aktif dönem dersleri</small>
        </div>

        <div className="big-stat-card">
          <Users size={28} />
          <span>Aktif Öğretim Elemanı</span>
          <strong>{activeTeachers.length}</strong>
          <small>{passiveUsers.length} pasif kullanıcı</small>
        </div>

        <div className="big-stat-card">
          <BarChart3 size={28} />
          <span>Ortalama PÇ Başarısı</span>
          <strong>%{averagePcSuccess}</strong>
          <small>Ölçülen PÇ ortalaması</small>
        </div>

        <div className="big-stat-card danger">
          <AlertTriangle size={28} />
          <span>Kritik Uyarı</span>
          <strong>{riskyPcCount + missingQuestionPc.length}</strong>
          <small>{missingEvidence.length} eksik kanıt dosyası</small>
        </div>
      </div>

      <div className="dashboard-small-stats">
        <div>
          <ClipboardList size={20} />
          <span>Eksik Not Girişi</span>
          <strong>{missingGrades.length}</strong>
        </div>

        <div>
          <FileWarning size={20} />
          <span>Eksik Soru-PÇ</span>
          <strong>{missingQuestionPc.length}</strong>
        </div>

        <div>
          <FolderArchive size={20} />
          <span>Eksik Kanıt Dosyası</span>
          <strong>{missingEvidence.length}</strong>
        </div>

        <div>
          <CheckCircle2 size={20} />
          <span>Tamamlanan Ders</span>
          <strong>{completedCourses.length}</strong>
        </div>
      </div>

      <div className="dashboard-analysis-grid">
        <div className="dashboard-panel pc-panel">
          <div className="panel-title">
            <h2>PÇ Başarı Grafiği</h2>
            <span>
              {lowestPc
                ? `En düşük başarı: ${lowestPc.kod} (%${lowestPc.basari})`
                : "Henüz ölçülen PÇ bulunmuyor"}
            </span>
          </div>

          <div className="pc-bar-chart">
            {pcAnalysis.map((pc) => (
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

        <div className="dashboard-side-panels">
          <div className="dashboard-panel">
            <div className="panel-title">
              <h2>Bölüm Başarı Karşılaştırması</h2>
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
                        className="pc-bar-fill success"
                        style={{ width: `${item.success}%` }}
                      ></div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="dashboard-panel">
            <div className="panel-title">
              <h2>Eksik İşlem Dağılımı</h2>
            </div>

            <div className="missing-distribution">
              <div>
                <span>Not</span>
                <strong>{missingGrades.length}</strong>
              </div>
              <div>
                <span>Kanıt</span>
                <strong>{missingEvidence.length}</strong>
              </div>
              <div>
                <span>Soru-PÇ</span>
                <strong>{missingQuestionPc.length}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-two-column">
        <div className="dashboard-panel">
          <div className="panel-title">
            <h2>Akademik Uyarılar</h2>
            <span>Sistemde tespit edilen kritik ve orta seviye işlemler</span>
          </div>

          <div className="warning-list">
            {warningItems.length === 0 ? (
              <p className="dashboard-empty-text">Aktif akademik uyarı bulunmuyor.</p>
            ) : (
              warningItems.slice(0, 5).map((warning, index) => (
                <div
                  key={index}
                  className={
                    warning.type === "Kritik"
                      ? "warning-card critical"
                      : "warning-card medium"
                  }
                >
                  <strong>{warning.type}</strong>
                  <p>{warning.text}</p>
                  <span>{warning.detail}</span>
                  <button onClick={() => navigate("/admin/akademik-uyarilar")}>
                    İncele
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="panel-title">
            <h2>Son İşlemler</h2>
            <span>Sistemdeki son aktivite kayıtları</span>
          </div>

          <div className="activity-timeline">
            {recentLogs.length === 0 ? (
              <p className="dashboard-empty-text">Henüz log kaydı bulunmuyor.</p>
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
      </div>

      <div className="dashboard-panel">
        <div className="panel-title">
          <h2>Sistem Süreç Takibi</h2>
          <span>Ders bazlı not, kanıt ve Soru-PÇ tamamlanma durumu</span>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Ders</th>
              <th>Hoca</th>
              <th>Bölüm</th>
              <th>Not</th>
              <th>Kanıt</th>
              <th>PÇ</th>
              <th>Durum</th>
              <th>Aksiyon</th>
            </tr>
          </thead>

          <tbody>
            {courseStatuses.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-table">
                  Henüz süreç takibi yapılacak ders bulunmuyor.
                </td>
              </tr>
            ) : (
              courseStatuses.map((course) => (
                <tr key={course.id}>
                  <td>
                    {course.dersKodu} - {course.dersAdi}
                  </td>
                  <td>{course.hoca || "Atanmadı"}</td>
                  <td>{course.bolum}</td>
                  <td>{course.process.hasGrades ? "Tamam" : "Eksik"}</td>
                  <td>{course.process.hasEvidence ? "Tamam" : "Eksik"}</td>
                  <td>{course.process.hasQuestionPc ? "Tamam" : "Eksik"}</td>
                  <td>
                    <span
                      className={
                        course.process.status === "Tamamlandı"
                          ? "dashboard-status completed"
                          : course.process.status === "Kritik"
                          ? "dashboard-status critical"
                          : "dashboard-status missing"
                      }
                    >
                      {course.process.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="report-action-btn view"
                      onClick={() => navigate("/admin/sistem-durum-merkezi")}
                    >
                      <Activity size={15} />
                      İncele
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DashboardPage;