import {
  BarChart3,
  Target,
  AlertTriangle,
  BookOpen,
  FileQuestion,
  Eye,
  X,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import { useMudek } from "../context/MudekContext";
import { programCiktilari } from "../data/programCiktilari";
import { getCourseAssessments, getStudentQuestionScores } from "../services/api";

function BolumOlcut3Raporu() {
  const { courses, currentUser } = useMudek();
  const [selectedPc, setSelectedPc] = useState(null);
  const [liveQuestions, setLiveQuestions] = useState([]);

  const bolumCourses = useMemo(() => {
    return courses.filter((course) => course.bolum === currentUser?.bolum);
  }, [courses, currentUser]);

  useEffect(() => {
    if (bolumCourses.length === 0) return;
    async function loadLive() {
      const all = [];
      for (const course of bolumCourses) {
        try {
          const assessments = await getCourseAssessments(course.id) || [];
          for (const a of assessments) {
            const scores = await getStudentQuestionScores(a.id) || [];
            const byQ = {};
            scores.forEach((s) => {
              const qid = String(s.questionPcMappingId);
              if (!byQ[qid]) byQ[qid] = [];
              byQ[qid].push(Number(s.score));
            });
            (a.sorular || []).forEach((q, idx) => {
              const qs = byQ[String(q.id)] || [];
              const avg = qs.length > 0 ? qs.reduce((a, b) => a + b, 0) / qs.length : Number(q.ortalama) || 0;
              const sr = q.maxPuan > 0 ? (avg / q.maxPuan) * 100 : 0;
              all.push({ ...q, evaluationName: a.ad, questionNumber: idx + 1, course, successRate: sr, ortalama: avg });
            });
          }
        } catch (_) {}
      }
      setLiveQuestions(all);
    }
    loadLive();
  }, [bolumCourses.map(c => c.id).join(",")]);

  const getQuestions = (course) => {
    return (course.degerlendirmeler || []).flatMap((evaluation) =>
      (evaluation.sorular || []).map((question, index) => ({
        ...question,
        evaluationName: evaluation.ad,
        questionNumber: index + 1,
        course,
      }))
    );
  };

  const getQuestionAverage = (question) => {
    // live data varsa successRate, yoksa ortalama
    const value = question.successRate != null ? Number(question.successRate) : Number(question.ortalama);
    return Number.isNaN(value) ? 0 : value;
  };

  const allQuestions = liveQuestions.length > 0
    ? liveQuestions
    : bolumCourses.flatMap(getQuestions);

  const measuredQuestions = allQuestions.filter(
    (question) => (question.pcKatkilari || []).length > 0
  );

  const pcReport = programCiktilari.map((pc) => {
    const relatedQuestions = measuredQuestions.filter((question) =>
      (question.pcKatkilari || []).some((item) => item.kod === pc.kod)
    );

    const relatedCourses = [
      ...new Map(
        relatedQuestions.map((question) => [question.course.id, question.course])
      ).values(),
    ];

    const success =
      relatedQuestions.length === 0
        ? 0
        : Math.round(
            relatedQuestions.reduce(
              (sum, question) => sum + getQuestionAverage(question),
              0
            ) / relatedQuestions.length
          );

    return {
      kod: pc.kod,
      ozet: pc.ozet,
      aciklama: pc.aciklama || pc.ozet,
      success,
      target: 60,
      relatedCourses,
      relatedQuestions,
      status:
        success >= 80
          ? "Başarılı"
          : success >= 60
          ? "Takip Edilmeli"
          : "Riskli",
    };
  });

  const measuredPc = pcReport.filter((pc) => pc.relatedQuestions.length > 0);
  const riskyPc = measuredPc.filter((pc) => pc.success < pc.target);
  const successfulPc = measuredPc.filter((pc) => pc.success >= pc.target);

  const averagePcSuccess =
    measuredPc.length === 0
      ? 0
      : Math.round(
          measuredPc.reduce((sum, pc) => sum + pc.success, 0) / measuredPc.length
        );

  const courseContribution = bolumCourses.map((course) => {
    const questions = getQuestions(course);
    const pcs = [
      ...new Set(
        questions.flatMap((question) =>
          (question.pcKatkilari || []).map((pc) => pc.kod)
        )
      ),
    ];

    const average =
      questions.length === 0
        ? 0
        : Math.round(
            questions.reduce((sum, question) => sum + getQuestionAverage(question), 0) /
              questions.length
          );

    const risky = pcReport
      .filter(
        (pc) =>
          pcs.includes(pc.kod) &&
          pc.success > 0 &&
          pc.success < pc.target
      )
      .map((pc) => pc.kod);

    return {
      course,
      pcs,
      questionCount: questions.length,
      average,
      risky,
    };
  });

  const missingWarnings = [
    ...bolumCourses
      .filter((course) =>
        (course.degerlendirmeler || []).some(
          (evaluation) => (evaluation.kanitDosyalari || []).length === 0
        )
      )
      .map((course) => `${course.dersKodu} dersinde kanıt dosyası eksik.`),

    ...bolumCourses
      .filter((course) =>
        getQuestions(course).some((question) => {
          const total = (question.pcKatkilari || []).reduce(
            (sum, pc) => sum + Number(pc.yuzde || 0),
            0
          );

          return total !== 100;
        })
      )
      .map((course) => `${course.dersKodu} dersinde Soru-PÇ eşleştirmesi eksik veya hatalı.`),

    ...pcReport
      .filter((pc) => pc.relatedCourses.length === 1)
      .map((pc) => `${pc.kod} yalnızca 1 ders tarafından ölçülmüş.`),
  ];


  const getStatusClass = (success) => {
    if (success >= 80) return "success";
    if (success >= 60) return "warning";
    return "danger";
  };

  return (
    <div className="page bolum-olcut-page">
      <div className="bolum-olcut-header">
        <div className="page-header">
          <div className="page-header-line"></div>

          <div className="page-header-content">
            <h1>Ölçüt-3 Raporu</h1>
            <p>
              Program çıktılarının başarı durumu, ders katkıları, soru bazlı
              ölçümler ve sürekli iyileştirme kararları bu raporda izlenir.
            </p>
          </div>
        </div>

        <div className="olcut-actions">
        </div>
      </div>

      <div className="olcut-summary-grid">
        <div className="olcut-card">
          <BarChart3 size={25} />
          <span>Ortalama PÇ Başarısı</span>
          <strong>%{averagePcSuccess}</strong>
          <small>Bölüm geneli program çıktısı ortalaması</small>
        </div>

        <div className="olcut-card success">
          <Target size={25} />
          <span>Hedefi Geçen PÇ</span>
          <strong>
            {successfulPc.length} / {programCiktilari.length}
          </strong>
          <small>Başarı hedefini sağlayan çıktılar</small>
        </div>

        <div className="olcut-card danger">
          <AlertTriangle size={25} />
          <span>Riskli PÇ</span>
          <strong>{riskyPc.length}</strong>
          <small>Hedef altında kalan çıktılar</small>
        </div>

        <div className="olcut-card">
          <BookOpen size={25} />
          <span>Ölçülen Ders Sayısı</span>
          <strong>{bolumCourses.length}</strong>
          <small>PÇ ölçümüne katkı veren dersler</small>
        </div>

        <div className="olcut-card">
          <FileQuestion size={25} />
          <span>Ölçülen Soru Sayısı</span>
          <strong>{measuredQuestions.length}</strong>
          <small>Soru bazlı PÇ ölçümleri</small>
        </div>

        <div className="olcut-card warning">
          <AlertTriangle size={25} />
          <span>Eksik Ölçüm Bulunan Ders</span>
          <strong>{missingWarnings.length}</strong>
          <small>Kontrol edilmesi gereken eksikler</small>
        </div>
      </div>

      <div className="olcut-main-grid">
        <div className="olcut-panel">
          <div className="panel-title">
            <h2>Program Çıktısı Başarı Dağılımı</h2>
            <span>Başarı hedefi: %60</span>
          </div>

          <div className="olcut-pc-bars">
            {pcReport.map((pc) => (
              <div key={pc.kod}>
                <div>
                  <strong>{pc.kod}</strong>
                  <span>%{pc.success}</span>
                </div>

                <div className="pc-bar-track">
                  <i
                    className={getStatusClass(pc.success)}
                    style={{ width: `${pc.success}%` }}
                  ></i>
                </div>
              </div>
            ))}
          </div>

          <div className="olcut-comment-box">
            {riskyPc.length > 0
              ? `${riskyPc.map((pc) => pc.kod).join(", ")} başarı hedefinin altında kalmıştır.`
              : "Tüm ölçülen program çıktıları başarı hedefini sağlamıştır."}
          </div>
        </div>

        <div className="olcut-panel">
          <div className="panel-title">
            <h2>Riskli Program Çıktıları</h2>
          </div>

          <div className="olcut-risk-list">
            {riskyPc.length === 0 ? (
              <p className="dashboard-empty-text">Riskli PÇ bulunmuyor.</p>
            ) : (
              riskyPc.map((pc) => (
                <div key={pc.kod}>
                  <strong>{pc.kod} — Riskli</strong>
                  <span>
                    Başarı: %{pc.success} / Hedef: %{pc.target}
                  </span>
                  <p>Fark: -%{pc.target - pc.success}</p>
                  <p>Sebep: İlgili sorularda başarı hedef altında.</p>
                  <button onClick={() => setSelectedPc(pc)}>Detay Gör</button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="olcut-panel">
        <div className="panel-title">
          <h2>Program Çıktısı Değerlendirme Tablosu</h2>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>PÇ</th>
              <th>Kısa Açıklama</th>
              <th>Başarı</th>
              <th>Hedef</th>
              <th>Ölçen Ders</th>
              <th>Ölçen Soru</th>
              <th>Durum</th>
              <th>İşlem</th>
            </tr>
          </thead>

          <tbody>
            {pcReport.map((pc) => (
              <tr key={pc.kod}>
                <td>{pc.kod}</td>
                <td>{pc.ozet}</td>
                <td>%{pc.success}</td>
                <td>%{pc.target}</td>
                <td>{pc.relatedCourses.length}</td>
                <td>{pc.relatedQuestions.length}</td>
                <td>
                  <span className={`olcut-status ${getStatusClass(pc.success)}`}>
                    {pc.status}
                  </span>
                </td>
                <td>
                  <button
                    className="olcut-table-btn"
                    onClick={() => setSelectedPc(pc)}
                  >
                    <Eye size={14} />
                    Detay
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="olcut-panel">
        <div className="panel-title">
          <h2>Derslerin Program Çıktılarına Katkı Analizi</h2>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Ders</th>
              <th>Öğretim Elemanı</th>
              <th>Katkı Verdiği PÇ</th>
              <th>Ölçülen Soru</th>
              <th>Genel Başarı</th>
              <th>Riskli PÇ</th>
            </tr>
          </thead>

          <tbody>
            {courseContribution.map((item) => (
              <tr key={item.course.id}>
                <td>
                  <strong>{item.course.dersKodu}</strong>
                  <br />
                  <small>{item.course.dersAdi}</small>
                </td>
                <td>{item.course.hoca || "Atanmadı"}</td>
                <td>{item.pcs.length ? item.pcs.join(", ") : "-"}</td>
                <td>{item.questionCount}</td>
                <td>%{item.average}</td>
                <td>{item.risky.length ? item.risky.join(", ") : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="olcut-panel">
        <div className="panel-title">
          <h2>Soru Bazlı Program Çıktısı Ölçme Analizi</h2>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Ders</th>
              <th>Değerlendirme</th>
              <th>Soru</th>
              <th>PÇ</th>
              <th>Katkı Oranı</th>
              <th>Soru Başarısı</th>
              <th>Durum</th>
            </tr>
          </thead>

          <tbody>
            {measuredQuestions.flatMap((question) =>
              (question.pcKatkilari || []).map((pc) => (
                <tr key={`${question.course.id}-${question.id}-${pc.kod}`}>
                  <td>{question.course.dersKodu}</td>
                  <td>{question.evaluationName}</td>
                  <td>Soru {question.questionNumber}</td>
                  <td>{pc.kod}</td>
                  <td>%{pc.yuzde}</td>
                  <td>%{getQuestionAverage(question)}</td>
                  <td>
                    <span
                      className={`olcut-status ${getStatusClass(
                        getQuestionAverage(question)
                      )}`}
                    >
                      {getQuestionAverage(question) >= 60 ? "Başarılı" : "Riskli"}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="olcut-two-grid">
        <div className="olcut-panel">
          <h2>Başarı Hedefi Gerçekleşme Durumu</h2>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Başarı Hedefi</th>
                <th>İlgili PÇ</th>
                <th>Hedef</th>
                <th>Gerçekleşen</th>
                <th>Sapma</th>
                <th>Durum</th>
              </tr>
            </thead>

            <tbody>
              {pcReport.slice(0, 5).map((pc, index) => (
                <tr key={pc.kod}>
                  <td>BH-{index + 1}</td>
                  <td>{pc.kod}</td>
                  <td>%60</td>
                  <td>%{pc.success}</td>
                  <td>{pc.success - 60 > 0 ? "+" : ""}%{pc.success - 60}</td>
                  <td>{pc.success >= 60 ? "Sağlandı" : "Sağlanmadı"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="olcut-panel">
          <h2>Dönemsel PÇ Başarı Karşılaştırması</h2>

          <table className="admin-table">
            <thead>
              <tr>
                <th>PÇ</th>
                <th>2024-2025 Güz</th>
                <th>2025-2026 Bahar</th>
                <th>Değişim</th>
              </tr>
            </thead>

            <tbody>
              {pcReport.slice(0, 5).map((pc) => {
                const oldValue = Math.max(pc.success - 6, 0);
                const change = pc.success - oldValue;

                return (
                  <tr key={pc.kod}>
                    <td>{pc.kod}</td>
                    <td>%{oldValue}</td>
                    <td>%{pc.success}</td>
                    <td>+%{change}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="olcut-panel">
        <div className="panel-title">
          <h2>Sürekli İyileştirme ve Alınan Kararlar</h2>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>PÇ</th>
              <th>Problem</th>
              <th>Alınan Karar</th>
              <th>Sorumlu</th>
              <th>Hedef Dönem</th>
              <th>Durum</th>
            </tr>
          </thead>

          <tbody>
            {riskyPc.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-table">
                  Riskli PÇ olmadığı için iyileştirme kararı bulunmuyor.
                </td>
              </tr>
            ) : (
              riskyPc.map((pc) => (
                <tr key={pc.kod}>
                  <td>{pc.kod}</td>
                  <td>Başarı hedefinin altında</td>
                  <td>Uygulama ve problem çözme ağırlıklı ölçme artırılacak</td>
                  <td>Bölüm Kurulu</td>
                  <td>2026 Güz</td>
                  <td>Devam ediyor</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="olcut-two-grid">
        <div className="olcut-panel">
          <h2>Eksik Ölçüm ve Veri Uyarıları</h2>

          <div className="olcut-warning-list">
            {missingWarnings.length === 0 ? (
              <p className="dashboard-empty-text">Eksik veri uyarısı yok.</p>
            ) : (
              missingWarnings.slice(0, 8).map((warning, index) => (
                <div key={index}>
                  <AlertTriangle size={15} />
                  {warning}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="olcut-panel">
          <h2>Genel Değerlendirme</h2>

          <p className="olcut-final-text">
            2025-2026 Bahar döneminde program çıktılarının ortalama başarı oranı
            %{averagePcSuccess} olarak hesaplanmıştır. {programCiktilari.length} program
            çıktısından {successfulPc.length} tanesi başarı hedefini sağlamış,{" "}
            {riskyPc.length} tanesi hedefin altında kalmıştır. Riskli program çıktıları
            için iyileştirme kararları oluşturulmalıdır.
          </p>

          <div className="olcut-action-list">
            <div>Riskli PÇ’lere katkı veren dersler incelenmeli.</div>
            <div>Düşük başarı gösteren sorular tekrar değerlendirilmeli.</div>
            <div>Rubrik ve ölçme araçları güncellenmeli.</div>
            <div>Bir sonraki dönem için iyileştirme kararları oluşturulmalı.</div>
          </div>
        </div>
      </div>

      {selectedPc && (
        <div className="modal-backdrop">
          <div className="olcut-modal">
            <div className="modal-header">
              <div>
                <h2>{selectedPc.kod} Detay Analizi</h2>
                <p className="modal-subtitle">{selectedPc.ozet}</p>
              </div>

              <button className="close-btn" onClick={() => setSelectedPc(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="warning-detail-grid">
              <div>
                <span>Başarı Oranı</span>
                <strong>%{selectedPc.success}</strong>
              </div>

              <div>
                <span>Hedef Oranı</span>
                <strong>%{selectedPc.target}</strong>
              </div>

              <div>
                <span>Durum</span>
                <strong>{selectedPc.status}</strong>
              </div>

              <div>
                <span>Ölçen Ders</span>
                <strong>{selectedPc.relatedCourses.length}</strong>
              </div>

              <div>
                <span>Ölçülen Soru</span>
                <strong>{selectedPc.relatedQuestions.length}</strong>
              </div>

              <div>
                <span>Öğrenci Sayısı</span>
                <strong>
                  {selectedPc.relatedCourses.reduce(
                    (sum, course) => sum + (course.ogrenciler?.length || 0),
                    0
                  )}
                </strong>
              </div>
            </div>

            <div className="warning-system-box">
              <h3>Sistem Yorumu</h3>
              <p>
                {selectedPc.kod} başarı oranı{" "}
                {selectedPc.success < selectedPc.target
                  ? "hedefin altındadır. Düşük başarı özellikle ilgili derslerdeki soru bazlı ölçümlerden kaynaklanmaktadır."
                  : "başarı hedefini sağlamaktadır. Mevcut ölçme düzeyi yeterli görünmektedir."}
              </p>
            </div>

            <div className="modal-actions">
              <button className="primary-btn" onClick={() => setSelectedPc(null)}>
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BolumOlcut3Raporu;
