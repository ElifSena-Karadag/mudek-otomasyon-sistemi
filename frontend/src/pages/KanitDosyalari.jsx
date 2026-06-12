import { useMemo, useState } from "react";
import { Archive, Plus, Trash2, Eye, Download } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { updateCourse } from "../services/api";

function KanitDosyalari() {
  const { courses, setCourses, addLog } = useMudek();

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedEvaluationId, setSelectedEvaluationId] = useState("");

  const [fileForm, setFileForm] = useState({
    dosyaAdi: "",
    dosyaTuru: "",
  });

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

  const kanitDosyalari = selectedEvaluation?.kanitDosyalari || [];

  const saveUpdatedFiles = async (updatedFiles, logText, logType) => {
    const updatedCourseData = {
      ...selectedCourse,
      degerlendirmeler: (selectedCourse.degerlendirmeler || []).map(
        (evaluation) => {
          if (String(evaluation.id) !== String(selectedEvaluationId)) {
            return evaluation;
          }

          return {
            ...evaluation,
            kanitDosyalari: updatedFiles,
            sorular: evaluation.sorular || [],
            notlar: evaluation.notlar || {},
          };
        }
      ),
      ogrenciler: selectedCourse.ogrenciler || [],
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
      islemTuru: logType,
      yapanKisi: selectedCourse.hoca,
      rol: "Ders Hocası",
      bolum: selectedCourse.bolum,
      dersKodu: selectedCourse.dersKodu,
      dersAdi: selectedCourse.dersAdi,
    });
  };

  const handleAddFile = async () => {
    if (!selectedCourse || !selectedEvaluation) {
      alert("Lütfen ders ve ölçme türü seçin.");
      return;
    }

    if (!fileForm.dosyaAdi.trim() || !fileForm.dosyaTuru) {
      alert("Dosya adı ve dosya türü boş bırakılamaz.");
      return;
    }

    const newFile = {
      id: Date.now(),
      dosyaAdi: fileForm.dosyaAdi.trim(),
      dosyaTuru: fileForm.dosyaTuru,
      yuklenmeTarihi: new Date().toLocaleString("tr-TR"),
    };

    const updatedFiles = [...kanitDosyalari, newFile];

    try {
      await saveUpdatedFiles(
        updatedFiles,
        `${selectedCourse.dersKodu} - ${selectedCourse.dersAdi} dersi ${selectedEvaluation.ad} değerlendirmesi için ${newFile.dosyaAdi} kanıt dosyası eklendi.`,
        "Kanıt Dosyası Ekleme"
      );

      setFileForm({
        dosyaAdi: "",
        dosyaTuru: "",
      });
    } catch (error) {
      console.error(error);
      alert("Kanıt dosyası kaydedilemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  const handleDeleteFile = async (fileId) => {
    const confirmDelete = window.confirm(
      "Bu kanıt dosyasını silmek istediğinize emin misiniz?"
    );

    if (!confirmDelete) return;

    const deletedFile = kanitDosyalari.find((file) => file.id === fileId);
    const updatedFiles = kanitDosyalari.filter((file) => file.id !== fileId);

    try {
      await saveUpdatedFiles(
        updatedFiles,
        `${selectedCourse.dersKodu} - ${selectedCourse.dersAdi} dersi ${selectedEvaluation.ad} değerlendirmesinden ${deletedFile?.dosyaAdi || "kanıt dosyası"} silindi.`,
        "Kanıt Dosyası Silme"
      );
    } catch (error) {
      console.error(error);
      alert("Kanıt dosyası silinemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Kanıt Dosyaları</h1>
        <p>
          Derslere ait sınav, cevap anahtarı, rubrik ve analiz dosyaları bu
          sayfadan kaydedilir.
        </p>
      </div>

      <div className="filter-row">
        <select
          value={selectedCourseId}
          onChange={(e) => {
            setSelectedCourseId(e.target.value);
            setSelectedEvaluationId("");
            setFileForm({ dosyaAdi: "", dosyaTuru: "" });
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
            setFileForm({ dosyaAdi: "", dosyaTuru: "" });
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

      {selectedCourse && selectedEvaluation && (
        <>
          <div className="table-card evidence-form-card">
            <div className="report-table-title">
              <h2>Kanıt Dosyası Ekle</h2>
            </div>

            <div className="evidence-form-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Dosya Adı</label>
                  <input
                    type="text"
                    placeholder="Örn: Vize cevap anahtarı.pdf"
                    value={fileForm.dosyaAdi}
                    onChange={(e) =>
                      setFileForm({ ...fileForm, dosyaAdi: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Dosya Türü</label>
                  <select
                    value={fileForm.dosyaTuru}
                    onChange={(e) =>
                      setFileForm({ ...fileForm, dosyaTuru: e.target.value })
                    }
                  >
                    <option value="">Dosya türü seçin</option>
                    <option value="Sınav Kağıdı">Sınav Kağıdı</option>
                    <option value="Cevap Anahtarı">Cevap Anahtarı</option>
                    <option value="Rubrik">Rubrik</option>
                    <option value="Soru Analizi">Soru Analizi</option>
                    <option value="Not Çizelgesi">Not Çizelgesi</option>
                    <option value="Diğer">Diğer</option>
                  </select>
                </div>
              </div>

              <div className="modal-actions evidence-actions">
                <button className="primary-btn" onClick={handleAddFile}>
                  <Plus size={17} />
                  Kanıt Dosyası Ekle
                </button>
              </div>
            </div>
          </div>

          <div className="table-card">
            <div className="report-table-title">
              <h2>
                {selectedEvaluation.ad} - Kanıt Dosyaları
              </h2>
            </div>

            <table className="admin-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Dosya Adı</th>
                  <th>Dosya Türü</th>
                  <th>Yüklenme Tarihi</th>
                  <th>Görüntüle / İndir</th>
                  <th>Aksiyon</th>
                </tr>
              </thead>

              <tbody>
                {kanitDosyalari.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-table">
                      Henüz kanıt dosyası kaydı bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  kanitDosyalari.map((file, index) => (
                    <tr key={file.id}>
                      <td>{index + 1}</td>
                      <td>{file.dosyaAdi}</td>
                      <td>{file.dosyaTuru}</td>
                      <td>{file.yuklenmeTarihi}</td>
                      <td>
                        <div className="action-buttons">
                          <button className="report-action-btn view" disabled>
                            <Eye size={16} />
                            Görüntüle
                          </button>

                          <button className="report-action-btn pdf" disabled>
                            <Download size={16} />
                            İndir
                          </button>
                        </div>
                      </td>
                      <td>
                        <button
                          className="icon-btn delete"
                          onClick={() => handleDeleteFile(file.id)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!selectedCourse && (
        <div className="empty-state-card">
          <Archive size={24} />
          <h3>Ders seçilmedi.</h3>
          <p>Kanıt dosyası eklemek için önce ders ve ölçme türü seçmelisiniz.</p>
        </div>
      )}
    </div>
  );
}

export default KanitDosyalari;