import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";
import { updateCourse } from "../services/api";

function SoruPcEsleme() {
  const { courses, setCourses, addLog, currentUser } = useMudek();

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedEvaluationId, setSelectedEvaluationId] = useState("");
  const [editingQuestionId, setEditingQuestionId] = useState(null);

  const emptyQuestionForm = {
    maxPuan: "",
    pcKatkilari: [],
  };

  const [questionForm, setQuestionForm] = useState(emptyQuestionForm);

  const assignedCourses = useMemo(() => {
    if (currentUser?.rol === "Ders Hocası") {
      return courses.filter((course) => course.hoca === currentUser?.adSoyad);
    }

    return courses.filter((course) => course.hoca && course.hoca.trim() !== "");
  }, [courses, currentUser]);

  const selectedCourse = assignedCourses.find(
    (course) => String(course.id) === String(selectedCourseId)
  );

  const evaluations = selectedCourse?.degerlendirmeler || [];

  const selectedEvaluation = evaluations.find(
    (evaluation) => String(evaluation.id) === String(selectedEvaluationId)
  );

  const questions = selectedEvaluation?.sorular || [];

  const totalMaxPoint = questions.reduce(
    (total, question) => total + Number(question.maxPuan || 0),
    0
  );

  const totalMaxPointForEdit = questions
    .filter((question) => question.id !== editingQuestionId)
    .reduce((total, question) => total + Number(question.maxPuan || 0), 0);

  const clearQuestionForm = () => {
    setQuestionForm(emptyQuestionForm);
    setEditingQuestionId(null);
  };

  const updateQuestionForm = (field, value) => {
    setQuestionForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const togglePc = (pcKod) => {
    const exists = questionForm.pcKatkilari.some((pc) => pc.kod === pcKod);

    if (exists) {
      setQuestionForm((prev) => ({
        ...prev,
        pcKatkilari: prev.pcKatkilari.filter((pc) => pc.kod !== pcKod),
      }));
    } else {
      setQuestionForm((prev) => ({
        ...prev,
        pcKatkilari: [...prev.pcKatkilari, { kod: pcKod, yuzde: "" }],
      }));
    }
  };

  const updatePcPercentage = (pcKod, yuzde) => {
    setQuestionForm((prev) => ({
      ...prev,
      pcKatkilari: prev.pcKatkilari.map((pc) =>
        pc.kod === pcKod ? { ...pc, yuzde } : pc
      ),
    }));
  };

  const validateQuestion = () => {
    if (!selectedCourse || !selectedEvaluation) {
      alert("Lütfen önce ders ve değerlendirme seçin.");
      return false;
    }

    const maxPuan = Number(questionForm.maxPuan);

    if (!questionForm.maxPuan || maxPuan <= 0) {
      alert("Soru için max puan 0'dan büyük olmalıdır.");
      return false;
    }

    const totalWithThisQuestion = totalMaxPointForEdit + maxPuan;

    if (totalWithThisQuestion > 100) {
      alert(
        `Bu değerlendirmenin soru max puanları toplamı 100'ü aşamaz. Bu soruyla toplam: ${totalWithThisQuestion}`
      );
      return false;
    }

    if (questionForm.pcKatkilari.length === 0) {
      alert("En az bir program çıktısı seçmelisiniz.");
      return false;
    }

    const hasInvalidPc = questionForm.pcKatkilari.some(
      (pc) => !pc.yuzde || Number(pc.yuzde) <= 0
    );

    if (hasInvalidPc) {
      alert("Seçilen her PÇ için 0'dan büyük katkı yüzdesi girilmelidir.");
      return false;
    }

    const pcTotal = questionForm.pcKatkilari.reduce(
      (total, pc) => total + Number(pc.yuzde || 0),
      0
    );

    if (pcTotal !== 100) {
      alert(
        `Bir sorunun PÇ yüzdeleri toplamı %100 olmak zorundadır. Şu an toplam: %${pcTotal}`
      );
      return false;
    }

    return true;
  };

  const saveUpdatedQuestionsToBackend = async (updatedQuestions, logText) => {
    const updatedCourseData = {
      ...selectedCourse,
      ogrenciler: selectedCourse.ogrenciler || [],
      degerlendirmeler: (selectedCourse.degerlendirmeler || []).map(
        (evaluation) => {
          if (String(evaluation.id) !== String(selectedEvaluationId)) {
            return evaluation;
          }

          return {
            ...evaluation,
            sorular: updatedQuestions,
            notlar: evaluation.notlar || {},
            kanitDosyalari: evaluation.kanitDosyalari || [],
          };
        }
      ),
    };

    const updatedCourse = await updateCourse(selectedCourse.id, updatedCourseData);

    setCourses((prev) =>
      prev.map((course) =>
        course.id === selectedCourse.id ? updatedCourse : course
      )
    );

    await addLog({
      scope: "hoca",
      islem: logText,
      islemTuru: "Soru-PÇ Eşleştirme",
      yapanKisi: currentUser?.adSoyad || selectedCourse.hoca,
      rol: currentUser?.rol || "Ders Hocası",
      bolum: selectedCourse.bolum,
      dersKodu: selectedCourse.dersKodu,
      dersAdi: selectedCourse.dersAdi,
    });
  };

  const handleSaveQuestion = async () => {
    if (!validateQuestion()) return;

    const preparedQuestion = {
      id: editingQuestionId || Date.now(),
      maxPuan: Number(questionForm.maxPuan),
      pcKatkilari: questionForm.pcKatkilari.map((pc) => ({
        kod: pc.kod,
        yuzde: Number(pc.yuzde),
      })),
      ortalama: editingQuestionId
        ? questions.find((question) => question.id === editingQuestionId)
            ?.ortalama || "Hesaplanacak"
        : "Hesaplanacak",
    };

    const updatedQuestions = editingQuestionId
      ? questions.map((question) =>
          question.id === editingQuestionId ? preparedQuestion : question
        )
      : [...questions, preparedQuestion];

    try {
      await saveUpdatedQuestionsToBackend(
        updatedQuestions,
        `${selectedCourse.dersKodu} - ${selectedCourse.dersAdi} dersi ${selectedEvaluation.ad} değerlendirmesi için soru-PÇ eşleştirmesi kaydedildi.`
      );

      clearQuestionForm();
    } catch (error) {
      console.error(error);
      alert("Soru-PÇ eşleştirmesi kaydedilemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  const handleEditQuestion = (question) => {
    setEditingQuestionId(question.id);
    setQuestionForm({
      maxPuan: String(question.maxPuan),
      pcKatkilari: question.pcKatkilari || [],
    });
  };

  const handleDeleteQuestion = async (questionId) => {
    const confirmDelete = window.confirm(
      "Bu soruyu silmek istediğinize emin misiniz?"
    );

    if (!confirmDelete) return;

    const updatedQuestions = questions.filter(
      (question) => question.id !== questionId
    );

    try {
      await saveUpdatedQuestionsToBackend(
        updatedQuestions,
        `${selectedCourse.dersKodu} - ${selectedCourse.dersAdi} dersi ${selectedEvaluation.ad} değerlendirmesinden bir soru-PÇ eşleştirmesi silindi.`
      );

      clearQuestionForm();
    } catch (error) {
      console.error(error);
      alert("Soru silinemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  const getPcText = (question) => {
    if (!question.pcKatkilari || question.pcKatkilari.length === 0) return "-";

    return question.pcKatkilari
      .map((pc) => `${pc.kod} (%${pc.yuzde})`)
      .join(", ");
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Soru ↔ PÇ</h1>
        <p>
          Ders değerlendirme soruları program çıktılarıyla eşleştirilir. Her
          değerlendirmede soru max puanları toplamı 100 olmalıdır.
        </p>
      </div>

      <div className="filter-row">
        <select
          value={selectedCourseId}
          onChange={(e) => {
            setSelectedCourseId(e.target.value);
            setSelectedEvaluationId("");
            clearQuestionForm();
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
            clearQuestionForm();
          }}
          disabled={!selectedCourse}
        >
          <option value="">Değerlendirme Seçin</option>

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
                <td>{selectedCourse.ogrenciler?.length || 0}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {selectedCourse && selectedEvaluation && (
        <div className="table-card question-form-card">
          <div className="report-table-title">
            <h2>
              {editingQuestionId ? "Soruyu Düzenle" : "Soru Ekle"} -{" "}
              {selectedEvaluation.ad}
            </h2>
          </div>

          <div className="question-form-body">
            <div className="form-grid">
              <div className="form-group">
                <label>Max Puan</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  placeholder="Örn: 25"
                  value={questionForm.maxPuan}
                  onChange={(e) =>
                    updateQuestionForm("maxPuan", e.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label>Bu Değerlendirmedeki Toplam Max Puan</label>
                <input type="text" value={`${totalMaxPoint}/100`} disabled />
              </div>
            </div>

            <div className="form-group full">
              <label>İlgili PÇ ve Katkı Yüzdesi</label>

              <div className="pc-question-grid">
                {programCiktilari.map((pc) => {
                  const selectedPc = questionForm.pcKatkilari.find(
                    (item) => item.kod === pc.kod
                  );

                  return (
                    <div
                      key={pc.kod}
                      className={
                        selectedPc
                          ? "pc-question-card selected"
                          : "pc-question-card"
                      }
                    >
                      <label>
                        <input
                          type="checkbox"
                          checked={!!selectedPc}
                          onChange={() => togglePc(pc.kod)}
                        />
                        <span>
                          {pc.kod} - {pc.ozet}
                        </span>
                      </label>

                      {selectedPc && (
                        <input
                          type="number"
                          min="1"
                          max="100"
                          placeholder="%"
                          value={selectedPc.yuzde}
                          onChange={(e) =>
                            updatePcPercentage(pc.kod, e.target.value)
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="modal-actions question-actions">
              <button className="secondary-btn" onClick={clearQuestionForm}>
                Temizle
              </button>

              <button className="primary-btn" onClick={handleSaveQuestion}>
                <Plus size={17} />
                {editingQuestionId ? "Güncelle" : "Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedCourse && selectedEvaluation && (
        <div className="table-card">
          <div className="report-table-title">
            <h2>Soru - PÇ Listesi</h2>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Soru</th>
                <th>Max Puan</th>
                <th>Ölçülen PÇ</th>
                <th>Ortalama</th>
                <th>Aksiyonlar</th>
              </tr>
            </thead>

            <tbody>
              {questions.length === 0 ? (
                <tr>
                  <td colSpan="5" className="empty-table">
                    Henüz soru-PÇ eşleştirmesi bulunmuyor.
                  </td>
                </tr>
              ) : (
                questions.map((question, index) => (
                  <tr key={question.id}>
                    <td>Soru {index + 1}</td>
                    <td>{question.maxPuan}</td>
                    <td>{getPcText(question)}</td>
                    <td>{question.ortalama || "Hesaplanacak"}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="icon-btn edit"
                          onClick={() => handleEditQuestion(question)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="icon-btn delete"
                          onClick={() => handleDeleteQuestion(question.id)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="modal-actions">
            <strong
              className={
                totalMaxPoint === 100
                  ? "percentage-total success"
                  : "percentage-total warning"
              }
            >
              Soru Max Puan Toplamı: {totalMaxPoint}/100
            </strong>
          </div>
        </div>
      )}
    </div>
  );
}

export default SoruPcEsleme;