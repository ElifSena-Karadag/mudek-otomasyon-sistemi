import { useMemo, useState } from "react";
import { Eye, X } from "lucide-react";
import { programCiktilari } from "../data/programCiktilari";
import { useMudek } from "../context/MudekContext";

function PcTanimlari() {
  const { courses } = useMudek();
  const [selectedPc, setSelectedPc] = useState(null);

  const pcStats = useMemo(() => {
    return programCiktilari.map((pc) => {
      const contributingCourses = courses.filter((course) =>
        (course.degerlendirmeler || []).some((ev) =>
          (ev.sorular || []).some((q) =>
            (q.pcKatkilari || []).some((p) => p.kod === pc.kod)
          )
        )
      );

      const allOrtalmalar = contributingCourses.flatMap((course) =>
        (course.degerlendirmeler || []).flatMap((ev) =>
          (ev.sorular || [])
            .filter((q) => (q.pcKatkilari || []).some((p) => p.kod === pc.kod))
            .map((q) => Number(q.ortalama))
            .filter((v) => !isNaN(v) && v > 0)
        )
      );

      const basari =
        allOrtalmalar.length > 0
          ? Math.round(
              allOrtalmalar.reduce((s, v) => s + v, 0) / allOrtalmalar.length
            )
          : null;

      return {
        kod: pc.kod,
        basari,
        dersCount: contributingCourses.length,
      };
    });
  }, [courses]);

  return (
    <div className="page">
      <div className="page-header-row">
        <div>
          <h1>Program Çıktıları</h1>
          <p>MÜDEK kapsamında sabit 11 program çıktısı görüntülenir.</p>
        </div>
      </div>

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>PÇ Kodu</th>
              <th>Tanım Özeti</th>
              <th>Açıklama</th>
              <th>Başarı</th>
              <th>Ders Sayısı</th>
            </tr>
          </thead>

          <tbody>
            {programCiktilari.map((pc, i) => {
              const stat = pcStats[i];
              return (
                <tr key={pc.kod}>
                  <td>{pc.kod}</td>
                  <td>{pc.ozet}</td>
                  <td>
                    <button
                      className="text-detail-btn"
                      onClick={() => setSelectedPc(pc)}
                    >
                      <span>{pc.aciklama}</span>
                      <Eye size={16} />
                    </button>
                  </td>
                  <td className="auto-value">
                    {stat?.basari != null ? `%${stat.basari}` : "Hesaplanacak"}
                  </td>
                  <td className="auto-value">
                    {stat?.dersCount > 0 ? stat.dersCount : "Hesaplanacak"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedPc && (
        <div className="modal-backdrop">
          <div className="detail-modal">
            <div className="modal-header">
              <h2>
                {selectedPc.kod} - {selectedPc.ozet}
              </h2>
              <button className="close-btn" onClick={() => setSelectedPc(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="detail-modal-body">
              <p>{selectedPc.aciklama}</p>
            </div>
            <div className="modal-actions">
              <button className="primary-btn" onClick={() => setSelectedPc(null)}>
                Tamam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PcTanimlari;
