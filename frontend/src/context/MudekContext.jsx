import { createContext, useContext, useEffect, useState } from "react";
import {
  getUsers,
  getDepartments,
  getCourses,
  getBasariHedefleri,
  getDersCiktilari,
  getLogs,
  createLog,
} from "../services/api";

const MudekContext = createContext(null);

const superAdminUser = {
  id: "super-admin",
  adSoyad: "Süper Admin",
  email: "superadmin@gmail.com",
  rol: "Süper Admin",
  bolum: "Genel",
  durum: "Aktif",
};

export function MudekProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [basariHedefleri, setBasariHedefleri] = useState([]);
  const [dersCiktilari, setDersCiktilari] = useState([]);
  const [logs, setLogs] = useState([]);

  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = localStorage.getItem("currentUser");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [loading, setLoading] = useState(false);

  const refreshAllData = async () => {
    try {
      setLoading(true);

      const results = await Promise.allSettled([
        getUsers(),
        getDepartments(),
        getCourses(),
        getBasariHedefleri(),
        getDersCiktilari(),
        getLogs(),
      ]);

      const readResult = (index, fallback) => {
        const result = results[index];

        if (result.status === "fulfilled") {
          return result.value ?? fallback;
        }

        console.error(result.reason);
        return fallback;
      };

      const loadedUsers = readResult(0, []);
      const loadedDepartments = readResult(1, []);
      const loadedCourses = readResult(2, []);
      const loadedBasariHedefleri = readResult(3, []);
      const loadedDersCiktilari = readResult(4, []);
      const loadedLogs = readResult(5, []);

      setUsers(loadedUsers);
      setDepartments(loadedDepartments);
      setCourses(loadedCourses);
      setBasariHedefleri(loadedBasariHedefleri);
      setDersCiktilari(loadedDersCiktilari);
      setLogs(loadedLogs);

      if (currentUser?.email) {
        const freshCurrentUser = loadedUsers.find(
          (user) =>
            user.email?.toLocaleLowerCase("tr-TR").trim() ===
            currentUser.email.toLocaleLowerCase("tr-TR").trim()
        );

        if (freshCurrentUser) {
          setCurrentUser(freshCurrentUser);
          localStorage.setItem("currentUser", JSON.stringify(freshCurrentUser));
        }
      }
    } catch (error) {
      console.error(error);
      alert("Backend verileri alınamadı. API (port 5081) ve MySQL çalışıyor mu kontrol edin.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAllData();
  }, []);

  const loginWithEmail = async (email) => {
  const normalizedEmail = email.toLocaleLowerCase("tr-TR").trim();

  if (normalizedEmail === superAdminUser.email) {
    setCurrentUser(superAdminUser);
    localStorage.setItem("currentUser", JSON.stringify(superAdminUser));
    return superAdminUser;
  }

  try {
    const latestUsers = await getUsers();
    setUsers(latestUsers);

    const foundUser = latestUsers.find(
      (user) =>
        user.email?.toLocaleLowerCase("tr-TR").trim() === normalizedEmail
    );

    if (!foundUser) {
      alert("Bu e-posta adresiyle kayıtlı kullanıcı bulunamadı.");
      return null;
    }

    if (foundUser.durum === "Pasif") {
      alert("Bu kullanıcı pasif durumdadır. Sisteme giriş yapamaz.");
      return null;
    }

    setCurrentUser(foundUser);
    localStorage.setItem("currentUser", JSON.stringify(foundUser));
    return foundUser;
  } catch (error) {
    console.error(error);
    alert("Kullanıcı bilgileri alınamadı. Backend çalışıyor mu kontrol et.");
    return null;
  }
};

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem("currentUser");
  };

  const addLog = async ({
    scope,
    islem,
    islemTuru,
    yapanKisi,
    rol,
    bolum = "",
    dersKodu = "",
    dersAdi = "",
  }) => {
    const logData = {
      scope,
      islem,
      islemTuru,
      yapanKisi,
      rol,
      bolum,
      dersKodu,
      dersAdi,
      tarihSaat: new Date().toLocaleString("tr-TR"),
    };

    const createdLog = await createLog(logData);
    setLogs((prev) => [...prev, createdLog]);
  };

  return (
    <MudekContext.Provider
      value={{
        loading,

        users,
        setUsers,

        departments,
        setDepartments,

        courses,
        setCourses,

        basariHedefleri,
        setBasariHedefleri,

        dersCiktilari,
        setDersCiktilari,

        logs,
        setLogs,

        currentUser,
        setCurrentUser,
        loginWithEmail,
        logout,

        refreshAllData,
        addLog,
      }}
    >
      {children}
    </MudekContext.Provider>
  );
}

export function useMudek() {
  const context = useContext(MudekContext);

  if (!context) {
    throw new Error("useMudek, MudekProvider içinde kullanılmalıdır.");
  }

  return context;
}
