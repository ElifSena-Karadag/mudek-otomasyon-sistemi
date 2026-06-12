import { useMemo, useState } from "react";
import { Search, UserPlus, Pencil, Trash2, X } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { updateCourse } from "../services/api";

function BolumOgrenciler() {
const { courses, setCourses, addLog, currentUser } = useMudek();
  const [courseFilter, setCourseFilter] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [editingStudentId, setEditingStudentId] = useState(null);

  const [studentForm, setStudentForm] = useState({
    ogrenciNo: "",
    adSoyad: "",
  });

  const [studentErrors, setStudentErrors] = useState({});

  const bolumCourses = useMemo(() => {
  return courses.filter((course) => course.bolum === currentUser?.bolum);
}, [courses, currentUser]);

const filteredCourses = useMemo(() => {
  if (!courseFilter) return bolumCourses;

  return bolumCourses.filter(
    (course) => String(course.id) === String(courseFilter)
  );
}, [bolumCourses, courseFilter]);

  const openStudentModal = (course) => {
    setSelectedCourse({
      ...course,
      ogrenciler: course.ogrenciler || [],
      degerlendirmeler: course.degerlendirmeler || [],
    });

    setEditingStudentId(null);
    setStudentForm({ ogrenciNo: "", adSoyad: "" });
    setStudentErrors({});
  };

  const closeModal = () => {
    setSelectedCourse(null);
    setEditingStudentId(null);
    setStudentForm({ ogrenciNo: "", adSoyad: "" });
    setStudentErrors({});
  };

  const openEditStudent = (student) => {
    setEditingStudentId(student.id);
    setStudentForm({
      ogrenciNo: student.ogrenciNo,
      adSoyad: student.adSoyad,
    });
    setStudentErrors({});
  };

  const validateStudent = () => {
    const newErrors = {};

    if (!studentForm.ogrenciNo.trim()) newErrors.ogrenciNo = true;
    if (!studentForm.adSoyad.trim()) newErrors.adSoyad = true;

    const studentNoExists = selectedCourse.ogrenciler.some(
      (student) =>
        student.ogrenciNo.trim() === studentForm.ogrenciNo.trim() &&
        student.id !== editingStudentId
    );

    if (studentNoExists) {
      newErrors.ogrenciNo = true;
      alert(
        "Bu öğrenci numarası bu derste zaten kayıtlı. Öğrenci numarası benzersiz olmalıdır."
      );
    }

    setStudentErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const saveCourseWithStudents = async (updatedStudents, logText, logType) => {
    const updatedCourseData = {
      ...selectedCourse,
      ogrenciler: updatedStudents,
      degerlendirmeler: selectedCourse.degerlendirmeler || [],
    };

    const updatedCourse = await updateCourse(selectedCourse.id, updatedCourseData);

    setCourses((prev) =>
      prev.map((course) =>
        course.id === selectedCourse.id ? updatedCourse : course
      )
    );

    setSelectedCourse({
      ...updatedCourse,
      ogrenciler: updatedCourse.ogrenciler || [],
    });

    await addLog({
      scope: "bolum",
      islem: logText,
      islemTuru: logType,
      yapanKisi: "Bölüm Koordinatörü",
      rol: "Bölüm Koordinatörü",
      bolum: selectedCourse.bolum,
      dersKodu: selectedCourse.dersKodu,
      dersAdi: selectedCourse.dersAdi,
    });
  };

  const handleSaveStudent = async () => {
    if (!validateStudent()) return;

    const preparedStudent = {
      ogrenciNo: studentForm.ogrenciNo.trim(),
      adSoyad: studentForm.adSoyad.trim(),
    };

    const updatedStudents = editingStudentId
      ? selectedCourse.ogrenciler.map((student) =>
          student.id === editingStudentId
            ? { ...preparedStudent, id: editingStudentId }
            : student
        )
      : [
          ...selectedCourse.ogrenciler,
          {
            ...preparedStudent,
            id: Date.now(),
          },
        ];

    try {
      await saveCourseWithStudents(
        updatedStudents,
        editingStudentId
          ? `${selectedCourse.dersKodu} - ${selectedCourse.dersAdi} dersinde ${preparedStudent.adSoyad} öğrencisi güncellendi.`
          : `${selectedCourse.dersKodu} - ${selectedCourse.dersAdi} dersine ${preparedStudent.adSoyad} öğrencisi eklendi.`,
        editingStudentId ? "Öğrenci Güncelleme" : "Öğrenci Ekleme"
      );

      setEditingStudentId(null);
      setStudentForm({ ogrenciNo: "", adSoyad: "" });
      setStudentErrors({});
    } catch (error) {
      console.error(error);
      alert("Öğrenci kaydedilemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  const handleDeleteStudent = async (studentId) => {
    const confirmDelete = window.confirm(
      "Bu öğrenciyi dersten silmek istediğinize emin misiniz?"
    );

    if (!confirmDelete) return;

    const deletedStudent = selectedCourse.ogrenciler.find(
      (student) => student.id === studentId
    );

    const updatedStudents = selectedCourse.ogrenciler.filter(
      (student) => student.id !== studentId
    );

    try {
      await saveCourseWithStudents(
        updatedStudents,
        `${selectedCourse.dersKodu} - ${selectedCourse.dersAdi} dersinden ${
          deletedStudent?.adSoyad || "öğrenci"
        } silindi.`,
        "Öğrenci Silme"
      );
    } catch (error) {
      console.error(error);
      alert("Öğrenci silinemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Öğrenciler</h1>
        <p>Bölüme atanan derslere öğrenci ekleme ve öğrenci listesi yönetimi.</p>
      </div>

      <div className="filter-row">
        <div className="search-box">
          <Search size={18} />
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="embedded-select"
          >
            <option value="">Ders filtrele / ders seç</option>

           {bolumCourses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.dersKodu} - {course.dersAdi}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>No</th>
              <th>Ders Kodu</th>
              <th>Ders Adı</th>
              <th>Bölüm</th>
              <th>Dönem</th>
              <th>Öğrenci Sayısı</th>
              <th>Aksiyon</th>
            </tr>
          </thead>

          <tbody>
            {filteredCourses.length === 0 ? (
              <tr>
                <td colSpan="7" className="empty-table">
                  Henüz bölüme atanmış ders kaydı bulunmuyor.
                </td>
              </tr>
            ) : (
              filteredCourses.map((course, index) => (
                <tr key={course.id}>
                  <td>{index + 1}</td>
                  <td>{course.dersKodu}</td>
                  <td>{course.dersAdi}</td>
                  <td>{course.bolum}</td>
                  <td>{course.donem}</td>
                  <td>{course.ogrenciler?.length || 0}</td>
                  <td>
                    <button
                      className="report-action-btn view"
                      onClick={() => openStudentModal(course)}
                    >
                      <UserPlus size={16} />
                      Öğrenci Ekle
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedCourse && (
        <div className="modal-backdrop">
          <div className="student-modal">
            <div className="modal-header">
              <div>
                <h2>Öğrenci Yönetimi</h2>
                <p className="modal-subtitle">
                  {selectedCourse.dersKodu} - {selectedCourse.dersAdi}
                </p>
              </div>

              <button className="close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <div className="student-modal-body">
              <div className="form-grid student-edit-grid">
                <div className="form-group">
                  <label>
                    Öğrenci Numarası
                    {studentErrors.ogrenciNo && (
                      <span className="required-mark">!</span>
                    )}
                  </label>
                  <input
                    type="text"
                    placeholder="Öğrenci numarası"
                    value={studentForm.ogrenciNo}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        ogrenciNo: e.target.value,
                      })
                    }
                    className={studentErrors.ogrenciNo ? "input-error" : ""}
                  />
                </div>

                <div className="form-group">
                  <label>
                    Adı Soyadı
                    {studentErrors.adSoyad && (
                      <span className="required-mark">!</span>
                    )}
                  </label>
                  <input
                    type="text"
                    placeholder="Adı soyadı"
                    value={studentForm.adSoyad}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        adSoyad: e.target.value,
                      })
                    }
                    className={studentErrors.adSoyad ? "input-error" : ""}
                  />
                </div>
              </div>

              <div className="modal-actions student-actions">
                <button
                  className="secondary-btn"
                  onClick={() => {
                    setEditingStudentId(null);
                    setStudentForm({ ogrenciNo: "", adSoyad: "" });
                    setStudentErrors({});
                  }}
                >
                  Temizle
                </button>

                <button className="primary-btn" onClick={handleSaveStudent}>
                  {editingStudentId ? "Öğrenciyi Güncelle" : "Öğrenci Ekle"}
                </button>
              </div>

              <div className="table-card">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Öğrenci Numarası</th>
                      <th>Adı Soyadı</th>
                      <th>Aksiyonlar</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedCourse.ogrenciler.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="empty-table">
                          Bu derse ait öğrenci kaydı bulunmuyor.
                        </td>
                      </tr>
                    ) : (
                      selectedCourse.ogrenciler.map((student, index) => (
                        <tr key={student.id}>
                          <td>{index + 1}</td>
                          <td>{student.ogrenciNo}</td>
                          <td>{student.adSoyad}</td>
                          <td>
                            <div className="action-buttons">
                              <button
                                className="icon-btn edit"
                                onClick={() => openEditStudent(student)}
                              >
                                <Pencil size={17} />
                              </button>

                              <button
                                className="icon-btn delete"
                                onClick={() => handleDeleteStudent(student.id)}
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
              </div>
            </div>

            <div className="modal-actions">
              <button className="primary-btn" onClick={closeModal}>
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BolumOgrenciler;