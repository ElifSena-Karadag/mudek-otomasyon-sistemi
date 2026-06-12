import { useMemo, useState } from "react";
import { Search, Pencil, X } from "lucide-react";
import { useMudek } from "../context/MudekContext";
import { updateCourse } from "../services/api";

function BolumDerslerHocaAtamalari() {
const { users, courses, setCourses, addLog, currentUser } = useMudek();
  const [searchTerm, setSearchTerm] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState("");

  const availableTeachers = users.filter(
  (user) =>
    user.rol === "Ders Hocası" &&
    user.durum === "Aktif" &&
    user.bolum === currentUser?.bolum
);

 const filteredCourses = useMemo(() => {
  return courses
    .filter((course) => course.bolum === currentUser?.bolum)
    .filter((course) => {
      const searchMatch =
        course.dersKodu?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.dersAdi?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.bolum?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (course.hoca || "").toLowerCase().includes(searchTerm.toLowerCase());

      const teacherMatch = teacherFilter ? course.hoca === teacherFilter : true;

      return searchMatch && teacherMatch;
    });
  }, [courses, searchTerm, teacherFilter, currentUser]);

  const openAssignModal = (course) => {
    setSelectedCourse({
      ...course,
      hoca: course.hoca || "",
      ogrenciler: course.ogrenciler || [],
      degerlendirmeler: course.degerlendirmeler || [],
    });

    setSelectedTeacher(course.hoca || "");
  };

  const closeModal = () => {
    setSelectedCourse(null);
    setSelectedTeacher("");
  };

  const handleSaveTeacher = async () => {
    if (!selectedTeacher) {
      alert("Lütfen bir ders hocası seçin.");
      return;
    }

    const updatedCourseData = {
      ...selectedCourse,
      hoca: selectedTeacher,
      ogrenciler: selectedCourse.ogrenciler || [],
      degerlendirmeler: selectedCourse.degerlendirmeler || [],
    };

    try {
      const updatedCourse = await updateCourse(selectedCourse.id, updatedCourseData);

      setCourses((prev) =>
        prev.map((course) =>
          course.id === selectedCourse.id ? updatedCourse : course
        )
      );

      await addLog({
        scope: "bolum",
        islem: `${selectedCourse.dersKodu} - ${selectedCourse.dersAdi} dersine ${selectedTeacher} hocası atandı.`,
        islemTuru: "Hoca Atama",
        yapanKisi: "Bölüm Koordinatörü",
        rol: "Bölüm Koordinatörü",
        bolum: selectedCourse.bolum,
        dersKodu: selectedCourse.dersKodu,
        dersAdi: selectedCourse.dersAdi,
      });

      alert("Ders hocası başarıyla atandı.");
      closeModal();
    } catch (error) {
      console.error(error);
      alert("Hoca ataması kaydedilemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Dersler - Hoca Atamaları</h1>
        <p>Bölüme atanmış derslere ders hocası atanır.</p>
      </div>

      <div className="filter-row">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Ders kodu, ders adı, bölüm veya hoca ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
        >
          <option value="">Hoca Seçin</option>
          {availableTeachers.map((teacher) => (
            <option key={teacher.id} value={teacher.adSoyad}>
              {teacher.adSoyad}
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
              <th>Hoca</th>
              <th>Aksiyon</th>
            </tr>
          </thead>

          <tbody>
            {filteredCourses.length === 0 ? (
              <tr>
                <td colSpan="9" className="empty-table">
                  Henüz bölüme atanmış ders kaydı bulunmuyor.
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
                  <td>{course.hoca || "Atanmadı"}</td>
                  <td>
                    <button
                      className="report-action-btn view"
                      onClick={() => openAssignModal(course)}
                    >
                      <Pencil size={16} />
                      Hoca Ata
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
          <div className="form-modal">
            <div className="modal-header">
              <div>
                <h2>Hoca Atama</h2>
                <p className="modal-subtitle">
                  {selectedCourse.dersKodu} - {selectedCourse.dersAdi}
                </p>
              </div>

              <button className="close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <div className="form-grid">
              <div className="form-group full">
                <label>Ders Hocası</label>
                <select
                  value={selectedTeacher}
                  onChange={(e) => setSelectedTeacher(e.target.value)}
                >
                  <option value="">Ders hocası seçin</option>
                  {availableTeachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.adSoyad}>
                      {teacher.adSoyad} - {teacher.bolum}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="modal-actions">
              <button className="secondary-btn" onClick={closeModal}>
                İptal
              </button>

              <button className="primary-btn" onClick={handleSaveTeacher}>
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BolumDerslerHocaAtamalari;