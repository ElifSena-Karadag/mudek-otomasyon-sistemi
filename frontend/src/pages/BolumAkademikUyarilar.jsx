import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Info,
  CheckCircle2,
  Target,
  RefreshCw,
  Eye,
  ExternalLink,
  X,
  BarChart3,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";
import { getCourseAssessments, getStudentQuestionScores } from "../services/api";

function BolumAkademikUyarilar() {
  const navigate = useNavigate();
  const { courses, logs, currentUser } = useMudek();

  const [activeCategory, setActiveCategory] = useState("Tümü");
  const [courseFilter, setCourseFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [processFilter, setProcessFilter] = useState("");
  const [selectedWarning, setSelectedWarning] = useState(null);
  const [resolvedIds, setResolvedIds] = useState([]);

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
              qs.push({ ...q, evaluationName: a.ad, evaluationId: a.id, successRate: q.maxPuan>0?(avg/q.maxPuan)*100:0 });
            });
          }
          map[course.id] = qs;
        } catch (_) {}
      }
      setLiveByCoure(map);
    }
    load();
  }, [bolumCourses.map(c=>c.id).join(",")]);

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

  const generatedWarnings = useMemo(() => {
    const warnings = [];

    bolumCourses.forEach((course) => {
      const evaluations = course.degerlendirmeler || [];
      const students = course.ogrenciler || [];
      const questions = getQuestions(course);

      if (!course.hoca) {
        warnings.push({
          id: `${course.id}-hoca-yok`,
          level: "Kritik",
          category: "Dönem Süreci",
          title: `${course.dersKodu} dersine öğretim elemanı atanmamış`,
          description:
            "Bu ders için sorumlu öğretim elemanı tanımlanmadığı için dönem süreci başlatılamaz.",
          course,
          process: "Ders Atama",
          status: "Açık",
          solution:
            "Dersler - Hoca Atamaları sayfasından ilgili derse öğretim elemanı atanmalıdır.",
          targetPath: "/bolum-koordinatoru/dersler",
        });
      }

      if (evaluations.length === 0) {
        warnings.push({
          id: `${course.id}-degerlendirme-yok`,
          level: "Kritik",
          category: "Dönem Süreci",
          title: `${course.dersKodu} değerlendirme planı oluşturulmamış`,
          description:
            "Ders için vize, final, proje veya quiz gibi ölçme-değerlendirme türleri tanımlanmamıştır.",
          course,
          process: "Ölçme ve Değerlendirme",
          status: "Açık",
          solution:
            "Ders hocası ölçme ve değerlendirme sayfasından değerlendirme planını oluşturmalıdır.",
          targetPath: "/bolum-koordinatoru/dersler",
        });
      }

      evaluations.forEach((evaluation) => {
        const evaluationQuestions = evaluation.sorular || [];
        const totalQuestionPoint = evaluationQuestions.reduce(
          (sum, question) => sum + Number(question.maxPuan || 0),
          0
        );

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
            targetPath: "/bolum-koordinatoru/ders-pc-matrisi",
          });
        }

        if (evaluationQuestions.length > 0 && totalQuestionPoint !== 100) {
          warnings.push({
            id: `${course.id}-${evaluation.id}-max-puan-hatali`,
            level: "Kritik",
            category: "Soru-PÇ",
            title: `${course.dersKodu} ${evaluation.ad} soru puan toplamı 100 değil`,
            description: `Bu değerlendirmede soruların maksimum puan toplamı ${totalQuestionPoint}. Toplam 100 olmalıdır.`,
            course,
            process: "Soru Max Puan",
            status: "Açık",
            solution:
              "Ders hocası Soru → PÇ sayfasından soru maksimum puanlarını toplam 100 olacak şekilde düzenlemelidir.",
            targetPath: "/bolum-koordinatoru/ders-pc-matrisi",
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
              targetPath: "/bolum-koordinatoru/ders-pc-matrisi",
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

        if (students.length > 0 && evaluationQuestions.length > 0 && hasMissingGrade) {
          warnings.push({
            id: `${course.id}-${evaluation.id}-not-eksik`,
            level: "Kritik",
            category: "Not Girişi",
            title: `${course.dersKodu} ${evaluation.ad} not girişleri eksik`,
            description:
              "Bazı öğrencilerin soru bazlı notları henüz tamamlanmamıştır.",
            course,
            process: "Not Girişi",
            status: "Açık",
            solution:
              "Ders hocası not girişi sayfasından tüm öğrenciler için soru bazlı puanları tamamlamalıdır.",
            targetPath: "/bolum-koordinatoru/dersler",
          });
        }

        const files = evaluation.kanitDosyalari || [];
        const fileTypes = files.map((file) => file.dosyaTuru);

        if (files.length === 0) {
          warnings.push({
            id: `${course.id}-${evaluation.id}-kanit-yok`,
            level: "Kritik",
            category: "Kanıt Dosyaları",
            title: `${course.dersKodu} ${evaluation.ad} için kanıt dosyası yok`,
            description:
              "Bu değerlendirme için rubrik, cevap anahtarı, sınav kağıdı veya analiz raporu yüklenmemiştir.",
            course,
            process: "Kanıt Dosyası",
            status: "Açık",
            solution:
              "Ders hocası kanıt dosyaları sayfasından ilgili değerlendirme için gerekli dosyaları yüklemelidir.",
            targetPath: "/bolum-koordinatoru/kanit-arsivi",
          });
        } else {
          if (!fileTypes.includes("Rubrik")) {
            warnings.push({
              id: `${course.id}-${evaluation.id}-rubrik-eksik`,
              level: "Orta",
              category: "Kanıt Dosyaları",
              title: `${course.dersKodu} ${evaluation.ad} rubrik eksik`,
              description:
                "Değerlendirme kanıtları içinde rubrik dosyası bulunmamaktadır.",
              course,
              process: "Rubrik",
              status: "Açık",
              solution:
                "Ders hocası ilgili değerlendirme için rubrik dosyasını yüklemelidir.",
              targetPath: "/bolum-koordinatoru/kanit-arsivi",
            });
          }

          if (!fileTypes.includes("Cevap Anahtarı")) {
            warnings.push({
              id: `${course.id}-${evaluation.id}-cevap-anahtari-eksik`,
              level: "Orta",
              category: "Kanıt Dosyaları",
              title: `${course.dersKodu} ${evaluation.ad} cevap anahtarı eksik`,
              description:
                "Değerlendirme için cevap anahtarı dosyası yüklenmemiştir.",
              course,
              process: "Cevap Anahtarı",
              status: "Açık",
              solution:
                "Ders hocası cevap anahtarını kanıt dosyaları sayfasından eklemelidir.",
              targetPath: "/bolum-koordinatoru/kanit-arsivi",
            });
          }

          if (!fileTypes.includes("Soru Analizi")) {
            warnings.push({
              id: `${course.id}-${evaluation.id}-analiz-raporu-eksik`,
              level: "Orta",
              category: "Başarı Analizi",
              title: `${course.dersKodu} ${evaluation.ad} analiz raporu eksik`,
              description:
                "Değerlendirme için soru/başarı analiz raporu yüklenmemiştir.",
              course,
              process: "Analiz Raporu",
              status: "Açık",
              solution:
                "Ders hocası analiz raporunu oluşturup kanıt dosyaları alanına eklemelidir.",
              targetPath: "/bolum-koordinatoru/kanit-arsivi",
            });
          }
        }
      });

      const hasAnalysis = questions.some(
        (question) =>
          question.ortalama !== undefined &&
          question.ortalama !== "" &&
          question.ortalama !== "Hesaplanacak"
      );

      if (questions.length > 0 && !hasAnalysis) {
        warnings.push({
          id: `${course.id}-analiz-yok`,
          level: "Orta",
          category: "Başarı Analizi",
          title: `${course.dersKodu} başarı analizi oluşturulmamış`,
          description:
            "Ders için soru bazlı ortalama veya PÇ başarı hesaplaması henüz oluşmamıştır.",
          course,
          process: "Başarı Analizi",
          status: "Açık",
          solution:
            "Ders hocası not girişlerini tamamladıktan sonra ders başarı analizinin oluşması beklenmelidir.",
          targetPath: "/bolum-koordinatoru/donem-sonu-raporu",
        });
      }

      const average = getCourseAverage(course);

      if (average > 0 && average < 60) {
        warnings.push({
          id: `${course.id}-ders-basari-risk`,
          level: "Kritik",
          category: "Başarı Analizi",
          title: `${course.dersKodu} ders başarı ortalaması kritik seviyede`,
          description: `Dersin genel başarı oranı %${average}. Bu oran hedefin altındadır.`,
          course,
          process: "Ders Başarısı",
          status: "Açık",
          solution:
            "Ders başarı analizi ve PÇ katkıları incelenerek iyileştirme planı hazırlanmalıdır.",
          targetPath: "/bolum-koordinatoru/donem-sonu-raporu",
        });
      }
    });

    programCiktilari.forEach((pc) => {
      const relatedQuestions = bolumCourses.flatMap((course) =>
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
            id: `${pc.kod}-bolum-pc-risk`,
            level: "Kritik",
            category: "Program Çıktıları",
            title: `${pc.kod} başarı hedefinin altında`,
            description: `${pc.ozet} program çıktısı için bölüm başarı oranı %${average}.`,
            course: {
              dersKodu: "-",
              dersAdi: "Program Çıktısı Geneli",
              hoca: "Bölüm Geneli",
              bolum: currentUser?.bolum,
              donem: "2025-2026 Bahar",
            },
            process: "PÇ Başarı",
            status: "Açık",
            solution:
              "Bu program çıktısına katkı veren dersler incelenmeli ve iyileştirme önerisi oluşturulmalıdır.",
            targetPath: "/bolum-koordinatoru/ders-pc-matrisi",
          });
        }
      }
    });

    logs
      .filter((log) => log.bolum === currentUser?.bolum)
      .slice(-3)
      .forEach((log) => {
        warnings.push({
          id: `log-${log.id}`,
          level: "Bilgi",
          category: "Dönem Süreci",
          title: log.islemTuru || "Yeni akademik işlem",
          description: log.islem,
          course: {
            dersKodu: log.dersKodu || "-",
            dersAdi: log.dersAdi || "Bölüm Aktivitesi",
            hoca: log.yapanKisi || "-",
            bolum: log.bolum || currentUser?.bolum,
            donem: "2025-2026 Bahar",
          },
          process: "Bilgilendirme",
          status: "Açık",
          solution: "Bu kayıt bilgilendirme amaçlı oluşturulmuştur.",
          targetPath: "/bolum-koordinatoru/log-kayitlari",
        });
      });

    return warnings.map((warning) => ({
      ...warning,
      status: resolvedIds.includes(warning.id) ? "Çözüldü" : warning.status,
      createdAt: new Date().toLocaleDateString("tr-TR"),
      updatedAt: new Date().toLocaleString("tr-TR"),
    }));
  }, [bolumCourses, logs, currentUser, resolvedIds]);

  const categories = [
    "Tümü",
    "Not Girişi",
    "Soru-PÇ",
    "Kanıt Dosyaları",
    "Başarı Analizi",
    "Program Çıktıları",
    "Dönem Süreci",
  ];

  const teachers = [
    ...new Set(bolumCourses.map((course) => course.hoca).filter(Boolean)),
  ];

  const filteredWarnings = generatedWarnings.filter((warning) => {
    const categoryMatch =
      activeCategory === "Tümü" ? true : warning.category === activeCategory;

    const courseMatch = courseFilter
      ? warning.course?.dersKodu === courseFilter
      : true;

    const teacherMatch = teacherFilter
      ? warning.course?.hoca === teacherFilter
      : true;

    const levelMatch = levelFilter ? warning.level === levelFilter : true;

    const statusMatch = statusFilter ? warning.status === statusFilter : true;

    const processMatch = processFilter ? warning.process === processFilter : true;

    return (
      categoryMatch &&
      courseMatch &&
      teacherMatch &&
      levelMatch &&
      statusMatch &&
      processMatch
    );
  });

  const criticalCount = generatedWarnings.filter(
    (warning) => warning.level === "Kritik" && warning.status !== "Çözüldü"
  ).length;

  const mediumCount = generatedWarnings.filter(
    (warning) => warning.level === "Orta" && warning.status !== "Çözüldü"
  ).length;

  const infoCount = generatedWarnings.filter(
    (warning) => warning.level === "Bilgi" && warning.status !== "Çözüldü"
  ).length;

  const resolvedCount = generatedWarnings.filter(
    (warning) => warning.status === "Çözüldü"
  ).length;

  const riskyPcCount = generatedWarnings.filter(
    (warning) =>
      warning.category === "Program Çıktıları" &&
      warning.level === "Kritik" &&
      warning.status !== "Çözüldü"
  ).length;

  const warningTypeStats = categories
    .filter((category) => category !== "Tümü")
    .map((category) => ({
      category,
      count: generatedWarnings.filter((warning) => warning.category === category)
        .length,
    }));

  const riskyCourseStats = bolumCourses
    .map((course) => ({
      course,
      average: getCourseAverage(course),
    }))
    .filter((item) => item.average > 0 && item.average < 60)
    .slice(0, 5);


  const clearFilters = () => {
    setActiveCategory("Tümü");
    setCourseFilter("");
    setTeacherFilter("");
    setLevelFilter("");
    setStatusFilter("");
    setProcessFilter("");
  };

  const markResolved = (warningId) => {
    setResolvedIds((prev) =>
      prev.includes(warningId) ? prev : [...prev, warningId]
    );
  };

  const getWarningClass = (level) => {
    if (level === "Kritik") return "academic-warning-card critical";
    if (level === "Orta") return "academic-warning-card medium";
    return "academic-warning-card info";
  };

  const getLevelIcon = (level) => {
    if (level === "Kritik") return <AlertTriangle size={18} />;
    if (level === "Orta") return <Clock size={18} />;
    return <Info size={18} />;
  };

  return (
    <div className="page bolum-alert-page">
      <div className="bolum-alert-hero">
        <div className="page-header alert-title-reset">
          <div className="page-header-line"></div>

          <div className="page-header-content">
            <h1>Akademik Uyarılar</h1>
            <p>
              Bölümdeki ders, değerlendirme, program çıktısı ve kanıt
              sürecinde tespit edilen eksik ve kritik durumlar listelenmektedir.
            </p>
          </div>
        </div>

        
      </div>

      <div className="bolum-alert-summary">
        <div className="alert-summary-card critical">
          <AlertTriangle size={26} />
          <span>Kritik Uyarılar</span>
          <strong>{criticalCount}</strong>
          <small>Acil müdahale gerektiren problemler</small>
        </div>

        <div className="alert-summary-card medium">
          <Clock size={26} />
          <span>Orta Seviye Uyarılar</span>
          <strong>{mediumCount}</strong>
          <small>Takip edilmesi gereken süreçler</small>
        </div>

        <div className="alert-summary-card info">
          <Info size={26} />
          <span>Bilgilendirme Uyarıları</span>
          <strong>{infoCount}</strong>
          <small>Sistem bilgilendirmeleri</small>
        </div>

        <div className="alert-summary-card resolved">
          <CheckCircle2 size={26} />
          <span>Çözülen Uyarılar</span>
          <strong>{resolvedCount}</strong>
          <small>Tamamlanan akademik problemler</small>
        </div>

        <div className="alert-summary-card risk">
          <Target size={26} />
          <span>Riskli PÇ</span>
          <strong>{riskyPcCount}</strong>
          <small>Başarı hedefinin altında kalan çıktılar</small>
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

      <div className="bolum-alert-filter">
        <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
          <option value="">Ders Seç</option>
          {bolumCourses.map((course) => (
            <option key={course.id} value={course.dersKodu}>
              {course.dersKodu} - {course.dersAdi}
            </option>
          ))}
        </select>

        <select value={teacherFilter} onChange={(e) => setTeacherFilter(e.target.value)}>
          <option value="">Öğretim Elemanı Seç</option>
          {teachers.map((teacher) => (
            <option key={teacher} value={teacher}>
              {teacher}
            </option>
          ))}
        </select>

        <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
          <option value="">Uyarı Seviyesi</option>
          <option value="Kritik">Kritik</option>
          <option value="Orta">Orta</option>
          <option value="Bilgi">Bilgi</option>
        </select>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Uyarı Durumu</option>
          <option value="Açık">Açık</option>
          <option value="İnceleniyor">İnceleniyor</option>
          <option value="Ertelendi">Ertelendi</option>
          <option value="Çözüldü">Çözüldü</option>
        </select>

        <select value={processFilter} onChange={(e) => setProcessFilter(e.target.value)}>
          <option value="">Süreç Türü</option>
          <option value="Not Girişi">Not Girişi</option>
          <option value="Soru-PÇ">Soru-PÇ</option>
          <option value="Kanıt Dosyaları">Kanıt Dosyaları</option>
          <option value="Başarı Analizi">Başarı Analizi</option>
          <option value="PÇ Başarı">PÇ Başarı</option>
        </select>

        <button onClick={clearFilters}>
          <RefreshCw size={16} />
          Temizle
        </button>

      </div>

      <div className="bolum-alert-layout">
        <div className="alert-list-panel">
          {filteredWarnings.length === 0 ? (
            <div className="empty-state-card">
              <h3>Filtreye uygun uyarı bulunmuyor.</h3>
              <p>Bu bölüm için seçilen filtrelerde aktif uyarı yok.</p>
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
                    <strong>Öğretim Elemanı:</strong> {warning.course?.hoca}
                  </span>

                  <span>
                    <strong>Süreç Türü:</strong> {warning.process}
                  </span>

                  <span>
                    <strong>Oluşturulma:</strong> {warning.createdAt}
                  </span>

                  <span>
                    <strong>Son Güncelleme:</strong> {warning.updatedAt}
                  </span>

                  <span>
                    <strong>Bölüm:</strong> {warning.course?.bolum}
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
                    Çözüldü Yap
                  </button>

                  <button disabled>Not Ekle</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="priority-panel">
          <h2>Öncelikli Müdahale Gerekenler</h2>

          {generatedWarnings.filter((warning) => warning.level === "Kritik").length ===
          0 ? (
            <p className="dashboard-empty-text">Kritik uyarı bulunmuyor.</p>
          ) : (
            generatedWarnings
              .filter((warning) => warning.level === "Kritik")
              .slice(0, 6)
              .map((warning) => (
                <div className="priority-item" key={warning.id}>
                  <AlertTriangle size={16} />
                  <div>
                    <strong>{warning.title}</strong>
                    <span>{warning.course?.dersAdi}</span>
                  </div>
                </div>
              ))
          )}
        </div>
      </div>

      <div className="bolum-alert-analytics">
        <div className="dashboard-panel">
          <div className="panel-title">
            <h2>Uyarı Türleri</h2>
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
                        generatedWarnings.length
                          ? Math.min((item.count / generatedWarnings.length) * 100, 100)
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
            <h2>Riskli Dersler</h2>
          </div>

          <div className="department-bars">
            {riskyCourseStats.length === 0 ? (
              <p className="dashboard-empty-text">Riskli ders bulunmuyor.</p>
            ) : (
              riskyCourseStats.map((item) => (
                <div className="department-bar-item" key={item.course.id}>
                  <div>
                    <span>{item.course.dersKodu}</span>
                    <strong>%{item.average}</strong>
                  </div>

                  <div className="pc-bar-track">
                    <div
                      className="pc-bar-fill danger"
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
          <h2>Son Uyarı Hareketleri</h2>
          <span>Bölümde oluşan son akademik uyarı aktiviteleri</span>
        </div>

        <div className="activity-timeline">
          {generatedWarnings.slice(0, 6).map((warning) => (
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
                <h2>{selectedWarning.title}</h2>
                <p className="modal-subtitle">Uyarı Detayı</p>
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
                  <span>Ders</span>
                  <strong>
                    {selectedWarning.course?.dersKodu} -{" "}
                    {selectedWarning.course?.dersAdi}
                  </strong>
                </div>

                <div>
                  <span>Hoca</span>
                  <strong>{selectedWarning.course?.hoca}</strong>
                </div>

                <div>
                  <span>Süreç Türü</span>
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

              <div className="evidence-note-box admin">
                <h3>Koordinatör Notu</h3>
                <textarea placeholder="Bu uyarı ile ilgili not ekleyebilirsiniz..." />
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
                Çözüldü Yap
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

export default BolumAkademikUyarilar;
