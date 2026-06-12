const mockPcOcMatrixData = {
  programOutcomes: [
    { id: "pc1", code: "PÇ1", label: "Temel mühendislik bilgilerini uygular." },
    { id: "pc2", code: "PÇ2", label: "Problemleri analiz eder ve çözer." },
    { id: "pc3", code: "PÇ3", label: "Sistem veya süreç tasarlar." },
    { id: "pc4", code: "PÇ4", label: "Deney yapar ve sonuçları yorumlar." },
    { id: "pc5", code: "PÇ5", label: "Modern araçları etkin kullanır." },
  ],
  learningOutcomes: [
    { id: "oc1_1", code: "DÇ1.1", label: "Algoritma temelleri" },
    { id: "oc1_2", code: "DÇ1.2", label: "Veri yapıları" },
    { id: "oc2_1", code: "DÇ2.1", label: "Analiz ve modelleme" },
    { id: "oc2_2", code: "DÇ2.2", label: "Tasarım ilkeleri" },
    { id: "oc3_1", code: "DÇ3.1", label: "Doğrulama ve test" },
    { id: "oc3_2", code: "DÇ3.2", label: "Raporlama ve sunum" },
  ],
  relations: {
    pc1: { oc1_1: true, oc1_2: true, oc2_1: true, oc2_2: false, oc3_1: false, oc3_2: false },
    pc2: { oc1_1: false, oc1_2: true, oc2_1: true, oc2_2: true, oc3_1: true, oc3_2: false },
    pc3: { oc1_1: false, oc1_2: false, oc2_1: true, oc2_2: true, oc3_1: true, oc3_2: true },
    pc4: { oc1_1: false, oc1_2: false, oc2_1: false, oc2_2: true, oc3_1: true, oc3_2: true },
    pc5: { oc1_1: true, oc1_2: true, oc2_1: false, oc2_2: false, oc3_1: true, oc3_2: true },
  },
};

const sectionStyle = {
  marginBottom: "24px",
};

const titleStyle = {
  margin: "0 0 8px",
  fontSize: "22px",
  color: "#111827",
};

const descriptionStyle = {
  margin: "0 0 18px",
  color: "#64748b",
  lineHeight: 1.6,
};

const wrapperStyle = {
  overflowX: "auto",
};

const tableStyle = {
  minWidth: "980px",
};

const headerCodeStyle = {
  display: "block",
  fontWeight: 800,
  color: "#111827",
  marginBottom: "4px",
};

const headerLabelStyle = {
  display: "block",
  fontSize: "12px",
  color: "#64748b",
  lineHeight: 1.4,
};

const rowCodeStyle = {
  fontWeight: 800,
  color: "#2563eb",
  display: "block",
  marginBottom: "4px",
};

const rowLabelStyle = {
  display: "block",
  fontSize: "13px",
  color: "#64748b",
  lineHeight: 1.45,
};

const indicatorBaseStyle = {
  width: "30px",
  height: "30px",
  borderRadius: "999px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 800,
  fontSize: "14px",
};

function PcOcMatrix({ data = mockPcOcMatrixData }) {
  const { programOutcomes, learningOutcomes, relations } = data;

  return (
    <section style={sectionStyle}>
      <h2 style={titleStyle}>PÇ / DÇ İlişki Matrisi</h2>
      <p style={descriptionStyle}>
        Program çıktıları ile ders çıktıları arasındaki örnek ilişki görünümü.
      </p>

      <div className="table-card">
        <div style={wrapperStyle}>
          <table className="admin-table" style={tableStyle}>
            <thead>
              <tr>
                <th>Program Çıktıları</th>
                {learningOutcomes.map((outcome) => (
                  <th key={outcome.id}>
                    <span style={headerCodeStyle}>{outcome.code}</span>
                    <span style={headerLabelStyle}>{outcome.label}</span>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {programOutcomes.map((programOutcome) => (
                <tr key={programOutcome.id}>
                  <td>
                    <span style={rowCodeStyle}>{programOutcome.code}</span>
                    <span style={rowLabelStyle}>{programOutcome.label}</span>
                  </td>

                  {learningOutcomes.map((learningOutcome) => {
                    const isRelated = Boolean(
                      relations[programOutcome.id]?.[learningOutcome.id]
                    );

                    return (
                      <td key={learningOutcome.id} style={{ textAlign: "center" }}>
                        <span
                          aria-label={
                            isRelated
                              ? `${programOutcome.code} ile ${learningOutcome.code} ilişkili`
                              : `${programOutcome.code} ile ${learningOutcome.code} ilişkili değil`
                          }
                          title={
                            isRelated
                              ? `${programOutcome.code} ve ${learningOutcome.code} arasında ilişki var`
                              : `${programOutcome.code} ve ${learningOutcome.code} arasında ilişki yok`
                          }
                          style={{
                            ...indicatorBaseStyle,
                            background: isRelated ? "#dcfce7" : "#e5e7eb",
                            color: isRelated ? "#15803d" : "#64748b",
                          }}
                        >
                          {isRelated ? "✓" : "✕"}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default PcOcMatrix;
