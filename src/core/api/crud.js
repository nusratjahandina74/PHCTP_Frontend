import core from "./coreClient.js";

// Generic REST helper over the core client. `base` is the API path, e.g.
// "/core/branches", "/training/courses", "/medical/patients".
export const crud = (base) => ({
  list: (params) => core.get(base, { params }).then((r) => r.data),
  get: (id) => core.get(`${base}/${id}`).then((r) => r.data),
  create: (body) => core.post(base, body).then((r) => r.data),
  update: (id, body) => core.put(`${base}/${id}`, body).then((r) => r.data),
  patch: (id, body) => core.patch(`${base}/${id}`, body).then((r) => r.data),
  remove: (id) => core.delete(`${base}/${id}`).then((r) => r.data),
});

// Central registry of every resource the portals consume. Keeping the paths in
// one place means the UI never hard-codes an endpoint inline.
export const api = {
  // --- core: org / branches / projects / rbac / identity -------------------
  organization: {
    get: () => core.get("/core/organization").then((r) => r.data),
    update: (body) => core.patch("/core/organization", body).then((r) => r.data),
  },
  analytics: {
    overview: (params) => core.get("/core/analytics/overview", { params }).then((r) => r.data),
    dashboard: (params) => core.get("/core/analytics/dashboard", { params }).then((r) => r.data),
    // Live data from the existing school database (Super Admin bridge).
    listSchools: (params) => core.get("/core/analytics/schools", { params }).then((r) => r.data),
    listSchoolUsers: (params) => core.get("/core/analytics/school-users", { params }).then((r) => r.data),
  },
  // Cross-service federation (GBSKS Core -> GFMSC / PHCTP / PHCP backends).
  federation: {
    stats: () => core.get("/core/federation/stats").then((r) => r.data),
    notices: (params) => core.get("/core/federation/notices", { params }).then((r) => r.data),
  },
  // Super Admin "Schools Management" explorer (school database).
  schools: {
    list: (params) => core.get("/core/schools", { params }).then((r) => r.data),
    summary: (id) => core.get(`/core/schools/${id}/summary`).then((r) => r.data),
    sso: (id) => core.post(`/core/schools/${id}/sso`).then((r) => r.data),
  },
  projects: {
    list: () => core.get("/core/projects").then((r) => r.data),
    update: (id, body) => core.patch(`/core/projects/${id}`, body).then((r) => r.data),
  },
  permissions: { list: () => core.get("/core/permissions").then((r) => r.data) },
  identities: {
    ...crud("/core/identities"),
    setStatus: (id, body) => core.post(`/core/identities/${id}/status`, body).then((r) => r.data),
    resetPassword: (id, body) => core.post(`/core/identities/${id}/reset-password`, body).then((r) => r.data),
  },

  // --- core: branches & roles (generic CRUD) ------------------------------
  branches: crud("/core/branches"),
  roles: crud("/core/roles"),

  // --- core: About content (singleton) ------------------------------------
  about: {
    get: () => core.get("/core/about").then((r) => r.data),
    update: (body) => core.patch("/core/about", body).then((r) => r.data),
  },

  // --- core: CMS + engagement --------------------------------------------
  cmsPages: crud("/core/cms/pages"),
  cmsServices: crud("/core/cms/services"),
  cmsNews: crud("/core/cms/news"),
  cmsStories: crud("/core/cms/stories"),
  cmsCauses: crud("/core/cms/causes"),
  cmsImpactCounters: crud("/core/cms/impact-counters"),
  cmsGallery: crud("/core/cms/gallery"),
  donations: crud("/core/donations"),
  messages: crud("/core/messages"),
  applications: crud("/core/applications"),

  // --- training -----------------------------------------------------------
  training: {
    // Project-Level Super Admin overview (all branches of the training project).
    overview: (params) => core.get("/training/overview", { params }).then((r) => r.data),
    courseCategories: crud("/training/course-categories"),
    courses: crud("/training/courses"),
    certificateTemplates: crud("/training/certificate-templates"),
    trainers: crud("/training/trainers"),
    trainees: crud("/training/trainees"),
    batches: crud("/training/batches"),
    batchSessions: crud("/training/batch-sessions"),
    enrollments: crud("/training/enrollments"),
    attendance: crud("/training/attendance"),
    assessments: crud("/training/assessments"),
    assessmentResults: crud("/training/assessment-results"),
    feePayments: crud("/training/fee-payments"),
    certificates: crud("/training/certificates"),
  },

  // --- medical ------------------------------------------------------------
  medical: {
    // Project-Level Super Admin overview (all branches of the medical project).
    overview: (params) => core.get("/medical/overview", { params }).then((r) => r.data),
    patients: crud("/medical/patients"),
    healthCards: crud("/medical/health-cards"),
    doctors: crud("/medical/doctors"),
    doctorSchedules: crud("/medical/doctor-schedules"),
    appointments: crud("/medical/appointments"),
    opdVisits: crud("/medical/opd-visits"),
    ipdAdmissions: crud("/medical/ipd-admissions"),
    wards: crud("/medical/wards"),
    beds: crud("/medical/beds"),
    vitals: crud("/medical/vitals"),
    prescriptions: crud("/medical/prescriptions"),
    labTests: crud("/medical/lab-tests"),
    labOrders: crud("/medical/lab-orders"),
    labResults: crud("/medical/lab-results"),
    medicineCategories: crud("/medical/medicine-categories"),
    medicines: crud("/medical/medicines"),
    suppliers: crud("/medical/suppliers"),
    purchaseOrders: crud("/medical/purchase-orders"),
    goodsReceipts: crud("/medical/goods-receipts"),
    stockBatches: crud("/medical/stock-batches"),
    stockMovements: crud("/medical/stock-movements"),
    dispenses: crud("/medical/dispenses"),
    bills: crud("/medical/bills"),
    payments: crud("/medical/payments"),
    discounts: crud("/medical/discounts"),
    welfareSchemes: crud("/medical/welfare-schemes"),
    dailyCollections: crud("/medical/daily-collections"),
  },
};
