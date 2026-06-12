import {
  BarChart3,
  Target,
  AlertTriangle,
  CheckCircle2,
  BookOpen,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";
import {
  getCourseAssessments,
  getQuestionPcMappings,
  getStudentQuestionScores,
} from "../services/api";

function DersBazliOlcut3Analizi() {
  const { courses = [], currentUser } = useMudek();

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);

  const teacherCourses = useMemo(() => {
    return courses.filter((course) => {
      if (currentUser?.rol === "Ders Hocası") {
        return course.hoca === currentUser?.adSoyad;
      }

      return course.hoca && course.hoca.trim() !== "";
    });
  }, [courses, currentUser]);

  const selectedCourse =
    teacherCourses.find((course) => String(course.id) === String(selectedCourseId)) ||
    teacherCourses[0];

  useEffect(() => {
    if (selectedCourse && !selectedCourseId) {
      setSelectedCourseId(String(selectedCourse.id));
    }
  }, [selectedCourse, selectedCourseId]);

  useEffect(() => {
    async function loadAnalysisData() {
      if (!selectedCourse?.id) {
        setQuestions([]);
        return;
      }

      try {
        setLoading(true);

        const assessments = await getCourseAssessments(selectedCourse.id);
        const allQuestions = [];

        for (const assessment of assessments || []) {
          const questionList = await getQuestionPcMappings(assessment.id);
          const scoreList = await getStudentQuestionScores(assessment.id);

          for (const question of questionList || []) {
            const scores = (scoreList || [])
              .filter((score) => score.questionPcMappingId === question.id)
              .map((score) => Number(score.score));

            let averagePoint = 0;
            let successRate = 0;

            if (scores.length > 0) {
              const total = scores.reduce((sum, value) => sum + value, 0);
              averagePoint = Number((total / scores.length).toFixed(2));
              successRate = Number(
                ((averagePoint / Number(question.maxPuan || 1)) * 100).toFixed(2)
              );
            }

            allQuestions.push({
              ...question,
              evaluationName: assessment.ad,
              evaluationPercent: assessment.yuzde,
              questionNumber: allQuestions.length + 1,
              averagePoint,
              successRate,
            });
          }
        }

        setQuestions(allQuestions);
      } catch (error) {
        console.error(error);
        alert("Ölçüt-3 analiz verileri backend'den alınamadı.");
      } finally {
        setLoading(false);
      }
    }

    loadAnalysisData();
  }, [selectedCourse?.id]);

  const pcAnalysis = useMemo(() => {
    return programCiktilari
      .map((pc) => {
        const relatedQuestions = questions.filter((question) =>
          (question.pcKatkilari || []).some((item) => item.kod === pc.kod)
        );

        if (relatedQuestions.length === 0) return null;

        const weightedItems = [];

        relatedQuestions.forEach((question) => {
          const pcContribution = (question.pcKatkilari || []).find(
            (item) => item.kod === pc.kod
          );

          if (!pcContribution) return;

          weightedItems.push({
            rate: Number(question.successRate || 0),
            weight: Number(pcContribution.yuzde || 0),
          });
        });

        const weightedTotal = weightedItems.reduce(
          (sum, item) => sum + item.rate * item.weight,
          0
        );

        const weightTotal = weightedItems.reduce(
          (sum, item) => sum + item.weight,
          0
        );

        const success =
          weightTotal === 0 ? 0 : Math.round(weightedTotal / weightTotal);

        return {
          kod: pc.kod,
          ozet: pc.ozet,
          aciklama: pc.aciklama || pc.ozet,
          success,
          target: 60,
          questionCount: relatedQuestions.length,
          questions: relatedQuestions,
        };
      })
      .filter(Boolean);
  }, [questions]);

  const courseSuccess =
    questions.length === 0
      ? 0
      : Math.round(
          questions.reduce((sum, question) => sum + Number(question.successRate || 0), 0) /
            questions.length
        );

  const riskyPcs = pcAnalysis.filter((pc) => pc.success < pc.target);

  const bestPc =
    pcAnalysis.length > 0
      ? [...pcAnalysis].sort((a, b) => b.success - a.success)[0]
      : null;

  const lowestPc =
    pcAnalysis.length > 0
      ? [...pcAnalysis].sort((a, b) => a.success - b.success)[0]
      : null;

  const measuredQuestions = questions.filter(
    (question) => (question.pcKatkilari || []).length > 0
  );

  const bestQuestion =
    measuredQuestions.length > 0
      ? [...measuredQuestions].sort((a, b) => b.successRate - a.successRate)[0]
      : null;

  const hardestQuestion =
    measuredQuestions.length > 0
      ? [...measuredQuestions].sort((a, b) => a.successRate - b.successRate)[0]
      : null;

  const getStatus = (value) => {
    if (value >= 80) return "Başarılı";
    if (value >= 60) return "Takip Edilmeli";
    return "Riskli";
  };


  const getStatusClass = (value) => {
    if (value >= 80) return "success";
    if (value >= 60) return "warning";
    return "danger";
  };

  if (!selectedCourse) {
    return (
      <div className="page">
        <div className="page-header">
          <div className="page-header-line"></div>
          <div className="page-header-content">
            <h1>Ders Bazlı Ölçüt-3 Analizi</h1>
            <p>Henüz size atanmış ders bulunmuyor.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page course-criterion-page">
      <div className="course-criterion-header">
        <div className="page-header">
          <div className="page-header-line"></div>

          <div className="page-header-content">
            <h1>Ders Bazlı Ölçüt-3 Analizi</h1>
            <p>
              Dersin program çıktıları üzerindeki katkı ve başarı analizleri
              gerçek backend verileriyle görüntülenmektedir.
            </p>
          </div>
        </div>

        <div className="course-criterion-actions">
          <select
            value={selectedCourse?.id || ""}
            onChange={(e) => setSelectedCourseId(e.target.value)}
          >
            {teacherCourses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.dersKodu} - {course.dersAdi}
              </option>
            ))}
          </select>

        </div>
      </div>

      {loading ? (
        <div className="empty-state-card">
          <h3>Analiz verileri yükleniyor...</h3>
        </div>
      ) : (
        <>
          <div className="course-info-card">
            <div>
              <span>Ders</span>
              <strong>
                {selectedCourse.dersKodu} - {selectedCourse.dersAdi}
              </strong>
            </div>

            <div>
              <span>Dönem</span>
              <strong>{selectedCourse.donem || "-"}</strong>
            </div>

            <div>
              <span>Öğrenci Sayısı</span>
              <strong>{selectedCourse.ogrenciler?.length || 0}</strong>
            </div>

            <div>
              <span>Öğretim Elemanı</span>
              <strong>{selectedCourse.hoca || currentUser?.adSoyad || "-"}</strong>
            </div>
          </div>

          <div className="criterion-summary-grid">
            <div className="criterion-card">
              <BarChart3 size={25} />
              <span>Genel Ders Başarısı</span>
              <strong>%{courseSuccess}</strong>
              <small>Dersin genel başarı oranı</small>
            </div>

            <div className="criterion-card">
              <Target size={25} />
              <span>Katkı Verilen PÇ</span>
              <strong>{pcAnalysis.length}</strong>
              <small>Dersin katkı sağladığı çıktılar</small>
            </div>

            <div className="criterion-card danger">
              <AlertTriangle size={25} />
              <span>Riskli PÇ</span>
              <strong>{riskyPcs.length}</strong>
              <small>Başarı hedefinin altında kalan çıktı</small>
            </div>

            <div className="criterion-card">
              <BookOpen size={25} />
              <span>Ölçülen Soru</span>
              <strong>{measuredQuestions.length}</strong>
              <small>PÇ ölçümünde kullanılan soru</small>
            </div>

            <div className="criterion-card success">
              <CheckCircle2 size={25} />
              <span>En Başarılı PÇ</span>
              <strong>{bestPc?.kod || "-"}</strong>
              <small>{bestPc ? `%${bestPc.success}` : "Ölçüm yok"}</small>
            </div>

            <div className="criterion-card warning">
              <AlertTriangle size={25} />
              <span>En Düşük PÇ</span>
              <strong>{lowestPc?.kod || "-"}</strong>
              <small>{lowestPc ? `%${lowestPc.success}` : "Ölçüm yok"}</small>
            </div>
          </div>

          <div className="criterion-main-grid">
            <div className="criterion-panel">
              <div className="panel-title">
                <h2>Program Çıktısı Başarı Analizi</h2>
                <span>Başarı hedefi: %60</span>
              </div>

              <div className="criterion-pc-chart">
                {pcAnalysis.length === 0 ? (
                  <p className="dashboard-empty-text">
                    Bu ders için ölçülen program çıktısı bulunmuyor.
                  </p>
                ) : (
                  pcAnalysis.map((pc) => (
                    <div className="criterion-pc-row" key={pc.kod}>
                      <div>
                        <strong>{pc.kod}</strong>
                        <span>%{pc.success}</span>
                      </div>

                      <div className="pc-bar-track">
                        <i
                          className={getStatusClass(pc.success)}
                          style={{ width: `${pc.success}%` }}
                        ></i>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="criterion-note">
                {riskyPcs.length > 0
                  ? `${riskyPcs
                      .map((pc) => pc.kod)
                      .join(", ")} başarı hedefinin altında kalmıştır.`
                  : "Bu derste ölçülen program çıktıları hedef başarı düzeyinin üzerindedir."}
              </div>
            </div>

            <div className="criterion-panel">
              <div className="panel-title">
                <h2>Riskli PÇ Alanı</h2>
              </div>

              <div className="criterion-risk-list">
                {riskyPcs.length === 0 ? (
                  <p className="dashboard-empty-text">Riskli PÇ bulunmuyor.</p>
                ) : (
                  riskyPcs.map((pc) => (
                    <div key={pc.kod}>
                      <strong>{pc.kod}</strong>
                      <span>
                        %{pc.success} / Hedef %{pc.target}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="criterion-panel">
            <div className="panel-title">
              <h2>Soru Bazlı Program Çıktısı Ölçümü</h2>
              <span>PÇ’lerin gerçekten soru bazlı ölçüldüğü alan</span>
            </div>

            <table className="admin-table">
              <thead>
                <tr>
                  <th>Değerlendirme</th>
                  <th>Soru</th>
                  <th>Ölçtüğü PÇ</th>
                  <th>Katkı</th>
                  <th>Ortalama Puan</th>
                  <th>Soru Başarısı</th>
                </tr>
              </thead>

              <tbody>
                {measuredQuestions.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-table">
                      Henüz soru-PÇ eşleştirmesi veya not girişi yapılmamış.
                    </td>
                  </tr>
                ) : (
                  measuredQuestions.flatMap((question) =>
                    (question.pcKatkilari || []).map((pc) => (
                      <tr key={`${question.id}-${pc.kod}`}>
                        <td>{question.evaluationName}</td>
                        <td>Soru {question.questionNumber}</td>
                        <td>{pc.kod}</td>
                        <td>%{pc.yuzde}</td>
                        <td>
                          {question.averagePoint} / {question.maxPuan}
                        </td>
                        <td>%{question.successRate}</td>
                      </tr>
                    ))
                  )
                )}
              </tbody>
            </table>
          </div>

          <div className="criterion-panel">
            <div className="panel-title">
              <h2>Program Çıktısı Değerlendirme Tablosu</h2>
            </div>

            <table className="admin-table">
              <thead>
                <tr>
                  <th>PÇ</th>
                  <th>Açıklama</th>
                  <th>Başarı</th>
                  <th>Hedef</th>
                  <th>Durum</th>
                </tr>
              </thead>

              <tbody>
                {pcAnalysis.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty-table">
                      Program çıktısı ölçüm verisi bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  pcAnalysis.map((pc) => (
                    <tr key={pc.kod}>
                      <td>{pc.kod}</td>
                      <td>{pc.ozet}</td>
                      <td>%{pc.success}</td>
                      <td>%{pc.target}</td>
                      <td>
                        <span className={`criterion-status ${getStatusClass(pc.success)}`}>
                          {getStatus(pc.success)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="criterion-question-grid">
            <div className="criterion-panel">
              <h2>En Başarılı Soru</h2>

              <div className="question-highlight success">
                <strong>
                  {bestQuestion
                    ? `${bestQuestion.evaluationName} - Soru ${bestQuestion.questionNumber}`
                    : "-"}
                </strong>
                <span>
                  Başarı: %{bestQuestion ? bestQuestion.successRate : 0}
                </span>
                <p>
                  Ölçtüğü PÇ:{" "}
                  {bestQuestion?.pcKatkilari?.map((pc) => pc.kod).join(", ") ||
                    "-"}
                </p>
              </div>
            </div>

            <div className="criterion-panel">
              <h2>En Zor Soru</h2>

              <div className="question-highlight danger">
                <strong>
                  {hardestQuestion
                    ? `${hardestQuestion.evaluationName} - Soru ${hardestQuestion.questionNumber}`
                    : "-"}
                </strong>
                <span>
                  Başarı: %{hardestQuestion ? hardestQuestion.successRate : 0}
                </span>
                <p>
                  Ölçtüğü PÇ:{" "}
                  {hardestQuestion?.pcKatkilari?.map((pc) => pc.kod).join(", ") ||
                    "-"}
                </p>
              </div>
            </div>
          </div>

          <div className="criterion-bottom-grid">
            <div className="criterion-panel">
              <h2>Genel Akademik Değerlendirme</h2>
              <p className="criterion-comment">
                {selectedCourse.dersKodu} dersi genel başarı oranı %{courseSuccess} olarak
                hesaplanmıştır.{" "}
                {riskyPcs.length > 0
                  ? `${riskyPcs
                      .map((pc) => pc.kod)
                      .join(", ")} kapsamında hedef altında başarı gözlemlenmiştir.`
                  : "Program çıktılarının büyük bölümü hedef başarı düzeyine ulaşmıştır."}
              </p>

              <div className="criterion-suggestions">
                <div>Hedef altında kalan PÇ’ler için soru çeşitliliği artırılmalıdır.</div>
                <div>Problem çözme ve uygulama ağırlıklı etkinlikler geliştirilebilir.</div>
                <div>Quiz, proje ve laboratuvar değerlendirmeleriyle ölçüm desteklenebilir.</div>
              </div>
            </div>

            <div className="criterion-panel">
              <h2>Ölçüt-3 Kanıt Durumu</h2>

              <div className="criterion-evidence-list">
                <div className="missing">⚠️ Rubrik kontrol edilmeli</div>
                <div className="missing">⚠️ Cevap anahtarı kontrol edilmeli</div>
                <div className="done">✅ Soru-PÇ eşleştirmesi backend’de kayıtlı</div>
                <div className="done">✅ Not girişi backend’de kayıtlı</div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default DersBazliOlcut3Analizi;
