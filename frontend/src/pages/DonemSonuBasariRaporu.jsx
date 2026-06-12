import { useMemo, useState } from "react";
import { Eye, X } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";

function DonemSonuBasariRaporu() {
const { courses, currentUser } = useMudek();
const visibleCourses = useMemo(() => {
  return currentUser?.rol === "Bölüm Koordinatörü"
    ? courses.filter((course) => course.bolum === currentUser?.bolum)
    : courses;
}, [courses, currentUser]);
  const [courseFilter, setCourseFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(null);

  const teacherOptions = useMemo(() => {
return [...new Set(visibleCourses.map((course) => course.hoca).filter(Boolean))];  }, [courses]);

  const filteredCourses = useMemo(() => {
    return visibleCourses.filter((course) => {      const courseMatch = courseFilter
        ? String(course.id) === String(courseFilter)
        : true;

      const teacherMatch = teacherFilter ? course.hoca === teacherFilter : true;

      return courseMatch && teacherMatch;
    });
  }, [visibleCourses, courseFilter, teacherFilter]);
  const getStudentCount = (course) => course.ogrenciler?.length || 0;

  const getCourseQuestions = (course) => {
    return (course.degerlendirmeler || []).flatMap(
      (evaluation) => evaluation.sorular || []
    );
  };

  const getGeneralSuccess = (course) => {
    const questions = getCourseQuestions(course);
    const validAverages = questions
      .map((question) => Number(question.ortalama))
      .filter((value) => !Number.isNaN(value));

    if (validAverages.length === 0) return "Hesaplanacak";

    const total = validAverages.reduce((sum, value) => sum + value, 0);
    return `%${(total / validAverages.length).toFixed(2)}`;
  };

  const getPcSuccessAnalysis = (course) => {
    const questions = getCourseQuestions(course);

    return programCiktilari.map((pc) => {
      const relatedQuestions = questions.filter((question) =>
        (question.pcKatkilari || []).some((item) => item.kod === pc.kod)
      );

      const averages = relatedQuestions
        .map((question) => Number(question.ortalama))
        .filter((value) => !Number.isNaN(value));

      if (averages.length === 0) {
        return {
          kod: pc.kod,
          aciklama: pc.ozet,
          basari: "Hesaplanacak",
          durum: "Hesaplanacak",
        };
      }

      const total = averages.reduce((sum, value) => sum + value, 0);
      const average = total / averages.length;

      let durum = "Orta";
      if (average >= 70) durum = "Başarılı";
      else if (average >= 50) durum = "Takip";

      return {
        kod: pc.kod,
        aciklama: pc.ozet,
        basari: `%${average.toFixed(2)}`,
        durum,
      };
    });
  };

  const getCoursePcSuccess = (course) => {
    const pcAnalysis = getPcSuccessAnalysis(course);
    const validValues = pcAnalysis
      .map((item) => Number(String(item.basari).replace("%", "")))
      .filter((value) => !Number.isNaN(value));

    if (validValues.length === 0) return "Hesaplanacak";

    const total = validValues.reduce((sum, value) => sum + value, 0);
    return `%${(total / validValues.length).toFixed(2)}`;
  };


  return (
    <div className="page">
      <div className="page-header">
        <h1>Dönem Sonu Başarı Raporu</h1>
        <p>
          Derslerin dönem sonu öğrenci başarıları ve PÇ başarı oranları bu
          sayfadan takip edilir.
        </p>
      </div>

      <div className="filter-row">
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">Ders Seçin</option>

          {visibleCourses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.dersKodu} - {course.dersAdi}
            </option>
          ))}
        </select>

        <select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
        >
          <option value="">Hoca Seçin</option>

          {teacherOptions.map((teacher) => (
            <option key={teacher} value={teacher}>
              {teacher}
            </option>
          ))}
        </select>
      </div>

      <div className="table-card">
        <div className="report-table-title">
          <h2>Dönem Sonu Başarı Verileri</h2>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Ders Kodu</th>
              <th>Ders Adı</th>
              <th>Kredi</th>
              <th>AKTS</th>
              <th>Sorumlu Hoca</th>
              <th>Kayıtlı Öğrenci</th>
              <th>PÇ Başarı Oranı</th>
              <th>Aksiyonlar</th>
            </tr>
          </thead>

          <tbody>
            {filteredCourses.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-table">
                  Henüz raporlanacak ders kaydı bulunmuyor.
                </td>
              </tr>
            ) : (
              filteredCourses.map((course) => (
                <tr key={course.id}>
                  <td>{course.dersKodu}</td>
                  <td>{course.dersAdi}</td>
                  <td>{course.kredi}</td>
                  <td>{course.akts}</td>
                  <td>{course.hoca || "Atanmadı"}</td>
                  <td>{getStudentCount(course)}</td>
                  <td className="auto-value">{getCoursePcSuccess(course)}</td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="report-action-btn view"
                        onClick={() => setSelectedCourse(course)}
                      >
                        <Eye size={16} />
                        İncele
                      </button>

                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedCourse && (
        <div className="modal-backdrop">
          <div className="pdf-report-modal">
            <div className="modal-header">
              <div>
                <h2>Dönem Sonu Başarı Raporu</h2>
                <p className="modal-subtitle">
                  {selectedCourse.dersKodu} - {selectedCourse.dersAdi}
                </p>
              </div>

              <button
                className="close-btn"
                onClick={() => setSelectedCourse(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="pdf-report-body">
              <div className="pdf-report-page">
                <h2>1. Ders Özeti</h2>

                <table className="pdf-info-table">
                  <tbody>
                    <tr>
                      <th>Ders</th>
                      <td>{selectedCourse.dersAdi}</td>
                    </tr>

                    <tr>
                      <th>Kod</th>
                      <td>{selectedCourse.dersKodu}</td>
                    </tr>

                    <tr>
                      <th>Kredi</th>
                      <td>{selectedCourse.kredi}</td>
                    </tr>

                    <tr>
                      <th>AKTS</th>
                      <td>{selectedCourse.akts}</td>
                    </tr>

                    <tr>
                      <th>Hoca</th>
                      <td>{selectedCourse.hoca || "Atanmadı"}</td>
                    </tr>

                    <tr>
                      <th>Dönem</th>
                      <td>{selectedCourse.donem}</td>
                    </tr>

                    <tr>
                      <th>Öğrenci Sayısı</th>
                      <td>{getStudentCount(selectedCourse)}</td>
                    </tr>

                    <tr>
                      <th>Genel Başarı</th>
                      <td className="auto-value">
                        {getGeneralSuccess(selectedCourse)}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <h2>2. PÇ Başarı Analizi</h2>

                <table className="admin-table pdf-analysis-table">
                  <thead>
                    <tr>
                      <th>PÇ</th>
                      <th>Açıklama</th>
                      <th>Başarı</th>
                      <th>Durum</th>
                    </tr>
                  </thead>

                  <tbody>
                    {getPcSuccessAnalysis(selectedCourse).map((pc) => (
                      <tr key={pc.kod}>
                        <td>{pc.kod}</td>
                        <td>{pc.aciklama}</td>
                        <td className="auto-value">{pc.basari}</td>
                        <td>{pc.durum}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="pdf-note">
                  Bu rapor; dersin değerlendirmeleri, soru-PÇ eşleştirmeleri ve
                  not girişleri üzerinden otomatik olarak oluşturulur.
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="primary-btn"
                onClick={() => setSelectedCourse(null)}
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

export default DonemSonuBasariRaporu;
