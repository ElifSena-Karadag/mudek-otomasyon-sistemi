import { useState } from "react";
import { useMudek } from "../context/useMudek";

const OgrenciNotGirisi = () => {
  const sinavSecenekleri = [
    "Vize Sınavı",
    "Vize 2 Sınavı",
    "Final Sınavı",
    "Proje",
    "Kısa Sınav 1",
    "Kısa Sınav 2",
    "Kısa Sınav 3",
  ];

  const {
  dersler,
  eslestirmeler,
  ogrenciNotlari,
  setOgrenciNotlari,
} = useMudek();


  const [seciliDers, setSeciliDers] = useState("");
  const [seciliSinav, setSeciliSinav] = useState("Vize Sınavı");

  const [ogrenciNo, setOgrenciNo] = useState("");
  const [adSoyad, setAdSoyad] = useState("");
  const [ogrenciler, setOgrenciler] = useState([]);

  const [silinecekOgrenci, setSilinecekOgrenci] = useState(null);
  const [seciliKayitDers, setSeciliKayitDers] = useState(null);
  const [seciliKayit, setSeciliKayit] = useState(null);
  const [silinecekKayitOgrenci, setSilinecekKayitOgrenci] = useState(null);
  const [duzenlenenKayitOgrenciId, setDuzenlenenKayitOgrenciId] = useState(null);

  const aktifEslestirme = eslestirmeler.find(
    (item) => item.dersKodu === seciliDers && item.sinav === seciliSinav
  );

  const sorular = aktifEslestirme?.sorular || [];
  const seciliDersBilgisi = dersler.find((ders) => ders.kod === seciliDers);

  const toplamPuan = (ogrenci, soruListesi = sorular) => {
    return soruListesi.reduce((toplam, soru, index) => {
      return toplam + Number(ogrenci.notlar?.[index] || 0);
    }, 0);
  };

  const maxToplam = sorular.reduce(
    (toplam, soru) => toplam + Number(soru.maxPuan || 0),
    0
  );

  const yuzdeHesapla = (ogrenci, soruListesi = sorular) => {
    const toplamMax = soruListesi.reduce(
      (toplam, soru) => toplam + Number(soru.maxPuan || 0),
      0
    );

    if (toplamMax === 0) return 0;

    return Math.round((toplamPuan(ogrenci, soruListesi) / toplamMax) * 100);
  };

  const ogrenciEkle = () => {
    if (!seciliDers) {
      alert("Önce ders seçmelisiniz.");
      return;
    }

    if (!aktifEslestirme) {
      alert("Bu ders ve değerlendirme için önce Soru-PÇ eşleştirmesi yapılmalıdır.");
      return;
    }

    if (!/^\d{9}$/.test(ogrenciNo.trim())) {
      alert("Öğrenci numarası 9 haneli olmalıdır.");
      return;
    }

    if (!adSoyad.trim()) {
      alert("Ad soyad alanı boş bırakılamaz.");
      return;
    }

    const eksikNotuOlanVar = ogrenciler.some((ogrenci) =>
      ogrenci.notlar.some((not) => not === "")
    );

    if (eksikNotuOlanVar) {
      alert("Mevcut öğrencinin tüm notları girilmeden yeni öğrenci eklenemez.");
      return;
    }

    const ayniOgrenciVar =
      ogrenciler.some((ogrenci) => ogrenci.no === ogrenciNo.trim()) ||
      ogrenciNotlari.some(
        (kayit) =>
          kayit.dersKodu === seciliDers &&
          kayit.sinav === seciliSinav &&
          kayit.ogrenciler.some((ogrenci) => ogrenci.no === ogrenciNo.trim())
      );

    if (ayniOgrenciVar) {
      alert("Bu öğrenci bu ders ve değerlendirme için zaten eklenmiş.");
      return;
    }

    const yeniOgrenci = {
      id: Date.now(),
      no: ogrenciNo.trim(),
      adSoyad: adSoyad.trim().toLocaleUpperCase("tr-TR"),
      notlar: sorular.map(() => ""),
    };

    setOgrenciler([...ogrenciler, yeniOgrenci]);
    setOgrenciNo("");
    setAdSoyad("");
  };

  const ogrenciSil = () => {
    setOgrenciler(
      ogrenciler.filter((ogrenci) => ogrenci.id !== silinecekOgrenci.id)
    );
    setSilinecekOgrenci(null);
  };

  const notDegistir = (ogrenciId, soruIndex, value) => {
    setOgrenciler(
      ogrenciler.map((ogrenci) => {
        if (ogrenci.id !== ogrenciId) return ogrenci;

        const yeniNotlar = [...ogrenci.notlar];
        yeniNotlar[soruIndex] = value;

        return {
          ...ogrenci,
          notlar: yeniNotlar,
        };
      })
    );
  };

  const notlariKaydet = () => {
    if (!seciliDers || !aktifEslestirme) {
      alert("Kayıt için ders ve değerlendirme seçilmelidir.");
      return;
    }

    if (ogrenciler.length === 0) {
      alert("Kaydetmek için en az bir öğrenci eklemelisiniz.");
      return;
    }

    const eksikNotVar = ogrenciler.some((ogrenci) =>
      ogrenci.notlar.some((not) => not === "")
    );

    if (eksikNotVar) {
      alert("Tüm öğrencilerin tüm soru notları girilmeden kayıt yapılamaz.");
      return;
    }

    const kayit = {
      id: `${seciliDers}-${seciliSinav}`,
      dersKodu: seciliDers,
      dersAdi: seciliDersBilgisi?.ad || "",
      donem: seciliDersBilgisi?.donem || "-",
      kredi: seciliDersBilgisi?.kredi || "-",
      akts: seciliDersBilgisi?.akts || "-",
      ogretimUyesi: seciliDersBilgisi?.ogretimUyesi || "-",
      sinav: seciliSinav,
      kayitTarihi: new Date().toLocaleDateString("tr-TR"),
      sorular,
      ogrenciler,
    };

    const ayniKayitHaric = ogrenciNotlari.filter(
      (item) => !(item.dersKodu === seciliDers && item.sinav === seciliSinav)
    );

    setOgrenciNotlari([...ayniKayitHaric, kayit]);

    alert("Öğrenci notları başarıyla kaydedildi.");

    setOgrenciler([]);
    setOgrenciNo("");
    setAdSoyad("");
  };

  const kayitliDersler = dersler.filter((ders) =>
    ogrenciNotlari.some((kayit) => kayit.dersKodu === ders.kod)
  );

  const seciliDerseAitKayitlar = ogrenciNotlari.filter(
    (kayit) => kayit.dersKodu === seciliKayitDers?.kod
  );

  const kayitNotDegistir = (kayitId, ogrenciId, soruIndex, value) => {
    const yeniNotKayitlari = ogrenciNotlari.map((kayit) => {
      if (kayit.id !== kayitId) return kayit;

      const yeniOgrenciler = kayit.ogrenciler.map((ogrenci) => {
        if (ogrenci.id !== ogrenciId) return ogrenci;

        const yeniNotlar = [...ogrenci.notlar];
        yeniNotlar[soruIndex] = value;

        return {
          ...ogrenci,
          notlar: yeniNotlar,
        };
      });

      const guncelKayit = {
        ...kayit,
        ogrenciler: yeniOgrenciler,
      };

      setSeciliKayit(guncelKayit);
      return guncelKayit;
    });

    setOgrenciNotlari(yeniNotKayitlari);
  };

  const kayitliOgrenciSil = () => {
    const yeniNotKayitlari = ogrenciNotlari.map((kayit) => {
      if (kayit.id !== seciliKayit.id) return kayit;

      const guncelKayit = {
        ...kayit,
        ogrenciler: kayit.ogrenciler.filter(
          (ogrenci) => ogrenci.id !== silinecekKayitOgrenci.id
        ),
      };

      setSeciliKayit(guncelKayit);
      return guncelKayit;
    });

    setOgrenciNotlari(yeniNotKayitlari);
    setSilinecekKayitOgrenci(null);
  };

  return (
    <div style={{ padding: "30px", color: "white" }}>
      <h1 style={pageTitleStyle}>Öğrenci Not Girişi</h1>

      <div style={topGridStyle}>
        <div>
          <label style={labelStyle}>DERS SEÇ</label>
          <select
            value={seciliDers}
            onChange={(e) => {
              setSeciliDers(e.target.value);
              setOgrenciler([]);
            }}
            style={selectStyle}
          >
            <option value="">Ders seçiniz</option>

            {dersler.map((ders) => (
              <option key={ders.kod} value={ders.kod}>
                {ders.kod} - {ders.ad}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={labelStyle}>SINAV / DEĞERLENDİRME</label>
          <select
            value={seciliSinav}
            onChange={(e) => {
              setSeciliSinav(e.target.value);
              setOgrenciler([]);
            }}
            style={selectStyle}
          >
            {sinavSecenekleri.map((sinav) => (
              <option key={sinav} value={sinav}>
                {sinav}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={ogrenciEkleCardStyle}>
        <label style={labelStyle}>ÖĞRENCİ EKLE</label>

        <div style={ogrenciEkleGridStyle}>
          <input
            value={ogrenciNo}
            onChange={(e) => setOgrenciNo(e.target.value)}
            placeholder="Öğrenci no"
            style={inputStyle}
          />

          <input
            value={adSoyad}
            onChange={(e) =>
              setAdSoyad(e.target.value.toLocaleUpperCase("tr-TR"))
            }
            placeholder="Ad soyad"
            style={inputStyle}
          />

          <button onClick={ogrenciEkle} style={ekleBtnStyle}>
            Ekle
          </button>
        </div>
      </div>

      {!aktifEslestirme && seciliDers && (
        <div style={warningStyle}>
          ! Bu ders ve değerlendirme için Soru-PÇ eşleştirmesi bulunamadı.
        </div>
      )}

      <div style={tableCardStyle}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={thStyle}>İŞLEM</th>
              <th style={thStyle}>NO</th>
              <th style={thStyle}>AD SOYAD</th>

              {sorular.map((soru, index) => (
                <th key={soru.id} style={thStyle}>
                  S{index + 1}
                  <div style={{ color: "#94a3b8", fontSize: "11px" }}>
                    /{soru.maxPuan}
                  </div>
                </th>
              ))}

              <th style={thStyle}>TOPLAM</th>
              <th style={thStyle}>%</th>
            </tr>
          </thead>

          <tbody>
            {ogrenciler.map((ogrenci) => {
              const toplam = toplamPuan(ogrenci);
              const yuzde = yuzdeHesapla(ogrenci);

              return (
                <tr key={ogrenci.id}>
                  <td style={tdStyle}>
                    <button
                      onClick={() => setSilinecekOgrenci(ogrenci)}
                      style={deleteBtnStyle}
                    >
                      Sil
                    </button>
                  </td>

                  <td style={tdStyle}>{ogrenci.no}</td>

                  <td style={{ ...tdStyle, fontWeight: "800" }}>
                    {ogrenci.adSoyad}
                  </td>

                  {sorular.map((soru, index) => (
                    <td key={soru.id} style={tdStyle}>
                      <select
                        value={ogrenci.notlar[index] ?? ""}
                        onChange={(e) =>
                          notDegistir(ogrenci.id, index, e.target.value)
                        }
                        style={scoreSelectStyle}
                      >
                        <option value="">-</option>

                        {Array.from(
                          { length: Number(soru.maxPuan) + 1 },
                          (_, puan) => (
                            <option key={puan} value={puan}>
                              {puan}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                  ))}

                  <td style={{ ...tdStyle, fontWeight: "900" }}>
                    {toplam}/{maxToplam}
                  </td>

                  <td style={tdStyle}>
                    <span
                      style={{
                        ...percentBadgeStyle,
                        color: yuzde >= 60 ? "#22c55e" : "#ef4444",
                        backgroundColor:
                          yuzde >= 60
                            ? "rgba(34, 197, 94, 0.12)"
                            : "rgba(239, 68, 68, 0.12)",
                      }}
                    >
                      %{yuzde}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {ogrenciler.length === 0 && (
          <div style={emptyStyle}>Henüz öğrenci eklenmedi.</div>
        )}
      </div>

      <div style={{ marginTop: "22px" }}>
        <button onClick={notlariKaydet} style={kaydetBtnStyle}>
          Notları Kaydet
        </button>
      </div>

      <div style={{ marginTop: "60px" }}>
        <h2 style={sectionTitleStyle}>Kaydedilen Not Girişleri</h2>

        <div style={savedLayoutStyle}>
          <div style={savedColumnStyle}>
            <h3 style={smallTitleStyle}>Dersler</h3>

            {kayitliDersler.length === 0 ? (
              <div style={emptyMiniStyle}>Henüz kayıtlı not girişi yok.</div>
            ) : (
              kayitliDersler.map((ders) => (
                <button
                  key={ders.kod}
                  onClick={() => {
                    setSeciliKayitDers(ders);
                    setSeciliKayit(null);
                    setDuzenlenenKayitOgrenciId(null);
                  }}
                  style={{
                    ...savedItemStyle,
                    border:
                      seciliKayitDers?.kod === ders.kod
                        ? "1px solid #ffcc14"
                        : "1px solid #334155",
                  }}
                >
                  <strong>
                    {ders.kod} - {ders.ad}
                  </strong>
                  <span>
                    Dönem: {ders.donem} | AKTS: {ders.akts} | Kredi:{" "}
                    {ders.kredi}
                  </span>
                </button>
              ))
            )}
          </div>

          <div style={savedColumnStyle}>
            <h3 style={smallTitleStyle}>Değerlendirmeler</h3>

            {!seciliKayitDers ? (
              <div style={emptyMiniStyle}>Önce ders seçiniz.</div>
            ) : seciliDerseAitKayitlar.length === 0 ? (
              <div style={emptyMiniStyle}>Bu derse ait kayıt yok.</div>
            ) : (
              seciliDerseAitKayitlar.map((kayit) => (
                <button
                  key={kayit.id}
                  onClick={() => {
                    setSeciliKayit(kayit);
                    setDuzenlenenKayitOgrenciId(null);
                  }}
                  style={{
                    ...savedItemStyle,
                    border:
                      seciliKayit?.id === kayit.id
                        ? "1px solid #ffcc14"
                        : "1px solid #334155",
                  }}
                >
                  <strong>{kayit.sinav}</strong>
                  <span>
                    Kayıt tarihi: {kayit.kayitTarihi} | Öğrenci:{" "}
                    {kayit.ogrenciler.length}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        {seciliKayit && (
          <div style={{ ...tableCardStyle, marginTop: "24px" }}>
            <h3 style={smallTitleStyle}>
              {seciliKayit.dersKodu} - {seciliKayit.dersAdi} /{" "}
              {seciliKayit.sinav}
            </h3>

            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={thStyle}>İŞLEM</th>
                  <th style={thStyle}>NO</th>
                  <th style={thStyle}>AD SOYAD</th>

                  {seciliKayit.sorular.map((soru, index) => (
                    <th key={soru.id} style={thStyle}>
                      S{index + 1}
                      <div style={{ color: "#94a3b8", fontSize: "11px" }}>
                        /{soru.maxPuan}
                      </div>
                    </th>
                  ))}

                  <th style={thStyle}>TOPLAM</th>
                  <th style={thStyle}>%</th>
                </tr>
              </thead>

              <tbody>
                {seciliKayit.ogrenciler.map((ogrenci) => {
                  const toplam = toplamPuan(ogrenci, seciliKayit.sorular);
                  const yuzde = yuzdeHesapla(ogrenci, seciliKayit.sorular);
                  const maxKayitToplam = seciliKayit.sorular.reduce(
                    (toplam, soru) => toplam + Number(soru.maxPuan || 0),
                    0
                  );

                  const aktifDuzenleme =
                    duzenlenenKayitOgrenciId === ogrenci.id;

                  return (
                    <tr key={ogrenci.id}>
                      <td style={tdStyle}>
                        <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                          <button
                            onClick={() => setSilinecekKayitOgrenci(ogrenci)}
                            style={deleteBtnStyle}
                          >
                            Sil
                          </button>

                          <button
                            onClick={() =>
                              setDuzenlenenKayitOgrenciId(
                                aktifDuzenleme ? null : ogrenci.id
                              )
                            }
                            style={editBtnStyle}
                          >
                            {aktifDuzenleme ? "Bitti" : "Düzenle"}
                          </button>
                        </div>
                      </td>

                      <td style={tdStyle}>{ogrenci.no}</td>

                      <td style={{ ...tdStyle, fontWeight: "800" }}>
                        {ogrenci.adSoyad}
                      </td>

                      {seciliKayit.sorular.map((soru, index) => (
                        <td key={soru.id} style={tdStyle}>
                          <select
                            value={ogrenci.notlar[index] ?? ""}
                            onChange={(e) =>
                              kayitNotDegistir(
                                seciliKayit.id,
                                ogrenci.id,
                                index,
                                e.target.value
                              )
                            }
                            style={{
                              ...scoreSelectStyle,
                              opacity: aktifDuzenleme ? 1 : 0.55,
                              cursor: aktifDuzenleme ? "pointer" : "not-allowed",
                            }}
                            disabled={!aktifDuzenleme}
                          >
                            <option value="">-</option>

                            {Array.from(
                              { length: Number(soru.maxPuan) + 1 },
                              (_, puan) => (
                                <option key={puan} value={puan}>
                                  {puan}
                                </option>
                              )
                            )}
                          </select>
                        </td>
                      ))}

                      <td style={{ ...tdStyle, fontWeight: "900" }}>
                        {toplam}/{maxKayitToplam}
                      </td>

                      <td style={tdStyle}>
                        <span
                          style={{
                            ...percentBadgeStyle,
                            color: yuzde >= 60 ? "#22c55e" : "#ef4444",
                            backgroundColor:
                              yuzde >= 60
                                ? "rgba(34, 197, 94, 0.12)"
                                : "rgba(239, 68, 68, 0.12)",
                          }}
                        >
                          %{yuzde}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {seciliKayit.ogrenciler.length === 0 && (
              <div style={emptyStyle}>Bu değerlendirmede öğrenci kalmadı.</div>
            )}
          </div>
        )}
      </div>

      {silinecekOgrenci && (
        <div style={modalOverlayStyle}>
          <div style={modalStyle}>
            <h3>Öğrenci Silme Onayı</h3>
            <p>
              <strong>{silinecekOgrenci.adSoyad}</strong> adlı öğrenciyi silmek
              istiyor musunuz?
            </p>

            <div style={modalButtonAreaStyle}>
              <button onClick={ogrenciSil} style={modalSilBtnStyle}>
                Sil
              </button>
              <button
                onClick={() => setSilinecekOgrenci(null)}
                style={modalIptalBtnStyle}
              >
                İptal
              </button>
            </div>
          </div>
        </div>
      )}

      {silinecekKayitOgrenci && (
        <div style={modalOverlayStyle}>
          <div style={modalStyle}>
            <h3>Kayıtlı Öğrenci Notu Silme Onayı</h3>
            <p>
              <strong>{silinecekKayitOgrenci.adSoyad}</strong> adlı öğrencinin
              kayıtlı notlarını silmek istiyor musunuz?
            </p>

            <div style={modalButtonAreaStyle}>
              <button onClick={kayitliOgrenciSil} style={modalSilBtnStyle}>
                Sil
              </button>
              <button
                onClick={() => setSilinecekKayitOgrenci(null)}
                style={modalIptalBtnStyle}
              >
                İptal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const pageTitleStyle = { fontSize: "34px", fontWeight: "800", borderLeft: "5px solid #ffcc14", paddingLeft: "15px", color: "white", marginBottom: "45px" };
const sectionTitleStyle = { fontSize: "28px", fontWeight: "800", borderLeft: "5px solid #ffcc14", paddingLeft: "15px", color: "white", marginBottom: "24px" };
const topGridStyle = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px", marginBottom: "24px" };
const labelStyle = { color: "#ffcc14", display: "block", marginBottom: "8px", fontSize: "12px", fontWeight: "800" };
const selectStyle = { width: "100%", backgroundColor: "#1e293b", color: "white", border: "1px solid #334155", borderRadius: "8px", padding: "13px", outline: "none", fontWeight: "700" };
const ogrenciEkleCardStyle = { backgroundColor: "#111827", border: "1px solid #334155", borderRadius: "14px", padding: "18px", marginBottom: "22px" };
const ogrenciEkleGridStyle = { display: "grid", gridTemplateColumns: "1fr 2fr auto", gap: "12px" };
const inputStyle = { backgroundColor: "#1e293b", color: "white", border: "1px solid #334155", borderRadius: "8px", padding: "13px", outline: "none", fontWeight: "700" };
const ekleBtnStyle = { backgroundColor: "#ffcc14", color: "#030712", border: "none", borderRadius: "8px", padding: "0 24px", fontWeight: "900", cursor: "pointer" };
const warningStyle = { backgroundColor: "#111827", border: "1px solid #334155", color: "#ffcc14", borderRadius: "8px", padding: "14px", marginBottom: "20px", fontSize: "13px", fontWeight: "700" };
const tableCardStyle = { backgroundColor: "#111827", border: "1px solid #334155", borderRadius: "14px", padding: "18px", overflowX: "auto" };
const thStyle = { color: "#ffcc14", fontSize: "12px", padding: "12px", textAlign: "center", borderBottom: "1px solid #334155" };
const tdStyle = { color: "#e5e7eb", padding: "10px", textAlign: "center", borderBottom: "1px solid #334155" };
const scoreSelectStyle = { width: "72px", backgroundColor: "#1e293b", color: "white", border: "1px solid #334155", borderRadius: "6px", padding: "8px", textAlign: "center", fontWeight: "800", outline: "none" };
const percentBadgeStyle = { padding: "5px 10px", borderRadius: "999px", fontWeight: "900", fontSize: "12px" };
const emptyStyle = { textAlign: "center", color: "#94a3b8", padding: "24px" };
const emptyMiniStyle = { color: "#94a3b8", padding: "16px", border: "1px dashed #334155", borderRadius: "10px" };
const kaydetBtnStyle = { backgroundColor: "#22c55e", color: "white", border: "none", borderRadius: "8px", padding: "12px 24px", fontWeight: "900", cursor: "pointer" };
const deleteBtnStyle = { backgroundColor: "#dc2626", color: "white", border: "none", borderRadius: "6px", padding: "8px 12px", fontWeight: "800", cursor: "pointer" };
const editBtnStyle = { backgroundColor: "#ffcc14", color: "#030712", border: "none", borderRadius: "6px", padding: "8px 12px", fontWeight: "800", cursor: "pointer" };
const savedLayoutStyle = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px" };
const savedColumnStyle = { backgroundColor: "#111827", border: "1px solid #334155", borderRadius: "14px", padding: "18px" };
const smallTitleStyle = { color: "#ffcc14", marginBottom: "14px" };
const savedItemStyle = { width: "100%", backgroundColor: "#1e293b", color: "white", borderRadius: "10px", padding: "14px", textAlign: "left", marginBottom: "10px", cursor: "pointer", display: "grid", gap: "6px" };
const modalOverlayStyle = { position: "fixed", inset: 0, backgroundColor: "rgba(2, 6, 23, 0.75)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 999 };
const modalStyle = { width: "440px", backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "16px", padding: "28px", textAlign: "center", color: "white" };
const modalButtonAreaStyle = { display: "flex", justifyContent: "center", gap: "12px", marginTop: "20px" };
const modalSilBtnStyle = { backgroundColor: "#dc2626", color: "white", border: "none", borderRadius: "8px", padding: "10px 28px", fontWeight: "800", cursor: "pointer" };
const modalIptalBtnStyle = { backgroundColor: "transparent", color: "#cbd5e1", border: "1px solid #475569", borderRadius: "8px", padding: "10px 28px", fontWeight: "800", cursor: "pointer" };

export default OgrenciNotGirisi;