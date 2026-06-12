import { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  ClipboardList,
  FileWarning,
  FolderArchive,
  BarChart3,
  Users,
  RefreshCw,
  Eye,
  Activity,
  Clock,
} from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";

function SistemDurumMerkezi() {
  const { courses, users, logs } = useMudek();

  const [departmentFilter, setDepartmentFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [processFilter, setProcessFilter] = useState("");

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

    const hasTeacher = Boolean(course.hoca);
    const hasEvaluation = evaluations.length > 0;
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

    const missing = [];

    if (!hasTeacher) missing.push("Hoca ataması eksik");
    if (!hasEvaluation) missing.push("Değerlendirme eksik");
    if (!hasQuestionPc) missing.push("Soru-PÇ eksik");
    if (!hasGrades) missing.push("Not girişi eksik");
    if (!hasEvidence) missing.push("Kanıt dosyası eksik");
    if (!hasAnalysis) missing.push("Analiz eksik");
    if (average > 0 && average < 60) missing.push("Başarı kritik");

    let status = "Tamamlandı";

    if (missing.length > 0) status = "Eksik";

    if (
      !hasTeacher ||
      !hasQuestionPc ||
      !hasGrades ||
      (average > 0 && average < 60)
    ) {
      status = "Kritik";
    }

    const completedCount = [
      hasTeacher,
      hasEvaluation,
      hasQuestionPc,
      hasGrades,
      hasEvidence,
      hasAnalysis,
    ].filter(Boolean).length;

    const completionRate = Math.round((completedCount / 6) * 100);

    return {
      hasTeacher,
      hasEvaluation,
      hasQuestionPc,
      hasGrades,
      hasEvidence,
      hasAnalysis,
      average,
      missing,
      status,
      completionRate,
    };
  };

  const processedCourses = useMemo(() => {
    return courses.map((course) => ({
      ...course,
      process: getCourseProcess(course),
    }));
  }, [courses]);

  const departments = [...new Set(courses.map((course) => course.bolum).filter(Boolean))];
  const teachers = [...new Set(courses.map((course) => course.hoca).filter(Boolean))];

  const filteredCourses = useMemo(() => {
    return processedCourses.filter((course) => {
      const departmentMatch = departmentFilter
        ? course.bolum === departmentFilter
        : true;

      const courseMatch = courseFilter
        ? String(course.id) === String(courseFilter)
        : true;

      const teacherMatch = teacherFilter ? course.hoca === teacherFilter : true;

      const statusMatch = statusFilter
        ? course.process.status === statusFilter
        : true;

      const processMatch =
        processFilter === "Not"
          ? !course.process.hasGrades
          : processFilter === "Kanıt"
          ? !course.process.hasEvidence
          : processFilter === "PÇ"
          ? !course.process.hasQuestionPc
          : processFilter === "Analiz"
          ? !course.process.hasAnalysis
          : true;

      return (
        departmentMatch &&
        courseMatch &&
        teacherMatch &&
        statusMatch &&
        processMatch
      );
    });
  }, [
    processedCourses,
    departmentFilter,
    courseFilter,
    teacherFilter,
    statusFilter,
    processFilter,
  ]);

  const completedCourses = processedCourses.filter(
    (course) => course.process.status === "Tamamlandı"
  );

  const criticalCourses = processedCourses.filter(
    (course) => course.process.status === "Kritik"
  );

  const missingGrades = processedCourses.filter(
    (course) => !course.process.hasGrades
  );

  const missingQuestionPc = processedCourses.filter(
    (course) => !course.process.hasQuestionPc
  );

  const missingEvidence = processedCourses.filter(
    (course) => !course.process.hasEvidence
  );

  const missingAnalysis = processedCourses.filter(
    (course) => !course.process.hasAnalysis
  );

  const passiveUsers = users.filter((user) => user.durum === "Pasif");

  const averageCompletion =
    processedCourses.length === 0
      ? 0
      : Math.round(
          processedCourses.reduce(
            (sum, course) => sum + course.process.completionRate,
            0
          ) / processedCourses.length
        );

  const pcAnalysis = programCiktilari.map((pc) => {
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
      };
    }

    const average = Math.round(
      averages.reduce((sum, value) => sum + value, 0) / averages.length
    );

    return {
      kod: pc.kod,
      ozet: pc.ozet,
      basari: average,
    };
  });

  const riskyPc = pcAnalysis.filter((pc) => pc.basari > 0 && pc.basari < 60);

  const departmentCompletion = departments.map((department) => {
    const departmentCourses = processedCourses.filter(
      (course) => course.bolum === department
    );

    const average =
      departmentCourses.length === 0
        ? 0
        : Math.round(
            departmentCourses.reduce(
              (sum, course) => sum + course.process.completionRate,
              0
            ) / departmentCourses.length
          );

    return {
      department,
      average,
    };
  });

  const warningCards = [
    ...criticalCourses.slice(0, 3).map((course) => ({
      type: "Kritik",
      title: `${course.dersKodu} dersinde kritik eksik var.`,
      detail: course.process.missing.join(", "),
    })),
    ...riskyPc.slice(0, 2).map((pc) => ({
      type: "Orta",
      title: `${pc.kod} başarı oranı hedef altında.`,
      detail: `${pc.ozet} - %${pc.basari}`,
    })),
    ...completedCourses.slice(0, 1).map((course) => ({
      type: "Bilgi",
      title: `${course.dersKodu} süreci tamamlandı.`,
      detail: course.dersAdi,
    })),
  ];

  const recentLogs = logs.slice().reverse().slice(0, 6);


  const clearFilters = () => {
    setDepartmentFilter("");
    setCourseFilter("");
    setTeacherFilter("");
    setStatusFilter("");
    setProcessFilter("");
  };

  const getStatusClass = (status) => {
    if (status === "Tamamlandı") return "dashboard-status completed";
    if (status === "Kritik") return "dashboard-status critical";
    return "dashboard-status missing";
  };

  const getMiniStatus = (value) => {
    return value ? "Tamamlandı" : "Eksik";
  };

  return (
    <div className="page system-status-page">
      
    <div className="page-header">
  <div className="page-header-bar"></div>

  <div>
    <h1>Sistem Durum Merkezi</h1>

    <p>
      Ders, değerlendirme, program çıktısı ve kanıt süreçlerinin genel
      durumu bu panel üzerinden takip edilir.
    </p>
  </div>
</div>
      <div className="system-big-cards">
        <div className="system-big-card">
          <BookOpen size={28} />
          <span>Toplam Aktif Ders</span>
          <strong>{courses.length}</strong>
          <small>Aktif dönem dersleri</small>
        </div>

        <div className="system-big-card success">
          <CheckCircle2 size={28} />
          <span>Tamamlanan Ders Süreci</span>
          <strong>{completedCourses.length}</strong>
          <small>Tüm işlemleri tamamlanan dersler</small>
        </div>

        <div className="system-big-card danger">
          <AlertTriangle size={28} />
          <span>Kritik Süreç</span>
          <strong>{criticalCourses.length}</strong>
          <small>Acil işlem gerektiren süreçler</small>
        </div>

        <div className="system-big-card">
          <TrendingUp size={28} />
          <span>Ortalama Süreç Tamamlanma</span>
          <strong>%{averageCompletion}</strong>
          <small>Genel akademik süreç ilerlemesi</small>
        </div>
      </div>

      <div className="system-detail-cards">
        <div>
          <ClipboardList size={20} />
          <span>Eksik Not Girişi</span>
          <strong>{missingGrades.length}</strong>
          <em>Kritik</em>
        </div>

        <div>
          <FileWarning size={20} />
          <span>Eksik Soru-PÇ</span>
          <strong>{missingQuestionPc.length}</strong>
          <em>Kritik</em>
        </div>

        <div>
          <FolderArchive size={20} />
          <span>Eksik Kanıt Dosyası</span>
          <strong>{missingEvidence.length}</strong>
          <em>Orta</em>
        </div>

        <div>
          <BarChart3 size={20} />
          <span>Eksik Analiz Raporu</span>
          <strong>{missingAnalysis.length}</strong>
          <em>Orta</em>
        </div>

        <div>
          <AlertTriangle size={20} />
          <span>Hedef Altında PÇ</span>
          <strong>{riskyPc.length}</strong>
          <em>Kritik</em>
        </div>

        <div>
          <Users size={20} />
          <span>Pasif Kullanıcı</span>
          <strong>{passiveUsers.length}</strong>
          <em>Bilgi</em>
        </div>
      </div>

      <div className="system-filter-panel">
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
        >
          <option value="">Bölüm Seç</option>
          {departments.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>

        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">Ders Seç</option>
          {courses.map((course) => (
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
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Durum Seç</option>
          <option value="Tamamlandı">Tamamlandı</option>
          <option value="Eksik">Eksik</option>
          <option value="Kritik">Kritik</option>
        </select>

        <select
          value={processFilter}
          onChange={(e) => setProcessFilter(e.target.value)}
        >
          <option value="">Süreç Türü Seç</option>
          <option value="Not">Not</option>
          <option value="Kanıt">Kanıt</option>
          <option value="PÇ">PÇ</option>
          <option value="Analiz">Analiz</option>
        </select>

        <button onClick={clearFilters}>
          <RefreshCw size={16} />
          Filtreyi Temizle
        </button>

      </div>

      <div className="system-main-grid">
        <div className="system-table-panel">
          <div className="panel-title">
            <div>
              <h2>Akademik Süreç Takibi</h2>
              <span>
                Derslere ait değerlendirme ve kalite süreçlerinin durumu listelenir.
              </span>
            </div>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Ders</th>
                <th>Bölüm</th>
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
                  <td colSpan="10" className="empty-table">
                    Filtreye uygun süreç kaydı bulunmuyor.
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
                    <td>{course.bolum}</td>
                    <td>{course.hoca || "Atanmadı"}</td>
                    <td>{getMiniStatus(course.process.hasGrades)}</td>
                    <td>{getMiniStatus(course.process.hasQuestionPc)}</td>
                    <td>{getMiniStatus(course.process.hasEvidence)}</td>
                    <td>{getMiniStatus(course.process.hasAnalysis)}</td>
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
                      <button className="report-action-btn view">
                        <Eye size={15} />
                        İncele
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="critical-warning-panel">
          <div className="panel-title">
            <h2>Kritik Akademik Uyarılar</h2>
          </div>

          <div className="warning-list">
            {warningCards.length === 0 ? (
              <p className="dashboard-empty-text">Aktif uyarı bulunmuyor.</p>
            ) : (
              warningCards.map((warning, index) => (
                <div
                  key={index}
                  className={
                    warning.type === "Kritik"
                      ? "warning-card critical"
                      : warning.type === "Orta"
                      ? "warning-card medium"
                      : "warning-card info"
                  }
                >
                  <strong>{warning.type}</strong>
                  <p>{warning.title}</p>
                  <span>{warning.detail}</span>
                  <button>İncele</button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="system-chart-grid">
        <div className="dashboard-panel">
          <div className="panel-title">
            <h2>Süreç Tamamlanma Grafiği</h2>
          </div>

          <div className="process-bars">
            <div>
              <span>Not Girişleri</span>
              <strong>
                %
                {courses.length
                  ? Math.round(
                      ((courses.length - missingGrades.length) / courses.length) *
                        100
                    )
                  : 0}
              </strong>
              <div>
                <i
                  style={{
                    width: `${
                      courses.length
                        ? Math.round(
                            ((courses.length - missingGrades.length) /
                              courses.length) *
                              100
                          )
                        : 0
                    }%`,
                  }}
                ></i>
              </div>
            </div>

            <div>
              <span>Kanıt Yükleme</span>
              <strong>
                %
                {courses.length
                  ? Math.round(
                      ((courses.length - missingEvidence.length) / courses.length) *
                        100
                    )
                  : 0}
              </strong>
              <div>
                <i
                  style={{
                    width: `${
                      courses.length
                        ? Math.round(
                            ((courses.length - missingEvidence.length) /
                              courses.length) *
                              100
                          )
                        : 0
                    }%`,
                  }}
                ></i>
              </div>
            </div>

            <div>
              <span>Analiz</span>
              <strong>
                %
                {courses.length
                  ? Math.round(
                      ((courses.length - missingAnalysis.length) / courses.length) *
                        100
                    )
                  : 0}
              </strong>
              <div>
                <i
                  style={{
                    width: `${
                      courses.length
                        ? Math.round(
                            ((courses.length - missingAnalysis.length) /
                              courses.length) *
                              100
                          )
                        : 0
                    }%`,
                  }}
                ></i>
              </div>
            </div>

            <div>
              <span>PÇ Eşleştirme</span>
              <strong>
                %
                {courses.length
                  ? Math.round(
                      ((courses.length - missingQuestionPc.length) /
                        courses.length) *
                        100
                    )
                  : 0}
              </strong>
              <div>
                <i
                  style={{
                    width: `${
                      courses.length
                        ? Math.round(
                            ((courses.length - missingQuestionPc.length) /
                              courses.length) *
                              100
                          )
                        : 0
                    }%`,
                  }}
                ></i>
              </div>
            </div>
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

            <div>
              <span>Analiz</span>
              <strong>{missingAnalysis.length}</strong>
            </div>
          </div>
        </div>

        <div className="dashboard-panel system-wide-panel">
          <div className="panel-title">
            <h2>Bölüm Bazlı Süreç Başarısı</h2>
          </div>

          <div className="department-bars">
            {departmentCompletion.length === 0 ? (
              <p className="dashboard-empty-text">Henüz bölüm verisi yok.</p>
            ) : (
              departmentCompletion.map((item) => (
                <div className="department-bar-item" key={item.department}>
                  <div>
                    <span>{item.department}</span>
                    <strong>%{item.average}</strong>
                  </div>

                  <div className="pc-bar-track">
                    <div
                      className="pc-bar-fill success"
                      style={{ width: `${item.average}%` }}
                    ></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="dashboard-panel">
        <div className="panel-title">
          <h2>Son Akademik İşlemler</h2>
          <span>Sistemdeki son akademik aktiviteler</span>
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
  );
}

export default SistemDurumMerkezi;
