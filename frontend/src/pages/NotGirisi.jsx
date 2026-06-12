import { useMemo, useState } from "react";
import { Save } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { updateCourse } from "../services/api";

function NotGirisi() {
  const { courses, setCourses, addLog } = useMudek();

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedEvaluationId, setSelectedEvaluationId] = useState("");
  const [studentScores, setStudentScores] = useState({});

  const assignedCourses = useMemo(() => {
    return courses.filter((course) => course.hoca && course.hoca.trim() !== "");
  }, [courses]);

  const selectedCourse = assignedCourses.find(
    (course) => String(course.id) === String(selectedCourseId)
  );

  const evaluations = selectedCourse?.degerlendirmeler || [];

  const selectedEvaluation = evaluations.find(
    (evaluation) => String(evaluation.id) === String(selectedEvaluationId)
  );

  const questions = selectedEvaluation?.sorular || [];
  const students = selectedCourse?.ogrenciler || [];

  const loadExistingScores = (evaluationId) => {
    const evaluation = evaluations.find(
      (item) => String(item.id) === String(evaluationId)
    );

    setStudentScores(evaluation?.notlar || {});
  };

  const updateStudentScore = (studentId, questionId, value) => {
    setStudentScores((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [questionId]: value,
      },
    }));
  };

  const validateScores = () => {
    if (!selectedCourse || !selectedEvaluation) {
      alert("Lütfen ders ve ölçme türü seçin.");
      return false;
    }

    if (students.length === 0) {
      alert("Bu derse ait öğrenci bulunmuyor.");
      return false;
    }

    if (questions.length === 0) {
      alert(
        "Bu değerlendirme için soru-PÇ eşleştirmesi yapılmadığı için not girişi yapılamaz."
      );
      return false;
    }

    for (const student of students) {
      for (const question of questions) {
        const value = studentScores?.[student.id]?.[question.id];

        if (value === undefined || value === "") {
          alert(`${student.adSoyad} öğrencisi için tüm soru notları girilmelidir.`);
          return false;
        }
      }
    }

    return true;
  };

  const getUpdatedQuestionsWithAverages = () => {
    return questions.map((question) => {
      const scores = students
        .map((student) => studentScores?.[student.id]?.[question.id])
        .filter((value) => value !== undefined && value !== "")
        .map(Number);

      if (scores.length === 0) {
        return {
          ...question,
          ortalama: "Hesaplanacak",
        };
      }

      const total = scores.reduce((sum, score) => sum + score, 0);
      const average = total / scores.length;

      return {
        ...question,
        ortalama: Number(average.toFixed(2)),
      };
    });
  };

  const saveGrades = async () => {
    if (!validateScores()) return;

    const updatedQuestions = getUpdatedQuestionsWithAverages();

    const updatedCourseData = {
      ...selectedCourse,
      degerlendirmeler: (selectedCourse.degerlendirmeler || []).map(
        (evaluation) => {
          if (String(evaluation.id) !== String(selectedEvaluationId)) {
            return evaluation;
          }

          return {
            ...evaluation,
            sorular: updatedQuestions,
            notlar: studentScores,
          };
        }
      ),
      ogrenciler: selectedCourse.ogrenciler || [],
    };

    try {
      const updatedCourse = await updateCourse(selectedCourse.id, updatedCourseData);

      setCourses((prev) =>
        prev.map((course) =>
          course.id === selectedCourse.id ? updatedCourse : course
        )
      );

      await addLog({
        scope: "hoca",
        islem: `${selectedCourse.dersKodu} - ${selectedCourse.dersAdi} dersi için ${selectedEvaluation.ad} not girişleri kaydedildi.`,
        islemTuru: "Not Girişi",
        yapanKisi: selectedCourse.hoca,
        rol: "Ders Hocası",
        bolum: selectedCourse.bolum,
        dersKodu: selectedCourse.dersKodu,
        dersAdi: selectedCourse.dersAdi,
      });

      alert("Not girişleri başarıyla kaydedildi.");
    } catch (error) {
      console.error(error);
      alert("Not girişleri kaydedilemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  const getQuestionOptions = (maxPoint) => {
    const options = [];

    for (let i = 0; i <= Number(maxPoint); i++) {
      options.push(i);
    }

    return options;
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Not Girişi</h1>
        <p>Öğrencilerin soru bazlı puanları bu sayfadan girilir.</p>
      </div>

      <div className="filter-row">
        <select
          value={selectedCourseId}
          onChange={(e) => {
            setSelectedCourseId(e.target.value);
            setSelectedEvaluationId("");
            setStudentScores({});
          }}
        >
          <option value="">Ders Seçin</option>

          {assignedCourses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.dersKodu} - {course.dersAdi}
            </option>
          ))}
        </select>

        <select
          value={selectedEvaluationId}
          onChange={(e) => {
            setSelectedEvaluationId(e.target.value);
            loadExistingScores(e.target.value);
          }}
          disabled={!selectedCourse}
        >
          <option value="">Ölçme Türü Seçin</option>

          {evaluations.map((evaluation) => (
            <option key={evaluation.id} value={evaluation.id}>
              {evaluation.ad} - %{evaluation.yuzde}
            </option>
          ))}
        </select>
      </div>

      {selectedCourse && (
        <div className="pdf-report-page question-info-card">
          <h2>Ders Bilgileri</h2>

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
                <th>Hoca</th>
                <td>{selectedCourse.hoca}</td>
              </tr>

              <tr>
                <th>Dönem</th>
                <td>{selectedCourse.donem}</td>
              </tr>

              <tr>
                <th>Öğrenci Sayısı</th>
                <td>{students.length}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {selectedCourse && selectedEvaluation && (
        <div className="table-card">
          <div className="report-table-title">
            <h2>{selectedEvaluation.ad} - Öğrenci Not Girişleri</h2>
          </div>

          {questions.length === 0 ? (
            <div className="empty-state-card">
              <h3>Soru-PÇ bilgisi bulunamadı.</h3>
              <p>Önce Soru ↔ PÇ sayfasından soru tanımlamaları yapılmalıdır.</p>
            </div>
          ) : (
            <>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Öğrenci No</th>
                    <th>İsim Soyisim</th>

                    {questions.map((question, index) => (
                      <th key={question.id}>
                        Soru {index + 1}
                        <br />
                        <span className="question-max-point">
                          Max: {question.maxPuan}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {students.length === 0 ? (
                    <tr>
                      <td colSpan={questions.length + 3} className="empty-table">
                        Bu derse ait öğrenci bulunmuyor.
                      </td>
                    </tr>
                  ) : (
                    students.map((student, index) => (
                      <tr key={student.id}>
                        <td>{index + 1}</td>
                        <td>{student.ogrenciNo}</td>
                        <td>{student.adSoyad}</td>

                        {questions.map((question) => (
                          <td key={question.id}>
                            <select
                              className="score-select"
                              value={
                                studentScores?.[student.id]?.[question.id] || ""
                              }
                              onChange={(e) =>
                                updateStudentScore(
                                  student.id,
                                  question.id,
                                  e.target.value
                                )
                              }
                            >
                              <option value="">Seç</option>

                              {getQuestionOptions(question.maxPuan).map((point) => (
                                <option key={point} value={point}>
                                  {point}
                                </option>
                              ))}
                            </select>
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div className="modal-actions">
                <button className="primary-btn" onClick={saveGrades}>
                  <Save size={17} />
                  Notları Kaydet
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default NotGirisi;