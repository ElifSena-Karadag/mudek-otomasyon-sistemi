import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Pencil, Trash2, X } from "lucide-react";
import { getUsers, createUser, updateUser, deleteUser } from "../services/api";

const roller = ["Süper Admin", "Bölüm Koordinatörü", "Ders Hocası"];

const bolumler = [
  "Bilgisayar Mühendisliği",
  "Yazılım Mühendisliği",
  "Elektrik-Elektronik Mühendisliği",
  "Makine Mühendisliği",
  "İnşaat Mühendisliği",
  "Endüstri Mühendisliği",
  "Kimya Mühendisliği",
  "Gıda Mühendisliği",
  "Çevre Mühendisliği",
  "Mekatronik Mühendisliği",
  "Biyomedikal Mühendisliği",
  "Malzeme Bilimi ve Mühendisliği",
  "Metalurji ve Malzeme Mühendisliği",
  "Harita Mühendisliği",
  "Jeoloji Mühendisliği",
  "Maden Mühendisliği",
  "Enerji Sistemleri Mühendisliği",
  "Otomotiv Mühendisliği",
];

function KullaniciListesi() {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const emptyForm = {
    adSoyad: "",
    email: "",
    rol: "",
    bolum: "",
    durum: "Aktif",
  };

  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [errors, setErrors] = useState({});

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await getUsers();
      setUsers(data);
    } catch (error) {
      console.error(error);
      alert("Kullanıcılar backend'den alınamadı. Backend çalışıyor mu kontrol et.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const searchMatch =
        user.adSoyad?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.bolum?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.rol?.toLowerCase().includes(searchTerm.toLowerCase());

      const roleMatch = roleFilter ? user.rol === roleFilter : true;
      const departmentMatch = departmentFilter
        ? user.bolum === departmentFilter
        : true;

      return searchMatch && roleMatch && departmentMatch;
    });
  }, [users, searchTerm, roleFilter, departmentFilter]);

  const openAddModal = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setErrors({});
    setShowModal(true);
  };

  const openEditModal = (user) => {
    setFormData({
      adSoyad: user.adSoyad || "",
      email: user.email || "",
      rol: user.rol || "",
      bolum: user.bolum || "",
      durum: user.durum || "Aktif",
    });
    setEditingId(user.id);
    setErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setFormData(emptyForm);
    setEditingId(null);
    setErrors({});
  };

  const toTitleCase = (value) => {
    return value
      .toLocaleLowerCase("tr-TR")
      .split(" ")
      .filter(Boolean)
      .map((word) => word.charAt(0).toLocaleUpperCase("tr-TR") + word.slice(1))
      .join(" ");
  };

  const validateForm = () => {
    const newErrors = {};
    const normalizedEmail = formData.email.toLocaleLowerCase("tr-TR").trim();

    if (!formData.adSoyad.trim()) newErrors.adSoyad = true;
    if (!formData.email.trim()) newErrors.email = true;
    if (!formData.rol) newErrors.rol = true;
    if (!formData.bolum) newErrors.bolum = true;
    if (!formData.durum) newErrors.durum = true;

    const emailAlreadyExists = users.some(
      (user) =>
        user.email?.toLocaleLowerCase("tr-TR").trim() === normalizedEmail &&
        user.id !== editingId
    );

    if (emailAlreadyExists) {
      newErrors.email = true;
      alert(
        "Bu e-posta adresi zaten kayıtlı. Aynı e-posta ile ikinci kullanıcı eklenemez."
      );
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    const preparedUser = {
      ...formData,
      adSoyad: toTitleCase(formData.adSoyad),
      email: formData.email.toLocaleLowerCase("tr-TR").trim(),
    };

    try {
      if (editingId) {
        const updatedUser = await updateUser(editingId, preparedUser);

        setUsers((prev) =>
          prev.map((user) => (user.id === editingId ? updatedUser : user))
        );
      } else {
        const createdUser = await createUser(preparedUser);
        setUsers((prev) => [...prev, createdUser]);
      }

      closeModal();
    } catch (error) {
      console.error(error);
      alert("Kullanıcı kaydedilemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Bu kullanıcıyı silmek istediğinize emin misiniz?"
    );

    if (!confirmDelete) return;

    try {
      await deleteUser(id);
      setUsers((prev) => prev.filter((user) => user.id !== id));
    } catch (error) {
      console.error(error);
      alert("Kullanıcı silinemedi. Backend çalışıyor mu kontrol et.");
    }
  };

  return (
    <div className="page">
      <div className="page-header-row">
        <div>
          <h1>Kullanıcı Listesi - Rol Tanımlama</h1>
          <p>Kullanıcı, rol, bölüm ve aktiflik durumu yönetimi</p>
        </div>

        <button className="primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          Yeni Kullanıcı Ekle
        </button>
      </div>

      <div className="filter-row">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Kullanıcı ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="">Rol Seçin</option>
          {roller.map((rol) => (
            <option key={rol} value={rol}>
              {rol}
            </option>
          ))}
        </select>

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
        >
          <option value="">Bölüm Seçin</option>
          {bolumler.map((bolum) => (
            <option key={bolum} value={bolum}>
              {bolum}
            </option>
          ))}
        </select>
      </div>

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>No</th>
              <th>Ad Soyad</th>
              <th>E-posta</th>
              <th>Rol</th>
              <th>Bölüm</th>
              <th>Durum</th>
              <th>Aksiyonlar</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="empty-table">
                  Kullanıcılar yükleniyor...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="7" className="empty-table">
                  Henüz kullanıcı kaydı bulunmuyor.
                </td>
              </tr>
            ) : (
              filteredUsers.map((user, index) => (
                <tr key={user.id}>
                  <td>{index + 1}</td>
                  <td>{user.adSoyad}</td>
                  <td>{user.email}</td>
                  <td>{user.rol}</td>
                  <td>{user.bolum}</td>
                  <td>
                    <span
                      className={
                        user.durum === "Aktif"
                          ? "status-badge active"
                          : "status-badge passive"
                      }
                    >
                      {user.durum}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="icon-btn edit"
                        onClick={() => openEditModal(user)}
                        title="Düzenle"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        className="icon-btn delete"
                        onClick={() => handleDelete(user.id)}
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

      {showModal && (
        <div className="modal-backdrop">
          <div className="form-modal">
            <div className="modal-header">
              <h2>
                {editingId ? "Kullanıcıyı Düzenle" : "Yeni Kullanıcı Ekle"}
              </h2>

              <button className="close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>
                  İsim Soyisim
                  {errors.adSoyad && <span className="required-mark">!</span>}
                </label>
                <input
                  type="text"
                  placeholder="İsim soyisim girin"
                  value={formData.adSoyad}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      adSoyad: e.target.value,
                    })
                  }
                  className={errors.adSoyad ? "input-error" : ""}
                />
              </div>

              <div className="form-group">
                <label>
                  E-posta
                  {errors.email && <span className="required-mark">!</span>}
                </label>
                <input
                  type="email"
                  placeholder="ornek@mudek.edu.tr"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      email: e.target.value.toLocaleLowerCase("tr-TR"),
                    })
                  }
                  className={errors.email ? "input-error" : ""}
                />
              </div>

              <div className="form-group">
                <label>
                  Rol
                  {errors.rol && <span className="required-mark">!</span>}
                </label>
                <select
                  value={formData.rol}
                  onChange={(e) =>
                    setFormData({ ...formData, rol: e.target.value })
                  }
                  className={errors.rol ? "input-error" : ""}
                >
                  <option value="">Rol seçin</option>
                  {roller.map((rol) => (
                    <option key={rol} value={rol}>
                      {rol}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>
                  Bölüm
                  {errors.bolum && <span className="required-mark">!</span>}
                </label>
                <select
                  value={formData.bolum}
                  onChange={(e) =>
                    setFormData({ ...formData, bolum: e.target.value })
                  }
                  className={errors.bolum ? "input-error" : ""}
                >
                  <option value="">Bölüm seçin</option>
                  {bolumler.map((bolum) => (
                    <option key={bolum} value={bolum}>
                      {bolum}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group full">
                <label>
                  Durum
                  {errors.durum && <span className="required-mark">!</span>}
                </label>

                <div className="status-select-row">
                  <button
                    type="button"
                    className={
                      formData.durum === "Aktif"
                        ? "status-choice active selected"
                        : "status-choice active"
                    }
                    onClick={() => setFormData({ ...formData, durum: "Aktif" })}
                  >
                    Aktif
                  </button>

                  <button
                    type="button"
                    className={
                      formData.durum === "Pasif"
                        ? "status-choice passive selected"
                        : "status-choice passive"
                    }
                    onClick={() => setFormData({ ...formData, durum: "Pasif" })}
                  >
                    Pasif
                  </button>
                </div>

                <small className="form-hint">
                  Pasif kullanıcılar ileride sisteme giriş yapamayacak şekilde
                  sınırlandırılacaktır.
                </small>
              </div>
            </div>

            <div className="modal-actions">
              <button className="secondary-btn" onClick={closeModal}>
                İptal
              </button>

              <button className="primary-btn" onClick={handleSave}>
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default KullaniciListesi;