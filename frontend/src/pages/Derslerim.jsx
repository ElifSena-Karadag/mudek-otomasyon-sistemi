import { useMemo, useState } from "react";
import {
  Search,
  BookOpen,
  Building2,
  Calendar,
  BadgeCheck,
  UserRound,
} from "lucide-react";
import { useMudek } from "../context/MudekContext";

function Derslerim() {
  const { courses } = useMudek();

  const [courseFilter, setCourseFilter] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState(null);

  const assignedCourses = useMemo(() => {
    return courses.filter((course) => course.hoca && course.hoca.trim() !== "");
  }, [courses]);

  const filteredCourses = useMemo(() => {
    if (!courseFilter) return assignedCourses;

    return assignedCourses.filter(
      (course) => String(course.id) === String(courseFilter)
    );
  }, [assignedCourses, courseFilter]);

  const getGradeProgress = (course) => {
    const evaluations = course.degerlendirmeler || [];
    const students = course.ogrenciler || [];

    const totalRequired = evaluations.reduce((total, evaluation) => {
      const questionCount = evaluation.sorular?.length || 0;
      return total + students.length * questionCount;
    }, 0);

    const filledCount = evaluations.reduce((total, evaluation) => {
      const notlar = evaluation.notlar || {};

      const count = students.reduce((studentTotal, student) => {
        const studentScores = notlar[student.id] || {};
        return (
          studentTotal +
          Object.values(studentScores).filter(
            (value) => value !== "" && value !== undefined
          ).length
        );
      }, 0);

      return total + count;
    }, 0);

    if (totalRequired === 0) return 0;

    return Math.round((filledCount / totalRequired) * 100);
  };

  const getEvidenceProgress = (course) => {
    const evaluations = course.degerlendirmeler || [];

    if (evaluations.length === 0) return 0;

    const withEvidence = evaluations.filter(
      (evaluation) => (evaluation.kanitDosyalari || []).length > 0
    ).length;

    return Math.round((withEvidence / evaluations.length) * 100);
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Derslerim</h1>
        <p>
          Bölüm koordinatörü tarafından size atanmış dersler burada
          görüntülenir.
        </p>
      </div>

      <div className="filter-row">
        <div className="search-box">
          <Search size={18} />
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="embedded-select"
          >
            <option value="">Ders ara / ders seç</option>

            {assignedCourses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.dersKodu} - {course.dersAdi}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="empty-state-card">
          <h3>Henüz atanmış ders bulunmuyor.</h3>
          <p>
            Bölüm koordinatörü size ders atadığında bu sayfada kart olarak
            görünecektir.
          </p>
        </div>
      ) : (
        <div className="course-card-grid">
          {filteredCourses.map((course) => {
            const gradeProgress = getGradeProgress(course);
            const evidenceProgress = getEvidenceProgress(course);
            const isSelected = selectedCourseId === course.id;

            return (
              <div className="course-matrix-card" key={course.id}>
                <div className="course-card-icon">
                  <BookOpen size={26} />
                </div>

                <h3>{course.dersKodu}</h3>
                <p>{course.dersAdi}</p>

                <div className="course-card-meta">
                  <span>
                    <Building2 size={15} />
                    {course.bolum}
                  </span>

                  <span>
                    <Calendar size={15} />
                    {course.donem}
                  </span>

                  <span>
                    <BadgeCheck size={15} />
                    Kredi: {course.kredi} / AKTS: {course.akts}
                  </span>

                  <span>
                    <UserRound size={15} />
                    {course.hoca}
                  </span>
                </div>

                <button
                  className="course-detail-btn"
                  onClick={() =>
                    setSelectedCourseId(isSelected ? null : course.id)
                  }
                >
                  {isSelected ? "Detayı Gizle" : "Detay"}
                </button>

                {isSelected && (
                  <div className="course-progress-box">
                    <h4>Ders Gidişatı</h4>

                    <div className="teacher-progress-item">
                      <div className="teacher-progress-info">
                        <span>Not Girişi</span>
                        <strong>%{gradeProgress}</strong>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${gradeProgress}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="teacher-progress-item">
                      <div className="teacher-progress-info">
                        <span>Kanıt Dosyaları</span>
                        <strong>%{evidenceProgress}</strong>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${evidenceProgress}%` }}
                        ></div>
                      </div>
                    </div>

                    <p className="progress-note">
                      Not girişi oranı, öğrenciler için soru bazlı girilen
                      notlara göre; kanıt dosyası oranı ise değerlendirmelere
                      eklenen kanıt dosyalarına göre hesaplanır.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Derslerim;