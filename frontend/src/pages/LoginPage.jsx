import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMudek } from "../context/MudekContext";

function LoginPage() {
  const navigate = useNavigate();
  const { setCurrentUser } = useMudek();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      alert("Lütfen email ve şifrenizi girin.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5081/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Giriş başarısız.");
        return;
      }

      localStorage.setItem("token", data.token);

      const payload = JSON.parse(atob(data.token.split(".")[1]));
      const role =
        payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];
      const normalizedEmail = email.toLocaleLowerCase("tr-TR").trim();

      const usersResponse = await fetch("http://localhost:5081/api/Users");

      if (!usersResponse.ok) {
        alert("Kullanıcı profili alınamadı. Backend verilerini kontrol edin.");
        return;
      }

      const users = await usersResponse.json();
      const currentUser = users.find(
        (user) =>
          user.email?.toLocaleLowerCase("tr-TR").trim() === normalizedEmail
      );

      if (!currentUser) {
        alert("Giriş başarılı ancak kullanıcı profili bulunamadı.");
        return;
      }

      setCurrentUser(currentUser);
      localStorage.setItem("currentUser", JSON.stringify(currentUser));

      if (role === "SuperAdmin") {
        navigate("/admin/dashboard");
      } else if (role === "Coordinator") {
        navigate("/bolum-koordinatoru/dashboard");
      } else if (role === "Instructor") {
        navigate("/ders-hocasi/dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (error) {
      console.error(error);
      alert("Sunucuya bağlanılamadı. Backend çalışıyor mu?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>MÜDEK Yönetim Sistemi</h1>
        <p>Email ve şifrenizle giriş yapın.</p>

        <input
          type="email"
          placeholder="E-posta adresinizi girin"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Şifrenizi girin"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleLogin()}
        />

        <button onClick={handleLogin} disabled={loading}>
          {loading ? "Giriş yapılıyor..." : "Giriş Yap"}
        </button>
      </div>
    </div>
  );
}

export default LoginPage;
