import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  ClipboardCheck,
  ListChecks,
  GitCompare,
  PenLine,
  BarChart3,
  Archive,
  LogOut,
  UserCircle,
  GraduationCap,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";
import { useState } from "react";

function DersHocasiSidebar() {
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
            <span>Ders Hocası Paneli</span>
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
              : "DH"}
          </div>

          <div>
            <p>Hoşgeldiniz,</p>

            <strong>{currentUser?.adSoyad}</strong>

            <span className="sidebar-role-text">
              {currentUser?.rol}
            </span>
          </div>
        </div>

        <nav className="sidebar-menu">
          <NavLink to="/ders-hocasi/dashboard" className="sidebar-link">
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink to="/ders-hocasi/derslerim" className="sidebar-link">
            <BookOpen size={18} />
            <span>Derslerim</span>
          </NavLink>

          <NavLink to="/ders-hocasi/olcme-degerlendirme" className="sidebar-link">
            <ClipboardList size={18} />
            <span>Ölçme ve Değerlendirme</span>
          </NavLink>

          <NavLink to="/ders-hocasi/program-ciktilari" className="sidebar-link">
            <ClipboardCheck size={18} />
            <span>Program Çıktıları</span>
          </NavLink>

          <NavLink to="/ders-hocasi/ders-ciktilari" className="sidebar-link">
            <ListChecks size={18} />
            <span>Ders Çıktıları</span>
          </NavLink>

          <NavLink to="/ders-hocasi/soru-pc" className="sidebar-link">
            <GitCompare size={18} />
            <span>Soru ↔ PÇ</span>
          </NavLink>

          <NavLink to="/ders-hocasi/not-girisi" className="sidebar-link">
            <PenLine size={18} />
            <span>Not Girişi</span>
          </NavLink>

          <NavLink to="/ders-hocasi/ders-basari-analizi" className="sidebar-link">
            <BarChart3 size={18} />
            <span>Ders Başarı Analizi</span>
          </NavLink>

          <NavLink to="/ders-hocasi/kanit-dosyalari" className="sidebar-link">
            <Archive size={18} />
            <span>Kanıt Dosyaları</span>
          </NavLink>
       
         <NavLink to="/ders-hocasi/ders-bazli-olcut-3" className="sidebar-link">
  <BarChart3 size={18} />
  <span>Ders Bazlı Ölçüt-3</span>
         </NavLink>

          <NavLink to="/ders-hocasi/ogrenci-karnesi" className="sidebar-link">
            <GraduationCap size={18} />
            <span>Öğrenci Karnesi</span>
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

export default DersHocasiSidebar;