function DersHocasiPlaceholderPage({ title, description }) {
  return (
    <div className="page">
      <div className="page-header">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      <div className="card">
        <h3>{title}</h3>
        <p>Bu sayfanın detaylı içeriği bir sonraki adımda tasarlanacaktır.</p>
      </div>
    </div>
  );
}

export default DersHocasiPlaceholderPage;