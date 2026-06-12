import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Info,
  CheckCircle2,
  Clock,
  Search,
  RefreshCw,
  FileText,
  Download,
  Eye,
  ExternalLink,
  X,
  BellRing,
  BarChart3,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";
import { exportAcademicWarningsPdf, downloadPdfBlob } from "../services/api";

function AkademikUyarilar() {
  const navigate = useNavigate();
  const { courses, logs } = useMudek();

  const [activeCategory, setActiveCategory] = useState("Tümü");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedWarning, setSelectedWarning] = useState(null);
  const [resolvedIds, setResolvedIds] = useState([]);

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

  const warningList = useMemo(() => {
    const warnings = [];

    courses.forEach((course) => {
      const evaluations = course.degerlendirmeler || [];
      const students = course.ogrenciler || [];
      const questions = getQuestions(course);

      if (!course.hoca) {
        warnings.push({
          id: `${course.id}-hoca-yok`,
          level: "Kritik",
          category: "Dönem Süreci",
          title: `${course.dersKodu} dersine hoca atanmamış`,
          description:
            "Bu ders için sorumlu öğretim elemanı tanımlanmadığı için akademik süreç başlatılamaz.",
          course,
          process: "Hoca Atama",
          status: "Açık",
          solution:
            "Bölüm koordinatörü dersler-hoca atamaları sayfasından ilgili derse öğretim elemanı atamalıdır.",
          targetPath: "/admin/dersler",
        });
      }

      const evaluationTotal = evaluations.reduce(
        (sum, evaluation) => sum + Number(evaluation.yuzde || 0),
        0
      );

      if (evaluations.length === 0) {
        warnings.push({
          id: `${course.id}-degerlendirme-yok`,
          level: "Kritik",
          category: "Değerlendirme Planı",
          title: `${course.dersKodu} dersinde değerlendirme planı yok`,
          description:
            "Ders için vize, final, proje veya benzeri değerlendirme türleri tanımlanmamış.",
          course,
          process: "Ölçme ve Değerlendirme",
          status: "Açık",
          solution:
            "Ders hocası ölçme ve değerlendirme sayfasından değerlendirme türlerini tanımlamalıdır.",
          targetPath: "/ders-hocasi/olcme-degerlendirme",
        });
      } else if (evaluationTotal !== 100) {
        warnings.push({
          id: `${course.id}-degerlendirme-yuzde`,
          level: "Kritik",
          category: "Değerlendirme Planı",
          title: `${course.dersKodu} değerlendirme toplamı %100 değil`,
          description: `Bu dersin değerlendirme yüzdeleri toplamı şu anda %${evaluationTotal}.`,
          course,
          process: "Değerlendirme Yüzdesi",
          status: "Açık",
          solution:
            "Ders hocası değerlendirme yüzdelerini toplam %100 olacak şekilde düzenlemelidir.",
          targetPath: "/ders-hocasi/olcme-degerlendirme",
        });
      }

      evaluations.forEach((evaluation) => {
        const evaluationQuestions = evaluation.sorular || [];

        if (evaluationQuestions.length === 0) {
          warnings.push({
            id: `${course.id}-${evaluation.id}-soru-pc-yok`,
            level: "Kritik",
            category: "Soru-PÇ",
            title: `${course.dersKodu} ${evaluation.ad} için Soru-PÇ eşleştirmesi yok`,
            description:
              "Değerlendirme tanımlanmış ancak soruların program çıktılarıyla ilişkisi girilmemiştir.",
            course,
            process: "Soru-PÇ",
            status: "Açık",
            solution:
              "Ders hocası Soru → PÇ sayfasından her soru için ilgili PÇ ve katkı yüzdelerini tanımlamalıdır.",
            targetPath: "/ders-hocasi/soru-pc",
          });
        }

        evaluationQuestions.forEach((question, index) => {
          const pcTotal = (question.pcKatkilari || []).reduce(
            (sum, pc) => sum + Number(pc.yuzde || 0),
            0
          );

          if (pcTotal !== 100) {
            warnings.push({
              id: `${course.id}-${evaluation.id}-${question.id}-pc-yuzde`,
              level: "Kritik",
              category: "Soru-PÇ",
              title: `${course.dersKodu} ${evaluation.ad} Soru ${
                index + 1
              } PÇ yüzdesi hatalı`,
              description: `Seçilen PÇ katkı yüzdeleri toplamı %${pcTotal}. Toplam %100 olmalıdır.`,
              course,
              process: "PÇ Yüzdesi",
              status: "Açık",
              solution:
                "Soru-PÇ eşleştirme sayfasından ilgili sorunun PÇ yüzdeleri %100 olacak şekilde düzenlenmelidir.",
              targetPath: "/ders-hocasi/soru-pc",
            });
          }
        });

        const notlar = evaluation.notlar || {};
        const hasMissingGrade =
          students.length > 0 &&
          evaluationQuestions.length > 0 &&
          students.some((student) =>
            evaluationQuestions.some(
              (question) =>
                notlar?.[student.id]?.[question.id] === undefined ||
                notlar?.[student.id]?.[question.id] === ""
            )
          );

        if (hasMissingGrade) {
          warnings.push({
            id: `${course.id}-${evaluation.id}-not-eksik`,
            level: "Kritik",
            category: "Not Girişi",
            title: `${course.dersKodu} ${evaluation.ad} not girişleri eksik`,
            description:
              "Bazı öğrencilerin soru bazlı notları henüz tamamlanmamış.",
            course,
            process: "Not Girişi",
            status: "Açık",
            solution:
              "Ders hocası not girişi sayfasından tüm öğrenciler için soru bazlı puanları tamamlamalıdır.",
            targetPath: "/ders-hocasi/not-girisi",
          });
        }

        const files = evaluation.kanitDosyalari || [];
        const fileTypes = files.map((file) => file.dosyaTuru);

        if (files.length === 0) {
          warnings.push({
            id: `${course.id}-${evaluation.id}-kanit-yok`,
            level: "Kritik",
            category: "Kanıt Dosyası",
            title: `${course.dersKodu} ${evaluation.ad} kanıt dosyası yok`,
            description:
              "Bu değerlendirme için sınav kağıdı, cevap anahtarı, rubrik veya analiz dosyası yüklenmemiş.",
            course,
            process: "Kanıt Dosyası",
            status: "Açık",
            solution:
              "Ders hocası kanıt dosyaları sayfasından ilgili değerlendirmeye kanıt dosyası yüklemelidir.",
            targetPath: "/ders-hocasi/kanit-dosyalari",
          });
        } else {
          if (!fileTypes.includes("Rubrik")) {
            warnings.push({
              id: `${course.id}-${evaluation.id}-rubrik-eksik`,
              level: "Orta",
              category: "Kanıt Dosyası",
              title: `${course.dersKodu} ${evaluation.ad} rubrik dosyası eksik`,
              description:
                "Değerlendirmeye ait kanıt dosyaları içinde rubrik bulunmamaktadır.",
              course,
              process: "Rubrik",
              status: "Açık",
              solution:
                "Ders hocası ilgili değerlendirme için rubrik dosyasını yüklemelidir.",
              targetPath: "/ders-hocasi/kanit-dosyalari",
            });
          }

          if (!fileTypes.includes("Cevap Anahtarı")) {
            warnings.push({
              id: `${course.id}-${evaluation.id}-cevap-anahtari-eksik`,
              level: "Orta",
              category: "Kanıt Dosyası",
              title: `${course.dersKodu} ${evaluation.ad} cevap anahtarı eksik`,
              description:
                "Değerlendirme için cevap anahtarı dosyası yüklenmemiş.",
              course,
              process: "Cevap Anahtarı",
              status: "Açık",
              solution:
                "Ders hocası cevap anahtarını kanıt dosyaları sayfasından eklemelidir.",
              targetPath: "/ders-hocasi/kanit-dosyalari",
            });
          }
        }
      });

      const average = getCourseAverage(course);

      if (average > 0 && average < 60) {
        warnings.push({
          id: `${course.id}-ders-basari-risk`,
          level: "Kritik",
          category: "PÇ Başarı Riski",
          title: `${course.dersKodu} ders başarı oranı hedefin altında`,
          description: `Dersin hesaplanan genel başarı oranı %${average}.`,
          course,
          process: "Başarı Analizi",
          status: "Açık",
          solution:
            "Ders başarı analizi ve PÇ başarı dağılımı incelenerek iyileştirme planı oluşturulmalıdır.",
          targetPath: "/admin/genel-akademik-analiz",
        });
      }
    });

    programCiktilari.forEach((pc) => {
      const relatedQuestions = courses.flatMap((course) =>
        getQuestions(course).filter((question) =>
          (question.pcKatkilari || []).some((item) => item.kod === pc.kod)
        )
      );

      const averages = relatedQuestions
        .map((question) => Number(question.ortalama))
        .filter((value) => !Number.isNaN(value));

      if (averages.length > 0) {
        const average = Math.round(
          averages.reduce((sum, value) => sum + value, 0) / averages.length
        );

        if (average < 60) {
          warnings.push({
            id: `${pc.kod}-basari-risk`,
            level: "Kritik",
            category: "PÇ Başarı Riski",
            title: `${pc.kod} başarı oranı hedefin altında`,
            description: `${pc.ozet} program çıktısı için hesaplanan başarı oranı %${average}.`,
            course: {
              dersKodu: "-",
              dersAdi: "Program Çıktısı Geneli",
              bolum: "Genel",
              hoca: "-",
              donem: "2025-2026 Bahar",
            },
            process: "PÇ Başarı",
            status: "Açık",
            solution:
              "Bu program çıktısına katkı veren dersler incelenmeli ve iyileştirme planı oluşturulmalıdır.",
            targetPath: "/admin/genel-akademik-analiz",
          });
        }
      }
    });

    logs.slice(-4).forEach((log) => {
      warnings.push({
        id: `log-${log.id}`,
        level: "Bilgi",
        category: "Dönem Süreci",
        title: log.islemTuru || "Yeni sistem aktivitesi",
        description: log.islem,
        course: {
          dersKodu: log.dersKodu || "-",
          dersAdi: log.dersAdi || "Sistem Aktivitesi",
          bolum: log.bolum || "Genel",
          hoca: log.yapanKisi || "-",
          donem: "2025-2026 Bahar",
        },
        process: "Bilgilendirme",
        status: "Açık",
        solution: "Bu kayıt bilgilendirme amaçlı oluşturulmuştur.",
        targetPath: "/admin/log-kayitlari",
      });
    });

    return warnings.map((warning) => ({
      ...warning,
      status: resolvedIds.includes(warning.id) ? "Çözüldü" : warning.status,
      createdAt: new Date().toLocaleDateString("tr-TR"),
      updatedAt: new Date().toLocaleString("tr-TR"),
    }));
  }, [courses, logs, resolvedIds]);

  const categories = [
    "Tümü",
    "Not Girişi",
    "Soru-PÇ",
    "Kanıt Dosyası",
    "PÇ Başarı Riski",
    "Değerlendirme Planı",
    "Dönem Süreci",
  ];

  const departments = [
    ...new Set(
      warningList.map((warning) => warning.course?.bolum).filter(Boolean)
    ),
  ];

  const teachers = [
    ...new Set(
      warningList.map((warning) => warning.course?.hoca).filter(Boolean)
    ),
  ];

  const filteredWarnings = warningList.filter((warning) => {
    const categoryMatch =
      activeCategory === "Tümü" ? true : warning.category === activeCategory;

    const departmentMatch = departmentFilter
      ? warning.course?.bolum === departmentFilter
      : true;

    const courseMatch = courseFilter
      ? warning.course?.dersKodu === courseFilter
      : true;

    const teacherMatch = teacherFilter
      ? warning.course?.hoca === teacherFilter
      : true;

    const levelMatch = levelFilter ? warning.level === levelFilter : true;

    const statusMatch = statusFilter ? warning.status === statusFilter : true;

    const searchValue = searchTerm.toLowerCase();

    const searchMatch =
      warning.title.toLowerCase().includes(searchValue) ||
      warning.description.toLowerCase().includes(searchValue) ||
      warning.course?.dersKodu?.toLowerCase().includes(searchValue) ||
      warning.course?.dersAdi?.toLowerCase().includes(searchValue) ||
      warning.course?.bolum?.toLowerCase().includes(searchValue) ||
      warning.course?.hoca?.toLowerCase().includes(searchValue);

    return (
      categoryMatch &&
      departmentMatch &&
      courseMatch &&
      teacherMatch &&
      levelMatch &&
      statusMatch &&
      searchMatch
    );
  });

  const criticalCount = warningList.filter(
    (warning) => warning.level === "Kritik" && warning.status !== "Çözüldü"
  ).length;

  const mediumCount = warningList.filter(
    (warning) => warning.level === "Orta" && warning.status !== "Çözüldü"
  ).length;

  const infoCount = warningList.filter(
    (warning) => warning.level === "Bilgi" && warning.status !== "Çözüldü"
  ).length;

  const resolvedCount = warningList.filter(
    (warning) => warning.status === "Çözüldü"
  ).length;

  const closingRiskCount = warningList.filter(
    (warning) =>
      warning.status !== "Çözüldü" &&
      ["Kritik", "Orta"].includes(warning.level)
  ).length;

  const warningTypeStats = categories
    .filter((category) => category !== "Tümü")
    .map((category) => ({
      category,
      count: warningList.filter((warning) => warning.category === category)
        .length,
    }));

  const departmentStats = departments.map((department) => ({
    department,
    count: warningList.filter(
      (warning) => warning.course?.bolum === department
    ).length,
  }));

  const handlePdfDownload = async () => {
    try {
      const blob = await exportAcademicWarningsPdf();

      downloadPdfBlob(
        blob,
        "Akademik_Uyarilar_Raporu.pdf"
      );
    } catch (error) {
      console.error(error);
      alert("PDF indirilemedi. Backend endpointini kontrol edin.");
    }
  };

  const clearFilters = () => {
    setActiveCategory("Tümü");
    setDepartmentFilter("");
    setCourseFilter("");
    setTeacherFilter("");
    setLevelFilter("");
    setStatusFilter("");
    setSearchTerm("");
  };

  const markResolved = (warningId) => {
    setResolvedIds((prev) =>
      prev.includes(warningId) ? prev : [...prev, warningId]
    );
  };

  const getLevelIcon = (level) => {
    if (level === "Kritik") return <AlertTriangle size={18} />;
    if (level === "Orta") return <Clock size={18} />;
    return <Info size={18} />;
  };

  const getWarningClass = (level) => {
    if (level === "Kritik") return "academic-warning-card critical";
    if (level === "Orta") return "academic-warning-card medium";
    return "academic-warning-card info";
  };

  return (
    <div className="page academic-alert-page">
      <div className="academic-alert-hero">
        <div className="page-header alert-title-reset">
          <div className="page-header-line"></div>

          <div className="page-header-content">
            <h1>Akademik Uyarılar</h1>
            <p>
              Program çıktıları, ders değerlendirmeleri, kanıt dosyaları ve
              dönem süreçlerinde tespit edilen akademik uyarılar bu sayfadan
              takip edilir.
            </p>
          </div>
        </div>

       
      </div>

      <div className="alert-summary-grid">
        <div className="alert-summary-card critical">
          <AlertTriangle size={26} />
          <span>Kritik Uyarılar</span>
          <strong>{criticalCount}</strong>
          <small>Acil müdahale gerektirir</small>
        </div>

        <div className="alert-summary-card medium">
          <Clock size={26} />
          <span>Orta Seviye Uyarılar</span>
          <strong>{mediumCount}</strong>
          <small>Takip edilmesi gerekir</small>
        </div>

        <div className="alert-summary-card info">
          <Info size={26} />
          <span>Bilgilendirme</span>
          <strong>{infoCount}</strong>
          <small>Sistem aktivitesi</small>
        </div>

        <div className="alert-summary-card resolved">
          <CheckCircle2 size={26} />
          <span>Çözülen Uyarılar</span>
          <strong>{resolvedCount}</strong>
          <small>Kapatılan uyarılar</small>
        </div>

        <div className="alert-summary-card risk">
          <BellRing size={26} />
          <span>Dönem Kapanış Riski</span>
          <strong>{closingRiskCount}</strong>
          <small>Tamamlanması gereken süreç</small>
        </div>
      </div>

      <div className="alert-category-tabs">
        {categories.map((category) => (
          <button
            key={category}
            className={activeCategory === category ? "active" : ""}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="academic-alert-filters">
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
            <option key={course.id} value={course.dersKodu}>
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
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
        >
          <option value="">Uyarı Seviyesi</option>
          <option value="Kritik">Kritik</option>
          <option value="Orta">Orta</option>
          <option value="Bilgi">Bilgi</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Uyarı Durumu</option>
          <option value="Açık">Açık</option>
          <option value="İnceleniyor">İnceleniyor</option>
          <option value="Ertelendi">Ertelendi</option>
          <option value="Çözüldü">Çözüldü</option>
        </select>

        <div className="alert-search-box">
          <Search size={17} />
          <input
            type="text"
            placeholder="Anahtar kelime ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <button onClick={clearFilters}>
          <RefreshCw size={16} />
          Temizle
        </button>

        <button onClick={handlePdfDownload}>
  <FileText size={16} />
  PDF
</button>

        <button disabled>
          <Download size={16} />
          Excel
        </button>
      </div>

      <div className="academic-alert-layout">
        <div className="alert-list-panel">
          {filteredWarnings.length === 0 ? (
            <div className="empty-state-card">
              <h3>Filtreye uygun uyarı bulunmuyor.</h3>
              <p>Sistem kontrolleri sonucunda bu filtreye ait açık uyarı yok.</p>
            </div>
          ) : (
            filteredWarnings.map((warning) => (
              <div className={getWarningClass(warning.level)} key={warning.id}>
                <div className="warning-card-header">
                  <div>
                    {getLevelIcon(warning.level)}
                    <span>{warning.level}</span>
                  </div>

                  <em>{warning.status}</em>
                </div>

                <h3>{warning.title}</h3>
                <p>{warning.description}</p>

                <div className="warning-meta-grid">
                  <span>
                    <strong>Ders:</strong> {warning.course?.dersKodu} -{" "}
                    {warning.course?.dersAdi}
                  </span>
                  <span>
                    <strong>Bölüm:</strong> {warning.course?.bolum}
                  </span>
                  <span>
                    <strong>Öğretim Elemanı:</strong> {warning.course?.hoca}
                  </span>
                  <span>
                    <strong>Dönem:</strong> {warning.course?.donem}
                  </span>
                  <span>
                    <strong>Süreç:</strong> {warning.process}
                  </span>
                  <span>
                    <strong>Oluşturulma:</strong> {warning.createdAt}
                  </span>
                </div>

                <div className="warning-actions">
                  <button onClick={() => setSelectedWarning(warning)}>
                    <Eye size={15} />
                    İncele
                  </button>

                  <button onClick={() => navigate(warning.targetPath)}>
                    <ExternalLink size={15} />
                    İlgili Sayfaya Git
                  </button>

                  <button
                    onClick={() => markResolved(warning.id)}
                    disabled={warning.status === "Çözüldü"}
                  >
                    <CheckCircle2 size={15} />
                    Çözüldü Olarak İşaretle
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="priority-panel">
          <h2>Öncelikli Müdahale Gerekenler</h2>

          {warningList.filter((warning) => warning.level === "Kritik").length ===
          0 ? (
            <p className="dashboard-empty-text">Kritik uyarı bulunmuyor.</p>
          ) : (
            warningList
              .filter((warning) => warning.level === "Kritik")
              .slice(0, 5)
              .map((warning) => (
                <div className="priority-item" key={warning.id}>
                  <AlertTriangle size={16} />
                  <div>
                    <strong>{warning.title}</strong>
                    <span>{warning.course?.bolum}</span>
                  </div>
                </div>
              ))
          )}
        </div>
      </div>

      <div className="alert-analytics-grid">
        <div className="dashboard-panel">
          <div className="panel-title">
            <h2>Uyarı Türlerine Göre Dağılım</h2>
          </div>

          <div className="alert-type-bars">
            {warningTypeStats.map((item) => (
              <div key={item.category}>
                <span>{item.category}</span>
                <strong>{item.count}</strong>
                <div>
                  <i
                    style={{
                      width: `${
                        warningList.length
                          ? Math.min((item.count / warningList.length) * 100, 100)
                          : 0
                      }%`,
                    }}
                  ></i>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="panel-title">
            <h2>Bölüm Bazlı Uyarı Sayısı</h2>
          </div>

          <div className="department-bars">
            {departmentStats.length === 0 ? (
              <p className="dashboard-empty-text">Henüz bölüm uyarısı yok.</p>
            ) : (
              departmentStats.map((item) => (
                <div className="department-bar-item" key={item.department}>
                  <div>
                    <span>{item.department}</span>
                    <strong>{item.count}</strong>
                  </div>
                  <div className="pc-bar-track">
                    <div
                      className="pc-bar-fill danger"
                      style={{
                        width: `${
                          warningList.length
                            ? Math.min((item.count / warningList.length) * 100, 100)
                            : 0
                        }%`,
                      }}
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
          <h2>Son Uyarı Hareketleri</h2>
          <span>Sistemin oluşturduğu veya çözülen son uyarı aktiviteleri</span>
        </div>

        <div className="activity-timeline">
          {warningList.slice(0, 6).map((warning) => (
            <div className="timeline-item" key={warning.id}>
              <BarChart3 size={16} />
              <div>
                <strong>{warning.level}</strong>
                <p>{warning.title}</p>
                <span>{warning.updatedAt}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedWarning && (
        <div className="modal-backdrop">
          <div className="warning-detail-modal">
            <div className="modal-header">
              <div>
                <h2>Uyarı Detayı</h2>
                <p className="modal-subtitle">{selectedWarning.title}</p>
              </div>

              <button
                className="close-btn"
                onClick={() => setSelectedWarning(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="warning-detail-body">
              <div className="warning-detail-grid">
                <div>
                  <span>Uyarı Seviyesi</span>
                  <strong>{selectedWarning.level}</strong>
                </div>

                <div>
                  <span>Ders</span>
                  <strong>
                    {selectedWarning.course?.dersKodu} -{" "}
                    {selectedWarning.course?.dersAdi}
                  </strong>
                </div>

                <div>
                  <span>Bölüm</span>
                  <strong>{selectedWarning.course?.bolum}</strong>
                </div>

                <div>
                  <span>Hoca</span>
                  <strong>{selectedWarning.course?.hoca}</strong>
                </div>

                <div>
                  <span>İlgili Süreç</span>
                  <strong>{selectedWarning.process}</strong>
                </div>

                <div>
                  <span>Durum</span>
                  <strong>{selectedWarning.status}</strong>
                </div>

                <div>
                  <span>Oluşturulma</span>
                  <strong>{selectedWarning.createdAt}</strong>
                </div>

                <div>
                  <span>Son Güncelleme</span>
                  <strong>{selectedWarning.updatedAt}</strong>
                </div>
              </div>

              <div className="warning-system-box">
                <h3>Sistem Açıklaması</h3>
                <p>{selectedWarning.description}</p>
              </div>

              <div className="warning-system-box solution">
                <h3>Önerilen Çözüm</h3>
                <p>{selectedWarning.solution}</p>
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="secondary-btn"
                onClick={() => navigate(selectedWarning.targetPath)}
              >
                İlgili Sayfaya Git
              </button>

              <button
                className="secondary-btn"
                onClick={() => markResolved(selectedWarning.id)}
              >
                Çözüldü Olarak İşaretle
              </button>

              <button
                className="primary-btn"
                onClick={() => setSelectedWarning(null)}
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

export default AkademikUyarilar;
