import { useMemo, useState } from "react";
import { Search, FileClock } from "lucide-react";
import { useMudek } from "../context/MudekContext";

function LogKayitlari({ scope = "admin" }) {
  const { logs, courses, currentUser } = useMudek();

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [operationFilter, setOperationFilter] = useState("");

  const pageInfo = {
    admin: {
      title: "Log Kayıtları",
      description:
        "Sistemde yapılan tüm işlemler bu sayfadan görüntülenir. Kayıtlara müdahale edilemez.",
    },
    bolum: {
      title: "Bölüm Log Kayıtları",
      description:
        "Bölüm koordinatörünün kendi bölümü, dersleri ve ilgili işlem kayıtları görüntülenir.",
    },
    hoca: {
      title: "Ders Hocası Log Kayıtları",
      description:
        "Ders hocasının kendisi ve sorumlu olduğu derslerle ilgili işlem kayıtları görüntülenir.",
    },
  };

  // Scope filtresi — rol/işlem filtresinden bağımsız
  const scopedLogs = useMemo(() => {
    const teacherCourseKeys = courses
      .filter((c) => c.hoca === currentUser?.adSoyad)
      .map((c) => `${c.dersKodu}-${c.dersAdi}`);

    return logs.filter((log) => {
      if (currentUser?.rol === "Süper Admin") return true;
      if (currentUser?.rol === "Bölüm Koordinatörü") return log.bolum === currentUser?.bolum;
      if (currentUser?.rol === "Ders Hocası") {
        const key = `${log.dersKodu}-${log.dersAdi}`;
        return log.yapanKisi === currentUser?.adSoyad || teacherCourseKeys.includes(key);
      }
      return false;
    });
  }, [logs, courses, currentUser]);

  // Dropdown seçenekleri scope'dan gelir — filtre seçince kaybolmaz
  const uniqueRoles = useMemo(
    () => [...new Set(scopedLogs.map((l) => l.rol).filter(Boolean))],
    [scopedLogs]
  );

  const uniqueOperations = useMemo(
    () => [...new Set(scopedLogs.map((l) => l.islemTuru).filter(Boolean))],
    [scopedLogs]
  );

  // Arama + rol + işlem filtresi scopedLogs üzerinde çalışır
  const filteredLogs = useMemo(() => {
    const sv = searchTerm.toLowerCase();
    return scopedLogs.filter((log) => {
      const searchMatch = !sv ||
        log.islem?.toLowerCase().includes(sv) ||
        log.islemTuru?.toLowerCase().includes(sv) ||
        log.yapanKisi?.toLowerCase().includes(sv) ||
        log.rol?.toLowerCase().includes(sv) ||
        log.dersKodu?.toLowerCase().includes(sv) ||
        log.dersAdi?.toLowerCase().includes(sv) ||
        log.bolum?.toLowerCase().includes(sv);

      const roleMatch = !roleFilter || log.rol === roleFilter;
      const operationMatch = !operationFilter || log.islemTuru === operationFilter;

      return searchMatch && roleMatch && operationMatch;
    });
  }, [scopedLogs, searchTerm, roleFilter, operationFilter]);

  return (
    <div className="page">
      <div className="page-header">
        <h1>{pageInfo[scope].title}</h1>
        <p>{pageInfo[scope].description}</p>
      </div>

      <div className="filter-row">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="İşlem, kişi, rol, ders veya bölüm ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="">Rol Seçin</option>
          {uniqueRoles.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>

        <select
          value={operationFilter}
          onChange={(e) => setOperationFilter(e.target.value)}
        >
          <option value="">İşlem Türü Seçin</option>
          {uniqueOperations.map((operation) => (
            <option key={operation} value={operation}>
              {operation}
            </option>
          ))}
        </select>
      </div>

      <div className="table-card">
        <div className="log-table-title">
          <div>
            <FileClock size={20} />
            <h2>İşlem Geçmişi</h2>
          </div>

          <span>Müdahale edilemez kayıt alanı</span>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>No</th>
              <th>İşlem</th>
              <th>İşlem Türü</th>
              <th>Yapan Kişi</th>
              <th>Rol</th>
              <th>Bölüm</th>
              <th>Ders</th>
              <th>Tarih / Saat</th>
            </tr>
          </thead>

          <tbody>
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-table">
                  Henüz log kaydı bulunmuyor.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log, index) => (
                <tr key={log.id}>
                  <td>{index + 1}</td>
                  <td>{log.islem}</td>
                  <td>{log.islemTuru}</td>
                  <td>{log.yapanKisi}</td>
                  <td>{log.rol}</td>
                  <td>{log.bolum || "-"}</td>
                  <td>
                    {log.dersKodu || log.dersAdi
                      ? `${log.dersKodu || ""} ${log.dersAdi || ""}`
                      : "-"}
                  </td>
                  <td>{log.tarihSaat}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default LogKayitlari;