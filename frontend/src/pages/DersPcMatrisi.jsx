import { useState } from "react";
import { X, BookOpen, UserRound, Building2, BadgeCheck } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import PcOcMatrix from "../components/PcOcMatrix";

function DersPcMatrisi() {
const { courses, currentUser } = useMudek();  
const visibleCourses =
  currentUser?.rol === "Bölüm Koordinatörü"
    ? courses.filter((course) => course.bolum === currentUser?.bolum)
    : courses;
const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedEvaluationId, setSelectedEvaluationId] = useState("");

  const evaluations = selectedCourse?.degerlendirmeler || [];

  const selectedEvaluation = evaluations.find(
    (evaluation) => String(evaluation.id) === String(selectedEvaluationId)
  );

  const questions = selectedEvaluation?.sorular || [];

  const getPcText = (question) => {
    if (!question.pcKatkilari || question.pcKatkilari.length === 0) return "-";

    return question.pcKatkilari
      .map((pc) => `${pc.kod} (%${pc.yuzde})`)
      .join(", ");
  };

  const openCourseDetail = (course) => {
    setSelectedCourse({
      ...course,
      degerlendirmeler: course.degerlendirmeler || [],
      ogrenciler: course.ogrenciler || [],
    });

    setSelectedEvaluationId("");
  };

  const closeModal = () => {
    setSelectedCourse(null);
    setSelectedEvaluationId("");
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Ders - PÇ Matrisi</h1>
        <p>
          Derslerin program çıktılarına hangi ölçüde katkı verdiği bu sayfadan
          takip edilir.
        </p>
      </div>

      <PcOcMatrix />

      {visibleCourses.length === 0 ? (
        <div className="empty-state-card">
          <h3>Henüz ders kaydı bulunmuyor.</h3>
          <p>
            Dersler sisteme eklendiğinde burada kutucuk olarak görünecektir.
          </p>
        </div>
      ) : (
        <div className="course-card-grid">
          {visibleCourses.map((course) => (
            <button
              key={course.id}
              className="course-matrix-card"
              onClick={() => openCourseDetail(course)}
            >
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
                  <UserRound size={15} />
                  {course.hoca || "Hoca atanmadı"}
                </span>

                <span>
                  <BadgeCheck size={15} />
                  Kredi: {course.kredi} / AKTS: {course.akts}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedCourse && (
        <div className="modal-backdrop">
          <div className="course-detail-modal">
            <div className="modal-header">
              <div>
                <h2>
                  {selectedCourse.dersKodu} - {selectedCourse.dersAdi}
                </h2>
                <p className="modal-subtitle">
                  {selectedCourse.bolum} • {selectedCourse.hoca || "Hoca atanmadı"} •
                  Kredi: {selectedCourse.kredi} / AKTS: {selectedCourse.akts}
                </p>
              </div>

              <button className="close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <div className="course-detail-body">
              <div className="filter-row">
                <select
                  value={selectedEvaluationId}
                  onChange={(e) => setSelectedEvaluationId(e.target.value)}
                >
                  <option value="">Değerlendirme Seçin</option>

                  {evaluations.map((evaluation) => (
                    <option key={evaluation.id} value={evaluation.id}>
                      {evaluation.ad} - %{evaluation.yuzde}
                    </option>
                  ))}
                </select>
              </div>

              {evaluations.length === 0 ? (
                <div className="empty-state-card small">
                  <h3>Değerlendirme verisi henüz yok.</h3>
                  <p>
                    Ders hocası ölçme ve değerlendirme bilgisi eklediğinde
                    burada listelenecektir.
                  </p>
                </div>
              ) : !selectedEvaluation ? (
                <div className="empty-state-card small">
                  <h3>Değerlendirme seçilmedi.</h3>
                  <p>
                    Soruların ölçtüğü PÇ ve ortalama değerlerini görmek için
                    değerlendirme seçin.
                  </p>
                </div>
              ) : (
                <div className="preview-table-card">
                  <h3>{selectedEvaluation.ad} - Soru PÇ Katkıları</h3>

                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Soru</th>
                        <th>Max Puan</th>
                        <th>Ölçülen PÇ</th>
                        <th>Ortalama</th>
                      </tr>
                    </thead>

                    <tbody>
                      {questions.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="empty-table">
                            Bu değerlendirme için soru-PÇ eşleştirmesi yok.
                          </td>
                        </tr>
                      ) : (
                        questions.map((question, index) => (
                          <tr key={question.id}>
                            <td>Soru {index + 1}</td>
                            <td>{question.maxPuan}</td>
                            <td>{getPcText(question)}</td>
                            <td>{question.ortalama || "Hesaplanacak"}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button className="primary-btn" onClick={closeModal}>
                Tamam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DersPcMatrisi;
