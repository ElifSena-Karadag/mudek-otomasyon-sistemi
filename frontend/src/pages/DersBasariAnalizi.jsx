import { useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";

function DersBasariAnalizi() {
  const { courses } = useMudek();

  const [selectedCourseId, setSelectedCourseId] = useState("");

  const assignedCourses = useMemo(() => {
    return courses.filter((course) => course.hoca && course.hoca.trim() !== "");
  }, [courses]);

  const selectedCourse = assignedCourses.find(
    (course) => String(course.id) === String(selectedCourseId)
  );

  const getAllQuestions = (course) => {
    return (course?.degerlendirmeler || []).flatMap((evaluation) =>
      (evaluation.sorular || []).map((question) => ({
        ...question,
        evaluationName: evaluation.ad,
      }))
    );
  };

  const questions = getAllQuestions(selectedCourse);

  const getGeneralAverage = () => {
    const averages = questions
      .map((question) => Number(question.ortalama))
      .filter((value) => !Number.isNaN(value));

    if (averages.length === 0) return "Hesaplanacak";

    const total = averages.reduce((sum, value) => sum + value, 0);
    return `%${(total / averages.length).toFixed(2)}`;
  };

  const pcAnalysis = useMemo(() => {
    if (!selectedCourse) return [];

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
          soruSayisi: 0,
          basari: "Hesaplanacak",
          durum: "Hesaplanacak",
        };
      }

      const total = averages.reduce((sum, value) => sum + value, 0);
      const average = total / averages.length;

      let durum = "Düşük";
      if (average >= 70) durum = "Başarılı";
      else if (average >= 50) durum = "Orta";

      return {
        kod: pc.kod,
        aciklama: pc.ozet,
        soruSayisi: relatedQuestions.length,
        basari: `%${average.toFixed(2)}`,
        durum,
      };
    });
  }, [selectedCourse, questions]);

  return (
    <div className="page">
      <div className="page-header">
        <h1>Ders Başarı Analizi</h1>
        <p>
          Dersin soru ortalamaları ve program çıktısı başarı durumları bu
          sayfadan analiz edilir.
        </p>
      </div>

      <div className="filter-row">
        <select
          value={selectedCourseId}
          onChange={(e) => setSelectedCourseId(e.target.value)}
        >
          <option value="">Ders Seçin</option>

          {assignedCourses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.dersKodu} - {course.dersAdi}
            </option>
          ))}
        </select>
      </div>

      {!selectedCourse ? (
        <div className="empty-state-card">
          <BarChart3 size={24} />
          <h3>Ders seçilmedi.</h3>
          <p>Başarı analizi görmek için önce bir ders seçmelisiniz.</p>
        </div>
      ) : (
        <>
          <div className="analysis-summary-grid">
            <div className="analysis-summary-card">
              <span>Ders</span>
              <strong>{selectedCourse.dersAdi}</strong>
            </div>

            <div className="analysis-summary-card">
              <span>Kod</span>
              <strong>{selectedCourse.dersKodu}</strong>
            </div>

            <div className="analysis-summary-card">
              <span>Öğrenci Sayısı</span>
              <strong>{selectedCourse.ogrenciler?.length || 0}</strong>
            </div>

            <div className="analysis-summary-card">
              <span>Genel Başarı</span>
              <strong>{getGeneralAverage()}</strong>
            </div>
          </div>

          <div className="table-card">
            <div className="report-table-title">
              <h2>Soru Bazlı Başarı</h2>
            </div>

            <table className="admin-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Değerlendirme</th>
                  <th>Max Puan</th>
                  <th>Ölçülen PÇ</th>
                  <th>Ortalama</th>
                </tr>
              </thead>

              <tbody>
                {questions.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty-table">
                      Bu derse ait soru-PÇ ve not bilgisi bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  questions.map((question, index) => (
                    <tr key={question.id}>
                      <td>Soru {index + 1}</td>
                      <td>{question.evaluationName}</td>
                      <td>{question.maxPuan}</td>
                      <td>
                        {(question.pcKatkilari || [])
                          .map((pc) => `${pc.kod} (%${pc.yuzde})`)
                          .join(", ")}
                      </td>
                      <td>{question.ortalama || "Hesaplanacak"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="table-card analysis-table-gap">
            <div className="report-table-title">
              <h2>PÇ Bazlı Başarı Analizi</h2>
            </div>

            <table className="admin-table">
              <thead>
                <tr>
                  <th>PÇ</th>
                  <th>Açıklama</th>
                  <th>İlgili Soru Sayısı</th>
                  <th>Başarı</th>
                  <th>Durum</th>
                </tr>
              </thead>

              <tbody>
                {pcAnalysis.map((pc) => (
                  <tr key={pc.kod}>
                    <td>{pc.kod}</td>
                    <td>{pc.aciklama}</td>
                    <td>{pc.soruSayisi}</td>
                    <td className="auto-value">{pc.basari}</td>
                    <td>{pc.durum}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default DersBasariAnalizi;