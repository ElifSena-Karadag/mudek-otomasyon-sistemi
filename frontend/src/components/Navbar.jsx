const Navbar = () => {
  return (
    <div
      style={{
        height: "70px",
        width: "100%",
        backgroundColor: "#111827",
        color: "white",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 20px",
        boxSizing: "border-box"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "8px",
            backgroundColor: "#2563eb",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "bold"
          }}
        >
          M
        </div>

        <div>
          <div style={{ fontSize: "18px", fontWeight: "bold" }}>MÜDEK Paneli</div>
          <div style={{ fontSize: "12px", color: "#9ca3af" }}>
            Form ve Yönetim Sistemi
          </div>
        </div>
      </div>

      <button
        style={{
          padding: "10px 16px",
          backgroundColor: "#dc2626",
          color: "white",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          fontWeight: "bold"
        }}
      >
        Çıkış Yap
      </button>
    </div>
  );
};

export default Navbar;