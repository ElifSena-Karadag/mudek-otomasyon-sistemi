import {
  LayoutDashboard,
  BookOpen,
  UsersRound,
  Table2,
  ClipboardCheck,
  Target,
  Archive,
  BarChart3,
  FileText,
  RefreshCw,
  FileClock,
  LogOut,
  UserCircle,
  Activity,
  AlertTriangle,
  TrendingUp,
  UserCheck,
  CalendarCheck,
  GraduationCap,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";
import { useState } from "react";

function BolumSidebar() {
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
            <span>Bölüm Paneli</span>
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
              : "BK"}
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
          <NavLink to="/bolum-koordinatoru/dashboard" className="sidebar-link">
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/bolum-koordinatoru/akademik-izleme" className="sidebar-link">
  <Activity size={18} />
  <span>Akademik İzleme Merkezi</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/akademik-uyarilar" className="sidebar-link">
  <AlertTriangle size={18} />
  <span>Akademik Uyarılar</span>
          </NavLink>

        

          <NavLink to="/bolum-koordinatoru/ogretim-elemani-surec" className="sidebar-link">
  <UserCheck size={18} />
  <span>Öğretim Elemanı Süreç Takibi</span>
          </NavLink>

          
          <NavLink to="/bolum-koordinatoru/dersler" className="sidebar-link">
            <BookOpen size={18} />
            <span>Dersler - Hoca Atamaları</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/ogrenciler" className="sidebar-link">
            <UsersRound size={18} />
            <span>Öğrenciler</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/ders-pc-matrisi" className="sidebar-link">
            <Table2 size={18} />
            <span>Ders - PÇ Matrisi</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/program-ciktilari" className="sidebar-link">
            <ClipboardCheck size={18} />
            <span>Program Çıktıları</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/basari-hedefleri" className="sidebar-link">
            <Target size={18} />
            <span>Başarı Hedefleri</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/kanit-arsivi" className="sidebar-link">
            <Archive size={18} />
            <span>Kanıt Dosyası Arşivi</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/donem-sonu-raporu" className="sidebar-link">
            <BarChart3 size={18} />
            <span>Dönem Sonu Başarı Raporu</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/surekli-iyilestirme" className="sidebar-link">
            <RefreshCw size={18} />
            <span>Sürekli İyileştirme</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/olcut-3-raporu" className="sidebar-link">
            <FileText size={18} />
            <span>Ölçüt-3 Raporu</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/ogrenci-karnesi" className="sidebar-link">
            <GraduationCap size={18} />
            <span>Öğrenci Karnesi</span>
          </NavLink>

          <NavLink to="/bolum-koordinatoru/log-kayitlari" className="sidebar-link">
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

export default BolumSidebar;
