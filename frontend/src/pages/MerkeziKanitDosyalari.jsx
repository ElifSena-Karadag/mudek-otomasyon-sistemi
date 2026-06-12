import { useMemo, useState } from "react";
import {
  FolderArchive,
  AlertTriangle,
  CheckCircle2,
  Clock,
  UploadCloud,
  RefreshCw,
  Eye,
  Trash2,
  ShieldCheck,
  X,
  ExternalLink,
  BarChart3,
  Download,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";

function MerkeziKanitDosyalari() {
  const navigate = useNavigate();
  const { courses, logs } = useMudek();

  const [departmentFilter, setDepartmentFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [evaluationFilter, setEvaluationFilter] = useState("");
  const [fileTypeFilter, setFileTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);

  const requiredFileTypes = [
    "Sınav Kağıdı",
    "Cevap Anahtarı",
    "Rubrik",
    "Soru Analizi",
  ];

  const getAllEvidenceFiles = () => {
    return courses.flatMap((course) =>
      (course.degerlendirmeler || []).flatMap((evaluation) =>
        (evaluation.kanitDosyalari || []).map((file) => ({
          ...file,
          courseId: course.id,
          dersKodu: course.dersKodu,
          dersAdi: course.dersAdi,
          bolum: course.bolum,
          hoca: course.hoca || "Atanmadı",
          donem: course.donem,
          kredi: course.kredi,
          akts: course.akts,
          evaluationId: evaluation.id,
          evaluationName: evaluation.ad,
          evaluationPercentage: evaluation.yuzde,
          status: file.status || "Bekliyor",
          uploader: course.hoca || "Ders Hocası",
          size: file.size || "Test backend kaydı",
          description:
            file.description ||
            "Bu dosya ders hocası tarafından ilgili değerlendirme için eklenen akademik kanıt kaydıdır.",
        }))
      )
    );
  };

  const evidenceFiles = useMemo(() => getAllEvidenceFiles(), [courses]);

  const departments = [
    ...new Set(courses.map((course) => course.bolum).filter(Boolean)),
  ];

  const teachers = [
    ...new Set(courses.map((course) => course.hoca).filter(Boolean)),
  ];

  const evaluations = [
    ...new Set(
      courses.flatMap((course) =>
        (course.degerlendirmeler || []).map((evaluation) => evaluation.ad)
      )
    ),
  ].filter(Boolean);

  const fileTypes = [
    ...new Set([
      ...requiredFileTypes,
      ...evidenceFiles.map((file) => file.dosyaTuru).filter(Boolean),
    ]),
  ];

  const filteredFiles = evidenceFiles.filter((file) => {
    const departmentMatch = departmentFilter
      ? file.bolum === departmentFilter
      : true;

    const courseMatch = courseFilter
      ? String(file.courseId) === String(courseFilter)
      : true;

    const teacherMatch = teacherFilter ? file.hoca === teacherFilter : true;

    const evaluationMatch = evaluationFilter
      ? file.evaluationName === evaluationFilter
      : true;

    const fileTypeMatch = fileTypeFilter ? file.dosyaTuru === fileTypeFilter : true;

    const statusMatch = statusFilter ? file.status === statusFilter : true;

    return (
      departmentMatch &&
      courseMatch &&
      teacherMatch &&
      evaluationMatch &&
      fileTypeMatch &&
      statusMatch
    );
  });

  const getCourseEvidenceStatus = (course) => {
    const evaluations = course.degerlendirmeler || [];

    if (evaluations.length === 0) {
      return {
        status: "Kritik Eksik",
        missingCount: requiredFileTypes.length,
        completion: 0,
      };
    }

    let totalRequired = 0;
    let totalExisting = 0;

    evaluations.forEach((evaluation) => {
      const files = evaluation.kanitDosyalari || [];
      const fileTypeList = files.map((file) => file.dosyaTuru);

      requiredFileTypes.forEach((type) => {
        totalRequired += 1;
        if (fileTypeList.includes(type)) {
          totalExisting += 1;
        }
      });
    });

    const completion =
      totalRequired === 0 ? 0 : Math.round((totalExisting / totalRequired) * 100);

    let status = "Tamamlandı";
    if (completion < 100) status = "Eksik";
    if (completion < 50) status = "Kritik Eksik";

    return {
      status,
      missingCount: totalRequired - totalExisting,
      completion,
    };
  };

  const courseEvidenceStatuses = courses.map((course) => ({
    ...course,
    evidenceStatus: getCourseEvidenceStatus(course),
  }));

  const completedCourses = courseEvidenceStatuses.filter(
    (course) => course.evidenceStatus.status === "Tamamlandı"
  );

  const missingEvidenceCourses = courseEvidenceStatuses.filter(
    (course) => course.evidenceStatus.status !== "Tamamlandı"
  );

  const pendingFiles = evidenceFiles.filter((file) => file.status === "Bekliyor");

  const recentlyUploaded = evidenceFiles.slice(-7);

  const missingEvidenceWarnings = courses.flatMap((course) =>
    (course.degerlendirmeler || []).flatMap((evaluation) => {
      const fileTypeList = (evaluation.kanitDosyalari || []).map(
        (file) => file.dosyaTuru
      );

      return requiredFileTypes
        .filter((requiredType) => !fileTypeList.includes(requiredType))
        .map((requiredType) => ({
          id: `${course.id}-${evaluation.id}-${requiredType}`,
          priority:
            requiredType === "Rubrik" || requiredType === "Cevap Anahtarı"
              ? "Kritik"
              : "Orta",
          course,
          evaluation,
          missingType: requiredType,
        }));
    })
  );

  const fileTypeStats = fileTypes.map((type) => ({
    type,
    count: evidenceFiles.filter((file) => file.dosyaTuru === type).length,
  }));

  const departmentCompletion = departments.map((department) => {
    const departmentCourses = courseEvidenceStatuses.filter(
      (course) => course.bolum === department
    );

    const completion =
      departmentCourses.length === 0
        ? 0
        : Math.round(
            departmentCourses.reduce(
              (sum, course) => sum + course.evidenceStatus.completion,
              0
            ) / departmentCourses.length
          );

    return {
      department,
      completion,
    };
  });

  const missingTypeStats = requiredFileTypes.map((type) => ({
    type,
    count: missingEvidenceWarnings.filter((item) => item.missingType === type)
      .length,
  }));

  const recentEvidenceLogs = logs
    .filter(
      (log) =>
        log.islem?.toLowerCase().includes("kanıt") ||
        log.islemTuru?.toLowerCase().includes("kanıt")
    )
    .slice()
    .reverse()
    .slice(0, 6);


  const clearFilters = () => {
    setDepartmentFilter("");
    setCourseFilter("");
    setTeacherFilter("");
    setEvaluationFilter("");
    setFileTypeFilter("");
    setStatusFilter("");
  };

  const getStatusClass = (status) => {
    if (status === "Onaylandı" || status === "Tamamlandı") {
      return "evidence-status approved";
    }

    if (status === "Eksik" || status === "Kritik Eksik") {
      return "evidence-status missing";
    }

    if (status === "Yeni Yüklendi") {
      return "evidence-status new";
    }

    return "evidence-status pending";
  };

  return (
    <div className="page central-evidence-page">
      <div className="central-evidence-hero">
        <div className="page-header alert-title-reset">
          <div className="page-header-line"></div>

          <div className="page-header-content">
            <h1>Merkezi Kanıt Dosyaları</h1>
            <p>
              Derslere ait sınav, rubrik, cevap anahtarı, analiz raporu ve diğer
              akademik kanıt dosyaları merkezi olarak yönetilir.
            </p>
          </div>
        </div>

        
      </div>

      <div className="evidence-summary-grid">
        <div className="evidence-summary-card">
          <FolderArchive size={26} />
          <span>Toplam Kanıt Dosyası</span>
          <strong>{evidenceFiles.length}</strong>
          <small>Aktif döneme ait kanıtlar</small>
        </div>

        <div className="evidence-summary-card danger">
          <AlertTriangle size={26} />
          <span>Eksik Kanıt</span>
          <strong>{missingEvidenceWarnings.length}</strong>
          <small>Yüklenmeyen zorunlu belgeler</small>
        </div>

        <div className="evidence-summary-card success">
          <CheckCircle2 size={26} />
          <span>Tamamlanan Dersler</span>
          <strong>{completedCourses.length}</strong>
          <small>Tüm kanıtları tamamlanan dersler</small>
        </div>

        <div className="evidence-summary-card warning">
          <Clock size={26} />
          <span>Bekleyen İnceleme</span>
          <strong>{pendingFiles.length}</strong>
          <small>Henüz kontrol edilmemiş dosyalar</small>
        </div>

        <div className="evidence-summary-card info">
          <UploadCloud size={26} />
          <span>Son 7 Kayıt</span>
          <strong>{recentlyUploaded.length}</strong>
          <small>Son eklenen kanıt kayıtları</small>
        </div>
      </div>

      <div className="evidence-filter-panel">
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
          value={evaluationFilter}
          onChange={(e) => setEvaluationFilter(e.target.value)}
        >
          <option value="">Değerlendirme Türü Seç</option>
          {evaluations.map((evaluation) => (
            <option key={evaluation} value={evaluation}>
              {evaluation}
            </option>
          ))}
        </select>

        <select
          value={fileTypeFilter}
          onChange={(e) => setFileTypeFilter(e.target.value)}
        >
          <option value="">Dosya Türü Seç</option>
          {fileTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Durum Seç</option>
          <option value="Onaylandı">Onaylandı</option>
          <option value="Bekliyor">Bekliyor</option>
          <option value="Yeni Yüklendi">Yeni Yüklendi</option>
          <option value="Eksik">Eksik</option>
        </select>

        <button onClick={clearFilters}>
          <RefreshCw size={16} />
          Temizle
        </button>

      </div>

      <div className="central-evidence-layout">
        <div className="evidence-table-panel">
          <div className="panel-title">
            <div>
              <h2>Kanıt Dosyası Arşivi</h2>
              <span>Derslere ait akademik kanıt dosyaları listelenmektedir.</span>
            </div>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Ders</th>
                <th>Hoca</th>
                <th>Değerlendirme</th>
                <th>Dosya Türü</th>
                <th>Dosya Adı</th>
                <th>Yüklenme Tarihi</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>

            <tbody>
              {filteredFiles.length === 0 ? (
                <tr>
                  <td colSpan="8" className="empty-table">
                    Filtreye uygun kanıt dosyası bulunmuyor.
                  </td>
                </tr>
              ) : (
                filteredFiles.map((file) => (
                  <tr key={`${file.courseId}-${file.evaluationId}-${file.id}`}>
                    <td>
                      <strong>{file.dersKodu}</strong>
                      <br />
                      <small>{file.dersAdi}</small>
                    </td>
                    <td>{file.hoca}</td>
                    <td>
                      {file.evaluationName} (%{file.evaluationPercentage})
                    </td>
                    <td>
                      <span className="file-type-badge">{file.dosyaTuru}</span>
                    </td>
                    <td>{file.dosyaAdi}</td>
                    <td>{file.yuklenmeTarihi}</td>
                    <td>
                      <span className={getStatusClass(file.status)}>
                        {file.status}
                      </span>
                    </td>
                    <td>
                      <div className="evidence-action-row">
                        <button disabled>
                          <Eye size={15} />
                          Görüntüle
                        </button>

                        <button disabled>
                          <Download size={15} />
                          İndir
                        </button>

                        <button onClick={() => setSelectedFile(file)}>
                          <ShieldCheck size={15} />
                          İncele
                        </button>

                        <button disabled>
                          Onayla
                        </button>

                        <button disabled>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="missing-evidence-panel">
          <h2>Eksik Kanıt Takibi</h2>

          {missingEvidenceWarnings.length === 0 ? (
            <p className="dashboard-empty-text">Eksik kanıt bulunmuyor.</p>
          ) : (
            missingEvidenceWarnings.slice(0, 7).map((warning) => (
              <div
                className={
                  warning.priority === "Kritik"
                    ? "missing-evidence-item critical"
                    : "missing-evidence-item medium"
                }
                key={warning.id}
              >
                <strong>{warning.priority}</strong>
                <p>
                  {warning.course.dersKodu} {warning.evaluation.ad}:{" "}
                  {warning.missingType} eksik
                </p>
                <span>{warning.course.bolum}</span>
                <button onClick={() => navigate("/admin/akademik-uyarilar")}>
                  <ExternalLink size={14} />
                  İlgili Sayfaya Git
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="evidence-analytics-grid">
        <div className="dashboard-panel">
          <div className="panel-title">
            <h2>Dosya Türü Dağılımı</h2>
          </div>

          <div className="alert-type-bars">
            {fileTypeStats.map((item) => (
              <div key={item.type}>
                <span>{item.type}</span>
                <strong>{item.count}</strong>
                <div>
                  <i
                    style={{
                      width: `${
                        evidenceFiles.length
                          ? Math.min((item.count / evidenceFiles.length) * 100, 100)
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
            <h2>Bölüm Bazlı Kanıt Tamamlanma</h2>
          </div>

          <div className="department-bars">
            {departmentCompletion.length === 0 ? (
              <p className="dashboard-empty-text">Henüz bölüm verisi yok.</p>
            ) : (
              departmentCompletion.map((item) => (
                <div className="department-bar-item" key={item.department}>
                  <div>
                    <span>{item.department}</span>
                    <strong>%{item.completion}</strong>
                  </div>
                  <div className="pc-bar-track">
                    <div
                      className="pc-bar-fill success"
                      style={{ width: `${item.completion}%` }}
                    ></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="panel-title">
            <h2>Eksik Dosya Türleri</h2>
          </div>

          <div className="alert-type-bars">
            {missingTypeStats.map((item) => (
              <div key={item.type}>
                <span>{item.type}</span>
                <strong>{item.count}</strong>
                <div>
                  <i
                    style={{
                      width: `${
                        missingEvidenceWarnings.length
                          ? Math.min(
                              (item.count / missingEvidenceWarnings.length) * 100,
                              100
                            )
                          : 0
                      }%`,
                    }}
                  ></i>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="dashboard-panel">
        <div className="panel-title">
          <h2>Son Kanıt Hareketleri</h2>
          <span>Kanıt dosyalarıyla ilgili son sistem aktiviteleri</span>
        </div>

        <div className="activity-timeline">
          {recentEvidenceLogs.length === 0 ? (
            <p className="dashboard-empty-text">Henüz kanıt hareketi bulunmuyor.</p>
          ) : (
            recentEvidenceLogs.map((log) => (
              <div className="timeline-item" key={log.id}>
                <BarChart3 size={16} />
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

      {selectedFile && (
        <div className="modal-backdrop">
          <div className="evidence-detail-modal">
            <div className="modal-header">
              <div>
                <h2>
                  {selectedFile.dersKodu} - {selectedFile.dosyaTuru}
                </h2>
                <p className="modal-subtitle">{selectedFile.dosyaAdi}</p>
              </div>

              <button className="close-btn" onClick={() => setSelectedFile(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="evidence-detail-body">
              <div className="evidence-detail-grid">
                <div>
                  <span>Ders</span>
                  <strong>
                    {selectedFile.dersKodu} - {selectedFile.dersAdi}
                  </strong>
                </div>

                <div>
                  <span>Bölüm</span>
                  <strong>{selectedFile.bolum}</strong>
                </div>

                <div>
                  <span>Hoca</span>
                  <strong>{selectedFile.hoca}</strong>
                </div>

                <div>
                  <span>Dosya Türü</span>
                  <strong>{selectedFile.dosyaTuru}</strong>
                </div>

                <div>
                  <span>Değerlendirme Türü</span>
                  <strong>{selectedFile.evaluationName}</strong>
                </div>

                <div>
                  <span>Yüklenme Tarihi</span>
                  <strong>{selectedFile.yuklenmeTarihi}</strong>
                </div>

                <div>
                  <span>Dosya Boyutu</span>
                  <strong>{selectedFile.size}</strong>
                </div>

                <div>
                  <span>Yükleyen Kullanıcı</span>
                  <strong>{selectedFile.uploader}</strong>
                </div>
              </div>

              <div className="evidence-preview-box">
                <h3>Önizleme Alanı</h3>
                <p>
                  Gerçek dosya yükleme API’si başlandığında PDF veya görsel
                  önizleme bu alanda gösterilecektir.
                </p>
              </div>

              <div className="evidence-check-grid">
                <div>
                  <CheckCircle2 size={17} />
                  Dosya ders ile eşleşiyor
                </div>

                <div>
                  <CheckCircle2 size={17} />
                  Değerlendirme türü tanımlı
                </div>

                <div>
                  <CheckCircle2 size={17} />
                  Dosya türü sisteme kayıtlı
                </div>

                <div>
                  <AlertTriangle size={17} />
                  Gerçek dosya doğrulama API’si henüz bağlı değil
                </div>
              </div>

              <div className="evidence-note-box">
                <h3>Açıklama</h3>
                <p>{selectedFile.description}</p>
              </div>

              <div className="evidence-note-box admin">
                <h3>Admin Notu</h3>
                <textarea placeholder="Super Admin değerlendirme notu yazabilir..." />
              </div>
            </div>

            <div className="modal-actions">
              <button className="secondary-btn" disabled>
                Onayla
              </button>

              <button className="secondary-btn" disabled>
                Reddet
              </button>

              <button className="secondary-btn" onClick={() => navigate("/admin/dersler")}>
                İlgili Derse Git
              </button>

              <button className="primary-btn" onClick={() => setSelectedFile(null)}>
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MerkeziKanitDosyalari;
