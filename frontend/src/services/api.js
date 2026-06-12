
const DOTNET_API_URL = "/api";



async function dotnetRequest(endpoint, options = {}) {
  const response = await fetch(`${DOTNET_API_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "Backend isteği başarısız.");
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();

  if (!text) {
    return null;
  }

  return JSON.parse(text);
}

/* USERS */
export const getUsers = () => dotnetRequest("/Users");
export const createUser = (data) =>
  dotnetRequest("/Users", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateUser = (id, data) =>
  dotnetRequest(`/Users/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteUser = (id) =>
  dotnetRequest(`/Users/${id}`, {
    method: "DELETE",
  });

/* DEPARTMENTS - .NET */
export const getDepartments = () => dotnetRequest("/Departments");

export const createDepartment = (data) =>
  dotnetRequest("/Departments", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateDepartment = (id, data) =>
  dotnetRequest(`/Departments/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteDepartment = (id) =>
  fetch(`${DOTNET_API_URL}/Departments/${id}`, {
    method: "DELETE",
  });

/* COURSES - .NET */
export const getCourses = () => dotnetRequest("/Courses");

export const createCourse = (data) =>
  dotnetRequest("/Courses", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateCourse = (id, data) =>
  dotnetRequest(`/Courses/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteCourse = (id) =>
  fetch(`${DOTNET_API_URL}/Courses/${id}`, {
    method: "DELETE",
  });


/* BAŞARI HEDEFLERİ - .NET */
export const getBasariHedefleri = () =>
  dotnetRequest("/BasariHedefleri");

export const createBasariHedefi = (data) =>
  dotnetRequest("/BasariHedefleri", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateBasariHedefi = (id, data) =>
  dotnetRequest(`/BasariHedefleri/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteBasariHedefi = (id) =>
  fetch(`${DOTNET_API_URL}/BasariHedefleri/${id}`, {
    method: "DELETE",
  });

/* DERS ÇIKTILARI / LEARNING OUTCOMES - .NET */
export const getDersCiktilari = () =>
  dotnetRequest("/LearningOutcomes");

export const createDersCiktisi = (data) =>
  dotnetRequest("/LearningOutcomes", {
    method: "POST",
    body: JSON.stringify({
      courseId: data.courseId,
      kod: data.kod,
      aciklama: data.aciklama,
      ilgiliPcler: data.ilgiliPcler || [],
    }),
  });

export const updateDersCiktisi = (id, data) =>
  dotnetRequest(`/LearningOutcomes/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      kod: data.kod,
      aciklama: data.aciklama,
      ilgiliPcler: data.ilgiliPcler || [],
    }),
  });

export const deleteDersCiktisi = (id) =>
  dotnetRequest(`/LearningOutcomes/${id}`, {
    method: "DELETE",
  });

/* LOGS - .NET */
export const getLogs = () => dotnetRequest("/Logs");

export const createLog = (data) =>
  dotnetRequest("/Logs", {
    method: "POST",
    body: JSON.stringify(data),
  });

/* REAL BACKEND - .NET */
export const getProgramOutcomesApi = () =>
  dotnetRequest("/ProgramOutcomes");

export const getLearningOutcomesApi = () =>
  dotnetRequest("/LearningOutcomes");

export const getOutcomeMappingsApi = (courseId) =>
  dotnetRequest(`/OutcomeMappings/matrix/course/${courseId}`);

export const getAssessmentMatrixApi = () =>
  dotnetRequest("/Assessment/matrix");

export const getArchiveFilesApi = (courseId, category) => {
  const params = new URLSearchParams();

  if (courseId) params.append("courseId", courseId);
  if (category) params.append("category", category);

  const query = params.toString();

  return dotnetRequest(
    `/Archive${query ? `?${query}` : ""}`
  );
};
/* AUTH - .NET */
export const loginApi = (email, password) =>
  dotnetRequest("/Auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const registerApi = (data) =>
  dotnetRequest("/Auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
  /* STUDENTS - .NET */
export const getStudents = () => dotnetRequest("/Students");

export const createStudent = (data) =>
  dotnetRequest("/Students", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateStudent = (id, data) =>
  dotnetRequest(`/Students/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteStudent = (id) =>
  dotnetRequest(`/Students/${id}`, {
    method: "DELETE",
  });
  /* COURSE ASSESSMENTS - .NET */
export const getCourseAssessments = (courseId) =>
  dotnetRequest(`/CourseAssessments/course/${courseId}`);

export const saveCourseAssessments = (courseId, data) =>
  dotnetRequest(`/CourseAssessments/course/${courseId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  
  /* OUTCOME MAPPINGS - .NET */

export const getLearningOutcomesByCourse = (courseId) =>
  dotnetRequest(`/LearningOutcomes/course/${courseId}`);

export const getOutcomeMatrixByCourse = (courseId) =>
  dotnetRequest(`/OutcomeMappings/matrix/course/${courseId}`);

export const updateOutcomeMappingLevel = (courseId, pcId, ocId, correlationLevel) =>
  dotnetRequest(`/OutcomeMappings/matrix/course/${courseId}/pc/${pcId}/oc/${ocId}`, {
    method: "PUT",
    body: JSON.stringify({ correlationLevel }),
  });
  /* QUESTION - PC MAPPINGS (.NET) */

export const getQuestionPcMappings = (assessmentId) =>
  dotnetRequest(`/QuestionPcMappings/assessment/${assessmentId}`);

export const createQuestionPcMapping = (data) =>
  dotnetRequest("/QuestionPcMappings", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateQuestionPcMapping = (id, data) =>
  dotnetRequest(`/QuestionPcMappings/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteQuestionPcMapping = (id) =>
  dotnetRequest(`/QuestionPcMappings/${id}`, {
    method: "DELETE",
  });
  /* STUDENT QUESTION SCORES - .NET */

export const getStudentQuestionScores = (assessmentId) =>
  dotnetRequest(`/StudentQuestionScores/assessment/${assessmentId}`);

export const saveStudentQuestionScores = (assessmentId, data) =>
  dotnetRequest(`/StudentQuestionScores/assessment/${assessmentId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  /* ARCHIVE / EVIDENCE FILES - .NET */

export const uploadArchiveFile = async (formData) => {
  const response = await fetch(`${DOTNET_API_URL}/Archive/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "Dosya yüklenemedi.");
  }

  return response.json();
};

export const getArchiveFiles = (courseId, category) => {
  const params = new URLSearchParams();

  if (courseId) params.append("courseId", courseId);
  if (category) params.append("category", category);

  return dotnetRequest(`/Archive?${params.toString()}`);
};

export const deleteArchiveFile = (id) =>
  dotnetRequest(`/Archive/${id}`, {
    method: "DELETE",
  });
  
  export const exportAssessmentPdf = async (dersKodu) => {
  const response = await fetch(
    `${DOTNET_API_URL}/Assessment/export-pdf?dersKodu=${encodeURIComponent(dersKodu)}`
  );

  if (!response.ok) {
    throw new Error("PDF raporu alınamadı.");
  }

  return response.blob();
};

/* NEW PDF EXPORT ENDPOINTS */
export const exportGeneralAcademicAnalysisPdf = async () => {
  const response = await fetch(`${DOTNET_API_URL}/Reports/general-academic-analysis`);
  if (!response.ok) throw new Error("Genel akademik analiz PDF alınamadı.");
  return response.blob();
};

export const exportSystemStatusPdf = async () => {
  const response = await fetch(`${DOTNET_API_URL}/Reports/system-status`);
  if (!response.ok) throw new Error("Sistem durum PDF alınamadı.");
  return response.blob();
};

export const exportDepartmentCriterion3Pdf = async (departmentName) => {
  const response = await fetch(`${DOTNET_API_URL}/Reports/department-criterion3?departmentName=${encodeURIComponent(departmentName)}`);
  if (!response.ok) throw new Error("Bölüm ölçüt 3 PDF alınamadı.");
  return response.blob();
};

export const exportCourseCriterion3Pdf = async (courseCode) => {
  const response = await fetch(`${DOTNET_API_URL}/Reports/course-criterion3?courseCode=${encodeURIComponent(courseCode)}`);
  if (!response.ok) throw new Error("Ders bazlı ölçüt 3 PDF alınamadı.");
  return response.blob();
};

export const exportEndOfTermSuccessPdf = async (semester) => {
  const response = await fetch(`${DOTNET_API_URL}/Reports/end-of-term?semester=${encodeURIComponent(semester)}`);
  if (!response.ok) throw new Error("Dönem sonu başarı PDF alınamadı.");
  return response.blob();
};

export const exportAcademicWarningsPdf = async () => {
  const response = await fetch(`${DOTNET_API_URL}/Reports/academic-warnings`);
  if (!response.ok) throw new Error("Akademik uyarılar PDF alınamadı.");
  return response.blob();
};

export const exportDepartmentAcademicWarningsPdf = async (departmentName) => {
  const response = await fetch(`${DOTNET_API_URL}/Reports/department-academic-warnings?departmentName=${encodeURIComponent(departmentName)}`);
  if (!response.ok) throw new Error("Bölüm akademik uyarılar PDF alınamadı.");
  return response.blob();
};

export const exportDepartmentMonitoringPdf = async (departmentName) => {
  const response = await fetch(`${DOTNET_API_URL}/Reports/department-monitoring?departmentName=${encodeURIComponent(departmentName)}`);
  if (!response.ok) throw new Error("Bölüm akademik izleme PDF alınamadı.");
  return response.blob();
};

export const exportFacultyProcessTrackingPdf = async (departmentName) => {
  const response = await fetch(`${DOTNET_API_URL}/Reports/faculty-process-tracking?departmentName=${encodeURIComponent(departmentName)}`);
  if (!response.ok) throw new Error("Öğretim elemanı süreç takibi PDF alınamadı.");
  return response.blob();
};

export const exportCentralEvidencePdf = async () => {
  const response = await fetch(`${DOTNET_API_URL}/Reports/central-evidence`);
  if (!response.ok) throw new Error("Merkezi kanıt dosyaları PDF alınamadı.");
  return response.blob();
};

/* STUDENT TRANSCRIPT - Öğrenci Karnesi */
export const getCourseKarneleri = (courseId) =>
  dotnetRequest(`/StudentTranscript/course/${courseId}`);

export const getStudentKarne = (studentId) =>
  dotnetRequest(`/StudentTranscript/student/${studentId}`);

export const downloadPdfBlob = (blob, fileName) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};
