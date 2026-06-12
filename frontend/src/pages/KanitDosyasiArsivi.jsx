import { useMemo, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  FileText,
  Download,
  Eye,
} from "lucide-react";
import { useMudek } from "../context/MudekContext";

function KanitDosyasiArsivi() {
const { courses, currentUser } = useMudek();
  const [courseFilter, setCourseFilter] = useState("");
  const [openCourseId, setOpenCourseId] = useState(null);

  const bolumCourses = useMemo(() => {
  return currentUser?.rol === "Bölüm Koordinatörü"
    ? courses.filter((course) => course.bolum === currentUser?.bolum)
    : courses;
}, [courses, currentUser]);

const filteredCourses = useMemo(() => {
  if (!courseFilter) return bolumCourses;

  return bolumCourses.filter(
    (course) => String(course.id) === String(courseFilter)
  );
}, [bolumCourses, courseFilter]);

  const toggleCourse = (courseId) => {
    setOpenCourseId((prev) => (prev === courseId ? null : courseId));
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Kanıt Dosyası Arşivi</h1>
        <p>
          Ders hocaları tarafından yüklenen sınav, cevap anahtarı, rubrik ve
          analiz dosyaları bu sayfadan görüntülenir.
        </p>
      </div>

      <div className="filter-row">
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">Ders Seçin</option>

          {bolumCourses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.dersKodu} - {course.dersAdi}
            </option>
          ))}
        </select>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="empty-state-card">
          <h3>Henüz ders kaydı bulunmuyor.</h3>
          <p>
            Dersler sisteme eklendiğinde ve ders hocası kanıt dosyası
            yüklediğinde burada görüntülenecektir.
          </p>
        </div>
      ) : (
        <div className="archive-card">
          <div className="archive-header">
            <strong>Ders Arşivi</strong>
            <span>Bu alandaki dosyalar sadece görüntülenebilir ve indirilebilir.</span>
          </div>

          <div className="archive-list">
            {filteredCourses.map((course) => {
              const isOpen = openCourseId === course.id;
              const evaluations = course.degerlendirmeler || [];

              return (
                <div className="archive-course" key={course.id}>
                  <button
                    className="archive-course-title"
                    onClick={() => toggleCourse(course.id)}
                  >
                    {isOpen ? (
                      <ChevronDown size={18} />
                    ) : (
                      <ChevronRight size={18} />
                    )}

                    <BookOpen size={18} />

                    <div>
                      <strong>
                        {course.dersKodu} - {course.dersAdi}
                      </strong>
                      <span>
                        {course.bolum} • {course.hoca || "Hoca atanmadı"} •
                        Kredi: {course.kredi} / AKTS: {course.akts}
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="archive-evaluation-list">
                      {evaluations.length === 0 ? (
                        <div className="archive-empty-folder">
                          <FileText size={18} />
                          <div>
                            <strong>Henüz değerlendirme yok.</strong>
                            <p>
                              Ders hocası ölçme ve değerlendirme bilgisi
                              eklediğinde burada listelenecektir.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="archive-tree">
                          {evaluations.map((evaluation) => {
                            const files = evaluation.kanitDosyalari || [];

                            return (
                              <div
                                className="archive-preview-box"
                                key={evaluation.id}
                              >
                                <h3>
                                  {evaluation.ad} - %{evaluation.yuzde}
                                </h3>

                                {files.length === 0 ? (
                                  <div className="archive-empty-folder">
                                    <FileText size={18} />
                                    <div>
                                      <strong>
                                        Bu değerlendirmeye ait dosya yok.
                                      </strong>
                                      <p>
                                        Ders hocası kanıt dosyası eklediğinde
                                        burada görünecektir.
                                      </p>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="archive-tree">
                                    {files.map((file) => (
                                      <div
                                        className="tree-row file-row"
                                        key={file.id}
                                      >
                                        <FileText size={15} />
                                        <span>{file.dosyaAdi}</span>
                                        <em>
                                          {file.dosyaTuru} •{" "}
                                          {file.yuklenmeTarihi}
                                        </em>

                                        <div className="file-actions">
                                          <button disabled>
                                            <Eye size={14} />
                                            Görüntüle
                                          </button>

                                          <button disabled>
                                            <Download size={14} />
                                            İndir
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default KanitDosyasiArsivi;