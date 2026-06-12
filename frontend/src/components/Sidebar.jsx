import {
  LayoutDashboard,
  Users,
  Building2,
  BookOpen,
  ClipboardCheck,
  Target,
  FileClock,
  LogOut,
  UserCircle,
  Activity,
  AlertTriangle,
  FileText,
  FolderArchive,
  BarChart3,
  GraduationCap,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";
import { useState } from "react";

function Sidebar() {
  const navigate = useNavigate();

  const { currentUser, logout } = useMudek();

  const [showProfile, setShowProfile] = useState(false);

  return (
    <>
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">★</div>

          <div>
            <h2>MÜDEK</h2>
            <span>Yönetim Sistemi</span>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">
            {currentUser?.adSoyad
              ? currentUser.adSoyad
                  .split(" ")
                  .map((word) => word[0])
                  .join("")
                  .slice(0, 2)
                  .toLocaleUpperCase("tr-TR")
              : "SA"}
          </div>

          <div>
            <p>Hoşgeldiniz,</p>

            <strong>
              {currentUser?.rol === "Süper Admin"
                ? "Süper Admin"
                : currentUser?.adSoyad || "Kullanıcı"}
            </strong>

            <span className="sidebar-role-text">
              {currentUser?.rol}
            </span>
          </div>
        </div>

        <nav className="sidebar-menu">
          <NavLink to="/admin/dashboard" className="sidebar-link">
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink to="/admin/sistem-durum-merkezi" className="sidebar-link">
  <Activity size={18} />
  <span>Sistem Durum Merkezi</span>
          </NavLink>

          <NavLink to="/admin/akademik-uyarilar" className="sidebar-link">
  <AlertTriangle size={18} />
  <span>Akademik Uyarılar</span>
          </NavLink>

          <NavLink to="/admin/kullanici-listesi" className="sidebar-link">
            <Users size={18} />
            <span>Kullanıcı Listesi - Rol Tanımlama</span>
          </NavLink>

          <NavLink to="/admin/fakulte-bolum" className="sidebar-link">
            <Building2 size={18} />
            <span>Fakülte Bölüm Bilgileri - PEO</span>
          </NavLink>

          <NavLink to="/admin/dersler" className="sidebar-link">
            <BookOpen size={18} />
            <span>Dersler - Öğrenciler</span>
          </NavLink>

          <NavLink to="/admin/pc-tanimlari" className="sidebar-link">
            <ClipboardCheck size={18} />
            <span>Program Çıktıları</span>
          </NavLink>

          <NavLink to="/admin/basari-hedefleri" className="sidebar-link">
            <Target size={18} />
            <span>Başarı Hedefleri</span>
          </NavLink>

            <NavLink to="/admin/rapor-merkezi" className="sidebar-link">
  <FileText size={18} />
  <span>Rapor Merkezi</span>
</NavLink>

<NavLink to="/admin/merkezi-kanit-dosyalari" className="sidebar-link">
  <FolderArchive size={18} />
  <span>Merkezi Kanıt Dosyaları</span>
</NavLink>

<NavLink to="/admin/genel-akademik-analiz" className="sidebar-link">
  <BarChart3 size={18} />
  <span>Genel Akademik Analiz</span>
</NavLink>        

          <NavLink to="/admin/ogrenci-karnesi" className="sidebar-link">
            <GraduationCap size={18} />
            <span>Öğrenci Karnesi</span>
          </NavLink>

          <NavLink to="/admin/log-kayitlari" className="sidebar-link">
            <FileClock size={18} />
            <span>Log Kayıtları</span>
          </NavLink>
        </nav>

        <div className="sidebar-bottom">
          <button
            className="sidebar-bottom-link logout-btn"
            onClick={() => setShowProfile(true)}
          >
            <UserCircle size={18} />
            <span>Profilim</span>
          </button>

          <button
            className="sidebar-bottom-link logout-btn"
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            <LogOut size={18} />
            <span>Çıkış Yap</span>
          </button>
        </div>
      </aside>

      {showProfile && (
        <div className="modal-backdrop">
          <div className="profile-modal">
            <h2>Profil Bilgileri</h2>

            <div className="profile-info-row">
              <span>Ad Soyad</span>
              <strong>{currentUser?.adSoyad}</strong>
            </div>

            <div className="profile-info-row">
              <span>E-posta</span>
              <strong>{currentUser?.email}</strong>
            </div>

            <div className="profile-info-row">
              <span>Rol</span>
              <strong>{currentUser?.rol}</strong>
            </div>

            <div className="profile-info-row">
              <span>Bölüm</span>
              <strong>{currentUser?.bolum || "-"}</strong>
            </div>

            <div className="modal-actions">
              <button
                className="primary-btn"
                onClick={() => setShowProfile(false)}
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Sidebar;
