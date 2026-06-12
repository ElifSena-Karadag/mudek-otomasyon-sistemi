import { useMemo, useState } from "react";
import { Plus, Search, Pencil, Trash2, X, Eye } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { createCourse, updateCourse, deleteCourse } from "../services/api";

function getCurrentAcademicTerm() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  if (month >= 9 || month === 1) {
    return `${year}-${year + 1} Güz`;
  }

  return `${year - 1}-${year} Bahar`;
}

function Dersler() {
  const { departments, courses, setCourses, addLog } = useMudek();

  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [termFilter, setTermFilter] = useState("");

  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [courseErrors, setCourseErrors] = useState({});

  const [selectedCourse, setSelectedCourse] = useState(null);

  const availableDepartments = departments.map((item) => item.bolum);

  const emptyCourseForm = {
    dersKodu: "",
    dersAdi: "",
    kredi: "",
    akts: "",
    bolum: "",
    donem: getCurrentAcademicTerm(),
    hoca: "",
    ogrenciler: [],
    degerlendirmeler: [],
  };

  const [courseForm, setCourseForm] = useState(emptyCourseForm);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const searchMatch =
        course.dersKodu?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.dersAdi?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.bolum?.toLowerCase().includes(searchTerm.toLowerCase());

      const departmentMatch = departmentFilter
        ? course.bolum === departmentFilter
        : true;

      const termMatch = termFilter ? course.donem === termFilter : true;

      return searchMatch && departmentMatch && termMatch;
    });
  }, [courses, searchTerm, departmentFilter, termFilter]);

  const termOptions = [...new Set(courses.map((course) => course.donem))];

  const openAddCourseModal = () => {
    setCourseForm(emptyCourseForm);
    setEditingCourseId(null);
    setCourseErrors({});
    setShowCourseModal(true);
  };

  const openEditCourseModal = (course) => {
    setCourseForm({
      dersKodu: course.dersKodu || "",
      dersAdi: course.dersAdi || "",
      kredi: course.kredi || "",
      akts: course.akts || "",
      bolum: course.bolum || "",
      donem: course.donem || getCurrentAcademicTerm(),
      hoca: course.hoca || "",
      ogrenciler: course.ogrenciler || [],
      degerlendirmeler: course.degerlendirmeler || [],
    });

    setEditingCourseId(course.id);
    setCourseErrors({});
    setShowCourseModal(true);
  };

  const closeCourseModal = () => {
    setShowCourseModal(false);
    setCourseForm(emptyCourseForm);
    setEditingCourseId(null);
    setCourseErrors({});
  };

  const validateCourseForm = () => {
    const newErrors = {};
    const normalizedCode = courseForm.dersKodu.trim().toLocaleUpperCase("tr-TR");

    if (!courseForm.dersKodu.trim()) newErrors.dersKodu = true;
    if (!courseForm.dersAdi.trim()) newErrors.dersAdi = true;
    if (!courseForm.kredi.trim()) newErrors.kredi = true;
    if (!courseForm.akts.trim()) newErrors.akts = true;
    if (!courseForm.bolum) newErrors.bolum = true;
    if (!courseForm.donem) newErrors.donem = true;

    const codeExists = courses.some(
      (course) =>
        course.dersKodu?.toLocaleUpperCase("tr-TR") === normalizedCode &&
        course.id !== editingCourseId
    );

    if (codeExists) {
      newErrors.dersKodu = true;
      alert("Bu ders kodu zaten kayıtlı. Aynı ders kodu ikinci kez eklenemez.");
    }

    setCourseErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveCourse = async () => {
    if (!validateCourseForm()) return;

    const preparedCourse = {
      ...courseForm,
      dersKodu: courseForm.dersKodu.trim().toLocaleUpperCase("tr-TR"),
      dersAdi: courseForm.dersAdi.trim(),
      kredi: courseForm.kredi.trim(),
      akts: courseForm.akts.trim(),
      hoca: courseForm.hoca || "",
      ogrenciler: courseForm.ogrenciler || [],
      degerlendirmeler: courseForm.degerlendirmeler || [],
    };

    try {
      if (editingCourseId) {
        const updated = await updateCourse(editingCourseId, preparedCourse);

        setCourses((prev) =>
          prev.map((course) =>
            course.id === editingCourseId ? updated : course
          )
        );

        await addLog({
          scope: "admin",
          islem: `${preparedCourse.dersKodu} - ${preparedCourse.dersAdi} dersi güncellendi.`,
          islemTuru: "Ders Güncelleme",
          yapanKisi: "Süper Admin",
          rol: "Süper Admin",
          bolum: preparedCourse.bolum,
          dersKodu: preparedCourse.dersKodu,
          dersAdi: preparedCourse.dersAdi,
        });
      } else {
        const created = await createCourse(preparedCourse);

        setCourses((prev) => [...prev, created]);

        await addLog({
          scope: "admin",
          islem: `${preparedCourse.dersKodu} - ${preparedCourse.dersAdi} dersi ${preparedCourse.bolum} bölümüne atandı.`,
          islemTuru: "Ders Ekleme",
          yapanKisi: "Süper Admin",
          rol: "Süper Admin",
          bolum: preparedCourse.bolum,
          dersKodu: preparedCourse.dersKodu,
          dersAdi: preparedCourse.dersAdi,
        });
      }

      closeCourseModal();
    } catch (error) {
      console.error(error);
      alert("Ders kaydedilemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  const handleDeleteCourse = async (id) => {
    const confirmDelete = window.confirm(
      "Bu dersi silmek istediğinize emin misiniz?"
    );

    if (!confirmDelete) return;

    const deletedCourse = courses.find((course) => course.id === id);

    try {
      await deleteCourse(id);
      setCourses((prev) => prev.filter((course) => course.id !== id));

      await addLog({
        scope: "admin",
        islem: `${deletedCourse?.dersKodu || ""} ${
          deletedCourse?.dersAdi || "Ders"
        } sistemden silindi.`,
        islemTuru: "Ders Silme",
        yapanKisi: "Süper Admin",
        rol: "Süper Admin",
        bolum: deletedCourse?.bolum || "",
        dersKodu: deletedCourse?.dersKodu || "",
        dersAdi: deletedCourse?.dersAdi || "",
      });
    } catch (error) {
      console.error(error);
      alert("Ders silinemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  const openStudentModal = (course) => {
    setSelectedCourse({
      ...course,
      ogrenciler: course.ogrenciler || [],
    });
  };

  const closeStudentModal = () => {
    setSelectedCourse(null);
  };

  return (
    <div className="page">
      <div className="page-header-row">
        <div>
          <h1>Dersler - Öğrenciler</h1>
          <p>
            Dersler bölümlere atanır. Öğrenci listeleri görüntülenir.
          </p>
        </div>

        <button className="primary-btn" onClick={openAddCourseModal}>
          <Plus size={18} />
          Yeni Ders Ekle
        </button>
      </div>

      <div className="filter-row">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Ders kodu, ders adı veya bölüm ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
        >
          <option value="">Bölüm Seçin</option>
          {availableDepartments.map((bolum) => (
            <option key={bolum} value={bolum}>
              {bolum}
            </option>
          ))}
        </select>

        <select
          value={termFilter}
          onChange={(e) => setTermFilter(e.target.value)}
        >
          <option value="">Dönem Seçin</option>
          {termOptions.map((donem) => (
            <option key={donem} value={donem}>
              {donem}
            </option>
          ))}
        </select>
      </div>

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>No</th>
              <th>Ders Kodu</th>
              <th>Ders Adı</th>
              <th>Kredi</th>
              <th>AKTS</th>
              <th>Bölüm</th>
              <th>Dönem</th>
              <th>Öğrenciler</th>
              <th>Aksiyonlar</th>
            </tr>
          </thead>

          <tbody>
            {filteredCourses.length === 0 ? (
              <tr>
                <td colSpan="9" className="empty-table">
                  Henüz ders kaydı bulunmuyor.
                </td>
              </tr>
            ) : (
              filteredCourses.map((course, index) => (
                <tr key={course.id}>
                  <td>{index + 1}</td>
                  <td>{course.dersKodu}</td>
                  <td>{course.dersAdi}</td>
                  <td>{course.kredi}</td>
                  <td>{course.akts}</td>
                  <td>{course.bolum}</td>
                  <td>{course.donem}</td>
                  <td>
                    <button
                      className="report-action-btn view"
                      onClick={() => openStudentModal(course)}
                    >
                      <Eye size={16} />
                      Gör
                    </button>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="icon-btn edit"
                        onClick={() => openEditCourseModal(course)}
                        title="Düzenle"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        className="icon-btn delete"
                        onClick={() => handleDeleteCourse(course.id)}
                        title="Sil"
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

      {showCourseModal && (
        <div className="modal-backdrop">
          <div className="form-modal">
            <div className="modal-header">
              <h2>{editingCourseId ? "Dersi Düzenle" : "Yeni Ders Ekle"}</h2>

              <button className="close-btn" onClick={closeCourseModal}>
                <X size={20} />
              </button>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>
                  Ders Kodu
                  {courseErrors.dersKodu && (
                    <span className="required-mark">!</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="Örn: BLM101"
                  value={courseForm.dersKodu}
                  onChange={(e) =>
                    setCourseForm({
                      ...courseForm,
                      dersKodu: e.target.value.toLocaleUpperCase("tr-TR"),
                    })
                  }
                  className={courseErrors.dersKodu ? "input-error" : ""}
                />
              </div>

              <div className="form-group">
                <label>
                  Ders Adı
                  {courseErrors.dersAdi && (
                    <span className="required-mark">!</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="Ders adını girin"
                  value={courseForm.dersAdi}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, dersAdi: e.target.value })
                  }
                  className={courseErrors.dersAdi ? "input-error" : ""}
                />
              </div>

              <div className="form-group">
                <label>
                  Kredi
                  {courseErrors.kredi && (
                    <span className="required-mark">!</span>
                  )}
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="Örn: 3"
                  value={courseForm.kredi}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, kredi: e.target.value })
                  }
                  className={courseErrors.kredi ? "input-error" : ""}
                />
              </div>

              <div className="form-group">
                <label>
                  AKTS
                  {courseErrors.akts && (
                    <span className="required-mark">!</span>
                  )}
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="Örn: 5"
                  value={courseForm.akts}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, akts: e.target.value })
                  }
                  className={courseErrors.akts ? "input-error" : ""}
                />
              </div>

              <div className="form-group full">
                <label>
                  Bölüm
                  {courseErrors.bolum && (
                    <span className="required-mark">!</span>
                  )}
                </label>
                <select
                  value={courseForm.bolum}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, bolum: e.target.value })
                  }
                  className={courseErrors.bolum ? "input-error" : ""}
                >
                  <option value="">Bölüm seçin</option>
                  {availableDepartments.map((bolum) => (
                    <option key={bolum} value={bolum}>
                      {bolum}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group full">
                <label>Dönem</label>
                <input type="text" value={courseForm.donem} disabled />
              </div>
            </div>

            <div className="modal-actions">
              <button className="secondary-btn" onClick={closeCourseModal}>
                İptal
              </button>

              <button className="primary-btn" onClick={handleSaveCourse}>
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedCourse && (
        <div className="modal-backdrop">
          <div className="student-modal">
            <div className="modal-header">
              <div>
                <h2>Öğrenci Listesi</h2>
                <p className="modal-subtitle">
                  {selectedCourse.dersKodu} - {selectedCourse.dersAdi}
                </p>
              </div>

              <button className="close-btn" onClick={closeStudentModal}>
                <X size={20} />
              </button>
            </div>

            <div className="student-modal-body">
              <div className="table-card">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Öğrenci Numarası</th>
                      <th>Adı Soyadı</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(selectedCourse.ogrenciler || []).length === 0 ? (
                      <tr>
                        <td colSpan="3" className="empty-table">
                          Bu derse ait öğrenci kaydı bulunmuyor.
                        </td>
                      </tr>
                    ) : (
                      selectedCourse.ogrenciler.map((student, index) => (
                        <tr key={student.id}>
                          <td>{index + 1}</td>
                          <td>{student.ogrenciNo}</td>
                          <td>{student.adSoyad}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="modal-actions">
              <button className="primary-btn" onClick={closeStudentModal}>
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dersler;