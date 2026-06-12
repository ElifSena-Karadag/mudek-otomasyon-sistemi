import { useMemo, useState } from "react";

import {
  FileText,
  Clock,
  AlertTriangle,
  Download,
  CheckCircle2,
  Eye,
  RefreshCw,
  BarChart3,
  FolderArchive,
  Users,
  BookOpen,
  ClipboardCheck,
  X,
  ExternalLink,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";

function RaporMerkezi() {
  const navigate = useNavigate();
  const { courses, users, logs, currentUser } = useMudek();

  const [departmentFilter, setDepartmentFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [reportTypeFilter, setReportTypeFilter] = useState("");
  const [formatFilter, setFormatFilter] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);

  const getQuestions = (course) => {
    return (course.degerlendirmeler || []).flatMap((evaluation) =>
      (evaluation.sorular || []).map((question) => ({
        ...question,
        evaluationName: evaluation.ad,
      }))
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

  const getCourseReadiness = (course) => {
    const evaluations = course.degerlendirmeler || [];
    const students = course.ogrenciler || [];
    const questions = getQuestions(course);

    const evaluationTotal = evaluations.reduce(
      (sum, evaluation) => sum + Number(evaluation.yuzde || 0),
      0
    );

    const hasEvaluation = evaluations.length > 0 && evaluationTotal === 100;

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

    const missing = [];

    if (!course.hoca) missing.push("Hoca ataması eksik");
    if (!hasEvaluation) missing.push("Değerlendirme planı eksik veya %100 değil");
    if (!hasQuestionPc) missing.push("Soru-PÇ eşleştirmesi eksik");
    if (!hasGrades) missing.push("Not girişi eksik");
    if (!hasEvidence) missing.push("Kanıt dosyası eksik");
    if (!hasAnalysis) missing.push("Başarı analizi eksik");

    let readiness = "Rapor üretilebilir";
    let status = "Hazır";

    if (missing.length > 0) {
      readiness = "Rapor eksik veriyle üretilecek";
      status = "Eksik veriyle";
    }

    if (!hasQuestionPc || !hasGrades) {
      readiness = "Rapor üretilemez";
      status = "Bekliyor";
    }

    return {
      hasEvaluation,
      hasQuestionPc,
      hasGrades,
      hasEvidence,
      hasAnalysis,
      missing,
      readiness,
      status,
      completionRate: Math.round(
        ([hasEvaluation, hasQuestionPc, hasGrades, hasEvidence, hasAnalysis].filter(Boolean)
          .length /
          5) *
          100
      ),
    };
  };

  const processedCourses = courses.map((course) => ({
    ...course,
    readiness: getCourseReadiness(course),
    average: getCourseAverage(course),
  }));

  const departments = [
    ...new Set(courses.map((course) => course.bolum).filter(Boolean)),
  ];

  const teachers = [
    ...new Set(courses.map((course) => course.hoca).filter(Boolean)),
  ];

  const filteredCourses = processedCourses.filter((course) => {
    const departmentMatch = departmentFilter
      ? course.bolum === departmentFilter
      : true;

    const courseMatch = courseFilter
      ? String(course.id) === String(courseFilter)
      : true;

    const teacherMatch = teacherFilter ? course.hoca === teacherFilter : true;

    return departmentMatch && courseMatch && teacherMatch;
  });

  const pcReportRows = programCiktilari.map((pc) => {
    const relatedQuestions = courses.flatMap((course) =>
      getQuestions(course).filter((question) =>
        (question.pcKatkilari || []).some((item) => item.kod === pc.kod)
      )
    );

    const averages = relatedQuestions
      .map((question) => Number(question.ortalama))
      .filter((value) => !Number.isNaN(value));

    const success =
      averages.length === 0
        ? 0
        : Math.round(
            averages.reduce((sum, value) => sum + value, 0) / averages.length
          );

    const relatedCourseCount = new Set(
      courses
        .filter((course) =>
          getQuestions(course).some((question) =>
            (question.pcKatkilari || []).some((item) => item.kod === pc.kod)
          )
        )
        .map((course) => course.id)
    ).size;

    return {
      kod: pc.kod,
      ozet: pc.ozet,
      success,
      target: 60,
      relatedCourseCount,
      status: success === 0 ? "Ölçülmedi" : success >= 60 ? "Başarılı" : "Riskli",
    };
  });

  const readyReports = filteredCourses.filter(
    (course) => course.readiness.status === "Hazır"
  );

  const waitingReports = filteredCourses.filter(
    (course) => course.readiness.status === "Bekliyor"
  );

  const missingDataReports = filteredCourses.filter(
    (course) => course.readiness.status === "Eksik veriyle"
  );

  const reportHistory = logs
    .filter(
      (log) =>
        log.islemTuru?.toLowerCase().includes("rapor") ||
        log.islem?.toLowerCase().includes("rapor")
    )
    .slice()
    .reverse();

  const reportTypes = [
    {
      id: "ders-basari",
      title: "Ders Başarı Raporu",
      desc: "Ders bazlı not, soru ve PÇ başarı analizlerini içerir.",
      scope: "Ders, değerlendirme, öğrenci, soru, PÇ ve kanıt verileri",
      icon: BookOpen,
      path: "/admin/genel-akademik-analiz",
      fileName: (course) => `${course.dersKodu}_Ders_Basari_Raporu.pdf`
    },
    {
      id: "pc-basari",
      title: "Program Çıktısı Başarı Raporu",
      desc: "PÇ-1’den PÇ-11’e kadar başarı durumlarını ve hedefleri gösterir.",
      scope: "PÇ, başarı yüzdesi, hedef, katkı veren ders sayısı",
      icon: ClipboardCheck,
      path: "/admin/pc-tanimlari",
      
    },
    {
      id: "olcut-3",
      title: "Ölçüt-3 Raporu",
      desc: "Program çıktılarının ölçülme ve başarı durumunu raporlar.",
      scope: "PÇ, ders çıktısı, soru-PÇ, başarı hedefi, iyileştirme",
      icon: BarChart3,
      path: "/bolum-koordinatoru/olcut-3-raporu",
      
      fileName: () => "Olcut3_Raporu.pdf"
    },
    {
      id: "kanit",
      title: "Kanıt Dosyası Raporu",
      desc: "Derslere ait yüklenen kanıtların ve eksik dosyaların dökümünü verir.",
      scope: "Sınav kağıdı, cevap anahtarı, rubrik, analiz raporu",
      icon: FolderArchive,
      path: "/admin/merkezi-kanit-dosyalari",
    
      fileName: () => "Merkezi_Kanit_Dosyalari_Raporu.pdf"
    },
    {
      id: "bolum-genel",
      title: "Bölüm Genel Durum Raporu",
      desc: "Bölümün toplam ders, hoca, öğrenci ve PÇ başarı durumunu gösterir.",
      scope: "Bölüm, ders, hoca, öğrenci, eksik işlem ve riskli PÇ",
      icon: Users,
      path: "/admin/sistem-durum-merkezi",
      
      fileName: () => "Bolum_Genel_Durum_Raporu.pdf"
    },
    {
      id: "hoca-islem",
      title: "Öğretim Elemanı İşlem Raporu",
      desc: "Hocaların sorumlu oldukları derslerde süreç tamamlama durumunu gösterir.",
      scope: "Hoca, ders, not, soru-PÇ, kanıt, son işlem tarihi",
      icon: FileText,
      path: "/admin/log-kayitlari",
      
      fileName: () => "Ogretim_Elemani_Islem_Raporu.pdf"
    },
    {
      id: "donem-sonu",
      title: "Dönem Sonu Başarı Raporu",
      desc: "Dönem kapanışında alınacak genel akademik başarı raporudur.",
      scope: "Ders, bölüm, PÇ, eksik işlemler ve dönem genel sonucu",
      icon: CheckCircle2,
      path: "/bolum-koordinatoru/donem-sonu-raporu",
     
      fileName: () => "Donem_Sonu_Basari_Raporu.pdf"
    },
  ];

  const visibleReportTypes = reportTypeFilter
    ? reportTypes.filter((type) => type.title === reportTypeFilter)
    : reportTypes;

  const selectedCourseForPreview =
    filteredCourses.find((course) => course.id) || null;

  const previewData = selectedReport || {
    title: selectedCourseForPreview
      ? `${selectedCourseForPreview.dersKodu} Ders Başarı Raporu`
      : "Rapor Önizleme",
    type: "Ders Başarı Raporu",
    course: selectedCourseForPreview,
  };

  const missingWarnings = filteredCourses
    .flatMap((course) =>
      course.readiness.missing.map((missing) => ({
        id: `${course.id}-${missing}`,
        course,
        missing,
      }))
    )
    .slice(0, 6);

 

  const clearFilters = () => {
    setDepartmentFilter("");
    setCourseFilter("");
    setTeacherFilter("");
    setReportTypeFilter("");
    setFormatFilter("");
  };

  const getReportStatusText = () => {
    if (waitingReports.length > 0) return "Bekleyen veri var";
    if (missingDataReports.length > 0) return "Eksik veriyle hazır";
    return "Hazır";
  };

  return (
    <div className="page report-center-page">
      <div className="report-center-hero">
        <div className="page-header alert-title-reset">
          <div className="page-header-line"></div>

          <div className="page-header-content">
            <h1>Rapor Merkezi</h1>
            <p>
              Ders, bölüm, program çıktısı, kanıt dosyası ve MÜDEK ölçüt
              raporları bu sayfadan oluşturulur, önizlenir ve dışa aktarılır.
            </p>
          </div>
        </div>

        
      </div>

      <div className="report-summary-grid">
        <div className="report-summary-card">
          <FileText size={26} />
          <span>Oluşturulan Raporlar</span>
          <strong>{readyReports.length}</strong>
          <small>Üretime hazır rapor</small>
        </div>

        <div className="report-summary-card warning">
          <Clock size={26} />
          <span>Bekleyen Raporlar</span>
          <strong>{waitingReports.length}</strong>
          <small>Eksik veri nedeniyle bekliyor</small>
        </div>

        <div className="report-summary-card danger">
          <AlertTriangle size={26} />
          <span>Eksik Veri Uyarısı</span>
          <strong>{missingWarnings.length}</strong>
          <small>Rapor üretimini etkileyen eksikler</small>
        </div>

        <div className="report-summary-card">
          <Download size={26} />
          <span>İndirilen Raporlar</span>
          <strong>{reportHistory.length}</strong>
          <small>PDF / Excel kayıtları</small>
        </div>

        <div className="report-summary-card success">
          <CheckCircle2 size={26} />
          <span>MÜDEK Hazırlık Durumu</span>
          <strong>
            %
            {filteredCourses.length
              ? Math.round(
                  filteredCourses.reduce(
                    (sum, course) => sum + course.readiness.completionRate,
                    0
                  ) / filteredCourses.length
                )
              : 0}
          </strong>
          <small>Genel raporlama uygunluğu</small>
        </div>
      </div>

      <div className="report-filter-panel">
        <select disabled>
          <option>Mühendislik Fakültesi</option>
        </select>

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

        <select disabled>
          <option>2025-2026 Bahar</option>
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
          value={reportTypeFilter}
          onChange={(e) => setReportTypeFilter(e.target.value)}
        >
          <option value="">Rapor Türü Seç</option>
          {reportTypes.map((report) => (
            <option key={report.id} value={report.title}>
              {report.title}
            </option>
          ))}
        </select>

        <select
          value={formatFilter}
          onChange={(e) => setFormatFilter(e.target.value)}
        >
          <option value="">Format Seç</option>
          <option value="Önizleme">Önizleme</option>
          <option value="PDF">PDF</option>
          <option value="Excel">Excel</option>
        </select>

        <button
          onClick={() =>
            setSelectedReport({
              title: reportTypeFilter || "Genel Akademik Rapor",
              type: reportTypeFilter || "Genel Rapor",
              course: selectedCourseForPreview,
            })
          }
        >
          <FileText size={16} />
          Rapor Oluştur
        </button>

        <button onClick={() => setSelectedReport(previewData)}>
          <Eye size={16} />
          Önizle
        </button>

        
       

        <button onClick={clearFilters}>
          <RefreshCw size={16} />
          Temizle
        </button>
      </div>

      <div className="report-type-grid">
        {visibleReportTypes.map((report) => {
          const Icon = report.icon;

          return (
            <div className="report-type-card" key={report.id}>
              <div className="report-type-icon">
                <Icon size={24} />
              </div>

              <h3>{report.title}</h3>
              <p>{report.desc}</p>

              <span>{report.scope}</span>

              <div className="report-data-status">
                Veri Durumu:{" "}
                <strong>
                  {waitingReports.length > 0
                    ? "Eksik veri var"
                    : "Rapor üretimine uygun"}
                </strong>
              </div>

              <div className="report-type-actions">
                <button
                  onClick={() =>
                    setSelectedReport({
                      title: report.title,
                      type: report.title,
                      course: selectedCourseForPreview,
                    })
                  }
                >
                  <Eye size={15} />
                  Önizle
                </button>

                

                <button onClick={() => navigate(report.path)}>
                  <ExternalLink size={15} />
                  Detay
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="report-main-grid">
        <div className="report-preview-panel">
          <div className="panel-title">
            <h2>Rapor Önizleme</h2>
            <span>Seçilen raporun akademik özet görünümü</span>
          </div>

          <div className="report-preview-paper">
            <h2>{previewData.title}</h2>

            <div className="report-preview-meta">
              <span>Üniversite: Erzurum Teknik Üniversitesi</span>
              <span>Fakülte: Mühendislik Fakültesi</span>
              <span>Rapor Türü: {previewData.type}</span>
              <span>Dönem: 2025-2026 Bahar</span>
              <span>Hazırlayan: {currentUser?.adSoyad || "Süper Admin"}</span>
              <span>Tarih: {new Date().toLocaleString("tr-TR")}</span>
            </div>

            {previewData.course ? (
              <>
                <h3>Ders Özeti</h3>

                <table className="admin-table">
                  <tbody>
                    <tr>
                      <th>Ders</th>
                      <td>{previewData.course.dersAdi}</td>
                    </tr>
                    <tr>
                      <th>Kod</th>
                      <td>{previewData.course.dersKodu}</td>
                    </tr>
                    <tr>
                      <th>Bölüm</th>
                      <td>{previewData.course.bolum}</td>
                    </tr>
                    <tr>
                      <th>Öğretim Elemanı</th>
                      <td>{previewData.course.hoca || "Atanmadı"}</td>
                    </tr>
                    <tr>
                      <th>Öğrenci Sayısı</th>
                      <td>{previewData.course.ogrenciler?.length || 0}</td>
                    </tr>
                    <tr>
                      <th>Genel Başarı</th>
                      <td>%{previewData.course.average}</td>
                    </tr>
                  </tbody>
                </table>

                <h3>Veri Uygunluğu Kontrolü</h3>

                <div className="readiness-list">
                  <div>
                    <CheckCircle2 size={16} />
                    Değerlendirme Planı:{" "}
                    {previewData.course.readiness.hasEvaluation ? "Hazır" : "Eksik"}
                  </div>

                  <div>
                    <CheckCircle2 size={16} />
                    Soru-PÇ:{" "}
                    {previewData.course.readiness.hasQuestionPc ? "Hazır" : "Eksik"}
                  </div>

                  <div>
                    <CheckCircle2 size={16} />
                    Not Girişi:{" "}
                    {previewData.course.readiness.hasGrades ? "Hazır" : "Eksik"}
                  </div>

                  <div>
                    <CheckCircle2 size={16} />
                    Kanıt Dosyası:{" "}
                    {previewData.course.readiness.hasEvidence ? "Hazır" : "Eksik"}
                  </div>

                  <div>
                    <CheckCircle2 size={16} />
                    Analiz:{" "}
                    {previewData.course.readiness.hasAnalysis ? "Hazır" : "Eksik"}
                  </div>
                </div>

                <h3>PÇ Başarı Özeti</h3>

                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>PÇ</th>
                      <th>Başarı</th>
                      <th>Hedef</th>
                      <th>Katkı Veren Ders</th>
                      <th>Durum</th>
                    </tr>
                  </thead>

                  <tbody>
                    {pcReportRows.map((pc) => (
                      <tr key={pc.kod}>
                        <td>{pc.kod}</td>
                        <td>%{pc.success}</td>
                        <td>%{pc.target}</td>
                        <td>{pc.relatedCourseCount}</td>
                        <td>{pc.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <div className="empty-state-card small">
                <h3>Önizleme için ders verisi bulunmuyor.</h3>
                <p>Rapor önizlemesi için sisteme ders ve ölçme verileri eklenmelidir.</p>
              </div>
            )}
          </div>
        </div>

        <div className="report-right-panel">
          <div className="dashboard-panel">
            <div className="panel-title">
              <h2>Rapor Veri Uygunluğu</h2>
            </div>

            {selectedCourseForPreview ? (
              <div>
                <div
                  className={
                    selectedCourseForPreview.readiness.status === "Hazır"
                      ? "report-readiness ready"
                      : selectedCourseForPreview.readiness.status === "Bekliyor"
                      ? "report-readiness blocked"
                      : "report-readiness warning"
                  }
                >
                  <strong>{selectedCourseForPreview.readiness.readiness}</strong>
                  <span>{selectedCourseForPreview.readiness.status}</span>
                </div>

                <div className="missing-report-list">
                  {selectedCourseForPreview.readiness.missing.length === 0 ? (
                    <p>Eksik veri bulunmuyor.</p>
                  ) : (
                    selectedCourseForPreview.readiness.missing.map((item) => (
                      <div key={item}>
                        <AlertTriangle size={15} />
                        {item}
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <p className="dashboard-empty-text">Uygunluk kontrolü için ders yok.</p>
            )}
          </div>

          <div className="dashboard-panel">
            <div className="panel-title">
              <h2>Eksik Veri Uyarıları</h2>
            </div>

            <div className="missing-report-list">
              {missingWarnings.length === 0 ? (
                <p>Rapor üretimini engelleyen eksik veri yok.</p>
              ) : (
                missingWarnings.map((warning) => (
                  <div key={warning.id}>
                    <AlertTriangle size={15} />
                    {warning.course.dersKodu}: {warning.missing}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="dashboard-panel">
            <div className="panel-title">
              <h2>Rapor Hazırlık Dağılımı</h2>
            </div>

            <div className="missing-distribution">
              <div>
                <span>Hazır</span>
                <strong>{readyReports.length}</strong>
              </div>
              <div>
                <span>Eksik</span>
                <strong>{missingDataReports.length}</strong>
              </div>
              <div>
                <span>Bekleyen</span>
                <strong>{waitingReports.length}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-panel">
        <div className="panel-title">
          <h2>Rapor Geçmişi</h2>
          <span>Daha önce oluşturulan rapor hareketleri</span>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Rapor Adı</th>
              <th>Tür</th>
              <th>Bölüm</th>
              <th>Dönem</th>
              <th>Oluşturan</th>
              <th>Tarih</th>
              <th>Durum</th>
              <th>İşlem</th>
            </tr>
          </thead>

          <tbody>
            {reportHistory.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-table">
                  Henüz rapor geçmişi bulunmuyor.
                </td>
              </tr>
            ) : (
              reportHistory.map((log) => (
                <tr key={log.id}>
                  <td>{log.islem}</td>
                  <td>{log.islemTuru}</td>
                  <td>{log.bolum || "-"}</td>
                  <td>2025-2026 Bahar</td>
                  <td>{log.yapanKisi}</td>
                  <td>{log.tarihSaat}</td>
                  <td>Hazır</td>
                  <td>
                    <button className="report-action-btn view" disabled>
                      <Eye size={15} />
                      Görüntüle
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedReport && (
        <div className="modal-backdrop">
          <div className="warning-detail-modal">
            <div className="modal-header">
              <div>
                <h2>Rapor Önizleme</h2>
                <p className="modal-subtitle">{selectedReport.title}</p>
              </div>

              <button
                className="close-btn"
                onClick={() => setSelectedReport(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="warning-detail-body">
              <div className="report-preview-paper modal-paper">
                <h2>{selectedReport.title}</h2>
                <p>
                  Bu önizleme; mevcut ders, not, Soru-PÇ, kanıt ve başarı
                  verileri üzerinden oluşturulan akademik rapor taslağıdır.
                </p>
              </div>
            </div>

            <div className="modal-actions">
              
              <button
                className="primary-btn"
                onClick={() => setSelectedReport(null)}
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

export default RaporMerkezi;
