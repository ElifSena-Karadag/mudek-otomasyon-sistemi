import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import BolumSidebar from "./components/BolumSidebar";
import DersHocasiSidebar from "./components/DersHocasiSidebar";

import { MudekProvider } from "./context/MudekContext";

import LoginPage from "./pages/LoginPage";

import DashboardPage from "./pages/DashboardPage";
import KullaniciListesi from "./pages/KullaniciListesi";
import FakulteBolum from "./pages/FakulteBolum";
import Dersler from "./pages/Dersler";
import PcTanimlari from "./pages/PcTanimlari";
import BasariHedefleri from "./pages/BasariHedefleri";
import LogKayitlari from "./pages/LogKayitlari";

import SistemDurumMerkezi from "./pages/SistemDurumMerkezi";
import AkademikUyarilar from "./pages/AkademikUyarilar";
import RaporMerkezi from "./pages/RaporMerkezi";
import MerkeziKanitDosyalari from "./pages/MerkeziKanitDosyalari";
import GenelAkademikAnaliz from "./pages/GenelAkademikAnaliz";

import BolumKoordinatoruDashboard from "./pages/BolumKoordinatoruDashboard";
import BolumPlaceholderPage from "./pages/BolumPlaceholderPage";
import BolumDerslerHocaAtamalari from "./pages/BolumDerslerHocaAtamalari";
import BolumOgrenciler from "./pages/BolumOgrenciler";
import DersPcMatrisi from "./pages/DersPcMatrisi";
import KanitDosyasiArsivi from "./pages/KanitDosyasiArsivi";
import DonemSonuBasariRaporu from "./pages/DonemSonuBasariRaporu";
import PukoPage from "./pages/PukoPage";

import BolumAkademikIzlemeMerkezi from "./pages/BolumAkademikIzlemeMerkezi";
import BolumAkademikUyarilar from "./pages/BolumAkademikUyarilar";

import BolumOgretimElemaniSurecTakibi from "./pages/BolumOgretimElemaniSurecTakibi";

import DersHocasiDashboard from "./pages/DersHocasiDashboard";
import Derslerim from "./pages/Derslerim";
import OlcmeDegerlendirme from "./pages/OlcmeDegerlendirme";
import DersCiktilari from "./pages/DersCiktilari";
import SoruPcEsleme from "./pages/SoruPcEsleme";
import NotGirisi from "./pages/NotGirisi";
import KanitDosyalari from "./pages/KanitDosyalari";
import DersBasariAnalizi from "./pages/DersBasariAnalizi";
import DersBazliOlcut3Analizi from "./pages/DersBazliOlcut3Analizi";
import BolumOlcut3Raporu from "./pages/BolumOlcut3Raporu";
import OgrenciKarnesi from "./pages/OgrenciKarnesi";
import "./App.css";

function AdminLayout() {
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="dashboard" replace />} />

          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="sistem-durum-merkezi" element={<SistemDurumMerkezi />} />
          <Route path="akademik-uyarilar" element={<AkademikUyarilar />} />

          <Route path="kullanici-listesi" element={<KullaniciListesi />} />
          <Route path="fakulte-bolum" element={<FakulteBolum />} />
          <Route path="dersler" element={<Dersler />} />
          <Route path="pc-tanimlari" element={<PcTanimlari />} />
          <Route path="basari-hedefleri" element={<BasariHedefleri />} />

          <Route path="rapor-merkezi" element={<RaporMerkezi />} />
          <Route
            path="merkezi-kanit-dosyalari"
            element={<MerkeziKanitDosyalari />}
          />
          <Route
            path="genel-akademik-analiz"
            element={<GenelAkademikAnaliz />}
          />

          <Route path="ogrenci-karnesi" element={<OgrenciKarnesi />} />

          <Route path="log-kayitlari" element={<LogKayitlari scope="admin" />} />

          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function BolumKoordinatoruLayout() {
  return (
    <div className="app-layout">
      <BolumSidebar />

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="dashboard" replace />} />

          <Route path="dashboard" element={<BolumKoordinatoruDashboard />} />
          <Route
            path="akademik-izleme"
            element={<BolumAkademikIzlemeMerkezi />}
          />
          <Route
            path="akademik-uyarilar"
            element={<BolumAkademikUyarilar />}
          />
         
          <Route
            path="ogretim-elemani-surec"
            element={<BolumOgretimElemaniSurecTakibi />}
          />
        

          <Route path="dersler" element={<BolumDerslerHocaAtamalari />} />
          <Route path="ogrenciler" element={<BolumOgrenciler />} />
          <Route path="ders-pc-matrisi" element={<DersPcMatrisi />} />
          <Route path="program-ciktilari" element={<PcTanimlari />} />
          <Route path="basari-hedefleri" element={<BasariHedefleri />} />

          <Route path="kanit-arsivi" element={<KanitDosyasiArsivi />} />
          <Route path="donem-sonu-raporu" element={<DonemSonuBasariRaporu />} />
          <Route path="surekli-iyilestirme" element={<PukoPage />} />


          <Route path="kanit-arsivi" element={<KanitDosyasiArsivi />} />
          <Route
            path="donem-sonu-raporu"
            element={<DonemSonuBasariRaporu />}
          />

          <Route path="olcut-3-raporu" element={<BolumOlcut3Raporu />} />
          <Route path="ogrenci-karnesi" element={<OgrenciKarnesi />} />

          <Route path="log-kayitlari" element={<LogKayitlari scope="bolum" />} />

          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function DersHocasiLayout() {
  return (
    <div className="app-layout">
      <DersHocasiSidebar />

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="dashboard" replace />} />

          <Route path="dashboard" element={<DersHocasiDashboard />} />
          <Route path="derslerim" element={<Derslerim />} />
          <Route path="olcme-degerlendirme" element={<OlcmeDegerlendirme />} />
          <Route path="program-ciktilari" element={<PcTanimlari />} />
          <Route path="ders-ciktilari" element={<DersCiktilari />} />
          <Route path="soru-pc" element={<SoruPcEsleme />} />
          <Route path="not-girisi" element={<NotGirisi />} />
          <Route path="ders-basari-analizi" element={<DersBasariAnalizi />} />
          <Route path="kanit-dosyalari" element={<KanitDosyalari />} />
          <Route
  path="ders-bazli-olcut-3"
  element={<DersBazliOlcut3Analizi />}
/>
          <Route path="ogrenci-karnesi" element={<OgrenciKarnesi />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <MudekProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />

          <Route path="/admin/*" element={<AdminLayout />} />
          <Route
            path="/bolum-koordinatoru/*"
            element={<BolumKoordinatoruLayout />}
          />
          <Route path="/ders-hocasi/*" element={<DersHocasiLayout />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </MudekProvider>
  );
}

export default App;
